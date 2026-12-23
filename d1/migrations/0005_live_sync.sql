-- Real-time change-version tracking for lightweight D1/Workers live sync

CREATE TABLE IF NOT EXISTS sync_versions (
  scope TEXT PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO sync_versions (scope, version, updated_at) VALUES
  ('catalog', 1, datetime('now')),
  ('stock', 1, datetime('now')),
  ('settings', 1, datetime('now')),
  ('admin_ops', 1, datetime('now'));
