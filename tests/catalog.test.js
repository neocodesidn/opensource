import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import { parameterized } from '../server/neon.js'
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
      await run(200, 'moderate', admin, { ...next, state: 'rejected' })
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
    await t.test('Mode pratinjau privat tetap memeriksa pemilik', async () => {
      const r = await run(201, 'submit', creator, input, '', {}, true)
      assert.equal(r.state, 'public')
      await run(409, 'delete', other, r)
      await run(200, 'delete', creator, r)
    })
    await t.test('Pembatasan jumlah kontribusi tertunda', async () => {
      for (let i = 0; i < 10; i++) await run(201, 'submit', creator, input)
      await run(429, 'submit', creator, input)
      await run(201, 'submit', other, input)
    })
  })
}
