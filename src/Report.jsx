import { useState } from 'react'
import { Flag } from 'lucide-react'
import { call } from './api.js'

export function Report({ entry, notify }) {
  const [open, setOpen] = useState(false),
    [session, setSession] = useState(null)
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  async function start() {
    setOpen(true)
    setError('')
    try {
      setSession(await call('me'))
    } catch (e) {
      setError(e.message)
    }
  }
  async function send(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const reason = new FormData(e.currentTarget).get('reason')
    try {
      await call('report', { id: entry.id, reason })
      setOpen(false)
      notify('Laporan terkirim ke admin')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="reportBox">
      {!open ? (
        <button type="button" className="textlink" onClick={start}>
          <Flag size={16} />
          Laporkan skrip
        </button>
      ) : (
        <form onSubmit={send} className="panel">
          <h3>Laporkan skrip</h3>
          {session?.user ? (
            <label className="field">
              Apa yang bermasalah pada {entry.title}?
              <textarea
                required
                name="reason"
                placeholder="Jelaskan masalahnya agar admin bisa memeriksa."
                minLength={10}
                maxLength={800}
                rows={4}
              />
              <small>Minimal 10 karakter. Hindari menuliskan data pribadi atau token.</small>
            </label>
          ) : session?.login ? (
            <p>Masuk dengan {session.provider} untuk melaporkan skrip ini.</p>
          ) : (
            !error && <p>{session ? 'Login belum dikonfigurasi.' : 'Memeriksa akun…'}</p>
          )}
          {error && (
            <div role="alert" className="warning">
              {error}
            </div>
          )}
          <div className="actions">
            <button type="button" disabled={busy} className="button" onClick={() => setOpen(false)}>
              Batal
            </button>
            {session?.user ? (
              <button className="button main" disabled={busy}>
                {busy ? 'Mengirim…' : 'Kirim laporan'}
              </button>
            ) : (
              session?.login && (
                <a
                  className="button main"
                  href={
                    session.provider === 'GitHub'
                      ? session.login + '&return=skrip/' + encodeURIComponent(entry.id)
                      : session.login
                  }
                  target="_top"
                >
                  Masuk
                </a>
              )
            )}
          </div>
        </form>
      )}
    </div>
  )
}
