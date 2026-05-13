CREATE TABLE drawings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL DEFAULT '',
  share_token TEXT,
  r2_key TEXT NOT NULL,
  data_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_drawings_created_at ON drawings(created_at DESC);
CREATE INDEX idx_drawings_updated_at ON drawings(updated_at DESC);
CREATE UNIQUE INDEX idx_drawings_slug ON drawings(slug) WHERE slug != '';
CREATE UNIQUE INDEX idx_drawings_share_token ON drawings(share_token) WHERE share_token IS NOT NULL;
