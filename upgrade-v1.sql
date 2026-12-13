-- Jalankan di PostgreSQL lama setelah schema.sql. Tidak diperlukan untuk database baru.
BEGIN;
ALTER TABLE entries DROP CONSTRAINT IF EXISTS entries_state_check;
ALTER TABLE entries ADD CONSTRAINT entries_state_check CHECK (state IN ('public','pending','rejected','hidden'));
COMMIT;
