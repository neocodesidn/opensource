// Hanya digunakan oleh npm run dev. Vercel memakai api/catalog.js.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { catalog } from './catalog.js'
import { migrateLocal } from './migrate-local.js'
const db = new DatabaseSync('lokal.sqlite')
const schema = readFileSync('schema.sql', 'utf8')
migrateLocal(db, schema)
export const middleware = async (req, res) => {
  try {
    const base = 'http://' + req.headers.host
    const parts = []
    for await (const part of req) parts.push(part)
    const request = new Request(base + req.url, {
      method: req.method,
      headers: req.headers,
      body: parts.length ? Buffer.concat(parts) : undefined,
    })
    const role = process.env.LOCAL_ROLE || 'owner'
    const admin = role !== 'creator'
    const owner = role === 'owner'
    const response = await catalog(request, {
      query: (s, v = []) => db.prepare(s).all(...v),
      origin: base,
      identity: () => ({
        user: {
          id: owner ? 'local-owner' : admin ? 'local-1' : 'local-2',
          name: owner ? 'Neo' : admin ? 'AdminLokal' : 'KreatorLokal',
          admin,
          owner,
        },
        provider: 'Lokal',
      }),
    })
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
  } catch {
    res.writeHead(500)
    res.end('Layanan lokal belum siap.')
  }
}
