-- Migration 0004: Grown-up 7-Digit Family Passcodes (200-0000 to 999-9999)
-- Strictly additive: never drops or alters existing family_spaces, passcode_registry, or trial_events rows.

CREATE TABLE IF NOT EXISTS family_passcodes (
  passcode_hash TEXT PRIMARY KEY,
  sync_id TEXT NOT NULL UNIQUE,
  sync_code TEXT NOT NULL,
  family_passcode TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  claimed_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_family_passcodes_sync_id
  ON family_passcodes (sync_id);
