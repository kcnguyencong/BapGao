import { Pool } from "pg";
import { normalizeAppState } from "./storage";
import { AppState } from "./types";

export type DbProviderType = "vercel_kv" | "vercel_postgres" | null;

export interface StoredFamilyRow {
  code: string;
  state: AppState;
  updated_by: string | null;
  updated_at: string;
}

export interface DbProviderInfo {
  configured: boolean;
  provider: DbProviderType;
  label: string;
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
  if (getRedisConfig()) {
    return {
      configured: true,
      provider: "vercel_kv",
      label: "Vercel KV / Upstash Redis",
    };
  }
  if (getPostgresUrl()) {
    return {
      configured: true,
      provider: "vercel_postgres",
      label: "Vercel Postgres / Neon",
    };
  }
  return {
    configured: false,
    provider: null,
    label: "Chưa kết nối",
  };
}

// ---------- Upstash Redis / Vercel KV (Zero-dependency HTTP REST) ----------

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

const redisRowKey = (code: string) => `mam_xu:v1:row:${code}`;
const redisMetaKey = (code: string) => `mam_xu:v1:meta:${code}`;

function parseStoredRow(raw: unknown, fallbackCode: string): StoredFamilyRow | null {
  if (!raw) return null;
  const obj = typeof raw === "string" ? (JSON.parse(raw) as Record<string, unknown>) : (raw as Record<string, unknown>);
  if (!obj || typeof obj !== "object") return null;
  const normalized = normalizeAppState(obj.state);
  if (!normalized) return null;
  return {
    code: typeof obj.code === "string" && obj.code ? obj.code : fallbackCode,
    state: normalized,
    updated_by: typeof obj.updated_by === "string" ? obj.updated_by : null,
    updated_at:
      typeof obj.updated_at === "string" && obj.updated_at
        ? obj.updated_at
        : new Date().toISOString(),
  };
}

// ---------- Vercel Postgres / Neon / Supabase Postgres (`pg` Pool) ----------

const globalForDb = globalThis as typeof globalThis & {
  __mamXuPgPool?: Pool;
  __mamXuPgTableReady?: Promise<void>;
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
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }
  return globalForDb.__mamXuPgPool;
}

async function ensurePgTable(): Promise<void> {
  if (!globalForDb.__mamXuPgTableReady) {
    const pool = getPgPool();
    globalForDb.__mamXuPgTableReady = pool
      .query(
        `CREATE TABLE IF NOT EXISTS mam_xu_families (
          code TEXT PRIMARY KEY,
          state JSONB NOT NULL,
          updated_by TEXT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )
      .then(() => undefined)
      .catch((err) => {
        globalForDb.__mamXuPgTableReady = undefined;
        throw err;
      });
  }
  await globalForDb.__mamXuPgTableReady;
}

// ---------- Unified Operations ----------

export async function dbGetFamily(
  code: string,
  since?: string | null
): Promise<{ found: boolean; unchanged?: boolean; row?: StoredFamilyRow }> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  if (info.provider === "vercel_kv") {
    if (since) {
      const metaStr = await redisCommand<string | null>(["GET", redisMetaKey(code)]);
      if (metaStr) {
        try {
          const meta = JSON.parse(metaStr) as { updated_at?: string };
          if (meta.updated_at && meta.updated_at <= since) {
            return { found: true, unchanged: true };
          }
        } catch {
          // Fall through to full read
        }
      }
    }

    const rowStr = await redisCommand<string | null>(["GET", redisRowKey(code)]);
    if (!rowStr) return { found: false };
    const parsed = parseStoredRow(rowStr, code);
    if (!parsed) return { found: false };
    if (since && parsed.updated_at <= since) {
      return { found: true, unchanged: true };
    }
    return { found: true, unchanged: false, row: parsed };
  }

  // Postgres
  await ensurePgTable();
  const pool = getPgPool();

  if (since) {
    const metaRes = await pool.query<{ updated_at: Date | string }>(
      `SELECT updated_at FROM mam_xu_families WHERE code = $1`,
      [code]
    );
    if (metaRes.rowCount === 0) return { found: false };
    const serverIso = new Date(metaRes.rows[0].updated_at).toISOString();
    if (serverIso <= since) {
      return { found: true, unchanged: true };
    }
  }

  const res = await pool.query<{
    code: string;
    state: unknown;
    updated_by: string | null;
    updated_at: Date | string;
  }>(
    `SELECT code, state, updated_by, updated_at FROM mam_xu_families WHERE code = $1`,
    [code]
  );

  if (res.rowCount === 0) return { found: false };
  const record = res.rows[0];
  const parsed = parseStoredRow(
    {
      code: record.code,
      state: record.state,
      updated_by: record.updated_by,
      updated_at: new Date(record.updated_at).toISOString(),
    },
    code
  );
  if (!parsed) return { found: false };
  return { found: true, unchanged: false, row: parsed };
}

export async function dbCreateFamily(
  code: string,
  state: AppState,
  updatedBy: string
): Promise<{ created: boolean; alreadyExists?: boolean; row?: StoredFamilyRow }> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  const nowIso = new Date().toISOString();
  const row: StoredFamilyRow = {
    code,
    state,
    updated_by: updatedBy,
    updated_at: nowIso,
  };

  if (info.provider === "vercel_kv") {
    const setResult = await redisCommand<string | null>([
      "SET",
      redisRowKey(code),
      JSON.stringify(row),
      "NX",
    ]);
    if (setResult !== "OK") {
      return { created: false, alreadyExists: true };
    }
    await redisCommand([
      "SET",
      redisMetaKey(code),
      JSON.stringify({ updated_at: nowIso, updated_by: updatedBy }),
    ]);
    return { created: true, row };
  }

  // Postgres
  await ensurePgTable();
  const pool = getPgPool();
  const res = await pool.query<{ updated_at: Date | string }>(
    `INSERT INTO mam_xu_families (code, state, updated_by, updated_at)
     VALUES ($1, $2::jsonb, $3, $4::timestamptz)
     ON CONFLICT (code) DO NOTHING
     RETURNING updated_at`,
    [code, JSON.stringify(state), updatedBy, nowIso]
  );

  if (res.rowCount === 0) {
    return { created: false, alreadyExists: true };
  }

  return {
    created: true,
    row: {
      ...row,
      updated_at: new Date(res.rows[0].updated_at).toISOString(),
    },
  };
}

export async function dbUpsertFamily(
  code: string,
  state: AppState,
  updatedBy: string
): Promise<StoredFamilyRow> {
  const info = getDbProviderInfo();
  if (!info.configured) {
    throw new Error("DB_NOT_CONFIGURED");
  }

  const nowIso = new Date().toISOString();
  const row: StoredFamilyRow = {
    code,
    state,
    updated_by: updatedBy,
    updated_at: nowIso,
  };

  if (info.provider === "vercel_kv") {
    await Promise.all([
      redisCommand(["SET", redisRowKey(code), JSON.stringify(row)]),
      redisCommand([
        "SET",
        redisMetaKey(code),
        JSON.stringify({ updated_at: nowIso, updated_by: updatedBy }),
      ]),
    ]);
    return row;
  }

  // Postgres
  await ensurePgTable();
  const pool = getPgPool();
  const res = await pool.query<{ updated_at: Date | string }>(
    `INSERT INTO mam_xu_families (code, state, updated_by, updated_at)
     VALUES ($1, $2::jsonb, $3, $4::timestamptz)
     ON CONFLICT (code) DO UPDATE
       SET state = EXCLUDED.state,
           updated_by = EXCLUDED.updated_by,
           updated_at = EXCLUDED.updated_at
     RETURNING updated_at`,
    [code, JSON.stringify(state), updatedBy, nowIso]
  );

  return {
    ...row,
    updated_at: res.rows[0]
      ? new Date(res.rows[0].updated_at).toISOString()
      : nowIso,
  };
}
