import { defaults, statuses, roles, dayOf } from '../src/options.js'
import { samples } from '../src/samples.js'
export const now = () => new Date().toISOString()
export const nextStamp = (old) =>
  new Date(Math.max(Date.now(), (Date.parse(old) || 0) + 1)).toISOString()
export const uid = () => crypto.randomUUID()
export function reject(message, status = 400) {
  throw Object.assign(Error(message), { status, clientMessage: message })
}
export function need(ok, message = 'Tindakan tidak diizinkan.', status = 403) {
  if (!ok) reject(message, status)
}
export function string(value, min, max, field) {
  const v = typeof value === 'string' ? value.trim() : ''
  need(
    v.length >= min && v.length <= max && !v.includes('\0'),
    field + ' harus berisi ' + min + '–' + max + ' karakter.',
    400,
  )
  return v
}
export const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
export async function options(query) {
  const [row] = await query("SELECT data,stamp FROM kk_options WHERE id='site'", [])
  return row ? { ...defaults, ...JSON.parse(row.data), stamp: row.stamp } : defaults
}
export async function account(query, auth) {
  if (!auth) return null
  const { id, name } = auth
  const base = auth.admin && !auth.owner ? 'admin' : 'creator'
  let [row] = await query('SELECT * FROM members WHERE id=?', [id])
  if (
    !row ||
    row.name !== name ||
    (auth.owner && row.role !== 'owner') ||
    (!auth.owner && row.role === 'owner')
  ) {
    ;[row] = await query(
      "INSERT INTO members (id,name,role,status,verified,stamp) VALUES (?,?,?,'active',0,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,role=CASE WHEN excluded.role='owner' OR members.role='owner' THEN excluded.role ELSE members.role END, status=CASE WHEN excluded.role='owner' THEN 'active' ELSE members.status END,stamp=excluded.stamp RETURNING *",
      [id, name, auth.owner ? 'owner' : base, now()],
    )
  }
  // Kepemilikan selalu berasal dari konfigurasi server. Hak admin dibaca lagi setiap permintaan.
  const owner = auth.owner === true
  const admin = owner || (row.role === 'admin' && row.status === 'active')
  return {
    ...row,
    role: owner ? 'owner' : admin ? 'admin' : 'creator',
    admin,
    owner,
    verified: !!row.verified,
  }
}
export async function audit(query, user, action, subject, note = '') {
  await query(
    'INSERT INTO audit_log (id,actor,account,action,subject,note,stamp) VALUES (?,?,?,?,?,?,?)',
    [uid(), user.name, user.id, action, subject, note, now()],
  )
}
export async function saveOptions(query, user, cfg, mode, data) {
  const next = { ...cfg }
  delete next.stamp
  let subject = cfg.name,
    action = 'Pengaturan diperbarui'
  if (mode === 'settings') {
    need(user.owner)
    next.name = string(data.name, 2, 36, 'Nama website')
    next.message = string(data.message, 5, 240, 'Pesan perawatan')
    next.limitKB = Number(data.limitKB)
    need(
      Number.isInteger(next.limitKB) && next.limitKB >= 16 && next.limitKB <= 1024,
      'Batas unggah antara 16 dan 1024 KiB.',
      400,
    )
    need(typeof data.maintenance === 'boolean', 'Status perawatan tidak valid.', 400)
    next.maintenance = data.maintenance
    need(
      typeof data.logo === 'string' &&
        data.logo.length <= 58000 &&
        (!data.logo || /^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(data.logo)),
      'Pilih gambar logo yang lebih kecil.',
      400,
    )
    next.logo = data.logo
    subject = next.name
    if (cfg.maintenance !== next.maintenance)
      action = next.maintenance ? 'Perawatan diaktifkan' : 'Perawatan diakhiri'
  } else if (mode === 'category') {
    need(user.admin)
    const current = cfg.categories.find((c) => c.key === data.key)
    if (data.key && !current) reject('Kategori tidak ditemukan.', 404)
    const name = string(data.name, 2, 32, 'Nama kategori')
    need(
      !['semua', '__proto__', 'prototype', 'constructor'].includes(name.toLowerCase()) &&
        !cfg.categories.some((c) => c.key !== data.key && c.name.toLowerCase() === name.toLowerCase()),
      'Nama kategori sudah digunakan.',
      409,
    )
    need(current || cfg.categories.length < 60, 'Batas kategori tercapai.', 400)
    const item = { key: current?.key || uid(), name, active: data.active !== false }
    next.categories = current
      ? cfg.categories.map((c) => (c.key === item.key ? item : c))
      : [...cfg.categories, item]
    need(
      next.categories.some((c) => c.active),
      'Sisakan minimal satu kategori aktif.',
      400,
    )
    subject = current && current.name !== name ? current.name + ' → ' + name : name
    action = !current
      ? 'Kategori ditambahkan'
      : !item.active
        ? 'Kategori diarsipkan'
        : 'Kategori diperbarui'
  } else {
    need(user.admin)
    const sample = samples.find((s) => s.id === data.id)
    need(sample && typeof data.visible === 'boolean', 'Contoh tidak ditemukan.', 404)
    next.off = data.visible
      ? cfg.off.filter((id) => id !== data.id)
      : [...new Set([...cfg.off, data.id])]
    subject = sample.title
    action = data.visible ? 'Contoh diterbitkan' : 'Contoh disembunyikan'
  }
  const stamp = nextStamp(cfg.stamp)
  const [row] =
    cfg.stamp === data.stamp
      ? cfg.stamp
        ? await query(
            "UPDATE kk_options SET data=?,stamp=? WHERE id='site' AND stamp=? RETURNING stamp",
            [JSON.stringify(next), stamp, cfg.stamp],
          )
        : await query(
            "INSERT INTO kk_options (id,data,stamp) VALUES ('site',?,?) ON CONFLICT (id) DO NOTHING RETURNING stamp",
            [JSON.stringify(next), stamp],
          )
      : []
  need(row, 'Pengaturan sudah berubah. Muat ulang halaman.', 409)
  await audit(query, user, action, subject, mode === 'settings' ? 'Batas ' + next.limitKB + ' KiB' : '')
  return { ...next, stamp }
}
export async function memberChange(query, user, data) {
  need(user.admin)
  const [member] = await query('SELECT * FROM members WHERE id=?', [String(data.id)])
  need(member, 'Akun tidak ditemukan.', 404)
  need(member.id !== user.id && member.role !== 'owner', 'Akun ini dilindungi.')
  let key, value, action
  if (data.op === 'role') {
    need(user.owner)
    need(
      ['admin', 'creator'].includes(data.role) && member.status === 'active',
      'Aktifkan akun sebelum mengubah peran.',
      400,
    )
    key = 'role'
    value = data.role
    action = 'Peran diubah menjadi ' + roles[value]
  } else {
    need(member.role === 'creator', 'Hanya akun kreator yang dapat dimoderasi.')
    if (data.op === 'verify') {
      need(typeof data.verified === 'boolean', 'Status verifikasi tidak valid.', 400)
      key = 'verified'
      value = Number(data.verified)
      action = value ? 'Kreator diverifikasi' : 'Verifikasi dicabut'
    } else {
      need(data.op === 'status' && Object.hasOwn(statuses, data.status), 'Status tidak valid.', 400)
      key = 'status'
      value = data.status
      action = 'Akun ' + statuses[value].toLowerCase()
    }
  }
  const note = string(data.note, key === 'status' && value !== 'active' ? 5 : 0, 400, 'Alasan')
  const [row] = await query(
    'UPDATE members SET ' + key + '=?,stamp=? WHERE id=? AND stamp=? AND role=? RETURNING *',
    [value, nextStamp(member.stamp), member.id, String(data.stamp), member.role],
  )
  need(row, 'Data akun sudah berubah. Muat ulang.', 409)
  await audit(query, user, action, member.name + ' (' + member.id + ')', note)
  return row
}
export async function recordEvent(query, data, cfg, examplesOn) {
  const day = dayOf()
  const visit = data.kind === 'visit'
  need(visit || data.kind === 'download', 'Jenis statistik tidak valid.', 400)
  const key = String(data.id)
  if (visit) need(uuid.test(key), 'ID pengunjung tidak valid.', 400)
  else await publicTitle(query, key, cfg, examplesOn)
  const target = visit ? '' : key
  const id = day + '-' + data.kind + '-' + key
  await query(
    'INSERT INTO traffic (id,day,kind,target,hits) VALUES (?,?,?,?,1) ON CONFLICT(id) DO ' +
      (visit ? 'NOTHING' : 'UPDATE SET hits=traffic.hits+1'),
    [id, day, data.kind, target],
  )
  return { ok: true }
}
export async function publicTitle(query, id, cfg, examplesOn) {
  const sample = examplesOn && !cfg.off.includes(id) && samples.find((x) => x.id === id)
  if (sample) return sample.title
  const [row] = uuid.test(id)
    ? await query(
        "SELECT summary FROM entries e WHERE id=? AND state='public' AND NOT EXISTS (SELECT 1 FROM members m WHERE m.id=e.owner AND m.status='blocked')",
        [id],
      )
    : []
  need(row, 'Skrip tidak tersedia.', 404)
  return JSON.parse(row.summary).title
}
export async function report(query, user, data, cfg, examplesOn) {
  const title = await publicTitle(query, data.id, cfg, examplesOn)
  const reason = string(data.reason, 10, 800, 'Alasan')
  const [row] = await query(
    "INSERT INTO reports (id,entry,title,reporter,owner,reason,state,note,stamp) SELECT ?,?,?,?,?,?,'open','',? WHERE NOT EXISTS(SELECT 1 FROM reports WHERE entry=? AND owner=? AND state='open') AND (SELECT count(*) FROM reports WHERE owner=? AND state='open')<20 RETURNING id",
    [uid(), data.id, title, user.name, user.id, reason, now(), data.id, user.id, user.id],
  )
  need(row, 'Laporan sudah terbuka atau antrean laporan kamu penuh.', 409)
  await audit(query, user, 'Laporan dibuat', title)
  return { ok: true }
}
export async function resolveReport(query, user, data) {
  need(user.admin)
  need(['resolved', 'dismissed'].includes(data.state), 'Status tidak valid.', 400)
  const note = string(data.note, 5, 400, 'Catatan')
  const [row] = await query(
    "UPDATE reports SET state=?,note=?,stamp=? WHERE id=? AND state='open' AND stamp=? RETURNING title",
    [data.state, note, now(), String(data.id), String(data.stamp)],
  )
  need(row, 'Laporan sudah berubah.', 409)
  await audit(
    query,
    user,
    data.state === 'resolved' ? 'Laporan diselesaikan' : 'Laporan diabaikan',
    row.title,
    note,
  )
  return { ok: true }
}
