-- Migration 0003: Additive Delta Trial Sync + COPPA-Safe Deduplicated Error Telemetry
-- Strictly additive: never drops or alters existing family_spaces or passcode_registry data.

CREATE TABLE IF NOT EXISTS trial_events (
  sync_id TEXT NOT NULL,
  trial_id TEXT NOT NULL,
  profile_id TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  trial_json TEXT NOT NULL,
  PRIMARY KEY (sync_id, trial_id)
);

CREATE INDEX IF NOT EXISTS idx_trial_events_sync_ts
  ON trial_events(sync_id, timestamp);

CREATE TABLE IF NOT EXISTS error_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fingerprint TEXT NOT NULL,
  source TEXT NOT NULL,
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  route TEXT NOT NULL,
  app_version TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_error_events_fp
  ON error_events(fingerprint);
