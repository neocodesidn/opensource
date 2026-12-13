export const categories = [
  'Website',
  'Bot Discord',
  'Bot WhatsApp',
  'Bot Telegram',
  'API',
  'Tools',
  'Lainnya',
]
export const languages = [
  'JavaScript',
  'TypeScript',
  'Python',
  'HTML',
  'PHP',
  'Go',
  'Rust',
  'Java',
  'C#',
  'C++',
  'Ruby',
  'Dart',
  'Kotlin',
  'Lua',
  'Shell',
  'Lainnya',
]
export const licenses = ['MIT', 'Apache-2.0', 'GPL-3.0-only', 'BSD-3-Clause', 'ISC', 'MPL-2.0']
export const docs = [
  ['requires', 'Persiapan', 'Sebutkan alat, versi, dan akun yang diperlukan.'],
  ['install', 'Instalasi', 'Cara menyiapkan folder dan memasang dependensi.'],
  ['config', 'Konfigurasi', 'Jelaskan variabel yang harus diisi. Gunakan nilai contoh.'],
  ['usage', 'Cara pakai', 'Perintah menjalankan program, contoh masukan, dan hasilnya.'],
  ['help', 'Masalah umum', 'Tuliskan gejala dan langkah perbaikannya.'],
]
export const maxBytes = 1024 * 1024
export const allowed =
  /\.(?:jsx?|tsx?|[cm]js|m?ts|py|php|html?|css|scss|vue|svelte|go|rs|java|c|cpp|h|cs|rb|dart|kt|lua|sh|sql|json|toml|txt|md|ya?ml|env\.example)$/i
export function checkPath(path) {
  return (
    typeof path === 'string' &&
    path.length <= 160 &&
    (allowed.test(path) ||
      /(^|\/)(LICENSE|LICENCE|COPYING|README|Dockerfile|Makefile|\.gitignore)$/i.test(path)) &&
    path
      .split('/')
      .every(
        (p) =>
          (/^[a-z0-9_][a-z0-9_.@ -]*[a-z0-9_]$/i.test(p) ||
            /^[a-z0-9_]$/i.test(p) ||
            p === '.env.example' ||
            p === '.gitignore') &&
          !['node_modules', '__proto__', 'constructor', 'prototype'].includes(p.toLowerCase()),
      )
  )
}
export function checkFiles(files) {
  if (!Array.isArray(files) || files.length < 1 || files.length > 50)
    throw Error('Pilih 1–50 berkas kode sumber.')
  const seen = new Set()
  let bytes = 0
  const out = files.map((f) => {
    if (!checkPath(f?.path))
      throw Error(
        'Nama atau format berkas tidak didukung. Gunakan berkas kode teks, tanpa folder tersembunyi atau node_modules.',
      )
    const key = f.path.toLowerCase()
    if (seen.has(key)) throw Error('Ada dua berkas dengan nama yang sama.')
    seen.add(key)
    if (typeof f.text !== 'string' || /[\0\ufffd]/.test(f.text))
      throw Error('Berkas harus berupa teks UTF-8.')
    if ((bytes += new TextEncoder().encode(f.text).length) > maxBytes)
      throw Error('Total kode melebihi 1 MiB.')
    return { path: f.path, text: f.text }
  })
  if (!out.some((f) => f.text.trim())) throw Error('Kode masih kosong.')
  return out
}
export function validate(data, options = categories, limitKB = 512) {
  const field = (key, label, min, max) => {
    const s = typeof data?.[key] === 'string' ? data[key].trim() : ''
    if (s.length < min || s.length > max || s.includes('\0'))
      throw Error(label + ' harus berisi ' + min + '–' + max + ' karakter.')
    return s
  }
  const pick = (key, label, options) => {
    if (!options.includes(data?.[key])) throw Error('Pilih ' + label + ' yang tersedia.')
    return data[key]
  }
  const info = {
    title: field('title', 'Judul', 3, 75),
    description: field('description', 'Deskripsi', 20, 180),
    category: pick('category', 'kategori', options),
    language: pick('language', 'bahasa', languages),
    license: pick('license', 'lisensi', licenses),
  }
  const guide = Object.fromEntries(docs.map(([k, t]) => [k, field(k, t, 10, 6000)]))
  const files = checkFiles(data.files)
  if (files.reduce((n, f) => n + new TextEncoder().encode(f.text).length, 0) > limitKB * 1024)
    throw Error('Total kode melebihi batas ' + limitKB + ' KiB.')
  return { info, content: { ...guide, files } }
}
export function findScripts(rows, term, filter, sort) {
  const aliases = new Map([
    ['wa', 'whatsapp'],
    ['tele', 'telegram'],
    ['dc', 'discord'],
    ['js', 'javascript'],
    ['ts', 'typescript'],
    ['py', 'python'],
  ])
  const keys = term
    .toLowerCase()
    .replace(/^@/, '')
    .trim()
    .split(/\s+/)
    .map((word) => aliases.get(word) || word)
  const result = rows.filter((x) => {
    if (filter !== 'Semua' && x.category !== filter) return false
    const s = [x.title, x.description, x.label, x.category, x.language, x.author, x.license]
      .join(' ')
      .toLowerCase()
    return keys.every((k) => s.includes(k))
  })
  return result.sort((a, b) =>
    sort === 'A–Z'
      ? a.title.localeCompare(b.title, 'id')
      : sort === 'Terlama'
        ? a.stamp.localeCompare(b.stamp)
        : b.stamp.localeCompare(a.stamp),
  )
}
