-- Safe idempotent migration: add mascot_variant to children table
-- Preserves 100% of existing children records (defaults to 'default')

ALTER TABLE children
  ADD COLUMN IF NOT EXISTS mascot_variant TEXT DEFAULT 'default';

UPDATE children
  SET mascot_variant = 'default'
  WHERE mascot_variant IS NULL OR BTRIM(mascot_variant) = '';

ALTER TABLE children
  ALTER COLUMN mascot_variant SET NOT NULL;
