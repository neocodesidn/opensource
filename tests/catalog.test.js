import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import { parameterized } from '../server/neon.js'
import { migrateLocal } from '../server/migrate-local.js'
import { catalog, list } from '../server/catalog.js'
import { samples } from '../src/samples.js'
import { examples } from '../src/examples.js'

const site = 'https://contoh.example'
const admin = { id: '1', name: 'Dewi', admin: true }
const creator = { id: '2', name: 'Bagas', admin: false }
const other = { id: '3', name: 'Sita', admin: false }
const input = {
  ...samples[1],
  ...examples[samples[1].id],
  author: 'Palsu',
  state: 'public',
  agree: true,
}
const schema = await readFile(new URL('../schema.sql', import.meta.url), 'utf8')
for (const engine of ['PostgreSQL lokal', 'SQLite lokal']) {
  test(engine + ' • alur katalog', async (t) => {
    let query, db
    if (engine === 'PostgreSQL lokal') {
      db = new PGlite()
      await db.exec(schema)
      query = parameterized({ query: async (s, v) => (await db.query(s, v)).rows })
    } else {
      db = new DatabaseSync(':memory:')
      db.exec(schema)
      query = (s, v = []) => db.prepare(s).all(...v)
    }
    t.after(async () => await db.close())
    function req(mode, user = null, body = null, value = '', headers = {}, instant = false) {
      const url = site + '/api/catalog?mode=' + mode + '&value=' + encodeURIComponent(value)
      const r = new Request(
        url,
        body === null
          ? {}
          : {
              method: 'POST',
              headers: {
                origin: site,
                'Content-Type': 'application/json',
                'X-KodeKita': '1',
                ...headers,
              },
              body: JSON.stringify(body),
            },
      )
      return catalog(r, { query, identity: () => ({ user }), origin: site, instant })
    }
    const run = async (status, ...args) => {
      const r = await req(...args)
      const data = await r.json()
      assert.equal(r.status, status, JSON.stringify(data).slice(0, 280))
      return data
    }
    await t.test('Migrasi skema lama mempertahankan isi dan mendukung penarikan publikasi', async () => {
      const old = schema.split('CREATE TABLE IF NOT EXISTS audit_log')[0].replace(",'hidden'", '')
      await db.exec('DROP TABLE entries;' + old)
      const seed = [
        '22222222-2222-4222-a222-222222222222',
        '77',
        'public',
        '2026-01-01T00:00:00.000Z',
        JSON.stringify({ title: 'Skrip sebelum migrasi', author: 'PenggunaLama', category: 'Website' }),
        JSON.stringify({ files: input.files }),
      ]
      await query('INSERT INTO entries (id,owner,state,stamp,summary,body) VALUES (?,?,?,?,?,?)', seed)
      if (engine === 'PostgreSQL lokal') {
        await db.exec(schema)
        await db.exec(await readFile(new URL('../upgrade-v1.sql', import.meta.url), 'utf8'))
      } else migrateLocal(db, schema)
      const row = await run(200, 'detail', null, null, seed[0])
      assert.equal(row.title, 'Skrip sebelum migrasi')
      assert.deepEqual(row.files, input.files)
      const hidden = await run(200, 'moderate', admin, { ...row, state: 'hidden' })
      assert.equal(hidden.state, 'hidden')
      await run(200, 'delete', admin, hidden)
    })
    let draft, approved
    await t.test('Anonim tidak bisa mengirim, asal berbeda dan lisensi tak valid ditolak', async () => {
      await run(401, 'submit', null, input)
      await run(403, 'submit', creator, input, '', { origin: 'https://luar.example' })
      await run(403, 'submit', creator, input, '', { 'X-KodeKita': '0' })
      await run(400, 'submit', creator, { ...input, license: 'Bebas' })
      await run(400, 'submit', creator, { ...input, agree: false })
      await run(400, 'submit', creator, { ...input, help: '' })
    })
    await t.test('Data penulis dan status hanya ditentukan server', async () => {
      draft = await run(201, 'submit', creator, input)
      assert.equal(draft.state, 'pending')
      assert.equal(draft.author, creator.name)
      assert.ok(!draft.demo)
      assert.notEqual(draft.id, input.id)
      assert.equal((await run(200, 'list')).items.length, 0)
      await run(404, 'detail', null, null, draft.id)
      assert.equal((await run(200, 'mine', creator)).items[0].id, draft.id)
      assert.equal((await run(200, 'mine', other)).items.length, 0)
    })
    await t.test('Kepemilikan dan akses antrean diperiksa untuk setiap tindakan', async () => {
      await run(403, 'review', creator)
      await run(404, 'inspect', other, null, draft.id)
      await run(409, 'delete', other, draft)
      await run(403, 'moderate', creator, { ...draft, state: 'public' })
      assert.equal((await run(200, 'review', admin)).items[0].id, draft.id)
      const entry = await run(200, 'inspect', admin, null, draft.id)
      assert.equal(entry.files[0].text, input.files[0].text)
    })
    await t.test(
      'Persetujuan menerbitkan tepat satu kali, daftar publik hanya memuat metadata',
      async () => {
        approved = await run(200, 'moderate', admin, { ...draft, state: 'public' })
        await run(409, 'moderate', admin, { ...draft, state: 'public' })
        const summary = (await run(200, 'list')).items[0]
        assert.equal(summary.id, draft.id)
        for (const k of ['owner', 'files', 'state', 'usage', 'body']) assert.ok(!(k in summary))
        const visible = await run(200, 'detail', null, null, draft.id)
        assert.deepEqual(visible.files, input.files)
        assert.equal(visible.usage, input.usage)
      },
    )
    await t.test('Cache publik terpisah dari data sesi dan moderasi', async () => {
      for (const m of ['me', 'mine', 'review']) {
        const r = await req(m, admin)
        assert.match(r.headers.get('cache-control'), /no-store/)
        assert.equal(r.headers.get('vercel-cdn-cache-control'), null)
      }
      const r = await req('list')
      assert.match(r.headers.get('vercel-cdn-cache-control'), /s-maxage=30/)
      assert.match(r.headers.get('vercel-cdn-cache-control'), /stale-while-revalidate=60/)
      assert.equal(r.headers.get('set-cookie'), null)
    })
    await t.test('Penolakan tidak membuat kode publik dan penulis bisa menghapus miliknya', async () => {
      const next = await run(201, 'submit', other, input)
      await run(200, 'moderate', admin, { ...next, state: 'rejected', note: 'Panduan kurang lengkap.' })
      await run(404, 'detail', null, null, next.id)
      await run(409, 'delete', other, approved)
      await run(200, 'delete', creator, approved)
      await run(404, 'detail', null, null, approved.id)
    })
    await t.test('Pagination tanpa duplikat dan kutipan pada judul aman sebagai parameter', async () => {
      const title = "Toko Raka's • contoh ?"
      for (let i = 0; i < 4; i++) await run(201, 'submit', admin, { ...input, title })
      const a = await list(query, '', 2),
        b = await list(query, a.next, 2)
      assert.equal(b.next, '')
      const rows = a.items.concat(b.items)
      assert.equal(new Set(rows.map((r) => r.id)).size, 4)
      assert.equal(rows[0].title, title)
      await run(400, 'list', null, null, 'cursor-keliru')
    })
    await t.test('Parameter lama tidak melewati moderasi atau pemeriksaan pemilik', async () => {
      const r = await run(201, 'submit', creator, input, '', {}, true)
      assert.equal(r.state, 'pending')
      await run(409, 'delete', other, r)
      await run(200, 'delete', creator, r)
    })
    const owner = { id: '10', name: 'Neo', owner: true, admin: true }
    const me = async (u) => (await run(200, 'me', u)).user
    const panel = () => run(200, 'panel', owner)
    const siteCfg = async () => (await panel()).site
    await t.test('Panel bersifat privat, hanya Owner yang bisa mengubah peran', async () => {
      await run(401, 'panel')
      await run(403, 'panel', other)
      await run(403, 'admin-list', creator)
      const p = await panel()
      assert.equal(p.user.role, 'owner')
      assert.match((await req('panel', owner)).headers.get('cache-control'), /private, no-store/)
      const a = await me(other)
      const change = { id: a.id, stamp: a.stamp, op: 'role', role: 'admin' }
      await run(403, 'member', admin, change)
      await run(403, 'member', other, change)
      await run(403, 'member', owner, { ...change, id: owner.id })
      const promoted = await run(200, 'member', owner, change)
      assert.equal((await run(200, 'panel', other)).user.role, 'admin')
      await run(403, 'member', other, {
        id: admin.id,
        op: 'status',
        status: 'blocked',
        note: 'Hal ini harus ditolak.',
      })
      await run(409, 'member', owner, change)
      await run(200, 'member', owner, { ...change, role: 'creator', stamp: promoted.stamp })
      await run(403, 'panel', other)
      const adminRow = await me(admin)
      const revoked = await run(200, 'member', owner, { ...adminRow, op: 'role', role: 'creator' })
      await run(403, 'panel', admin)
      await run(200, 'member', owner, { ...revoked, op: 'role', role: 'admin' })
      await run(200, 'panel', admin)
    })
    await t.test('Verifikasi, penangguhan, blokir dan pemulihan membatasi akses ke data', async () => {
      const d = await run(201, 'submit', creator, input)
      const pub = await run(200, 'moderate', admin, { ...d, state: 'public' })
      let c = await me(creator)
      c = await run(200, 'member', admin, { ...c, op: 'verify', verified: true })
      const detail = () => run(200, 'detail', null, null, d.id)
      assert.ok((await detail()).verified)
      await run(400, 'member', admin, { ...c, op: 'status', status: 'suspended' })
      c = await run(200, 'member', admin, {
        ...c,
        op: 'status',
        status: 'suspended',
        note: 'Sedang diperiksa',
      })
      await run(403, 'submit', creator, input)
      await run(403, 'delete', creator, pub)
      await detail()
      c = await run(200, 'member', admin, {
        ...c,
        op: 'status',
        status: 'blocked',
        note: 'Pelanggaran berulang',
      })
      await run(404, 'detail', null, null, d.id)
      assert.ok(!(await run(200, 'list')).items.some((x) => x.id === d.id))
      await run(200, 'member', admin, { ...c, op: 'status', status: 'active' })
      await detail()
      await run(200, 'delete', creator, pub)
    })
    await t.test('Tinjau, tolak dengan alasan, sunting, tarik dan terbitkan ulang', async () => {
      let d = await run(201, 'submit', creator, input)
      await run(400, 'moderate', admin, { ...d, state: 'rejected' })
      d = await run(200, 'moderate', admin, {
        ...d,
        state: 'rejected',
        note: 'Lengkapi contoh penggunaan.',
      })
      assert.equal((await run(200, 'mine', creator)).items.find((x) => x.id === d.id).note, d.note)
      d = await run(200, 'moderate', admin, { ...d, state: 'pending' })
      d = await run(200, 'moderate', admin, { ...d, state: 'public' })
      await run(409, 'edit', other, { ...input, ...d })
      d = await run(200, 'edit', admin, { ...input, ...d, title: 'Contoh hasil suntingan' })
      assert.equal(d.author, creator.name)
      assert.equal(d.state, 'public')
      d = await run(200, 'moderate', admin, { ...d, state: 'hidden', note: 'Tinjau lisensi.' })
      await run(404, 'detail', null, null, d.id)
      d = await run(200, 'moderate', admin, { ...d, state: 'public' })
      const pub = await run(200, 'detail', null, null, d.id)
      assert.ok(!pub.note && !pub.account && !pub.state)
      d = await run(200, 'edit', creator, { ...input, ...d })
      assert.equal(d.state, 'pending')
      await run(404, 'detail', null, null, d.id)
      await run(200, 'delete', admin, d)
    })
    await t.test('Kategori baru, ganti nama, arsip dan perubahan serentak', async () => {
      const add = { name: 'Bot LINE', stamp: (await siteCfg()).stamp }
      await run(403, 'category', creator, add)
      let cfg = await run(200, 'category', admin, add)
      await run(409, 'category', admin, { ...add, name: 'BARU' })
      let c = cfg.categories.at(-1)
      const d = await run(201, 'submit', admin, { ...input, category: c.key })
      cfg = await run(200, 'category', admin, { ...c, name: 'LINE', active: false, stamp: cfg.stamp })
      await run(400, 'submit', creator, { ...input, category: c.key })
      assert.equal(cfg.categories.at(-1).key, c.key)
      assert.equal((await run(200, 'detail', null, null, d.id)).category, c.key)
      await run(200, 'delete', admin, d)
    })
    await t.test('Laporan pengguna buka, cegah duplikat, tutup dan cek log', async () => {
      const id = samples[0].id
      const report = { id, reason: 'Kode contoh tidak bisa dijalankan.' }
      await run(401, 'report', null, report)
      await run(400, 'report', creator, { ...report, reason: 'singkat' })
      await run(201, 'report', creator, report)
      await run(409, 'report', creator, report)
      const row = (await panel()).reports[0]
      const update = { id: row.id, stamp: row.stamp, state: 'resolved', note: 'Sudah diperiksa.' }
      await run(403, 'resolve', creator, update)
      await run(400, 'resolve', admin, { ...update, note: '' })
      await run(200, 'resolve', admin, update)
      await run(409, 'resolve', admin, update)
      const out = await panel()
      assert.equal(out.reports[0].state, 'resolved')
      assert.ok(out.logs.find((x) => x.note === update.note && x.actor === admin.name))
      assert.ok(!JSON.stringify(await run(200, 'list')).includes(report.reason))
    })
    await t.test('Pengunjung unik per hari, unduhan berulang dan contoh tersembunyi', async () => {
      const hit = { kind: 'visit', id: crypto.randomUUID() }
      const id = samples[0].id
      for (let i = 0; i < 2; i++) {
        await run(200, 'event', null, hit)
        await run(200, 'event', null, { kind: 'download', id })
      }
      const p = await panel()
      assert.equal(Number(p.stats.find((x) => x.kind === 'visit').hits), 1)
      assert.equal(Number(p.counts.find((x) => x.target === id).hits), 2)
      let cfg = await run(200, 'sample', admin, { stamp: p.site.stamp, visible: false, id })
      assert.ok((await run(200, 'list')).site.off.includes(id))
      await run(404, 'event', null, { kind: 'download', id })
      await run(200, 'sample', admin, { stamp: cfg.stamp, visible: true, id })
    })
    await t.test('Pengaturan khusus Owner, batas unggah dan mode perawatan', async () => {
      const cfg = await siteCfg()
      await run(403, 'settings', admin, cfg)
      await run(400, 'settings', owner, { ...cfg, limitKB: 1025 })
      await run(400, 'settings', owner, { ...cfg, logo: 'javascript:bad' })
      const limited = await run(200, 'settings', owner, { ...cfg, name: 'Nama Uji', limitKB: 16 })
      await run(400, 'submit', creator, {
        ...input,
        files: [{ path: 'index.js', text: 'a'.repeat(16385) }],
      })
      const m = await run(200, 'settings', owner, { ...limited, maintenance: true })
      const frozen = await run(200, 'list')
      assert.equal(frozen.items.length, 0)
      assert.equal(frozen.site.name, 'Nama Uji')
      await run(503, 'submit', creator, input)
      await run(503, 'detail', null, null, draft.id)
      await run(200, 'panel', admin)
      await run(200, 'settings', owner, { ...cfg, stamp: m.stamp })
      assert.ok((await run(200, 'list')).items.length)
    })
    await t.test('Pembatasan jumlah kontribusi tertunda', async () => {
      for (let i = 0; i < 10; i++) await run(201, 'submit', creator, input)
      await run(429, 'submit', creator, input)
      await run(201, 'submit', other, input)
    })
  })
}
