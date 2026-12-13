CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('public','pending','rejected','hidden')),
  stamp TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS entries_public ON entries(state,stamp,id);
CREATE INDEX IF NOT EXISTS entries_owner ON entries(owner,stamp);

CREATE TABLE IF NOT EXISTS audit_log (
	id text PRIMARY KEY NOT NULL,
	actor text NOT NULL,
	account text NOT NULL,
	action text NOT NULL,
	subject text NOT NULL,
	note text NOT NULL,
	stamp text NOT NULL
);

CREATE INDEX IF NOT EXISTS audit_time ON audit_log (stamp);
CREATE TABLE IF NOT EXISTS members (
	id text PRIMARY KEY NOT NULL,
	name text NOT NULL,
	role text NOT NULL,
	status text NOT NULL,
	verified integer NOT NULL,
	stamp text NOT NULL
);

CREATE TABLE IF NOT EXISTS kk_options (
	id text PRIMARY KEY NOT NULL,
	data text NOT NULL,
	stamp text NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
	id text PRIMARY KEY NOT NULL,
	entry text NOT NULL,
	title text NOT NULL,
	reporter text NOT NULL,
	owner text NOT NULL,
	reason text NOT NULL,
	state text NOT NULL,
	note text NOT NULL,
	stamp text NOT NULL
);

CREATE INDEX IF NOT EXISTS report_status ON reports (state,stamp);
CREATE TABLE IF NOT EXISTS traffic (
	id text PRIMARY KEY NOT NULL,
	day text NOT NULL,
	kind text NOT NULL,
	target text NOT NULL,
	hits integer NOT NULL
);

CREATE INDEX IF NOT EXISTS traffic_date ON traffic (day,kind);