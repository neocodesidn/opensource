import { categories } from './model.js'
export const defaults = {
  name: 'KodeKita',
  logo: '',
  limitKB: 512,
  maintenance: false,
  message: 'Katalog sedang dalam perawatan. Silakan kembali beberapa saat lagi.',
  categories: categories.map((name) => ({ key: name, name, active: true })),
  off: [],
  stamp: '',
}
export const categoryName = (cfg, key) => cfg.categories.find((x) => x.key === key)?.name || key
export const states = { pending: 'Menunggu', public: 'Terbit', rejected: 'Ditolak', hidden: 'Ditarik' }
export const reportStates = { open: 'Terbuka', resolved: 'Selesai', dismissed: 'Diabaikan' }
export const roles = { owner: 'Owner', admin: 'Admin', creator: 'Kreator' }
export const statuses = { active: 'Aktif', suspended: 'Ditangguhkan', blocked: 'Diblokir' }
export const dayOf = (date = new Date()) => new Date(+date + 7 * 3600000).toISOString().slice(0, 10)
export const avatarTime = (s) =>
  new Date(s).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    year: 'numeric',
  }) + ' WIB'
