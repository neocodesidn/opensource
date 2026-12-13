import { useState, useEffect, useRef } from 'react'
import {
  CloudUpload,
  ChevronDown,
  FileCode2,
  FolderOpen,
  ShieldCheck,
  Trash2,
  LoaderCircle,
} from 'lucide-react'
import { categories, languages, licenses, validate, docs, checkFiles } from './model.js'
import { call } from './api.js'
import { Guide } from './Detail.jsx'
import { defaults, categoryName, states, roles } from './options.js'
import { Avatar } from './Icons.jsx'
const initial = () => ({
  title: '',
  description: '',
  category: categories[0],
  language: languages[0],
  license: 'MIT',
  files: [{ path: 'index.js', text: '' }],
  agree: false,
  ...Object.fromEntries(docs.map(([key]) => [key, ''])),
})
const tabs = ['Informasi', 'Kode', 'Panduan', 'Pratinjau']
function Select({ title, items, value, onChange, display = (v) => v }) {
  return (
    <label className="field">
      {title}
      <span className="pick">
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {items.map((s) => (
            <option key={s} value={s}>
              {display(s)}
            </option>
          ))}
        </select>
        <ChevronDown />
      </span>
    </label>
  )
}
export function Editor({ session, done, notify, existing = null, copy = null }) {
  const cfg = session.site || defaults
  const choices = cfg.categories
    .filter((c) => c.active || c.key === existing?.category)
    .map((c) => c.key)
  const [form, setForm] = useState(() => ({
    ...initial(),
    category: choices[0],
    ...(existing || copy || {}),
    agree: false,
  }))
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [file, setFile] = useState(0)
  const formStart = useRef(null)
  const [restored, setRestored] = useState(false)
  const { user, login, provider } = session
  function update(k, v) {
    setForm((old) => ({ ...old, [k]: v }))
    setError('')
  }
  function setSource(k, v) {
    update(
      'files',
      form.files.map((f, i) => (i === file ? { ...f, [k]: v } : f)),
    )
  }
  useEffect(() => {
    if (!user || existing || copy || session.scripts) return
    try {
      const draft = JSON.parse(sessionStorage.getItem('kk-draft') || 'null')
      if (draft) {
        setForm({
          ...draft,
          category: choices.includes(draft.category) ? draft.category : choices[0],
          agree: false,
        })
        setRestored(true)
        sessionStorage.removeItem('kk-draft')
      }
    } catch {}
  }, [user])
  function remember(event) {
    try {
      sessionStorage.setItem('kk-draft', JSON.stringify(form))
    } catch {
      event.preventDefault()
      setError('Draf tidak dapat disimpan selama login. Salin dahulu isinya ke perangkatmu.')
    }
  }
  function go(target) {
    try {
      if (target > step) {
        if (form.title.trim().length < 3) throw Error('Tulis judul minimal 3 karakter.')
        if (form.description.trim().length < 20) throw Error('Tulis deskripsi minimal 20 karakter.')
        if (target >= 2) checkFiles(form.files)
        if (target === 3) validate(form, choices, cfg.limitKB)
      }
      setError('')
      setStep(target)
      formStart.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (e) {
      setError(e.message)
    }
  }
  async function importFiles(selection) {
    setBusy(true)
    setError('')
    try {
      const { readFiles } = await import('./files.js')
      const files = await readFiles(selection)
      setFile(0)
      update('files', files)
      notify(files.length + ' berkas berhasil dibaca')
    } catch (e) {
      setError(
        e.message?.includes('ZIP') || e.message?.includes('berkas') || e.message?.includes('kode')
          ? e.message
          : 'Berkas tidak dapat dibaca. Gunakan teks UTF-8 atau ZIP yang valid.',
      )
    } finally {
      setBusy(false)
    }
  }
  async function submit() {
    if (busy) return
    if (step < 3) return go(step + 1)
    if (!user) {
      setError('Masuk dahulu untuk mengirim skrip.')
      return
    }
    if (!form.agree) {
      setError('Centang konfirmasi sebelum mengirim.')
      return
    }
    setBusy(true)
    setError('')
    try {
      validate(form, choices, cfg.limitKB)
      const row = await call(existing ? 'edit' : 'submit', form)
      done(row)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const src = form.files[file] || form.files[0]
  return (
    <div ref={formStart} className="formbody">
      <div className="stage">
        {tabs.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-current={step === i ? 'step' : undefined}
            onClick={() => go(i)}
          >
            {label}
          </button>
        ))}
      </div>
      {existing && !user?.admin && (
        <p className="info" style={{ marginBottom: 16 }}>
          Setelah dikirim, revisi akan masuk antrean. Versi sebelumnya hilang dari katalog sampai revisi
          disetujui.
        </p>
      )}
      {!user && (
        <div className="info" style={{ marginBottom: 20 }}>
          {login ? (
            <>
              Kamu bisa menyiapkan draf terlebih dahulu.{' '}
              <a className="textlink" target="_top" onClick={remember} href={login}>
                Masuk dengan {provider}
              </a>{' '}
              untuk mengirim skrip.
            </>
          ) : (
            'Unggahan belum aktif. Pengelola perlu menyiapkan akses GitHub dan database.'
          )}
        </div>
      )}
      {restored && (
        <p className="small">Drafmu dipulihkan. Periksa kembali setiap bagian sebelum mengirim.</p>
      )}
      <fieldset disabled={busy}>
        {step === 0 && (
          <div className="fields">
            <label className="field full">
              Judul skrip
              <input
                placeholder="Contoh: Bot Pengingat Kelas"
                value={form.title}
                maxLength={75}
                onChange={(e) => update('title', e.target.value)}
              />
            </label>
            <label className="field full">
              Deskripsi singkat
              <textarea
                placeholder="Jelaskan kegunaan dan fitur utama skrip ini."
                value={form.description}
                maxLength={180}
                onChange={(e) => update('description', e.target.value)}
              />
              <small>Minimal 20 karakter · {form.description.length}/180</small>
            </label>
            <Select
              title="Kategori"
              items={choices}
              display={(v) => categoryName(cfg, v)}
              value={form.category}
              onChange={(s) => update('category', s)}
            />
            <Select
              title="Bahasa utama"
              items={languages}
              value={form.language}
              onChange={(s) => update('language', s)}
            />
            <Select
              title="Lisensi open source"
              items={licenses}
              value={form.license}
              onChange={(s) => update('license', s)}
            />
            <p className="small" style={{ alignSelf: 'end' }}>
              Baca{' '}
              <a
                className="textlink"
                href={'https://spdx.org/licenses/' + form.license + '.html'}
                rel="noreferrer"
                target="_blank"
              >
                ketentuan {form.license}
              </a>{' '}
              dan sertakan naskah lisensi dalam berkas LICENSE.txt.
            </p>
          </div>
        )}
        {step === 1 && (
          <div className="stack">
            <label
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (!busy) importFiles(e.dataTransfer.files)
              }}
            >
              <CloudUpload size={28} />
              <b>Pilih berkas kode atau satu ZIP</b>
              <span className="small">
                Maks. 50 berkas teks UTF-8, total {cfg.limitKB} KiB setelah diekstrak. Pilihan baru
                mengganti kode di bawah.
              </span>
              <input
                aria-label="Pilih berkas"
                type="file"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || [])
                  e.target.value = ''
                  if (files.length) importFiles(files)
                }}
              />
            </label>
            <p className="small">
              Bisa juga langsung menempel kode. Hapus token, kata sandi, folder .git, dan node_modules.
              Untuk konfigurasi, gunakan .env.example dengan nilai kosong.
            </p>
            {form.files.length > 1 && (
              <Select
                title="Berkas aktif"
                items={form.files.map((f) => f.path)}
                value={src.path}
                onChange={(s) => setFile(form.files.findIndex((f) => f.path === s))}
              />
            )}
            <label className="field">
              Nama berkas
              <input
                value={src.path}
                onChange={(e) => setSource('path', e.target.value)}
                maxLength={160}
              />
            </label>
            <label className="field">
              Kode sumber
              <textarea
                className="code"
                spellCheck="false"
                value={src.text}
                placeholder="Tempel kode di sini..."
                onChange={(e) => setSource('text', e.target.value)}
              />
            </label>
          </div>
        )}
        {step === 2 && (
          <div>
            <p className="info" style={{ marginBottom: 20 }}>
              Isi tiap bagian minimal 10 karakter. Apit perintah dengan tiga tanda backtick (```) di
              baris tersendiri agar bisa disalin.
            </p>
            {docs.map(([key, label, hint]) => (
              <label key={key} className="field">
                {label}
                <textarea
                  maxLength={6000}
                  placeholder={hint}
                  value={form[key]}
                  onChange={(e) => update(key, e.target.value)}
                />
              </label>
            ))}
          </div>
        )}
        {step === 3 && (
          <div className="stack">
            <div>
              <h2>{form.title}</h2>
              <p style={{ overflowWrap: 'anywhere' }}>{form.description}</p>
              <p className="fine">
                {categoryName(cfg, form.category)} · {form.language} · {form.license} ·{' '}
                {form.files.length} berkas
              </p>
            </div>
            <Guide entry={form} notify={notify} />
            <label className="check">
              <input
                type="checkbox"
                checked={form.agree}
                onChange={(e) => update('agree', e.target.checked)}
              />
              Saya berhak membagikan kode ini dengan lisensi {form.license}, sudah menyertakan atribusi
              yang diperlukan, dan telah menghapus data rahasia.
            </label>
            {user && !user.instant && (
              <p className="small">
                Admin akan memeriksa kode dan panduan sebelum skrip tampil di katalog.
              </p>
            )}
          </div>
        )}
        {error && (
          <div className="warning" style={{ marginTop: 16 }} role="alert">
            {error}
          </div>
        )}
        <div className="formfoot">
          {step ? (
            <button type="button" className="button" onClick={() => go(step - 1)}>
              Kembali
            </button>
          ) : (
            <span />
          )}
          {step === 3 && !user && login ? (
            <a href={login} target="_top" onClick={remember} className="button main">
              Masuk dengan {provider}
            </a>
          ) : (
            <button type="button" className="button main" onClick={submit}>
              {busy
                ? 'Memproses…'
                : step < 3
                  ? 'Lanjut'
                  : user?.instant
                    ? existing
                      ? 'Simpan perubahan'
                      : 'Terbitkan skrip'
                    : 'Kirim untuk ditinjau'}
            </button>
          )}
        </div>
      </fieldset>
    </div>
  )
}
function Mine({ session, notify, changed, edit, version }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [target, setTarget] = useState('')
  const [reload, setReload] = useState(0)
  useEffect(() => {
    let ok = true
    call('mine')
      .then((r) => {
        if (ok) setRows(r.items)
      })
      .catch((e) => {
        if (ok) setError(e.message)
      })
    return () => {
      ok = false
    }
  }, [version, reload])
  async function action(row, remove) {
    setBusy(true)
    setError('')
    try {
      if (remove) {
        const result = await call('delete', { id: row.id, stamp: row.stamp })
        setRows((old) => old.filter((x) => x.id !== row.id))
        changed(result)
        notify('Skrip dihapus')
      } else edit(await call('inspect', null, row.id))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="formbody stack">
      {error && (
        <div className="warning">
          {error}{' '}
          <button
            onClick={() => {
              setError('')
              setReload((n) => n + 1)
            }}
          >
            Muat ulang
          </button>
        </div>
      )}
      {!rows && !error && <p>Memuat kiriman…</p>}
      {rows?.length === 0 && <p>Belum ada kiriman. Pilih Skrip baru untuk berkontribusi.</p>}
      {rows?.map((r) => (
        <div className="reviewrow" key={r.id}>
          <div className="rowTop">
            <div>
              <h3>{r.title}</h3>
              <p className="small">
                {states[r.state]} · {categoryName(session.site || defaults, r.category)}
              </p>
            </div>
            <div className="choice">
              {r.state === 'public' && (
                <a href={'#skrip/' + r.id} className="button">
                  Buka
                </a>
              )}
              <button className="button" disabled={busy} onClick={() => action(r, false)}>
                Edit
              </button>
              <button
                className="icon danger"
                title="Hapus"
                aria-label={'Hapus ' + r.title}
                onClick={() => setTarget(r.id)}
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
          {r.note && (
            <p className="info" style={{ marginTop: 12 }}>
              Catatan moderator — {r.note}
            </p>
          )}
          {target === r.id && (
            <div className="stack" style={{ marginTop: 16 }}>
              <p>Hapus skrip dan seluruh berkasnya secara permanen?</p>
              <div className="choice">
                <button className="button" onClick={() => setTarget('')}>
                  Batal
                </button>
                <button className="button danger" disabled={busy} onClick={() => action(r, true)}>
                  Ya, hapus
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
export default function Upload({ path, notify, changed }) {
  const [session, setSession] = useState(null)
  const [editing, setEditing] = useState(null)
  const [tab, setTab] = useState('new')
  const [error, setError] = useState('')
  const [last, setLast] = useState(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    setError('')
    call('me')
      .then((s) => {
        if (active) setSession(s)
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    return () => {
      active = false
    }
  }, [retry])
  function done(row) {
    changed(row)
    setLast(row)
    setEditing(null)
    setTab('mine')
    window.scrollTo(0, 0)
  }
  const { user, logout } = session || {}
  async function signout() {
    try {
      const res = await fetch(logout, { method: 'POST', headers: { 'X-KodeKita': '1' } })
      if (!res.ok) throw Error()
      location.reload()
    } catch {
      notify('Gagal keluar. Coba lagi.')
    }
  }
  return (
    <div className="wrap interior">
      <div className="crumb">
        <a href="#katalog">Katalog</a> / Kontribusi
      </div>
      <div className="formhead">
        <div>
          <h1>Unggah Skrip</h1>
          <p className="introtext">Bagikan kode dan panduan yang bisa langsung diikuti.</p>
        </div>
        {user && (
          <div className="account">
            <Avatar name={user.name} />
            {user.name} · {roles[user.role]}
            {user.admin && (
              <a className="button" href="/admin">
                <ShieldCheck size={16} />
                Dashboard
              </a>
            )}
            {logout && (
              <button onClick={signout} className="textlink">
                Keluar
              </button>
            )}
          </div>
        )}
      </div>
      {path === 'gagal' && <p className="warning">Login belum berhasil. Coba masuk kembali.</p>}
      {error && (
        <p className="warning">
          {error} <button onClick={() => setRetry((n) => n + 1)}>Coba lagi</button>
        </p>
      )}
      {last && (
        <div className="info">
          {last.state !== 'pending' && last.state !== 'public' ? (
            'Perubahan disimpan.'
          ) : last.state === 'public' ? (
            <>
              Skrip sudah terbit.{' '}
              <a className="textlink" href={'#skrip/' + last.id}>
                Buka dokumentasi
              </a>
            </>
          ) : (
            'Skrip terkirim dan menunggu tinjauan admin.'
          )}
        </div>
      )}
      {!session && !error ? (
        <div className="wait">
          <LoaderCircle className="spin" />
          Membuka formulir…
        </div>
      ) : session?.user?.status && session.user.status !== 'active' ? (
        <p className="warning">Akses kontribusi akunmu dinonaktifkan oleh moderator.</p>
      ) : (
        session && (
          <div className="formpanel panel">
            <div className="tabs">
              {[
                ['new', editing ? 'Edit skrip' : 'Skrip baru', FileCode2],
                ...(user ? [['mine', 'Skrip saya', FolderOpen]] : []),
              ].map(([key, title, Icon]) => (
                <button
                  key={key}
                  aria-pressed={tab === key}
                  onClick={() => {
                    setTab(key)
                    setLast(null)
                  }}
                >
                  <Icon size={18} />
                  {title}
                </button>
              ))}
            </div>
            <div hidden={tab !== 'new'}>
              {editing && (
                <button
                  className="textlink"
                  style={{ marginTop: 20 }}
                  onClick={() => {
                    setEditing(null)
                    setTab('mine')
                  }}
                >
                  Batalkan edit
                </button>
              )}
              <Editor
                key={editing?.id || last?.id || 'new'}
                existing={editing}
                {...{ session, done, notify }}
              />
            </div>
            {tab !== 'new' && (
              <Mine
                {...{ session, notify, changed }}
                edit={(item) => {
                  setEditing(item)
                  setTab('new')
                  setLast(null)
                  window.scrollTo(0, 0)
                }}
                version={last?.id}
              />
            )}
          </div>
        )
      )}
    </div>
  )
}
