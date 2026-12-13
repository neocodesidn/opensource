export function migrateLocal(db, schema) {
  const old = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='entries'").get()
  if (old?.sql.includes('CHECK') && !old.sql.includes("'hidden'")) {
    db.exec(
      'BEGIN;ALTER TABLE entries RENAME TO entries_legacy;' +
        schema.split(';')[0] +
        ';INSERT INTO entries SELECT * FROM entries_legacy;DROP TABLE entries_legacy;COMMIT;',
    )
  }
  db.exec(schema)
}
