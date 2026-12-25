-- ============================================================================
-- Mầm Xu — Safe Multi-Family Migration for Neon (Postgres)
-- ZERO DATA LOSS: Never drops tables, never resets existing rows.
-- Idempotent: Safe to run multiple times in Neon SQL Editor or on app boot.
-- ============================================================================

BEGIN;

-- 1. Create `families` table and default family record ('family-default')
CREATE TABLE IF NOT EXISTS families (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Mầm Xu',
  pin_code TEXT NOT NULL DEFAULT '1234',
  active_child_id TEXT,
  last_reset_date TEXT,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO families (id, name, pin_code)
VALUES ('family-default', 'Mầm Xu', '1234')
ON CONFLICT (id) DO NOTHING;

-- 2. Create normalized tables if they do not exist yet
CREATE TABLE IF NOT EXISTS settings (
  family_id TEXT PRIMARY KEY DEFAULT 'family-default',
  daily_bonus_coins INTEGER NOT NULL DEFAULT 10,
  streak_rewards JSONB NOT NULL DEFAULT '[{"days":7,"bonusCoins":10},{"days":14,"bonusCoins":20},{"days":30,"bonusCoins":50}]'::jsonb,
  missed_penalty_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  missed_penalty_coins INTEGER NOT NULL DEFAULT 5,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS children (
  id TEXT NOT NULL,
  family_id TEXT NOT NULL DEFAULT 'family-default',
  sort_order INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT 'gao',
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
);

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
);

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
);

CREATE TABLE IF NOT EXISTS daily_snapshots (
  family_id TEXT NOT NULL DEFAULT 'family-default',
  child_id TEXT NOT NULL,
  date TEXT NOT NULL,
  task_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (family_id, child_id, date)
);

CREATE TABLE IF NOT EXISTS history (
  id TEXT NOT NULL,
  family_id TEXT NOT NULL DEFAULT 'family-default',
  child_id TEXT NOT NULL,
  title TEXT NOT NULL,
  coins_delta INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'dieu_chinh',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (family_id, id)
);

-- 3. Safe migration for pre-existing tables: add family_id -> backfill -> NOT NULL -> FK
ALTER TABLE settings ADD COLUMN IF NOT EXISTS family_id TEXT DEFAULT 'family-default';
UPDATE settings SET family_id = 'family-default' WHERE family_id IS NULL;
ALTER TABLE settings ALTER COLUMN family_id SET NOT NULL;

ALTER TABLE children ADD COLUMN IF NOT EXISTS family_id TEXT DEFAULT 'family-default';
UPDATE children SET family_id = 'family-default' WHERE family_id IS NULL;
ALTER TABLE children ALTER COLUMN family_id SET NOT NULL;

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS family_id TEXT DEFAULT 'family-default';
UPDATE tasks SET family_id = 'family-default' WHERE family_id IS NULL;
ALTER TABLE tasks ALTER COLUMN family_id SET NOT NULL;

ALTER TABLE goals ADD COLUMN IF NOT EXISTS family_id TEXT DEFAULT 'family-default';
UPDATE goals SET family_id = 'family-default' WHERE family_id IS NULL;
ALTER TABLE goals ALTER COLUMN family_id SET NOT NULL;

ALTER TABLE daily_snapshots ADD COLUMN IF NOT EXISTS family_id TEXT DEFAULT 'family-default';
UPDATE daily_snapshots SET family_id = 'family-default' WHERE family_id IS NULL;
ALTER TABLE daily_snapshots ALTER COLUMN family_id SET NOT NULL;

ALTER TABLE history ADD COLUMN IF NOT EXISTS family_id TEXT DEFAULT 'family-default';
UPDATE history SET family_id = 'family-default' WHERE family_id IS NULL;
ALTER TABLE history ALTER COLUMN family_id SET NOT NULL;

-- 4. Foreign keys referencing families(id) (idempotent checks)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_settings_family_id') THEN
    ALTER TABLE settings
      ADD CONSTRAINT fk_settings_family_id
      FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_children_family_id') THEN
    ALTER TABLE children
      ADD CONSTRAINT fk_children_family_id
      FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_tasks_family_id') THEN
    ALTER TABLE tasks
      ADD CONSTRAINT fk_tasks_family_id
      FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_goals_family_id') THEN
    ALTER TABLE goals
      ADD CONSTRAINT fk_goals_family_id
      FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_daily_snapshots_family_id') THEN
    ALTER TABLE daily_snapshots
      ADD CONSTRAINT fk_daily_snapshots_family_id
      FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_history_family_id') THEN
    ALTER TABLE history
      ADD CONSTRAINT fk_history_family_id
      FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 5. Indexes for fast family-isolated queries
CREATE INDEX IF NOT EXISTS idx_children_family_id ON children (family_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_tasks_family_child ON tasks (family_id, child_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_goals_family_child ON goals (family_id, child_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_daily_snapshots_family_date ON daily_snapshots (family_id, date);
CREATE INDEX IF NOT EXISTS idx_history_family_created ON history (family_id, created_at DESC);

COMMIT;
