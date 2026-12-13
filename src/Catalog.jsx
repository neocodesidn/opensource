import {
  Search,
  X,
  Bookmark,
  Moon,
  Sun,
  CloudUpload,
  ChevronDown,
  SlidersHorizontal,
  Scale,
  LayoutGrid,
  Users,
  FolderSearch,
  BadgeCheck,
} from 'lucide-react'
import { prepareDetail } from './api.js'
import { categoryName } from './options.js'
import { Glyph, Avatar, covers } from './Icons.jsx'

export function Header({ page, dark, toggle, site }) {
  return (
    <header>
      <div className="wrap top">
        <a className="brand" href="#katalog" aria-label={site.name}>
          <img src={site.logo || '/favicon.svg'} width="38" height="38" alt="" />
          {site.name === 'KodeKita' ? (
            <>
              Kode<span>Kita</span>
            </>
          ) : (
            <strong className="brandCustom">{site.name}</strong>
          )}
        </a>
        <nav aria-label="Menu utama">
          {[
            ['katalog', 'Katalog', LayoutGrid],
            ['kreator', 'Kreator', Users],
            ['tersimpan', 'Tersimpan', Bookmark],
          ].map(([key, label, Icon]) => (
            <a
              key={key}
              className={page === key ? 'current' : ''}
              aria-current={page === key ? 'page' : undefined}
              href={'#' + key}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>
        <div className="top-actions">
          <button
            className="icon mode"
            aria-label={dark ? 'Mode terang' : 'Mode gelap'}
            title={dark ? 'Mode terang' : 'Mode gelap'}
            onClick={toggle}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <a
            className="button main"
            href="#unggah"
            onPointerDown={() => {
              import('./Upload.jsx').catch(() => {})
            }}
          >
            <CloudUpload size={19} />
            Unggah Skrip
          </a>
        </div>
      </div>
    </header>
  )
}
export function Hero({ page, term, setTerm, input, creator }) {
  const simple = page !== 'katalog' || creator
  return (
    <section className={'hero' + (simple ? ' sub' : '')}>
      <div className="wrap hero-content">
        <div className="herotext">
          {creator ? (
            <h1 className="person">
              <Avatar name={creator} size={54} />
              {creator}
            </h1>
          ) : page === 'kreator' ? (
            <h1>
              Kreator <em>Komunitas</em>
            </h1>
          ) : page === 'tersimpan' ? (
            <h1>
              Skrip <em>Tersimpan</em>
            </h1>
          ) : (
            <h1>
              Katalog Skrip <em>Open Source</em>
            </h1>
          )}
          <p>
            {creator
              ? 'Koleksi skrip dari ' + creator + '.'
              : page === 'kreator'
                ? 'Kenali para pembuat skrip dan jelajahi karya mereka.'
                : page === 'tersimpan'
                  ? 'Koleksi yang kamu simpan di browser ini.'
                  : 'Temukan skrip siap pakai dengan dokumentasi lengkap dari komunitas.'}
          </p>
          <div className="search">
            <Search size={22} />
            <input
              type="search"
              ref={input}
              aria-label={page === 'kreator' ? 'Cari kreator' : 'Cari skrip'}
              placeholder={
                page === 'kreator' ? 'Cari nama kreator...' : 'Cari skrip, bahasa, atau kreator...'
              }
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
            {term ? (
              <button
                className="icon"
                aria-label="Hapus pencarian"
                onClick={() => {
                  setTerm('')
                  input.current?.focus()
                }}
              >
                <X size={19} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
        </div>
        {!simple && (
          <div className="machine">
            <img src="/terminal.webp" alt="" width="740" height="493" fetchPriority="high" />
          </div>
        )}
      </div>
    </section>
  )
}
export function Filters({ filter, setFilter, sort, setSort, site, used }) {
  return (
    <div className="filters">
      <div className="chips" aria-label="Kategori">
        {['Semua', ...site.categories.filter((c) => c.active || used.has(c.key)).map((c) => c.key)].map(
          (name) => (
            <button
              key={name}
              className={'chip' + (filter === name ? ' selected' : '')}
              aria-pressed={filter === name}
              onClick={(e) => {
                setFilter(name)
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  block: 'nearest',
                  inline: 'nearest',
                })
              }}
            >
              <Glyph name={name} />
              {categoryName(site, name)}
            </button>
          ),
        )}
      </div>
      <label className="sort">
        <SlidersHorizontal size={16} />
        <select aria-label="Urutkan skrip" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option>Terbaru</option>
          <option>Terlama</option>
          <option>A–Z</option>
        </select>
        <ChevronDown size={16} />
      </label>
    </div>
  )
}
const colors = {
  JavaScript: '#edc21b',
  TypeScript: '#3578c3',
  HTML: '#ed623b',
  Python: '#3279ad',
  PHP: '#8582b8',
  Go: '#21a8cc',
  Rust: '#c47043',
}
export function Meta({ item }) {
  return (
    <div className="meta">
      <span className={'tag tag' + (covers[item.category] ?? 5)}>{item.label || item.category}</span>
      <span className="lang">
        <i style={{ background: colors[item.language] || '#9581f6' }} />
        {item.language}
      </span>
    </div>
  )
}
export function Save({ item, saved, save }) {
  const text = (saved ? 'Hapus dari tersimpan' : 'Simpan') + ' ' + item.title
  return (
    <button
      aria-label={text}
      title={text}
      aria-pressed={saved}
      className={'icon save' + (saved ? ' saved' : '')}
      onClick={() => save(item.id)}
    >
      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Card({ item, saved, save, index }) {
  return (
    <article className="card">
      <div className={'cover c' + (covers[item.category] ?? 5)}>
        <img
          className="scene"
          loading={index < 3 ? 'eager' : 'lazy'}
          alt=""
          src={'/cover-' + (covers[item.category] ?? 5) + '.webp'}
          width="623"
          height="413"
        />
        <div className="sigil">
          <Glyph name={item.category} size={65} large />
        </div>
        <Save {...{ item, saved, save }} />
      </div>
      <div className="cardbody">
        <Meta item={item} />
        <h2>
          <a
            onPointerDown={() => prepareDetail(item)}
            onFocus={() => prepareDetail(item)}
            href={'#skrip/' + item.id}
          >
            {item.title}
          </a>
        </h2>
        <p>{item.description}</p>
        <div className="byline">
          <a className="author" href={'#kreator/' + encodeURIComponent(item.author)}>
            <Avatar name={item.author} />
            {item.author}
            {item.verified && <BadgeCheck size={16} color="var(--accent)" aria-label="Terverifikasi" />}
          </a>
          <span title="Lisensi">
            <Scale size={16} />
            {item.license}
          </span>
        </div>
      </div>
    </article>
  )
}
export function Creators({ rows, term }) {
  const creators = new Map()
  rows.forEach((x) => {
    let info = creators.get(x.author) || { count: 0, tags: new Set(), demo: x.demo }
    info.count++
    info.verified ||= x.verified
    info.tags.add(x.label || x.category)
    creators.set(x.author, info)
  })
  const list = [...creators].filter(([name]) =>
    name.toLowerCase().includes(term.trim().toLowerCase().replace(/^@/, '')),
  )
  return list.length ? (
    <div className="grid">
      {list.map(([name, data]) => (
        <a key={name} className="maker panel" href={'#kreator/' + encodeURIComponent(name)}>
          <Avatar name={name} size={62} />
          <h2>
            {name}
            {data.verified && (
              <BadgeCheck
                size={18}
                style={{ display: 'inline', marginLeft: 4, verticalAlign: 'middle' }}
                color="var(--accent)"
                aria-label="Terverifikasi"
              />
            )}
          </h2>
          <span>
            {data.count} skrip{data.demo ? ' contoh' : ''}
          </span>
          <p>{[...data.tags].join(' · ')}</p>
        </a>
      ))}
    </div>
  ) : (
    <Empty />
  )
}
export function Empty({ book = false, reset }) {
  return (
    <div className="empty panel">
      <div className="badge">{book ? <Bookmark /> : <FolderSearch />}</div>
      <h2>{book ? 'Belum ada skrip tersimpan' : 'Tidak ada hasil'}</h2>
      <p>
        {book
          ? 'Tekan ikon penanda di sampul skrip untuk menyimpannya.'
          : 'Coba kata kunci atau kategori lain.'}
      </p>
      {book ? (
        <a className="button main" href="#katalog">
          Lihat katalog
        </a>
      ) : (
        reset && (
          <button className="button" onClick={reset}>
            Atur ulang pencarian
          </button>
        )
      )}
    </div>
  )
}
