-- Central 4-picture passcode registry for cross-device login on learnfun
-- Stores one-way SHA-256 hashes of forward (child) and reverse (parent) picture sequences
-- linked to the family's D1 sync_id so a child or parent can sign in from any device.
CREATE TABLE IF NOT EXISTS passcode_registry (
  forward_hash TEXT PRIMARY KEY,
  reverse_hash TEXT NOT NULL UNIQUE,
  sync_id TEXT NOT NULL,
  sync_code TEXT NOT NULL,
  profile_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_passcode_registry_sync_id
  ON passcode_registry (sync_id);

CREATE INDEX IF NOT EXISTS idx_passcode_registry_profile_id
  ON passcode_registry (profile_id);

-- Lightweight rolling-window per-IP rate limiting for failed passcode lookups
CREATE TABLE IF NOT EXISTS passcode_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  fail_count INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL
);
