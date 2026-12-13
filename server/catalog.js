import { validate } from '../src/model.js'
import { dayOf } from '../src/options.js'
import {
  account,
  audit,
  memberChange,
  options,
  need,
  nextStamp,
  recordEvent,
  reject,
  report,
  resolveReport,
  saveOptions,
  string,
  uid,
  uuid,
} from './access.js'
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
function pack(r) {
  return {
    id: r.id,
    stamp: r.stamp,
    ...JSON.parse(r.summary),
    ...(r.state ? { state: r.state } : {}),
    ...(r.body ? JSON.parse(r.body) : {}),
    ...(r.verified ? { verified: true } : {}),
    ...(r.account ? { account: r.account } : {}),
    ...(r.status ? { accountStatus: r.status } : {}),
  }
}
const fields = 'e.id, e.stamp, e.summary'
const joins = ' FROM entries e LEFT JOIN members m ON m.id=e.owner '
const visible = "e.state='public' AND (m.status IS NULL OR m.status<>'blocked')"
export async function list(query, cursor = '', take = 150, privateList = false) {
  const args = []
  let where = privateList ? '1=1' : visible
  if (cursor) {
    const [stamp, id] = cursor.split('|')
    need(uuid.test(id) && Number.isFinite(Date.parse(stamp)), 'Kursor tidak valid.', 400)
    where += ' AND (e.stamp,e.id)<(?,?)'
    args.push(stamp, id)
  }
  const rows = await query(
    'SELECT ' +
      fields +
      ',m.verified' +
      (privateList ? ',e.owner AS account,e.state,m.status' : '') +
      joins +
      'WHERE ' +
      where +
      ' ORDER BY e.stamp DESC,e.id DESC LIMIT ?',
    [...args, take + 1],
  )
  const items = rows.slice(0, take).map(pack)
  const last = items.at(-1)
  return { items, next: rows.length > take ? last.stamp + '|' + last.id : '' }
}
async function panel(query, examplesOn) {
  const since = dayOf(new Date(Date.now() - 29 * 86400000))
  const [entries, members, reports, logs, stats, counts] = await Promise.all([
    list(query, '', 300, true),
    query('SELECT * FROM members ORDER BY name LIMIT 1501', []),
    query(
      "SELECT * FROM reports ORDER BY CASE WHEN state='open' THEN 0 ELSE 1 END, stamp DESC LIMIT 500",
      [],
    ),
    query('SELECT * FROM audit_log ORDER BY stamp DESC,id DESC LIMIT 300', []),
    query('SELECT day,kind,sum(hits) AS hits FROM traffic WHERE day>=? GROUP BY day,kind ORDER BY day', [
      since,
    ]),
    query('SELECT target,sum(hits) AS hits FROM traffic WHERE day>=? AND kind=? GROUP BY target', [
      since,
      'download',
    ]),
  ])
  return { entries, members, reports, logs, stats, counts, examplesOn }
}
function checkPost(req, origin) {
  need(
    req.headers.get('x-kodekita') === '1' &&
      /^application\/json(?:;|$)/i.test(req.headers.get('content-type') || '') &&
      (!origin || req.headers.get('origin') === origin) &&
      !['cross-site', 'same-site'].includes(req.headers.get('sec-fetch-site')),
    'Asal permintaan tidak sesuai.',
  )
  need(Number(req.headers.get('content-length')) <= 1800000, 'Unggahan terlalu besar.', 413)
}
async function input(req) {
  const raw = await req.text()
  need(raw.length <= 1800000, 'Unggahan terlalu besar.', 413)
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    reject('Data unggahan tidak valid.')
  }
  need(data && typeof data === 'object' && !Array.isArray(data), 'Isi data terlebih dahulu.', 400)
  return data
}
const conflict = 'Data sudah berubah. Muat ulang lalu coba lagi.'
async function scriptAction(query, user, mode, data, cfg) {
  const create = mode === 'submit',
    edit = mode === 'edit'
  if (!create) need(uuid.test(data.id) && typeof data.stamp === 'string', 'Skrip tidak valid.', 400)
  const [old] = create
    ? []
    : await query(
        'SELECT ' +
          fields +
          ',e.state,e.owner,m.status' +
          joins +
          'WHERE e.id=? AND e.stamp=? AND ' +
          (user.admin ? '1=1' : 'e.owner=?'),
        user.admin ? [data.id, data.stamp] : [data.id, data.stamp, user.id],
      )
  if (!create) need(old, conflict, 409)
  const before = old ? JSON.parse(old.summary) : null
  const stamp = nextStamp(old?.stamp)
  let row,
    action,
    note = ''
  if (create || edit) {
    need(data.agree === true, 'Konfirmasi hak distribusi dan lisensi.', 400)
    const cats = cfg.categories.filter((c) => c.active || c.key === before?.category).map((c) => c.key)
    let entry
    try {
      entry = validate(data, cats, cfg.limitKB)
    } catch (e) {
      reject(e.message)
    }
    const state = user.admin ? (edit ? old.state : 'public') : 'pending'
    const summary = JSON.stringify({
      ...entry.info,
      author: before?.author || user.name,
      ...(state === 'rejected' && before?.note ? { note: before.note } : {}),
    })
    const body = JSON.stringify(entry.content)
    if (create) {
      ;[row] = await query(
        "INSERT INTO entries (id,owner,state,stamp,summary,body) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM entries WHERE owner=? AND state='pending')<10 AND (SELECT count(*) FROM entries WHERE owner=?)<500 RETURNING id,stamp,summary,state",
        [uid(), user.id, state, stamp, summary, body, user.id, user.id],
      )
      need(row, 'Batas 10 kiriman dalam antrean atau 500 skrip per akun tercapai.', 429)
      action = state === 'pending' ? 'Skrip diajukan' : 'Skrip diterbitkan'
    } else {
      if (!user.admin && old.state !== 'pending') {
        const [n] = await query(
          "SELECT COUNT(*) AS total FROM entries WHERE owner=? AND state='pending'",
          [user.id],
        )
        need(Number(n.total) < 10, 'Batas pengajuan tertunda tercapai.', 429)
      }
      ;[row] = await query(
        'UPDATE entries SET state=?,stamp=?,summary=?,body=? WHERE id=? AND stamp=? RETURNING id,stamp,summary,state',
        [state, stamp, summary, body, old.id, old.stamp],
      )
      action = user.admin ? 'Skrip disunting' : 'Revisi diajukan'
    }
  } else if (mode === 'delete') {
    ;[row] = await query('DELETE FROM entries WHERE id=? AND stamp=? RETURNING id', [old.id, old.stamp])
    action = 'Skrip dihapus'
  } else if (mode === 'moderate') {
    need(user.admin)
    const valid = {
      pending: ['public', 'rejected'],
      public: ['hidden'],
      hidden: ['public'],
      rejected: ['pending'],
    }
    need(valid[old.state]?.includes(data.state), conflict, 409)
    if (data.state === 'public')
      need(old.status !== 'blocked', 'Aktifkan kembali akun kreator sebelum menerbitkan.', 409)
    if (data.state === 'rejected') note = string(data.note, 5, 400, 'Alasan penolakan')
    if (data.state === 'hidden') note = string(data.note, 0, 400, 'Catatan')
    delete before.note
    if (note) before.note = note
    ;[row] = await query(
      'UPDATE entries SET state=?,stamp=?,summary=? WHERE id=? AND stamp=? RETURNING id,stamp,summary,state',
      [data.state, stamp, JSON.stringify(before), old.id, old.stamp],
    )
    action = {
      public: 'Skrip diterbitkan',
      hidden: 'Skrip ditarik',
      rejected: 'Skrip ditolak',
      pending: 'Skrip ditinjau ulang',
    }[data.state]
  } else reject('Tindakan tidak diizinkan.', 403)
  need(row, conflict, 409)
  await audit(
    query,
    user,
    action,
    (row.summary ? JSON.parse(row.summary).title : before.title) + ' · ' + row.id.slice(0, 8),
    note,
  )
  return response(mode === 'delete' ? { id: old.id, state: 'deleted' } : pack(row), create ? 201 : 200)
}
export async function catalog(request, { query, identity, origin, examplesOn = true }) {
  const params = new URL(request.url).searchParams,
    mode = params.get('mode'),
    value = params.get('value') || ''
  const get = request.method === 'GET'
  if (!get && request.method !== 'POST') return fail('Metode tidak didukung.', 405)
  try {
    if (!get) checkPost(request, origin)
    if (get && mode === 'list') {
      if (value && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z\|[0-9a-f-]{36}$/.test(value))
        return fail('Kursor tidak valid.')
      const [cfg, result] = await Promise.all([options(query), list(query, value)])
      if (cfg.maintenance) return response({ items: [], next: '', site: cfg })
      return response({ ...result, ...(!value ? { site: cfg } : {}) }, 200, true)
    }
    const isPublic = (get && mode === 'detail') || (!get && mode === 'event')
    const [cfg, authData] = await Promise.all([
      options(query),
      isPublic
        ? null
        : (async () => {
            const auth = await identity()
            return { auth, user: await account(query, auth.user) }
          })(),
    ])
    if (get && mode === 'detail') {
      need(!cfg.maintenance, 'Katalog sedang dalam perawatan.', 503)
      need(uuid.test(value), 'Skrip tidak ditemukan.', 404)
      const [row] = await query(
        'SELECT ' + fields + ',e.body,m.verified' + joins + 'WHERE e.id=? AND ' + visible,
        [value],
      )
      return row ? response(pack(row)) : fail('Skrip ini tidak tersedia di katalog.', 404)
    }
    if (!get && mode === 'event') {
      need(!cfg.maintenance, 'Katalog sedang dalam perawatan.', 503)
      return response(await recordEvent(query, await input(request), cfg, examplesOn))
    }
    const { auth, user } = authData
    const me = {
      user: user ? { ...user, instant: user.admin } : null,
      login: auth.login,
      logout: auth.logout,
      provider: auth.provider,
      site: cfg,
    }
    if (get && mode === 'me') return response(me)
    need(user, 'Masuk sebagai kreator untuk melanjutkan.', 401)
    need(user.status === 'active', 'Akun ditangguhkan atau diblokir.', 403)
    need(!cfg.maintenance || user.admin, 'Katalog sedang dalam perawatan.', 503)
    if (get) {
      if (mode === 'panel' || mode === 'admin-list') {
        need(user.admin)
        if (mode === 'admin-list') return response(await list(query, value, 300, true))
        return response({ ...me, ...(await panel(query, examplesOn)) })
      }
      if (mode === 'mine' || mode === 'review') {
        const own = mode === 'mine'
        need(own || user.admin)
        const rows = await query(
          'SELECT id,stamp,summary,state FROM entries WHERE ' +
            (own ? 'owner=? ORDER BY stamp DESC' : "state='pending' ORDER BY stamp ASC") +
            ' LIMIT 500',
          own ? [user.id] : [],
        )
        return response({ items: rows.map(pack) })
      }
      if (mode === 'inspect' && uuid.test(value)) {
        const [row] = await query(
          'SELECT id,stamp,summary,state,body FROM entries WHERE id=?' +
            (user.admin ? '' : ' AND owner=?'),
          user.admin ? [value] : [value, user.id],
        )
        return row ? response(pack(row)) : fail('Skrip tidak ditemukan.', 404)
      }
      return fail('Permintaan tidak dikenali.', 404)
    }
    const data = await input(request)
    if (mode === 'report') return response(await report(query, user, data, cfg, examplesOn), 201)
    if (mode === 'resolve') return response(await resolveReport(query, user, data))
    if (mode === 'member') return response(await memberChange(query, user, data))
    if (['category', 'settings', 'sample'].includes(mode))
      return response(await saveOptions(query, user, cfg, mode, data))
    if (mode === 'moderate') need(user.admin)
    return await scriptAction(query, user, mode, data, cfg)
  } catch (error) {
    if (error.clientMessage) return fail(error.clientMessage, error.status)
    console.error('catalog:', mode, error?.code || error?.name)
    return fail('Katalog belum dapat terhubung ke database. Silakan coba lagi.', 503)
  }
}
