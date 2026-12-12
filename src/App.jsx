'use client'
import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react'
import { LoaderCircle, X } from 'lucide-react'
import { findScripts } from './model.js'
import { samples } from './samples.js'
import { call, discardDetail } from './api.js'
import { Header, Hero, Filters, Card, Creators, Empty } from './Catalog.jsx'
const Detail = lazy(() => import('./Detail.jsx'))
const Upload = lazy(() => import('./Upload.jsx'))
const read = (key, alt) => {
  try {
    return JSON.parse(localStorage.getItem('kk-' + key)) ?? alt
  } catch {
    return alt
  }
}
const store = (key, val) => {
  try {
    localStorage.setItem('kk-' + key, JSON.stringify(val))
    return true
  } catch {
    return false
  }
}
const decode = (s) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return ''
  }
}
export default function App({ initial = [], showExamples = true }) {
  const [path, setPath] = useState('katalog')
  const [loaded, setLoaded] = useState(false)
  const [raw, arg] = path.split('/')
  const page = ['katalog', 'kreator', 'tersimpan', 'unggah', 'skrip'].includes(raw) ? raw : 'katalog'
  const creator = page === 'kreator' && decode(arg || '')
  const [entries, setEntries] = useState(initial)
  const [term, setTerm] = useState('')
  const [filter, setFilter] = useState('Semua')
  const [sort, setSort] = useState('Terbaru')
  const [limit, setLimit] = useState(12)
  const [saved, setSaved] = useState([])
  const [dark, setDark] = useState(false)
  const [error, setError] = useState(false)
  const [message, setMessage] = useState('')
  const timer = useRef()
  const input = useRef(null)
  const generation = useRef(0)
  const lastList = useRef('katalog')
  const position = useRef(0)
  function notify(text) {
    clearTimeout(timer.current)
    setMessage(text)
    timer.current = setTimeout(() => setMessage(''), 3200)
  }
  async function refresh() {
    const id = ++generation.current
    try {
      const rows = []
      let cursor = ''
      do {
        const result = await call('list', null, cursor)
        if (generation.current !== id) return
        rows.push(...result.items)
        if (!cursor && result.next) {
          setEntries((prev) => {
            const seen = new Set(result.items.map((x) => x.id))
            return [...result.items, ...prev.filter((x) => !seen.has(x.id))]
          })
        }
        cursor = result.next
      } while (cursor)
      const unique = Array.from(new Map(rows.map((row) => [row.id, row])).values())
      setEntries(unique)
      setError(false)
      store('catalog', { time: Date.now(), rows: unique })
    } catch {
      if (generation.current === id) setError(true)
    } finally {
      if (generation.current === id) setLoaded(true)
    }
  }
  function changed(item) {
    discardDetail(item.id)
    if (item.state === 'pending' || item.state === 'rejected') return
    generation.current++
    setLoaded(true)
    setEntries((prev) => {
      const next = prev.filter((x) => x.id !== item.id)
      if (item.state === 'public') {
        const { id, title, author, category, stamp, license, language, description } = item
        next.unshift({ id, title, author, category, stamp, license, language, description })
      }
      store('catalog', { time: Date.now(), rows: next })
      return next
    })
  }
  useEffect(() => {
    let previous = ''
    function route() {
      const where = window.location.hash.slice(1) || 'katalog'
      const isEntry = where.startsWith('skrip/')
      const back = previous.startsWith('skrip/') && lastList.current === where
      if (isEntry && !previous.startsWith('skrip/')) position.current = window.scrollY
      if (!isEntry && !back) {
        setTerm('')
        setFilter('Semua')
        setLimit(12)
        setSort('Terbaru')
      }
      if (!isEntry) lastList.current = where
      previous = where
      setPath(where)
      requestAnimationFrame(() => window.scrollTo(0, back ? position.current : 0))
    }
    function shortcut(e) {
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) &&
        input.current
      ) {
        e.preventDefault()
        input.current.focus()
      }
      if (e.key === 'Escape' && input.current === document.activeElement) {
        setTerm('')
        input.current.blur()
      }
    }
    const data = read('catalog', null)
    if (data && Date.now() - data.time < 90000 && Array.isArray(data.rows)) setEntries(data.rows)
    setDark(!!read('dark', false))
    const bookmarks = read('saved', [])
    if (Array.isArray(bookmarks)) setSaved(bookmarks)

    route()
    refresh()
    window.addEventListener('hashchange', route)
    window.addEventListener('keydown', shortcut)
    return () => {
      generation.current++
      clearTimeout(timer.current)
      window.removeEventListener('hashchange', route)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  const rows = useMemo(
    () => (showExamples ? [...entries, ...samples] : entries),
    [entries, showExamples],
  )
  const list = useMemo(
    () =>
      findScripts(
        rows.filter(
          (x) => (!creator || x.author === creator) && (page !== 'tersimpan' || saved.includes(x.id)),
        ),
        term,
        filter,
        sort,
      ),
    [rows, page, saved, creator, term, filter, sort],
  )
  const save = (id) => {
    const remove = saved.includes(id)
    const next = remove ? saved.filter((k) => k !== id) : [...saved, id]
    setSaved(next)
    notify(
      store('saved', next)
        ? remove
          ? 'Dihapus dari tersimpan'
          : 'Skrip tersimpan di browser ini'
        : 'Penyimpanan browser tidak tersedia',
    )
  }
  const makers = page === 'kreator' && !creator
  const changeTerm = (s) => {
    setTerm(s)
    setLimit(12)
  }
  const changeFilter = (s) => {
    setFilter(s)
    setLimit(12)
  }
  const home = () => {
    setTerm('')
    setFilter('Semua')
    setLimit(12)
    setSort('Terbaru')
    window.scrollTo(0, 0)
  }
  return (
    <div
      className="app"
      onClick={(e) => {
        if (e.target.closest?.('a')?.getAttribute('href') === '#katalog' && page === 'katalog') home()
      }}
    >
      <Header
        page={page === 'skrip' ? 'katalog' : page}
        dark={dark}
        toggle={() => {
          store('dark', !dark)
          setDark(!dark)
        }}
      />
      <main>
        {page === 'skrip' || page === 'unggah' ? (
          <Suspense
            fallback={
              <div className="wait">
                <LoaderCircle className="spin" />
                Membuka halaman…
              </div>
            }
          >
            {page === 'skrip' ? (
              <Detail
                key={arg}
                id={arg}
                item={rows.find((r) => r.id === arg)}
                back={lastList.current}
                saved={saved.includes(arg)}
                {...{ notify, save }}
              />
            ) : (
              <Upload path={arg} {...{ notify, changed, entries }} />
            )}
          </Suspense>
        ) : (
          <>
            <Hero {...{ page, creator, input, term }} setTerm={changeTerm} />
            <div className="wrap catalog">
              {error && (
                <div role="alert" className="warning">
                  Pembaruan katalog belum berhasil. <button onClick={refresh}>Coba lagi</button>
                </div>
              )}
              {makers ? (
                <Creators rows={rows} term={term} />
              ) : (
                <>
                  {!(page === 'tersimpan' && !saved.length) && (
                    <Filters {...{ filter, sort, setSort }} setFilter={changeFilter} />
                  )}
                  {list.length ? (
                    <div className="grid">
                      {list.slice(0, limit).map((item, index) => (
                        <Card key={item.id} {...{ item, save, index }} saved={saved.includes(item.id)} />
                      ))}
                    </div>
                  ) : !loaded && !showExamples ? (
                    <div className="wait">Memeriksa katalog…</div>
                  ) : (
                    <Empty book={page === 'tersimpan' && !saved.length} reset={home} />
                  )}
                  {list.length > limit && (
                    <button className="button more" onClick={() => setLimit((x) => x + 12)}>
                      Tampilkan lebih banyak
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </main>
      <footer>
        <div className="wrap">
          <a href="#katalog">KodeKita</a>
          <span>Katalog skrip open source Indonesia</span>
        </div>
      </footer>
      {message && (
        <div className="toast" role="status">
          {message}
          <button aria-label="Tutup" onClick={() => setMessage('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
