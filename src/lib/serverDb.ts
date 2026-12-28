import { Pool, PoolClient } from "pg";
import { normalizeAppState } from "./storage";
import {
  AppState,
  AvatarId,
  ChildProfile,
  DailySnapshotEntry,
  GoalItem,
  GoalStatus,
  HistoryItem,
  HistoryType,
  MascotVariant,
  RewardRulesConfig,
  StreakRewardRule,
  TaskFrequency,
  TaskItem,
  TaskStatus,
  TaskType,
  UnclaimedReward,
} from "./types";
import { normalizeMascotVariant } from "./mascotVariants";
import {
  DEFAULT_REWARD_RULES,
  DEFAULT_STREAK_REWARDS,
  getActiveDayKey,
  getSnapshotKey,
} from "./utils";

export const DEFAULT_FAMILY_ID = "family-default";

export type DbProviderType = "vercel_kv" | "vercel_postgres" | null;

export interface StoredFamilyRow {
  familyId: string;
  code: string;
  state: AppState;
  updated_by: string | null;
  updated_at: string;
}

export interface FamilyMetadata {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  childrenCount: number;
  tasksCount: number;
  goalsCount: number;
}

export interface DbProviderInfo {
  configured: boolean;
  provider: DbProviderType;
  label: string;
  defaultFamilyId: string;
  schemaVersion: number;
}

/**
 * Resolve any incoming familyId / legacy code to a canonical isolated family_id.
 * Maps empty values and legacy default codes ("BAPGAO", "bap-gao", "family-default")
 * cleanly to "family-default" so existing clients continue seamlessly without re-entry.
 */
export function resolveCanonicalFamilyId(raw?: string | null): string {
  if (!raw || !raw.trim()) return DEFAULT_FAMILY_ID;
  const cleaned = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 32);

  if (!cleaned) return DEFAULT_FAMILY_ID;
  const lower = cleaned.toLowerCase();
  if (lower === "family-default" || lower === "bapgao" || lower === "bap-gao") {
    return DEFAULT_FAMILY_ID;
  }
  return cleaned.toUpperCase();
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ""
  ).trim();
  if (!url || !token || !url.startsWith("http")) return null;
  return { url, token };
}

function getPostgresUrl(): string | null {
  const raw = (
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    ""
  ).trim();
  if (!raw || (!raw.startsWith("postgres://") && !raw.startsWith("postgresql://"))) {
    return null;
  }
  return raw;
}

export function getDbProviderInfo(): DbProviderInfo {
  if (getPostgresUrl()) {
    return {
      configured: true,
      provider: "vercel_postgres",
      label: "Neon Postgres (Multi-Family)",
      defaultFamilyId: DEFAULT_FAMILY_ID,
      schemaVersion: 2,
    };
  }
  if (getRedisConfig()) {
    return {
      configured: true,
      provider: "vercel_kv",
      label: "Vercel KV / Upstash Redis",
      defaultFamilyId: DEFAULT_FAMILY_ID,
      schemaVersion: 2,
    };
  }
  return {
    configured: false,
    provider: null,
    label: "Chưa kết nối",
    defaultFamilyId: DEFAULT_FAMILY_ID,
    schemaVersion: 2,
  };
}

// ---------- Upstash Redis / Vercel KV Fallback ----------

async function redisCommand<T = unknown>(command: (string | number)[]): Promise<T> {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error("Redis is not configured");

  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Redis HTTP ${res.status}: ${text.slice(0, 140)}`);
  }

  const json = (await res.json()) as { result?: T; error?: string };
  if (json.error) {
    throw new Error(`Redis error: ${json.error}`);
  }
  return json.result as T;
}

const redisRowKey = (familyId: string) => `mam_xu:v1:row:${familyId}`;
const redisMetaKey = (familyId: string) => `mam_xu:v1:meta:${familyId}`;

function parseStoredRow(raw: unknown, fallbackFamilyId: string): StoredFamilyRow | null {
  if (!raw) return null;
  const obj =
    typeof raw === "string"
      ? (JSON.parse(raw) as Record<string, unknown>)
      : (raw as Record<string, unknown>);
  if (!obj || typeof obj !== "object") return null;
  const normalized = normalizeAppState(obj.state);
  if (!normalized) return null;
  const familyId = resolveCanonicalFamilyId(
    typeof obj.familyId === "string"
      ? obj.familyId
      : typeof obj.code === "string"
        ? obj.code
        : fallbackFamilyId
  );
  return {
    familyId,
    code: familyId,
    state: normalized,
    updated_by: typeof obj.updated_by === "string" ? obj.updated_by : null,
    updated_at:
      typeof obj.updated_at === "string" && obj.updated_at
        ? obj.updated_at
        : new Date().toISOString(),
  };
}

// ---------- Neon / Vercel Postgres (`pg` Pool + Safe Multi-Family Migration) ----------

const globalForDb = globalThis as typeof globalThis & {
  __mamXuPgPool?: Pool;
  __mamXuPgSchemaReady?: Promise<void>;
};

function getPgPool(): Pool {
  if (!globalForDb.__mamXuPgPool) {
    const connStr = getPostgresUrl();
    if (!connStr) throw new Error("Postgres URL is not configured");
    const isLocal =
      connStr.includes("localhost") ||
      connStr.includes("127.0.0.1") ||
      connStr.includes("sslmode=disable");
    globalForDb.__mamXuPgPool = new Pool({
      connectionString: connStr,
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }
  return globalForDb.__mamXuPgPool;
}

async function writeNormalizedFamilyTx(
  client: PoolClient,
  familyId: string,
  state: AppState,
  updatedBy: string | null,
  updatedAtIso: string
): Promise<string> {
  // 1. Upsert family record
  const famRes = await client.query<{ updated_at: Date | string }>(
    `INSERT INTO families (id, name, pin_code, active_child_id, last_reset_date, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz)
     ON CONFLICT (id) DO UPDATE
       SET name = EXCLUDED.name,
           pin_code = EXCLUDED.pin_code,
           active_child_id = EXCLUDED.active_child_id,
           last_reset_date = EXCLUDED.last_reset_date,
           updated_by = EXCLUDED.updated_by,
           updated_at = EXCLUDED.updated_at
     RETURNING updated_at`,
    [
      familyId,
      state.appName || "Mầm Xu",
      state.parentPin || "1234",
      state.activeChildId || state.children[0]?.id || null,
      state.lastResetDate || getActiveDayKey(),
      updatedBy,
      updatedAtIso,
    ]
  );

  // 2. Upsert family settings (rewardRules)
  const rules: RewardRulesConfig = state.rewardRules || DEFAULT_REWARD_RULES;
  await client.query(
    `INSERT INTO settings (family_id, daily_bonus_coins, streak_rewards, missed_penalty_enabled, missed_penalty_coins, updated_at)
     VALUES ($1, $2, $3::jsonb, $4, $5, $6::timestamptz)
     ON CONFLICT (family_id) DO UPDATE
       SET daily_bonus_coins = EXCLUDED.daily_bonus_coins,
           streak_rewards = EXCLUDED.streak_rewards,
           missed_penalty_enabled = EXCLUDED.missed_penalty_enabled,
           missed_penalty_coins = EXCLUDED.missed_penalty_coins,
           updated_at = EXCLUDED.updated_at`,
    [
      familyId,
      Math.max(0, Math.round(rules.dailyBonusCoins ?? 10)),
      JSON.stringify(rules.streakRewards || DEFAULT_STREAK_REWARDS),
      Boolean(rules.missedPenaltyEnabled),
      Math.max(0, Math.round(rules.missedPenaltyCoins ?? 5)),
      updatedAtIso,
    ]
  );

  // 3. Replace rows STRICTLY scoped to WHERE family_id = $1 inside this ACID transaction
  await client.query(`DELETE FROM children WHERE family_id = $1`, [familyId]);
  for (let i = 0; i < state.children.length; i++) {
    const c = state.children[i];
    await client.query(
      `INSERT INTO children (
         id, family_id, sort_order, name, avatar, mascot_variant, balance_coins, streak_days,
         coin_to_vnd_rate, last_streak_date, prev_streak_date, prev_streak_days,
         is_streak_frozen, last_streak_milestone_rewarded, last_daily_bonus_date,
         last_penalty_date, streak_was_broken_notice, unclaimed_rewards
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18::jsonb)`,
      [
        c.id,
        familyId,
        i,
        c.name,
        c.avatar,
        normalizeMascotVariant(c.mascotVariant),
        c.balanceCoins,
        c.streakDays,
        c.coinToVndRate,
        c.lastStreakDate ?? null,
        c.prevStreakDate ?? null,
        c.prevStreakDays ?? null,
        Boolean(c.isStreakFrozen),
        c.lastStreakMilestoneRewarded ?? 0,
        c.lastDailyBonusDate ?? null,
        c.lastPenaltyDate ?? null,
        Boolean(c.streakWasBrokenNotice),
        JSON.stringify(c.unclaimedRewards || []),
      ]
    );
  }

  await client.query(`DELETE FROM tasks WHERE family_id = $1`, [familyId]);
  for (let i = 0; i < state.tasks.length; i++) {
    const t = state.tasks[i];
    await client.query(
      `INSERT INTO tasks (
         id, family_id, sort_order, group_id, child_id, title, type,
         reward_coins, frequency, status, streak, last_completed_date,
         is_hidden, effective_from_date
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        t.id,
        familyId,
        i,
        t.groupId ?? null,
        t.childId,
        t.title,
        t.type,
        t.rewardCoins,
        t.frequency,
        t.status,
        t.streak,
        t.lastCompletedDate ?? null,
        Boolean(t.isHidden),
        t.effectiveFromDate ?? null,
      ]
    );
  }

  await client.query(`DELETE FROM goals WHERE family_id = $1`, [familyId]);
  for (let i = 0; i < state.goals.length; i++) {
    const g = state.goals[i];
    await client.query(
      `INSERT INTO goals (
         id, family_id, sort_order, child_id, title, target_coins,
         image_url, status, is_primary, purchased_at, created_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        g.id,
        familyId,
        i,
        g.childId,
        g.title,
        g.targetCoins,
        g.imageUrl,
        g.status,
        Boolean(g.isPrimary),
        g.purchasedAt ?? null,
        g.createdAt ?? null,
      ]
    );
  }

  await client.query(`DELETE FROM daily_snapshots WHERE family_id = $1`, [familyId]);
  const snapshots = Object.values(state.dailySnapshots || {});
  for (const snap of snapshots) {
    await client.query(
      `INSERT INTO daily_snapshots (family_id, child_id, date, task_ids, created_at)
       VALUES ($1, $2, $3, $4::jsonb, $5::timestamptz)
       ON CONFLICT (family_id, child_id, date) DO UPDATE
         SET task_ids = EXCLUDED.task_ids`,
      [
        familyId,
        snap.childId,
        snap.date,
        JSON.stringify(snap.taskIds || []),
        snap.createdAt || updatedAtIso,
      ]
    );
  }

  await client.query(`DELETE FROM history WHERE family_id = $1`, [familyId]);
  const limitedHistory = (state.history || []).slice(0, 200);
  for (const h of limitedHistory) {
    await client.query(
      `INSERT INTO history (id, family_id, child_id, title, coins_delta, type, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz)
       ON CONFLICT (family_id, id) DO NOTHING`,
      [
        h.id,
        familyId,
        h.childId,
        h.title,
        h.coinsDelta,
        h.type,
        h.createdAt || updatedAtIso,
      ]
    );
  }

  return famRes.rows[0]
    ? new Date(famRes.rows[0].updated_at).toISOString()
    : updatedAtIso;
}

/**
 * Non-destructive, idempotent schema upgrade & zero-loss backfill from legacy `mam_xu_families`.
 * NEVER drops any existing table or resets existing records.
 */
async function ensurePgSchemaAndMigrate(): Promise<void> {
  if (!globalForDb.__mamXuPgSchemaReady) {
    const pool = getPgPool();
    globalForDb.__mamXuPgSchemaReady = (async () => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        // 1. Create `families` table & default family record
        await client.query(`
          CREATE TABLE IF NOT EXISTS families (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL DEFAULT 'Mầm Xu',
            pin_code TEXT NOT NULL DEFAULT '1234',
            active_child_id TEXT,
            last_reset_date TEXT,
            updated_by TEXT,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `);

        await client.query(
          `INSERT INTO families (id, name, pin_code)
           VALUES ($1, 'Mầm Xu', '1234')
           ON CONFLICT (id) DO NOTHING`,
          [DEFAULT_FAMILY_ID]
        );

        // 2. Create normalized tables if missing
        await client.query(`
          CREATE TABLE IF NOT EXISTS settings (
            family_id TEXT PRIMARY KEY DEFAULT 'family-default',
            daily_bonus_coins INTEGER NOT NULL DEFAULT 10,
            streak_rewards JSONB NOT NULL DEFAULT '[{"days":7,"bonusCoins":10},{"days":14,"bonusCoins":20},{"days":30,"bonusCoins":50}]'::jsonb,
            missed_penalty_enabled BOOLEAN NOT NULL DEFAULT FALSE,
            missed_penalty_coins INTEGER NOT NULL DEFAULT 5,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `);

        await client.query(`
          CREATE TABLE IF NOT EXISTS children (
            id TEXT NOT NULL,
            family_id TEXT NOT NULL DEFAULT 'family-default',
            sort_order INTEGER NOT NULL DEFAULT 0,
            name TEXT NOT NULL,
            avatar TEXT NOT NULL DEFAULT 'gao',
            mascot_variant TEXT NOT NULL DEFAULT 'default',
            balance_coins INTEGER NOT NULL DEFAULT 0,
            streak_days INTEGER NOT NULL DEFAULT 0,
            coin_to_vnd_rate INTEGER NOT NULL DEFAULT 1000,
            last_streak_date TEXT,
            prev_streak_date TEXT,
            prev_streak_days INTEGER,
            is_streak_frozen BOOLEAN NOT NULL DEFAULT FALSE,
            last_streak_milestone_rewarded INTEGER NOT NULL DEFAULT 0,
            last_daily_bonus_date TEXT,
            last_penalty_date TEXT,
            streak_was_broken_notice BOOLEAN NOT NULL DEFAULT FALSE,
            unclaimed_rewards JSONB NOT NULL DEFAULT '[]'::jsonb,
            PRIMARY KEY (family_id, id)
          )
        `);

        await client.query(`
          CREATE TABLE IF NOT EXISTS tasks (
            id TEXT NOT NULL,
            family_id TEXT NOT NULL DEFAULT 'family-default',
            sort_order INTEGER NOT NULL DEFAULT 0,
            group_id TEXT,
            child_id TEXT NOT NULL,
            title TEXT NOT NULL,
            type TEXT NOT NULL DEFAULT 'kiem_them',
            reward_coins INTEGER NOT NULL DEFAULT 0,
            frequency TEXT NOT NULL DEFAULT 'hang_ngay',
            status TEXT NOT NULL DEFAULT 'chua_lam',
            streak INTEGER NOT NULL DEFAULT 0,
            last_completed_date TEXT,
            is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
            effective_from_date TEXT,
            PRIMARY KEY (family_id, id)
          )
        `);

        await client.query(`
          CREATE TABLE IF NOT EXISTS goals (
            id TEXT NOT NULL,
            family_id TEXT NOT NULL DEFAULT 'family-default',
            sort_order INTEGER NOT NULL DEFAULT 0,
            child_id TEXT NOT NULL,
            title TEXT NOT NULL,
            target_coins INTEGER NOT NULL DEFAULT 0,
            image_url TEXT NOT NULL DEFAULT '/images/lego-city.svg',
            status TEXT NOT NULL DEFAULT 'active',
            is_primary BOOLEAN NOT NULL DEFAULT FALSE,
            purchased_at TEXT,
            created_at TEXT,
            PRIMARY KEY (family_id, id)
          )
        `);

        await client.query(`
          CREATE TABLE IF NOT EXISTS daily_snapshots (
            family_id TEXT NOT NULL DEFAULT 'family-default',
            child_id TEXT NOT NULL,
            date TEXT NOT NULL,
            task_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (family_id, child_id, date)
          )
        `);

        await client.query(`
          CREATE TABLE IF NOT EXISTS history (
            id TEXT NOT NULL,
            family_id TEXT NOT NULL DEFAULT 'family-default',
            child_id TEXT NOT NULL,
            title TEXT NOT NULL,
            coins_delta INTEGER NOT NULL DEFAULT 0,
            type TEXT NOT NULL DEFAULT 'dieu_chinh',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (family_id, id)
          )
        `);

        // 3. Safe migration for pre-existing tables: add family_id -> backfill -> NOT NULL -> FK
        const managedTables = [
          "settings",
          "children",
          "tasks",
          "goals",
          "daily_snapshots",
          "history",
        ] as const;

        for (const table of managedTables) {
          await client.query(
            `ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS family_id TEXT DEFAULT 'family-default'`
          );
          await client.query(
            `UPDATE ${table} SET family_id = 'family-default' WHERE family_id IS NULL`
          );
          await client.query(
            `ALTER TABLE ${table} ALTER COLUMN family_id SET NOT NULL`
          );
          await client.query(`
            DO $$
            BEGIN
              IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_${table}_family_id') THEN
                ALTER TABLE ${table}
                  ADD CONSTRAINT fk_${table}_family_id
                  FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE;
              END IF;
            END $$;
          `);
        }

        // 3b. Safe migration: add mascot_variant column to children (preserves all existing rows)
        await client.query(
          `ALTER TABLE children ADD COLUMN IF NOT EXISTS mascot_variant TEXT DEFAULT 'default'`
        );
        await client.query(
          `UPDATE children SET mascot_variant = 'default' WHERE mascot_variant IS NULL OR BTRIM(mascot_variant) = ''`
        );
        await client.query(
          `ALTER TABLE children ALTER COLUMN mascot_variant SET NOT NULL`
        );

        // 4. Performance indexes
        await client.query(
          `CREATE INDEX IF NOT EXISTS idx_children_family_id ON children (family_id, sort_order)`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS idx_tasks_family_child ON tasks (family_id, child_id, sort_order)`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS idx_goals_family_child ON goals (family_id, child_id, sort_order)`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS idx_daily_snapshots_family_date ON daily_snapshots (family_id, date)`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS idx_history_family_created ON history (family_id, created_at DESC)`
        );

        // 5. Lossless automatic backfill from legacy `mam_xu_families` JSONB table (NEVER drops it)
        const legacyCheck = await client.query<{ exists: boolean }>(
          `SELECT to_regclass('public.mam_xu_families') IS NOT NULL AS exists`
        );
        if (legacyCheck.rows[0]?.exists) {
          const legacyRows = await client.query<{
            code: string;
            state: unknown;
            updated_by: string | null;
            updated_at: Date | string;
          }>(
            `SELECT code, state, updated_by, updated_at FROM mam_xu_families ORDER BY updated_at DESC`
          );

          for (const legacy of legacyRows.rows) {
            const targetFamilyId = resolveCanonicalFamilyId(legacy.code);
            const countRes = await client.query<{ cnt: number }>(
              `SELECT COUNT(*)::int AS cnt FROM children WHERE family_id = $1`,
              [targetFamilyId]
            );
            // Only backfill if this family has NOT yet been populated in normalized tables
            if ((countRes.rows[0]?.cnt ?? 0) === 0) {
              const normalized = normalizeAppState(legacy.state);
              if (normalized && normalized.children.length > 0) {
                const updatedAtIso = legacy.updated_at
                  ? new Date(legacy.updated_at).toISOString()
                  : new Date().toISOString();
                await writeNormalizedFamilyTx(
                  client,
                  targetFamilyId,
                  normalized,
                  legacy.updated_by || "legacy-migration",
                  updatedAtIso
                );
              }
            }
          }
        }

        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        globalForDb.__mamXuPgSchemaReady = undefined;
        throw err;
      } finally {
        client.release();
      }
    })();
  }
  await globalForDb.__mamXuPgSchemaReady;
}

async function readNormalizedFamily(
  pool: Pool,
  familyId: string
): Promise<StoredFamilyRow | null> {
  const famRes = await pool.query<{
    id: string;
    name: string;
    pin_code: string;
    active_child_id: string | null;
    last_reset_date: string | null;
    updated_by: string | null;
    updated_at: Date | string;
  }>(
    `SELECT id, name, pin_code, active_child_id, last_reset_date, updated_by, updated_at
     FROM families
     WHERE id = $1`,
    [familyId]
  );

  if (famRes.rowCount === 0) return null;
  const fam = famRes.rows[0];

  const [settingsRes, childrenRes, tasksRes, goalsRes, snapshotsRes, historyRes] =
    await Promise.all([
      pool.query<{
        daily_bonus_coins: number;
        streak_rewards: unknown;
        missed_penalty_enabled: boolean;
        missed_penalty_coins: number;
      }>(
        `SELECT daily_bonus_coins, streak_rewards, missed_penalty_enabled, missed_penalty_coins
         FROM settings WHERE family_id = $1`,
        [familyId]
      ),
      pool.query<{
        id: string;
        name: string;
        avatar: string;
        mascot_variant: string | null;
        balance_coins: number;
        streak_days: number;
        coin_to_vnd_rate: number;
        last_streak_date: string | null;
        prev_streak_date: string | null;
        prev_streak_days: number | null;
        is_streak_frozen: boolean;
        last_streak_milestone_rewarded: number;
        last_daily_bonus_date: string | null;
        last_penalty_date: string | null;
        streak_was_broken_notice: boolean;
        unclaimed_rewards: unknown;
      }>(
        `SELECT id, name, avatar, mascot_variant, balance_coins, streak_days, coin_to_vnd_rate,
                last_streak_date, prev_streak_date, prev_streak_days,
                is_streak_frozen, last_streak_milestone_rewarded, last_daily_bonus_date,
                last_penalty_date, streak_was_broken_notice, unclaimed_rewards
         FROM children
         WHERE family_id = $1
         ORDER BY sort_order ASC, id ASC`,
        [familyId]
      ),
      pool.query<{
        id: string;
        group_id: string | null;
        child_id: string;
        title: string;
        type: string;
        reward_coins: number;
        frequency: string;
        status: string;
        streak: number;
        last_completed_date: string | null;
        is_hidden: boolean;
        effective_from_date: string | null;
      }>(
        `SELECT id, group_id, child_id, title, type, reward_coins, frequency,
                status, streak, last_completed_date, is_hidden, effective_from_date
         FROM tasks
         WHERE family_id = $1
         ORDER BY sort_order ASC, id ASC`,
        [familyId]
      ),
      pool.query<{
        id: string;
        child_id: string;
        title: string;
        target_coins: number;
        image_url: string;
        status: string;
        is_primary: boolean;
        purchased_at: string | null;
        created_at: string | null;
      }>(
        `SELECT id, child_id, title, target_coins, image_url, status,
                is_primary, purchased_at, created_at
         FROM goals
         WHERE family_id = $1
         ORDER BY sort_order ASC, id ASC`,
        [familyId]
      ),
      pool.query<{
        child_id: string;
        date: string;
        task_ids: unknown;
        created_at: Date | string;
      }>(
        `SELECT child_id, date, task_ids, created_at
         FROM daily_snapshots
         WHERE family_id = $1`,
        [familyId]
      ),
      pool.query<{
        id: string;
        child_id: string;
        title: string;
        coins_delta: number;
        type: string;
        created_at: Date | string;
      }>(
        `SELECT id, child_id, title, coins_delta, type, created_at
         FROM history
         WHERE family_id = $1
         ORDER BY created_at DESC
         LIMIT 200`,
        [familyId]
      ),
    ]);

  // If the default family row exists as a shell with 0 children yet, treat as uninitialized
  if (childrenRes.rowCount === 0) {
    return null;
  }

  const children: ChildProfile[] = childrenRes.rows.map((r) => ({
    id: r.id,
    name: r.name,
    avatar: r.avatar as AvatarId,
    mascotVariant: normalizeMascotVariant(r.mascot_variant) as MascotVariant,
    balanceCoins: r.balance_coins,
    streakDays: r.streak_days,
    coinToVndRate: r.coin_to_vnd_rate,
    lastStreakDate: r.last_streak_date,
    prevStreakDate: r.prev_streak_date,
    prevStreakDays: r.prev_streak_days ?? undefined,
    isStreakFrozen: Boolean(r.is_streak_frozen),
    lastStreakMilestoneRewarded: r.last_streak_milestone_rewarded ?? 0,
    lastDailyBonusDate: r.last_daily_bonus_date,
    lastPenaltyDate: r.last_penalty_date,
    streakWasBrokenNotice: Boolean(r.streak_was_broken_notice),
    unclaimedRewards: Array.isArray(r.unclaimed_rewards)
      ? (r.unclaimed_rewards as UnclaimedReward[])
      : [],
  }));

  const tasks: TaskItem[] = tasksRes.rows.map((r) => ({
    id: r.id,
    groupId: r.group_id ?? undefined,
    childId: r.child_id,
    title: r.title,
    type: r.type as TaskType,
    rewardCoins: r.reward_coins,
    frequency: r.frequency as TaskFrequency,
    status: r.status as TaskStatus,
    streak: r.streak,
    lastCompletedDate: r.last_completed_date ?? undefined,
    isHidden: Boolean(r.is_hidden),
    effectiveFromDate: r.effective_from_date,
  }));

  const goals: GoalItem[] = goalsRes.rows.map((r) => ({
    id: r.id,
    childId: r.child_id,
    title: r.title,
    targetCoins: r.target_coins,
    imageUrl: r.image_url,
    status: r.status as GoalStatus,
    isPrimary: Boolean(r.is_primary),
    purchasedAt: r.purchased_at ?? undefined,
    createdAt: r.created_at ?? undefined,
  }));

  const dailySnapshots: Record<string, DailySnapshotEntry> = {};
  for (const s of snapshotsRes.rows) {
    dailySnapshots[getSnapshotKey(s.child_id, s.date)] = {
      childId: s.child_id,
      date: s.date,
      taskIds: Array.isArray(s.task_ids)
        ? s.task_ids.filter((id): id is string => typeof id === "string")
        : [],
      createdAt: new Date(s.created_at).toISOString(),
    };
  }

  const history: HistoryItem[] = historyRes.rows.map((h) => ({
    id: h.id,
    childId: h.child_id,
    title: h.title,
    coinsDelta: h.coins_delta,
    type: h.type as HistoryType,
    createdAt: new Date(h.created_at).toISOString(),
  }));

  const settingsRow = settingsRes.rows[0];
  const rewardRules: RewardRulesConfig = settingsRow
    ? {
        dailyBonusCoins: settingsRow.daily_bonus_coins,
        streakRewards: Array.isArray(settingsRow.streak_rewards)
          ? (settingsRow.streak_rewards as StreakRewardRule[])
          : DEFAULT_STREAK_REWARDS.map((r) => ({ ...r })),
        missedPenaltyEnabled: Boolean(settingsRow.missed_penalty_enabled),
        missedPenaltyCoins: settingsRow.missed_penalty_coins,
      }
    : {
        ...DEFAULT_REWARD_RULES,
        streakRewards: DEFAULT_STREAK_REWARDS.map((r) => ({ ...r })),
      };

  const assembled: AppState = {
    version: 2,
    appName: fam.name || "Mầm Xu",
    parentPin: fam.pin_code || "1234",
    activeChildId: fam.active_child_id || children[0].id,
    children,
    tasks,
    goals,
    history,
    rewardRules,
    dailySnapshots,
    lastResetDate: fam.last_reset_date || getActiveDayKey(),
  };

  const normalized = normalizeAppState(assembled);
  if (!normalized) return null;

  return {
    familyId: fam.id,
    code: fam.id,
    state: normalized,
    updated_by: fam.updated_by,
    updated_at: new Date(fam.updated_at).toISOString(),
  };
}

// ---------- Unified Multi-Family Operations ----------

export async function dbGetFamily(
  rawFamilyId?: string | null,
  since?: string | null
): Promise<{ found: boolean; unchanged?: boolean; row?: StoredFamilyRow }> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  const familyId = resolveCanonicalFamilyId(rawFamilyId);

  if (info.provider === "vercel_kv") {
    if (since) {
      const metaStr = await redisCommand<string | null>(["GET", redisMetaKey(familyId)]);
      if (metaStr) {
        try {
          const meta = JSON.parse(metaStr) as { updated_at?: string };
          if (meta.updated_at && meta.updated_at <= since) {
            return { found: true, unchanged: true };
          }
        } catch {
          // Fall through
        }
      }
    }

    const rowStr =
      (await redisCommand<string | null>(["GET", redisRowKey(familyId)])) ||
      (familyId === DEFAULT_FAMILY_ID
        ? await redisCommand<string | null>(["GET", redisRowKey("BAPGAO")])
        : null);
    if (!rowStr) return { found: false };
    const parsed = parseStoredRow(rowStr, familyId);
    if (!parsed) return { found: false };
    if (since && parsed.updated_at <= since) {
      return { found: true, unchanged: true };
    }
    return { found: true, unchanged: false, row: parsed };
  }

  // Neon / Vercel Postgres
  await ensurePgSchemaAndMigrate();
  const pool = getPgPool();

  if (since) {
    const metaRes = await pool.query<{ updated_at: Date | string; child_cnt: number }>(
      `SELECT f.updated_at,
              (SELECT COUNT(*)::int FROM children c WHERE c.family_id = f.id) AS child_cnt
       FROM families f
       WHERE f.id = $1`,
      [familyId]
    );
    if (metaRes.rowCount === 0 || (metaRes.rows[0]?.child_cnt ?? 0) === 0) {
      return { found: false };
    }
    const serverIso = new Date(metaRes.rows[0].updated_at).toISOString();
    if (serverIso <= since) {
      return { found: true, unchanged: true };
    }
  }

  const row = await readNormalizedFamily(pool, familyId);
  if (!row) return { found: false };
  return { found: true, unchanged: false, row };
}

export async function dbCreateFamily(
  rawFamilyId: string | null | undefined,
  state: AppState,
  updatedBy: string
): Promise<{ created: boolean; alreadyExists?: boolean; row?: StoredFamilyRow }> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  const familyId = resolveCanonicalFamilyId(rawFamilyId);
  const nowIso = new Date().toISOString();

  if (info.provider === "vercel_kv") {
    const row: StoredFamilyRow = {
      familyId,
      code: familyId,
      state,
      updated_by: updatedBy,
      updated_at: nowIso,
    };
    const setResult = await redisCommand<string | null>([
      "SET",
      redisRowKey(familyId),
      JSON.stringify(row),
      "NX",
    ]);
    if (setResult !== "OK") {
      return { created: false, alreadyExists: true };
    }
    await redisCommand([
      "SET",
      redisMetaKey(familyId),
      JSON.stringify({ updated_at: nowIso, updated_by: updatedBy }),
    ]);
    return { created: true, row };
  }

  // Neon / Vercel Postgres
  await ensurePgSchemaAndMigrate();
  const pool = getPgPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existsCheck = await client.query<{ child_cnt: number }>(
      `SELECT (SELECT COUNT(*)::int FROM children WHERE family_id = $1) AS child_cnt`,
      [familyId]
    );
    const hasData = (existsCheck.rows[0]?.child_cnt ?? 0) > 0;
    if (hasData) {
      await client.query("ROLLBACK");
      return { created: false, alreadyExists: true };
    }

    const updatedAt = await writeNormalizedFamilyTx(
      client,
      familyId,
      state,
      updatedBy,
      nowIso
    );
    await client.query("COMMIT");

    return {
      created: true,
      row: {
        familyId,
        code: familyId,
        state,
        updated_by: updatedBy,
        updated_at: updatedAt,
      },
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function dbUpsertFamily(
  rawFamilyId: string | null | undefined,
  state: AppState,
  updatedBy: string
): Promise<StoredFamilyRow> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  const familyId = resolveCanonicalFamilyId(rawFamilyId);
  const nowIso = new Date().toISOString();

  if (info.provider === "vercel_kv") {
    const row: StoredFamilyRow = {
      familyId,
      code: familyId,
      state,
      updated_by: updatedBy,
      updated_at: nowIso,
    };
    await Promise.all([
      redisCommand(["SET", redisRowKey(familyId), JSON.stringify(row)]),
      redisCommand([
        "SET",
        redisMetaKey(familyId),
        JSON.stringify({ updated_at: nowIso, updated_by: updatedBy }),
      ]),
    ]);
    return row;
  }

  // Neon / Vercel Postgres
  await ensurePgSchemaAndMigrate();
  const pool = getPgPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updatedAt = await writeNormalizedFamilyTx(
      client,
      familyId,
      state,
      updatedBy,
      nowIso
    );
    await client.query("COMMIT");

    return {
      familyId,
      code: familyId,
      state,
      updated_by: updatedBy,
      updated_at: updatedAt,
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function dbDeleteFamily(
  rawFamilyId?: string | null
): Promise<{ deleted: boolean; familyId: string }> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  const familyId = resolveCanonicalFamilyId(rawFamilyId);

  if (info.provider === "vercel_kv") {
    const removed = await redisCommand<number>([
      "DEL",
      redisRowKey(familyId),
      redisMetaKey(familyId),
    ]);
    return { deleted: removed > 0, familyId };
  }

  await ensurePgSchemaAndMigrate();
  const pool = getPgPool();
  const res = await pool.query(`DELETE FROM families WHERE id = $1`, [familyId]);
  return { deleted: (res.rowCount ?? 0) > 0, familyId };
}

export async function dbGetFamilyMeta(
  rawFamilyId?: string | null
): Promise<FamilyMetadata | null> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  const familyId = resolveCanonicalFamilyId(rawFamilyId);

  if (info.provider === "vercel_kv") {
    const res = await dbGetFamily(familyId);
    if (!res.found || !res.row) return null;
    return {
      id: familyId,
      name: res.row.state.appName,
      created_at: res.row.updated_at,
      updated_at: res.row.updated_at,
      childrenCount: res.row.state.children.length,
      tasksCount: res.row.state.tasks.length,
      goalsCount: res.row.state.goals.length,
    };
  }

  await ensurePgSchemaAndMigrate();
  const pool = getPgPool();
  const res = await pool.query<{
    id: string;
    name: string;
    created_at: Date | string;
    updated_at: Date | string;
    children_count: number;
    tasks_count: number;
    goals_count: number;
  }>(
    `SELECT f.id, f.name, f.created_at, f.updated_at,
            (SELECT COUNT(*)::int FROM children c WHERE c.family_id = f.id) AS children_count,
            (SELECT COUNT(*)::int FROM tasks t WHERE t.family_id = f.id) AS tasks_count,
            (SELECT COUNT(*)::int FROM goals g WHERE g.family_id = f.id) AS goals_count
     FROM families f
     WHERE f.id = $1`,
    [familyId]
  );

  if (res.rowCount === 0) return null;
  const row = res.rows[0];
  return {
    id: row.id,
    name: row.name,
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
    childrenCount: row.children_count,
    tasksCount: row.tasks_count,
    goalsCount: row.goals_count,
  };
}

export async function dbUpdateFamilyMeta(
  rawFamilyId: string | null | undefined,
  updates: { name?: string; pinCode?: string }
): Promise<{ updated: boolean; familyId: string; updatedAt?: string }> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  const familyId = resolveCanonicalFamilyId(rawFamilyId);
  const nowIso = new Date().toISOString();

  if (info.provider === "vercel_kv") {
    const existing = await dbGetFamily(familyId);
    if (!existing.found || !existing.row) {
      return { updated: false, familyId };
    }
    const nextState: AppState = {
      ...existing.row.state,
      appName: updates.name?.trim() || existing.row.state.appName,
      parentPin:
        updates.pinCode && /^\d{4}$/.test(updates.pinCode)
          ? updates.pinCode
          : existing.row.state.parentPin,
    };
    const saved = await dbUpsertFamily(familyId, nextState, "api-meta");
    return { updated: true, familyId, updatedAt: saved.updated_at };
  }

  await ensurePgSchemaAndMigrate();
  const pool = getPgPool();
  const res = await pool.query<{ updated_at: Date | string }>(
    `UPDATE families
     SET name = COALESCE($2, name),
         pin_code = COALESCE($3, pin_code),
         updated_at = $4::timestamptz
     WHERE id = $1
     RETURNING updated_at`,
    [
      familyId,
      updates.name?.trim() || null,
      updates.pinCode && /^\d{4}$/.test(updates.pinCode) ? updates.pinCode : null,
      nowIso,
    ]
  );
  if (res.rowCount === 0) return { updated: false, familyId };
  return {
    updated: true,
    familyId,
    updatedAt: new Date(res.rows[0].updated_at).toISOString(),
  };
}
