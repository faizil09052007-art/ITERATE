-- Cardless media storage in Cloudflare D1 (used when R2 is not enabled)

CREATE TABLE IF NOT EXISTS media_assets (
  key TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
