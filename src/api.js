export async function call(mode, data, value = '') {
  const response = await fetch(
    '/api/catalog?mode=' +
      encodeURIComponent(mode) +
      (value ? '&value=' + encodeURIComponent(value) : ''),
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-KodeKita': '1' },
          body: JSON.stringify(data),
        }
      : {},
  )
  let json
  try {
    json = await response.json()
  } catch {
    throw Error('Server tidak merespons. Coba lagi sebentar.')
  }
  if (!response.ok)
    throw Object.assign(Error(json.error || 'Permintaan gagal. Coba lagi.'), { status: response.status })
  return json
}
async function fetchEntry(item) {
  if (item.demo) {
    const { examples } = await import('./examples.js')
    return { ...item, ...examples[item.id] }
  }
  return call('detail', null, item.id)
}

// Simpan sejumlah kecil permintaan aktif agar ketukan kartu dan halaman
// detail dapat memakai respons yang sama tanpa menulis kode ke localStorage.
const details = new Map()
export function getEntry(item) {
  if (item.demo) return fetchEntry(item)
  const old = details.get(item.id)
  if (old && old.until > Date.now()) return old.value
  const value = fetchEntry(item).catch((err) => {
    details.delete(item.id)
    throw err
  })
  details.set(item.id, { until: Date.now() + 20000, value })
  if (details.size > 4) details.delete(details.keys().next().value)
  return value
}
export function discardDetail(id) {
  details.delete(id)
}
export function prepareDetail(item) {
  import('./Detail.jsx').catch(() => {})
  getEntry(item).catch(() => {})
}
