CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('public','pending','rejected')),
  stamp TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS entries_public ON entries(state,stamp,id);
CREATE INDEX IF NOT EXISTS entries_owner ON entries(owner,stamp);
