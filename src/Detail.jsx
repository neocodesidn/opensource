import { useState, useEffect } from 'react'
import { Copy, Check, BookOpen, CodeXml, Link2, Download, LoaderCircle, ChevronDown } from 'lucide-react'
import { docs } from './model.js'
import { Meta, Save } from './Catalog.jsx'
import { Avatar } from './Icons.jsx'
import { categoryName } from './options.js'
import { Report } from './Report.jsx'
import { getEntry, call } from './api.js'
function CopyButton({ text, notify, link }) {
  const [done, setDone] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(link ? window.location.href : text)
      setDone(true)
      setTimeout(() => setDone(false), 1800)
      if (link) notify('Tautan disalin')
    } catch {
      notify('Pilih teks secara manual untuk menyalinnya.')
    }
  }
  const Icon = done ? Check : link ? Link2 : Copy
  return (
    <button
      title={link ? 'Salin tautan' : 'Salin kode'}
      aria-label={link ? 'Salin tautan' : 'Salin kode'}
      className="icon"
      onClick={copy}
    >
      <Icon size={17} />
    </button>
  )
}
function Code({ text, name, notify }) {
  return (
    <div className="snippet">
      <div>
        <span>{name}</span>
        <CopyButton {...{ text, notify }} />
      </div>
      <pre tabIndex="0">
        <code>{text}</code>
      </pre>
    </div>
  )
}
function Prose({ value, notify }) {
  return value.split(/```/g).map((s, i) => {
    if (i % 2 === 1) {
      const [type, ...parts] = s.split('\n')
      return (
        <Code
          key={i}
          name={type.trim() || 'Perintah'}
          text={parts.length ? parts.join('\n').trimEnd() : s}
          notify={notify}
        />
      )
    }
    return s.trim() ? (
      <p key={i}>
        {s
          .trim()
          .split(/(`[^`\n]+`)/g)
          .map((str, j) => (j % 2 === 1 ? <code key={j}>{str.slice(1, -1)}</code> : str))}
      </p>
    ) : null
  })
}
export function Guide({ entry, notify }) {
  const [source, setSource] = useState(false)
  const [active, setActive] = useState(0)
  const file = entry.files[active] || entry.files[0]
  return (
    <div className="guide panel">
      <div className="tabs">
        <button aria-pressed={!source} onClick={() => setSource(false)}>
          <BookOpen size={18} />
          Dokumentasi
        </button>
        <button aria-pressed={source} onClick={() => setSource(true)}>
          <CodeXml size={19} />
          Kode sumber
        </button>
      </div>
      {source ? (
        <section className="source">
          {entry.files.length > 1 && (
            <label className="field">
              Pilih berkas
              <div className="pick">
                <select value={active} onChange={(e) => setActive(+e.target.value)}>
                  {entry.files.map((f, i) => (
                    <option key={f.path} value={i}>
                      {f.path}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </div>
            </label>
          )}
          <Code text={file.text} name={file.path} notify={notify} />
          <p className="fine">
            Periksa isi kode dan dependensinya sebelum menjalankannya di perangkatmu.
          </p>
        </section>
      ) : (
        <div className="manual">
          <aside>
            <b>Isi panduan</b>
            {docs.map(([key, title]) => (
              <button
                key={key}
                onClick={() =>
                  document.getElementById('doc-' + key)?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                {title}
              </button>
            ))}
          </aside>
          <div className="chapters">
            {docs.map(([key, title]) => (
              <section id={'doc-' + key} key={key}>
                <h2>{title}</h2>
                <Prose value={entry[key]} notify={notify} />
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
export default function Detail({ id, item, back, saved, save, notify, site }) {
  const [entry, setEntry] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const view = entry || item
  useEffect(() => {
    let stop = false
    setError('')
    getEntry(item || { id })
      .then((x) => {
        if (!stop) setEntry(x)
      })
      .catch((e) => {
        if (!stop) setError(e.message)
      })
    return () => {
      stop = true
    }
  }, [id, item?.demo, retry])
  const download = async () => {
    try {
      ;(await import('./files.js')).download(entry)
      call('event', { kind: 'download', id: entry.id }).catch(() => {})
    } catch {
      notify('Gagal menyiapkan ZIP. Coba lagi.')
    }
  }
  return (
    <div className="wrap interior">
      <div className="crumb">
        <a href={'#' + back}>
          {back === 'tersimpan'
            ? 'Tersimpan'
            : back.startsWith('kreator')
              ? 'Kreator'
              : back.startsWith('unggah')
                ? 'Kontribusi'
                : 'Katalog'}
        </a>{' '}
        / Detail skrip
      </div>
      {view && (
        <div className="intro">
          <div>
            <Meta item={{ ...view, label: categoryName(site, view.category) }} />
            <h1>{view.title}</h1>
            <p>{view.description}</p>
            <div className="credits">
              <a className="author" href={'#kreator/' + encodeURIComponent(view.author)}>
                <Avatar name={view.author} />
                {view.author}
                {view.verified ? ' ✓' : ''}
              </a>
              <a
                href={'https://spdx.org/licenses/' + view.license + '.html'}
                target="_blank"
                rel="noreferrer"
              >
                Lisensi {view.license}
              </a>
              {view.demo && <span>Proyek contoh</span>}
            </div>
          </div>
          <div className="actions">
            <Save item={view} {...{ saved, save }} />
            <CopyButton link notify={notify} />
            <button className="button main" disabled={!entry} onClick={download}>
              <Download size={18} />
              Unduh ZIP
            </button>
          </div>
        </div>
      )}
      {error ? (
        <div className="warning">
          {error} <button onClick={() => setRetry((n) => n + 1)}>Coba lagi</button>
        </div>
      ) : entry ? (
        <>
          <Guide entry={entry} notify={notify} />
          <Report key={entry.id} entry={entry} notify={notify} />
        </>
      ) : (
        <div className="wait">
          <LoaderCircle className="spin" />
          Membuka dokumentasi…
        </div>
      )}
    </div>
  )
}
