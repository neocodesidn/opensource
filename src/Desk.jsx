import React, { useState, useEffect } from 'react'
import {
  Files,
  Users,
  Eye,
  Download,
  ArrowRight,
  ChevronRight,
  Check,
  BadgeCheck,
  Pencil,
  Inbox,
  Search,
  Upload,
  CalendarDays,
  Flag,
} from 'lucide-react'
import { Avatar, Glyph, covers } from './Icons.jsx'
import { categoryName, states, statuses, roles, reportStates, avatarTime, dayOf } from './options.js'
import { call } from './api.js'

const palette = ['#7349ed', '#39a5ff', '#23c698', '#ffac52', '#ec73aa', '#9e87fd', '#7286af']
const number = (n) => Number(n).toLocaleString('id-ID')
const publicRow = (r) => r.state === 'public' && r.accountStatus !== 'blocked'
const match = (term, ...values) => values.join(' ').toLowerCase().includes(term.trim().toLowerCase())
const label = { ...states, ...statuses, ...reportStates, archived: 'Diarsipkan', blocked: 'Diblokir' }
export function Pill({ state }) {
  return <span className={'admBadge ' + state}>{label[state]}</span>
}
function Blank({ children }) {
  return (
    <div className="admEmpty">
      <Inbox size={28} />
      {children}
    </div>
  )
}
function Heading({ title, href, children }) {
  return (
    <div className="admBoxHead">
      <h2>{title}</h2>
      {href ? (
        <a href={href} className="textlink">
          Lihat semua <ArrowRight size={15} />
        </a>
      ) : (
        children
      )}
    </div>
  )
}
function SearchBox({ value, set, placeholder }) {
  return (
    <label className="admSearch">
      <Search size={17} />
      <input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
function Select({ label, value, set, items }) {
  return (
    <select className="admSelect" value={value} aria-label={label} onChange={(e) => set(e.target.value)}>
      {Object.entries(items).map(([k, t]) => (
        <option key={k} value={k}>
          {t}
        </option>
      ))}
    </select>
  )
}
function Paged({ items, children, empty }) {
  const [size, setSize] = useState(24)
  if (!items.length) return <Blank>{empty}</Blank>
  return (
    <>
      {items.slice(0, size).map(children)}
      {items.length > size && (
        <div className="admMore">
          <button className="button" onClick={() => setSize((n) => n + 24)}>
            Tampilkan lagi · {items.length - size} tersisa
          </button>
        </div>
      )}
    </>
  )
}
export function Thumb({ category }) {
  return (
    <span
      className="admThumb"
      style={{
        backgroundImage:
          'linear-gradient(#1a07441a,#13093770),url(/cover-' + (covers[category] ?? 5) + '.webp)',
      }}
    >
      <Glyph name={category} size={23} large />
    </span>
  )
}
function ScriptLine({ row, data, open, full = false }) {
  const n = data.totals.get(row.id) || 0
  return (
    <button
      type="button"
      className={'admScript' + (full ? ' full' : '')}
      onClick={() => open({ type: 'inspect', row })}
    >
      <Thumb category={row.category} />
      <span className="admText">
        <b>{row.title}</b>
        <small>
          {row.author}
          {row.demo ? ' · Contoh' : ''}
        </small>
      </span>
      <span className="admCat">{categoryName(data.site, row.category)}</span>
      {full && (
        <span className="admDown" title="Unduhan dalam 30 hari">
          <Download size={14} />
          {number(n)}
        </span>
      )}
      <Pill state={row.accountStatus === 'blocked' ? 'blocked' : row.state} />
      <ChevronRight size={17} />
    </button>
  )
}
function Donut({ site, items, browse }) {
  const groups = site.categories
    .map((x, i) => ({
      ...x,
      count: items.filter((y) => y.category === x.key).length,
      color: palette[i % palette.length],
    }))
    .filter((x) => x.count)
    .sort((a, b) => b.count - a.count)
  let offset = 0
  return (
    <div className="panel admBreakdown">
      <Heading title="Kategori skrip" />
      {!groups.length ? (
        <Blank>Belum ada skrip terbit.</Blank>
      ) : (
        <div className="admGraph">
          <div className="admDonut">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              {groups.map((c) => {
                const size = (c.count / items.length) * 100
                const arc = (
                  <circle
                    key={c.key}
                    cx="60"
                    cy="60"
                    r="49"
                    fill="none"
                    stroke={c.color}
                    strokeWidth="17"
                    pathLength="100"
                    strokeDasharray={
                      Math.max(size - (groups.length > 1 ? Math.min(0.8, size / 8) : 0), 0.01) + ' 100'
                    }
                    strokeDashoffset={-offset}
                  />
                )
                offset += size
                return arc
              })}
            </svg>
            <div>
              <b>{number(items.length)}</b>
              <small>Terbit</small>
            </div>
          </div>
          <div className="admLegend">
            {groups.map((c) => (
              <button key={c.key} onClick={() => browse(c.key)} title={'Lihat ' + c.name}>
                <i style={{ background: c.color }} />
                {c.name}
                <b>{c.count}</b>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
function ActivityChart({ data, days, setDays }) {
  const history = Array.from({ length: days }, (_, i) => {
    const day = dayOf(new Date(Date.now() - (days - i - 1) * 86400000))
    const hits = (kind) => Number(data.stats.find((x) => x.day === day && x.kind === kind)?.hits || 0)
    return { day, visit: hits('visit'), download: hits('download') }
  })
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...history.flatMap((x) => [x.visit, x.download]))
  const now = history[hover] || history.at(-1)
  const format = (day) =>
    new Date(day).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Jakarta',
    })
  return (
    <div className="panel admTraffic">
      <Heading title="Aktivitas katalog">
        <label className="admRange">
          <CalendarDays size={15} />
          <select
            aria-label="Rentang statistik"
            value={days}
            onChange={(e) => {
              setDays(Number(e.target.value))
              setHover(null)
            }}
          >
            <option value={7}>7 hari</option>
            <option value={30}>30 hari</option>
          </select>
        </label>
      </Heading>
      <div className="admTip">
        <b>{format(now.day)}</b>
        <span>
          Pengunjung <strong>{number(now.visit)}</strong>
        </span>
        <span>
          Unduhan <strong>{number(now.download)}</strong>
        </span>
      </div>
      <div className="admBars" onMouseLeave={() => setHover(null)}>
        {history.map((x, i) => (
          <button
            aria-label={format(x.day) + ', ' + x.visit + ' pengunjung, ' + x.download + ' unduhan'}
            key={x.day}
            onFocus={() => setHover(i)}
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(i)}
          >
            <i style={{ height: (x.visit / max) * 100 + '%' }} />
            <i style={{ height: (x.download / max) * 100 + '%' }} />
            <small>{days === 7 || i % 6 === 0 || i === days - 1 ? x.day.slice(-2) : ''}</small>
          </button>
        ))}
      </div>
      <p>Pengunjung dihitung sekali per peramban per hari, mengikuti WIB.</p>
    </div>
  )
}
export function Overview({ data, open, browse, days, setDays }) {
  const active = data.scripts.filter(publicRow)
  const creators = data.members.filter((x) => x.role === 'creator')
  const day = dayOf()
  const value = (kind) =>
    data.stats.filter((x) => x.day === day && x.kind === kind).reduce((a, x) => a + Number(x.hits), 0)
  const waiting = data.scripts.filter((x) => x.state === 'pending')
  const cards = [
    [Files, 'Skrip terbit', active.length, '#skrip', 'violet'],
    [Users, 'Kreator', creators.length, '#kreator', 'blue'],
    [Eye, 'Pengunjung hari ini', value('visit'), '#statistik', 'mint'],
    [Download, 'Unduhan hari ini', value('download'), '#statistik', 'orange'],
  ]
  return (
    <>
      <div className="admCards">
        {cards.map(([Icon, title, n, href, tone]) => (
          <a
            href={href}
            key={title}
            className="panel admMetric"
            onClick={(e) => {
              if (href === '#statistik') {
                e.preventDefault()
                document.getElementById('statistik')?.scrollIntoView({ behavior: 'smooth' })
              } else if (href === '#skrip') {
                e.preventDefault()
                browse()
              }
            }}
          >
            <div className={'admSymbol ' + tone}>
              <Icon size={23} strokeWidth={2.1} />
            </div>
            <div>
              <span>{title}</span>
              <b>{number(n)}</b>
            </div>
          </a>
        ))}
      </div>
      {!!waiting.length && (
        <a className="admCallout" href="#moderasi">
          {waiting.length} skrip menunggu tinjauan <ArrowRight size={17} />
        </a>
      )}
      <div className="admSplit">
        <div className="panel admLatest">
          <Heading title="Skrip terbaru" href="#skrip" />
          {!data.scripts.length ? (
            <Blank>Belum ada skrip. Tambah skrip untuk memulai.</Blank>
          ) : (
            data.scripts.slice(0, 5).map((row) => <ScriptLine key={row.id} {...{ row, data, open }} />)
          )}
        </div>
        <Donut site={data.site} items={active} browse={browse} />
      </div>
      <div id="statistik" className="admSplit">
        <ActivityChart {...{ data, days, setDays }} />
        <div className="panel">
          <Heading title="Aktivitas terbaru" href="#aktivitas" />
          {data.logs.length ? (
            data.logs.slice(0, 3).map((row) => <LogLine key={row.id} row={row} short />)
          ) : (
            <Blank>Belum ada aktivitas tercatat.</Blank>
          )}
        </div>
      </div>
    </>
  )
}
export function ScriptDesk({ data, open, section, filter, setFilter }) {
  const [term, setTerm] = useState(''),
    [state, setState] = useState('')
  const review = section === 'moderasi'
  const items = data.scripts.filter(
    (r) =>
      (review
        ? r.state === 'pending'
        : (!state || state === r.state) && (!filter || r.category === filter)) &&
      match(term, r.title, r.author, r.language, categoryName(data.site, r.category)),
  )
  if (review) items.reverse()
  return (
    <section className="panel admList">
      <div className="admFilters">
        <SearchBox value={term} set={setTerm} placeholder="Cari judul atau kreator" />
        {!review && (
          <>
            <Select
              label="Kategori"
              value={filter}
              set={setFilter}
              items={{
                '': 'Semua kategori',
                ...Object.fromEntries(data.site.categories.map((x) => [x.key, x.name])),
              }}
            />
            <Select
              label="Status skrip"
              value={state}
              set={setState}
              items={{ '': 'Semua status', ...states }}
            />
          </>
        )}
      </div>
      <div className="admCount">
        {items.length} skrip{!review && ' · Jumlah unduhan 30 hari terakhir'}
      </div>
      <Paged
        items={items}
        empty={
          review && !term ? 'Tidak ada skrip yang menunggu tinjauan.' : 'Tidak ada skrip yang cocok.'
        }
      >
        {(row) => <ScriptLine key={row.id} {...{ row, data, open }} full={!review} />}
      </Paged>
    </section>
  )
}
export function People({ data, open }) {
  const [term, setTerm] = useState(''),
    [state, setState] = useState('')
  const items = data.members.filter(
    (r) =>
      (!state || state === r.status || state === r.role || (state === 'verified' && r.verified)) &&
      match(term, r.name, r.id),
  )
  const counts = new Map()
  for (const row of data.scripts)
    if (row.account) counts.set(row.account, (counts.get(row.account) || 0) + 1)
  return (
    <section className="panel admList">
      <div className="admFilters">
        <SearchBox value={term} set={setTerm} placeholder="Cari nama atau ID" />
        <Select
          label="Peran atau status"
          value={state}
          set={setState}
          items={{ '': 'Semua akun', ...roles, ...statuses, verified: 'Terverifikasi' }}
        />
      </div>
      <div className="admCount">
        {items.length} akun terdaftar
        {data.members.length > 1500 ? ' · Menampilkan 1.501 akun pertama' : ''}.{' '}
        {data.user.owner ? 'Buka akun kreator untuk menjadikannya Admin.' : ''}
      </div>
      <Paged items={items} empty="Tidak ada akun yang cocok.">
        {(row) => (
          <button
            type="button"
            key={row.id}
            className="admLine"
            onClick={() => open({ type: 'member', row })}
          >
            <Avatar name={row.name} size={42} />
            <span className="admText">
              <b>
                {row.name}
                {!!row.verified && <BadgeCheck size={16} />}
              </b>
              <small>
                {roles[row.role]} · {counts.get(row.id) || 0} skrip
              </small>
            </span>
            <Pill state={row.status} />
            <ChevronRight size={17} />
          </button>
        )}
      </Paged>
    </section>
  )
}
export function Categories({ data, open, browse }) {
  return (
    <div className="panel admList">
      <Heading title={data.site.categories.length + ' kategori'} />
      {data.site.categories.map((row) => (
        <div className="admLine" key={row.key}>
          <Thumb category={row.key} />
          <button className="admText" onClick={() => browse(row.key)}>
            <b>{row.name}</b>
            <small>{data.scripts.filter((s) => s.category === row.key).length} skrip</small>
          </button>
          <Pill state={row.active ? 'active' : 'archived'} />
          <button
            type="button"
            title={'Edit ' + row.name}
            className="icon"
            onClick={() => open({ type: 'category', row })}
          >
            <Pencil size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
export function Reports({ data, open }) {
  const [term, setTerm] = useState(''),
    [state, setState] = useState('open')
  const items = data.reports.filter(
    (r) => (!state || r.state === state) && match(term, r.title, r.reporter, r.reason),
  )
  return (
    <section className="panel admList">
      <div className="admFilters">
        <SearchBox value={term} set={setTerm} placeholder="Cari laporan" />
        <Select
          label="Status laporan"
          value={state}
          set={setState}
          items={{ '': 'Semua laporan', ...reportStates }}
        />
      </div>
      <div className="admCount">
        {items.length} laporan{data.reports.length === 500 ? ' · Maksimal 500 laporan' : ''}
      </div>
      <Paged items={items} empty="Tidak ada laporan dalam daftar ini.">
        {(row) => (
          <button
            type="button"
            className="admLine"
            key={row.id}
            onClick={() => open({ type: 'report', row })}
          >
            <Flag size={20} />
            <span className="admText">
              <b>{row.title}</b>
              <small>
                {row.reporter} · {avatarTime(row.stamp)}
              </small>
              <span>{row.reason}</span>
            </span>
            <Pill state={row.state} />
            <ChevronRight size={17} />
          </button>
        )}
      </Paged>
    </section>
  )
}
function LogLine({ row, short }) {
  return (
    <div className={'admLog' + (short ? ' short' : '')}>
      <Avatar name={row.actor} size={32} />
      <div className="admText">
        <b>{row.action}</b>
        <small>
          {row.actor} · {avatarTime(row.stamp)}
        </small>
        {!short && (
          <>
            <span>{row.subject}</span>
            {row.note && <p>{row.note}</p>}
          </>
        )}
      </div>
    </div>
  )
}
export function Audit({ data }) {
  const [term, setTerm] = useState('')
  const items = data.logs.filter((x) => match(term, x.actor, x.action, x.subject, x.note))
  return (
    <div className="panel admList">
      <div className="admFilters">
        <SearchBox value={term} set={setTerm} placeholder="Cari aktivitas atau akun" />
      </div>
      <Paged items={items} empty="Belum ada aktivitas yang cocok.">
        {(row) => <LogLine row={row} key={row.id} />}
      </Paged>
    </div>
  )
}
async function readLogo(file) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024)
    throw Error('Pilih PNG, JPG, atau WebP hingga 2 MiB.')
  const source = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.height = canvas.width = 128
    const k = 128 / Math.max(source.width, source.height)
    const w = source.width * k,
      h = source.height * k
    canvas.getContext('2d').drawImage(source, (128 - w) / 2, (128 - h) / 2, w, h)
    const logo = canvas.toDataURL('image/webp', 0.9)
    if (logo.length > 58000) throw Error('Ukuran logo terlalu besar.')
    return logo
  } finally {
    source.close()
  }
}
export function Preferences({ data, complete, loading }) {
  const [cfg, set] = useState(data.site),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  useEffect(() => set(data.site), [data.site])
  const change = (key) => (e) =>
    set({ ...cfg, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  async function image(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const logo = await readLogo(file)
      set((old) => ({ ...old, logo }))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function save(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { stamp, name, limitKB, logo, maintenance, message } = cfg
      await call('settings', { stamp, name, logo, limitKB, maintenance, message })
      complete('Pengaturan disimpan')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="panel admSettings" onSubmit={save}>
      <fieldset disabled={busy || loading}>
        <h2>Identitas website</h2>
        <label className="field">
          Nama website
          <input required minLength={2} maxLength={36} value={cfg.name} onChange={change('name')} />
        </label>
        <div className="admLogoField">
          <img width="60" height="60" alt="Logo" src={cfg.logo || '/favicon.svg'} />
          <label className="button">
            <Upload size={16} />
            Pilih logo
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={image} />
          </label>
          {cfg.logo && (
            <button type="button" className="textlink" onClick={() => set({ ...cfg, logo: '' })}>
              Reset logo
            </button>
          )}
        </div>
        <p className="fine">
          PNG, JPG, atau WebP hingga 2 MiB. Logo disimpan dalam ukuran 128 × 128 piksel.
        </p>
        <hr />
        <h2>Unggahan dan akses</h2>
        <label className="field">
          Batas unggah (KiB)
          <input
            required
            type="number"
            min={16}
            max={1024}
            value={cfg.limitKB}
            onChange={change('limitKB')}
          />
          <small>16–1.024 KiB untuk total kode setelah ZIP dibuka.</small>
        </label>
        <label className="admCheck">
          <input type="checkbox" checked={cfg.maintenance} onChange={change('maintenance')} />
          Aktifkan mode perawatan
        </label>
        <p className="fine">
          Selama perawatan, pengunjung akan melihat pesan berikut. Panel admin tetap dapat digunakan.
        </p>
        <label className="field">
          Pesan perawatan
          <textarea
            required
            minLength={5}
            maxLength={240}
            value={cfg.message}
            onChange={change('message')}
          />
        </label>
        {error && (
          <div role="alert" className="warning">
            {error}
          </div>
        )}
        <button className="button main" type="submit">
          <Check size={17} />
          Simpan pengaturan
        </button>
      </fieldset>
    </form>
  )
}
