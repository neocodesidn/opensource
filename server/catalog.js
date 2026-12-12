import { validate } from '../src/model.js'
const timestamp = () => new Date().toISOString()
const privateHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
const response = (obj, status = 200, cached = false) =>
  Response.json(obj, {
    status,
    headers: cached
      ? {
          'Cache-Control': 'public, max-age=0, must-revalidate',
          'Vercel-CDN-Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
          'X-Content-Type-Options': 'nosniff',
        }
      : privateHeaders,
  })
const fail = (error, status = 400) => response({ error }, status)
const pack = (r) => ({
  id: r.id,
  stamp: r.stamp,
  ...JSON.parse(r.summary),
  ...(r.state ? { state: r.state } : {}),
  ...(r.body ? JSON.parse(r.body) : {}),
})
const fields = 'id, stamp, summary'
const uuid = /^[a-f0-9-]{36}$/
export async function list(query, cursor = '', take = 150) {
  const args = []
  let where = "state = 'public'"
  if (cursor) {
    const [stamp, id] = cursor.split('|')
    if (!uuid.test(id) || !Number.isFinite(Date.parse(stamp))) throw Error('Kursor tidak valid.')
    where += ' AND (stamp, id) < (?, ?)'
    args.push(stamp, id)
  }
  const rows = await query(
    'SELECT ' + fields + ' FROM entries WHERE ' + where + ' ORDER BY stamp DESC, id DESC LIMIT ?',
    [...args, take + 1],
  )
  const items = rows.slice(0, take).map(pack)
  const last = items.at(-1)
  return { items, next: rows.length > take ? last.stamp + '|' + last.id : '' }
}
export async function catalog(request, { query, identity, origin, instant = false }) {
  const params = new URL(request.url).searchParams
  const mode = params.get('mode')
  const value = params.get('value') || ''
  const get = request.method === 'GET'
  if (!get && request.method !== 'POST') return fail('Metode tidak didukung.', 405)
  try {
    if (get && mode === 'list') {
      if (value && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z\|[0-9a-f-]{36}$/.test(value))
        return fail('Kursor tidak valid.')
      return response(await list(query, value), 200, true)
    }
    if (get && mode === 'detail') {
      if (!uuid.test(value)) return fail('Skrip tidak ditemukan.', 404)
      const [row] = await query(
        "SELECT id,stamp,summary,body FROM entries WHERE id=? AND state='public'",
        [value],
      )
      return row ? response(pack(row), 200, true) : fail('Skrip ini tidak tersedia di katalog.', 404)
    }
    const { user, login, logout, provider } = await identity()
    if (get && mode === 'me')
      return response({
        user: user ? { name: user.name, admin: user.admin, instant: instant || user.admin } : null,
        login,
        logout,
        provider,
      })
    if (!user) return fail('Masuk sebagai kreator untuk melanjutkan.', 401)
    if (get) {
      if (mode === 'mine' || mode === 'review') {
        if (mode === 'review' && !user.admin) return fail('Hanya admin yang bisa membuka antrean.', 403)
        const own = mode === 'mine'
        const where = own ? 'owner=?' : "state='pending'"
        const rows = await query(
          'SELECT ' +
            fields +
            ',state FROM entries WHERE ' +
            where +
            ' ORDER BY stamp ' +
            (own ? 'DESC' : 'ASC') +
            ' LIMIT 500',
          own ? [user.id] : [],
        )
        return response({ items: rows.map(pack) })
      }
      if (mode === 'inspect' && uuid.test(value)) {
        const [row] = await query(
          'SELECT ' +
            fields +
            ',state,body FROM entries WHERE id=?' +
            (user.admin ? '' : ' AND owner=?'),
          user.admin ? [value] : [value, user.id],
        )
        return row ? response(pack(row)) : fail('Skrip tidak ditemukan.', 404)
      }
      return fail('Permintaan tidak dikenali.', 404)
    }
    if (
      request.headers.get('x-kodekita') !== '1' ||
      !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '') ||
      (origin && request.headers.get('origin') !== origin) ||
      ['cross-site', 'same-site'].includes(request.headers.get('sec-fetch-site'))
    )
      return fail('Asal permintaan tidak sesuai.', 403)
    if (Number(request.headers.get('content-length')) > 1400000)
      return fail('Unggahan terlalu besar.', 413)
    const raw = await request.text()
    if (raw.length > 1400000) return fail('Unggahan terlalu besar.', 413)
    let data
    try {
      data = JSON.parse(raw)
    } catch {
      return fail('Data unggahan tidak valid.')
    }
    if (!data || typeof data !== 'object') return fail('Isi data terlebih dahulu.')
    const stamp = timestamp()
    if (mode === 'submit') {
      if (data.agree !== true) return fail('Konfirmasi hak distribusi dan lisensi.')
      let entry
      try {
        entry = validate(data)
      } catch (e) {
        return fail(e.message)
      }
      const state = instant || user.admin ? 'public' : 'pending'
      const summary = JSON.stringify({ ...entry.info, author: user.name })
      const body = JSON.stringify(entry.content)
      const id = crypto.randomUUID()
      const [row] = await query(
        "INSERT INTO entries (id,owner,state,stamp,summary,body) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM entries WHERE owner=? AND state='pending')<10 AND (SELECT count(*) FROM entries WHERE owner=?)<500 RETURNING id,stamp,summary,state",
        [id, user.id, state, stamp, summary, body, user.id, user.id],
      )
      return row
        ? response(pack(row), 201)
        : fail('Batas 10 kiriman dalam antrean atau 500 skrip per akun tercapai.', 429)
    }
    if (!uuid.test(data.id) || typeof data.stamp !== 'string') return fail('Skrip tidak valid.')
    if (mode === 'delete') {
      const args = [data.id, data.stamp]
      if (!user.admin) args.push(user.id)
      const [row] = await query(
        'DELETE FROM entries WHERE id=? AND stamp=?' +
          (user.admin ? '' : ' AND owner=?') +
          ' RETURNING id',
        args,
      )
      return row
        ? response({ id: row.id, state: 'deleted' })
        : fail('Skrip sudah berubah atau tidak tersedia.', 409)
    }
    if (mode === 'moderate' && user.admin && ['public', 'rejected'].includes(data.state)) {
      const [row] = await query(
        "UPDATE entries SET state=?,stamp=? WHERE id=? AND state='pending' AND stamp=? RETURNING id,stamp,summary,state",
        [data.state, stamp, data.id, data.stamp],
      )
      return row ? response(pack(row)) : fail('Kiriman sudah ditinjau. Muat ulang daftar.', 409)
    }
    return fail('Tindakan tidak diizinkan.', 403)
  } catch (err) {
    console.error('catalog:', mode, err?.code || err?.name)
    return fail('Katalog belum dapat terhubung ke database. Silakan coba lagi.', 503)
  }
}
