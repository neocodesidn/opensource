import React, { useState, useEffect, useRef } from 'react'
import {
  X,
  Check,
  Pencil,
  EyeOff,
  Copy,
  Trash2,
  ShieldCheck,
  BadgeCheck,
  LoaderCircle,
  RotateCcw,
} from 'lucide-react'
import { Avatar } from './Icons.jsx'
import { Guide } from './Detail.jsx'
import { Editor } from './Upload.jsx'
import { Pill, Thumb } from './Desk.jsx'
import { call, getEntry } from './api.js'
import { avatarTime, categoryName, roles } from './options.js'

const titles = {
  inspect: 'Tinjau skrip',
  edit: 'Edit skrip',
  new: 'Tambah skrip',
  copy: 'Salin skrip contoh',
  member: 'Detail akun',
  report: 'Detail laporan',
}
const stampOf = (r) => ({ id: r.id, stamp: r.stamp })
function Confirm({ action, cancel, submit, busy }) {
  const [note, setNote] = useState('')
  return (
    <form
      className="admForm"
      onSubmit={(e) => {
        e.preventDefault()
        submit(action.mode, { ...action.data, note }, action.success)
      }}
    >
      <h3>{action.label}?</h3>
      <p>{action.hint}</p>
      {action.input && (
        <label className="field">
          {action.input}
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            minLength={action.required ? 5 : 0}
            maxLength={400}
            required={action.required}
          />
          <small>
            {action.required ? 'Minimal 5 karakter. ' : ''}
            {note.length}/400
          </small>
        </label>
      )}
      <div className="admActions">
        <button className="button" type="button" disabled={busy} onClick={cancel}>
          Batal
        </button>
        <button className={'button ' + (action.warn ? 'admRed' : 'main')} type="submit" disabled={busy}>
          {action.label}
        </button>
      </div>
    </form>
  )
}
function ScriptReview({ entry, data, open, notify, ask }) {
  const { state, demo, id } = entry
  const change = (state, label, hint, input = null, required = false, warn = false) =>
    ask({
      mode: demo ? 'sample' : 'moderate',
      data: demo
        ? { id, visible: state === 'public', stamp: data.site.stamp }
        : { ...stampOf(entry), state },
      success: {
        public: 'Skrip diterbitkan',
        pending: 'Skrip kembali ke antrean',
        rejected: 'Skrip ditolak',
        hidden: 'Skrip ditarik dari katalog',
      }[state],
      label,
      hint,
      input,
      required,
      warn,
    })
  return (
    <>
      <div className="admForm">
        <div className="admEntry">
          <Thumb category={entry.category} />
          <div className="admText">
            <h2>{entry.title}</h2>
            <small>
              {entry.author} · {avatarTime(entry.stamp)}
            </small>
          </div>
          <Pill state={state} />
        </div>
        <div>
          <p>{entry.description}</p>
          <p className="fine">
            {categoryName(data.site, entry.category)} · {entry.language} · {entry.license} ·{' '}
            {entry.files.length} berkas
          </p>
        </div>
        {demo && (
          <p className="info">
            Ini skrip contoh bawaan. Buat salinan untuk menyuntingnya sebagai skrip baru, atau tarik dari
            katalog.
          </p>
        )}
        {entry.note && <p className="info">{entry.note}</p>}
        <div className="admActions">
          {!demo && (
            <button
              className="button danger"
              onClick={() =>
                ask({
                  mode: 'delete',
                  data: stampOf(entry),
                  label: 'Hapus permanen',
                  hint:
                    'Skrip “' +
                    entry.title +
                    '”, kode, dan dokumentasinya akan dihapus. Tindakan ini tidak bisa dibatalkan.',
                  warn: true,
                  success: 'Skrip dihapus',
                })
              }
            >
              <Trash2 size={16} />
              Hapus
            </button>
          )}
          <button className="button" onClick={() => open({ type: demo ? 'copy' : 'edit', row: entry })}>
            {demo ? (
              <>
                <Copy size={16} />
                Buat salinan
              </>
            ) : (
              <>
                <Pencil size={16} />
                Edit
              </>
            )}
          </button>
          {state === 'pending' && (
            <button
              className="button danger"
              onClick={() =>
                change(
                  'rejected',
                  'Tolak skrip',
                  'Alasan ini akan tampil di halaman Skrip saya milik kreator.',
                  'Alasan penolakan',
                  true,
                  true,
                )
              }
            >
              <X size={16} />
              Tolak
            </button>
          )}
          {(state === 'pending' || state === 'hidden') && (
            <button
              className="button main"
              onClick={() =>
                change(
                  'public',
                  state === 'pending' ? 'Setujui dan terbitkan' : 'Terbitkan kembali',
                  'Kode dan panduan akan tersedia untuk semua pengunjung katalog.',
                )
              }
            >
              <Check size={16} />
              {state === 'pending' ? 'Setujui' : 'Terbitkan'}
            </button>
          )}
          {state === 'public' && (
            <button
              className="button"
              onClick={() =>
                change(
                  'hidden',
                  'Tarik dari katalog',
                  'Skrip bisa diterbitkan kembali dari panel admin.',
                  demo ? null : 'Catatan untuk kreator (opsional)',
                )
              }
            >
              <EyeOff size={16} />
              Tarik dari katalog
            </button>
          )}
          {state === 'rejected' && (
            <button
              className="button main"
              onClick={() =>
                change('pending', 'Tinjau ulang', 'Skrip akan kembali ke antrean moderasi.')
              }
            >
              <RotateCcw size={16} />
              Tinjau ulang
            </button>
          )}
        </div>
      </div>
      <Guide entry={entry} notify={notify} />
    </>
  )
}
function Member({ row, data, ask }) {
  const protectedUser = data.user.id === row.id || row.role === 'owner'
  const creator = row.role === 'creator'
  const change = (props, label, hint, reason = false) =>
    ask({
      mode: 'member',
      data: { ...stampOf(row), ...props },
      label,
      hint,
      input: reason ? 'Alasan tindakan' : null,
      required: reason,
      warn: reason,
      success: 'Akun ' + row.name + ' diperbarui',
    })
  return (
    <div className="admForm">
      <div className="admEntry">
        <Avatar name={row.name} size={48} />
        <div className="admText">
          <h2>{row.name}</h2>
          <small>
            {roles[row.role]}
            {row.verified ? ' · Terverifikasi' : ''}
          </small>
        </div>
        <Pill state={row.status} />
      </div>
      <div className="fine">
        ID akun <b>{row.id}</b>
        <br />
        Pembaruan terakhir pada {avatarTime(row.stamp)}
      </div>
      {protectedUser ? (
        <p className="info">Peran dan akses akun ini dilindungi.</p>
      ) : (
        <>
          {creator && (
            <div className="admGroup">
              <h3>Verifikasi dan akses</h3>
              <button
                className="button"
                onClick={() =>
                  change(
                    { op: 'verify', verified: !row.verified },
                    row.verified ? 'Cabut verifikasi' : 'Verifikasi kreator',
                    row.verified
                      ? 'Tanda verifikasi akan dihapus dari profil publik.'
                      : 'Tanda verifikasi akan ditampilkan di katalog.',
                  )
                }
              >
                <BadgeCheck size={17} />
                {row.verified ? 'Cabut verifikasi' : 'Verifikasi kreator'}
              </button>
              {row.status === 'active' && (
                <button
                  className="button"
                  onClick={() =>
                    change(
                      { op: 'status', status: 'suspended' },
                      'Tangguhkan akun',
                      'Akun tidak dapat mengirim atau mengubah skrip. Skrip yang sudah terbit tetap tersedia.',
                      true,
                    )
                  }
                >
                  Tangguhkan akun
                </button>
              )}
              {row.status !== 'blocked' && (
                <button
                  className="button danger"
                  onClick={() =>
                    change(
                      { op: 'status', status: 'blocked' },
                      'Blokir akun',
                      'Akun tidak dapat berkontribusi dan seluruh skrip miliknya akan disembunyikan dari katalog.',
                      true,
                    )
                  }
                >
                  Blokir akun
                </button>
              )}
              {row.status !== 'active' && (
                <button
                  className="button main"
                  onClick={() =>
                    change(
                      { op: 'status', status: 'active' },
                      'Aktifkan kembali',
                      'Akses kontribusi dipulihkan. Skrip dengan status terbit akan kembali terlihat.',
                    )
                  }
                >
                  Aktifkan kembali
                </button>
              )}
            </div>
          )}
          {data.user.owner && row.status === 'active' ? (
            <div className="admGroup">
              <h3>Peran akun</h3>
              <button
                className="button"
                onClick={() =>
                  change(
                    { op: 'role', role: creator ? 'admin' : 'creator' },
                    creator ? 'Jadikan Admin' : 'Cabut akses Admin',
                    creator
                      ? 'Akun ini dapat meninjau, menyunting dan menghapus skrip serta mengelola kreator, kategori, dan laporan.'
                      : 'Akun akan kembali menjadi kreator dan kehilangan akses panel admin.',
                  )
                }
              >
                <ShieldCheck size={17} />
                {creator ? 'Jadikan Admin' : 'Cabut akses Admin'}
              </button>
            </div>
          ) : (
            !creator && <p className="info">Hanya Owner yang bisa mengubah peran Admin.</p>
          )}
        </>
      )}
    </div>
  )
}
function ReportView({ row, data, open, ask }) {
  const entry = data.scripts.find((x) => x.id === row.entry)
  const resolve = (state, label) =>
    ask({
      mode: 'resolve',
      data: { ...stampOf(row), state },
      label,
      hint: 'Menutup laporan tidak mengubah status publikasi skrip.',
      input: 'Catatan penanganan',
      required: true,
      success: 'Laporan ditutup',
    })
  return (
    <div className="admForm">
      <div className="admEntry">
        <div className="admText">
          <h2>{row.title}</h2>
          <small>
            {row.reporter} · {avatarTime(row.stamp)}
          </small>
        </div>
        <Pill state={row.state} />
      </div>
      <p>{row.reason}</p>
      {entry ? (
        <button className="textlink" onClick={() => open({ type: 'inspect', row: entry })}>
          Tinjau skrip terkait
        </button>
      ) : (
        <p className="fine">Skrip tidak tersedia lagi.</p>
      )}
      {row.state === 'open' ? (
        <div className="admActions">
          <button className="button" onClick={() => resolve('dismissed', 'Abaikan laporan')}>
            Abaikan
          </button>
          <button className="button main" onClick={() => resolve('resolved', 'Selesaikan laporan')}>
            Selesaikan
          </button>
        </div>
      ) : (
        <p className="info">{row.note}</p>
      )}
    </div>
  )
}
function Category({ row, data, submit, busy }) {
  function save(e) {
    e.preventDefault()
    const v = new FormData(e.currentTarget)
    submit(
      'category',
      { key: row?.key || '', name: v.get('name'), active: v.has('active'), stamp: data.site.stamp },
      'Kategori disimpan',
    )
  }
  return (
    <form className="admForm" onSubmit={save}>
      <label className="field">
        Nama kategori
        <input
          type="text"
          name="name"
          defaultValue={row?.name || ''}
          required
          minLength={2}
          maxLength={32}
          placeholder="Misalnya, Bot LINE"
        />
      </label>
      <label className="admCheck">
        <input name="active" type="checkbox" defaultChecked={row?.active ?? true} />
        Aktif untuk unggahan baru
      </label>
      <p className="fine">
        Hilangkan centang untuk mengarsipkan kategori. Skrip yang sudah terbit tetap bisa dicari.
      </p>
      <button type="submit" className="button main" disabled={busy}>
        Simpan kategori
      </button>
    </form>
  )
}
export default function AdminDialog({ data, dialog, open, notify, close, complete, toast }) {
  const { type, row } = dialog
  const [entry, setEntry] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const [action, ask] = useState(null)
  const ref = useRef(null),
    content = useRef(null)
  const wide = !action && ['inspect', 'new', 'edit', 'copy'].includes(type)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = overflow
    }
  }, [])
  useEffect(() => {
    let valid = true
    if (type === 'inspect') {
      const promise = row.demo ? getEntry(row) : call('inspect', null, row.id)
      promise
        .then((r) => {
          if (valid) setEntry(r)
        })
        .catch((e) => {
          if (valid) setError(e.message)
        })
    }
    return () => {
      valid = false
    }
  }, [])
  useEffect(() => {
    content.current.scrollTop = 0
    setError('')
  }, [action])
  async function submit(mode, payload, success) {
    setBusy(true)
    setError('')
    try {
      await call(mode, payload)
      complete(success)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const title = action
    ? 'Konfirmasi'
    : type === 'category'
      ? row
        ? 'Edit kategori'
        : 'Tambah kategori'
      : titles[type]
  return (
    <dialog
      ref={ref}
      aria-labelledby="admDialogTitle"
      className={'admDialog' + (wide ? ' wide' : '')}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) action ? ask(null) : close()
      }}
    >
      <div className="admModalHeading">
        <h2 id="admDialogTitle">{title}</h2>
        <button disabled={busy} aria-label="Tutup" className="icon" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <div className="admScroll" ref={content}>
        {action ? (
          <Confirm {...{ action, submit, busy }} cancel={() => ask(null)} />
        ) : (
          <>
            {type === 'category' && <Category {...{ row, data, submit, busy }} />}
            {type === 'report' && <ReportView {...{ row, data, open, ask }} />}
            {type === 'member' && <Member {...{ row, data, ask }} />}
            {type === 'inspect' &&
              (entry ? (
                <ScriptReview {...{ data, entry, notify, open, ask }} />
              ) : (
                !error && (
                  <div className="wait">
                    <LoaderCircle className="spin" />
                    Memuat skrip…
                  </div>
                )
              ))}
            {['new', 'edit', 'copy'].includes(type) && (
              <Editor
                session={data}
                notify={notify}
                existing={type === 'edit' ? row : null}
                copy={
                  type === 'copy'
                    ? {
                        ...row,
                        title: (row.title + ' (salinan)').slice(0, 75),
                        category: data.site.categories.some((x) => x.active && x.key === row.category)
                          ? row.category
                          : data.site.categories.find((c) => c.active).key,
                      }
                    : null
                }
                done={() => complete(type === 'edit' ? 'Perubahan disimpan' : 'Skrip diterbitkan')}
              />
            )}
          </>
        )}
        {error && (
          <div className="warning" role="alert">
            {error}
          </div>
        )}
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </dialog>
  )
}
