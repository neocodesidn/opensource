// Hanya digunakan oleh npm run dev. Vercel memakai api/catalog.js.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { catalog } from './catalog.js'
const db = new DatabaseSync('lokal.sqlite')
db.exec(readFileSync('schema.sql', 'utf8'))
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
    const admin = process.env.LOCAL_ROLE !== 'creator'
    const response = await catalog(request, {
      query: (s, v = []) => db.prepare(s).all(...v),
      origin: base,
      identity: () => ({
        user: { id: admin ? 'local-1' : 'local-2', name: admin ? 'AdminLokal' : 'KreatorLokal', admin },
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
