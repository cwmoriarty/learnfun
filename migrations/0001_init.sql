-- Initial schema for learnfun Family Space cloud sync (COPPA-clean, zero child PII)
CREATE TABLE IF NOT EXISTS family_spaces (
  sync_id TEXT PRIMARY KEY,
  auth_hash TEXT NOT NULL,
  family_id TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  plan TEXT NOT NULL DEFAULT 'free',
  payload_json TEXT NOT NULL,
  profile_count INTEGER NOT NULL DEFAULT 0,
  trial_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_family_spaces_updated_at
  ON family_spaces (updated_at);
