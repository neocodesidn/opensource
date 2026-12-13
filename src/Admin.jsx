'use client'
import React, { useState, useEffect, useRef } from 'react'
import {
  LayoutDashboard,
  ClipboardCheck,
  Files,
  Users,
  Layers,
  Flag,
  Settings,
  History,
  ArrowUpRight,
  ChevronRight,
  Plus,
  Sun,
  Moon,
  RefreshCw,
  X,
  Menu,
  LogOut,
  ShieldCheck,
  LoaderCircle,
} from 'lucide-react'
import { Avatar } from './Icons.jsx'
import { roles } from './options.js'
import { samples } from './samples.js'
import { call } from './api.js'
import { Overview, ScriptDesk, People, Categories, Reports, Audit, Preferences } from './Desk.jsx'
import AdminDialog from './AdminDialog.jsx'
import './admin.css'

const menu = [
  ['ringkasan', 'Ringkasan', LayoutDashboard, Overview],
  ['moderasi', 'Moderasi', ClipboardCheck, ScriptDesk],
  ['skrip', 'Skrip', Files, ScriptDesk],
  ['kreator', 'Kreator', Users, People],
  ['kategori', 'Kategori', Layers, Categories],
  ['laporan', 'Laporan', Flag, Reports],
  ['pengaturan', 'Pengaturan', Settings, Preferences],
  ['aktivitas', 'Log aktivitas', History, Audit],
]
const today = () =>
  new Date().toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
function Logout({ url, compact = false }) {
  const [error, setError] = useState(false)
  async function signout() {
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'X-KodeKita': '1' } })
      if (!res.ok) throw Error()
      location.replace('/')
    } catch {
      setError(true)
    }
  }
  return (
    <button
      className={compact ? 'icon mode' : 'button'}
      onClick={signout}
      aria-label="Keluar"
      title="Keluar"
    >
      {error ? 'Ulangi' : compact ? <LogOut size={17} /> : 'Keluar dari akun'}
    </button>
  )
}
function Gate({ session, error, retry }) {
  const { user, provider, login, logout } = session || {}
  return (
    <div className="admGate">
      <section className="panel">
        <img src={session?.site?.logo || '/favicon.svg'} alt="" width="50" height="50" />
        <h1>Panel admin</h1>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="button" onClick={retry}>
              Coba lagi
            </button>
          </>
        ) : !session ? (
          <div role="status" className="wait">
            <LoaderCircle className="spin" />
            Memeriksa akses…
          </div>
        ) : user ? (
          <>
            <p>
              Akun <b>{user.name}</b> belum memiliki akses ke panel ini. Hubungi Owner untuk meminta
              peran Admin.
            </p>
            {logout && <Logout url={logout} />}
          </>
        ) : login ? (
          <>
            <p>Masuk dengan akun Owner atau Admin untuk mengelola katalog.</p>
            <a
              className="button main"
              target="_top"
              href={login + (provider === 'GitHub' ? '&return=admin' : '')}
            >
              Masuk dengan {provider}
            </a>
          </>
        ) : (
          <p>Hubungkan database dan atur login di server untuk mengakses panel.</p>
        )}
        <a className="textlink" href="/">
          Kembali ke katalog
        </a>
      </section>
    </div>
  )
}
export default function Admin() {
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false)
  const [dark, setDark] = useState(false),
    [drawer, setDrawer] = useState(false)
  const [page, setPage] = useState('ringkasan'),
    [dialog, setDialog] = useState(null),
    [toast, setToast] = useState('')
  const [filter, setFilter] = useState(''),
    [days, setDays] = useState(7)
  const timer = useRef(null),
    seq = useRef(0),
    toggleRef = useRef(null),
    sideRef = useRef(null)
  const notify = (text) => {
    clearTimeout(timer.current)
    setToast(text)
    timer.current = setTimeout(() => setToast(''), 3400)
  }
  async function refresh() {
    const id = ++seq.current
    setError('')
    setLoading(true)
    try {
      let panel
      try {
        panel = await call('panel')
      } catch (e) {
        if (![401, 403, 503].includes(e.status)) throw e
        const me = await call('me', null, 'admin')
        if (me.user?.admin) throw e
        if (id === seq.current) {
          setData(me)
          setDialog(null)
        }
        return
      }
      if (id !== seq.current) return
      let { items, next } = panel.entries
      while (next) {
        const extra = await call('admin-list', null, next)
        if (id !== seq.current) return
        items.push(...extra.items)
        next = extra.next
      }
      const scripts = Array.from(new Map(items.map((x) => [x.id, x])).values())
      if (panel.examplesOn)
        scripts.push(
          ...samples.map((x) => ({ ...x, state: panel.site.off.includes(x.id) ? 'hidden' : 'public' })),
        )
      if (id === seq.current)
        setData({ ...panel, scripts, totals: new Map(panel.counts.map((x) => [x.target, x.hits])) })
    } catch (e) {
      if (id === seq.current) {
        setData(null)
        setDialog(null)
        setError(e.message)
      }
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }
  function complete(message) {
    try {
      localStorage.removeItem('kk-catalog')
    } catch {}
    setDialog(null)
    notify(message)
    refresh()
  }
  useEffect(() => {
    try {
      setDark(JSON.parse(localStorage.getItem('kk-dark')) === true)
    } catch {}
    function route() {
      setPage(location.hash.slice(1) || 'ringkasan')
      setDrawer(false)
      setDialog(null)
      window.scrollTo(0, 0)
    }
    function returned(e) {
      if (e.persisted) refresh()
    }
    route()
    refresh()
    window.addEventListener('hashchange', route)
    window.addEventListener('pageshow', returned)
    const large = window.matchMedia('(min-width: 1051px)')
    const resize = () => {
      if (large.matches) setDrawer(false)
    }
    large.addEventListener('change', resize)
    return () => {
      seq.current++
      clearTimeout(timer.current)
      large.removeEventListener('change', resize)
      window.removeEventListener('hashchange', route)
      window.removeEventListener('pageshow', returned)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    if (!drawer) return
    sideRef.current?.querySelector('button')?.focus()
    function keyboard(e) {
      if (e.key === 'Escape') {
        setDrawer(false)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('keydown', keyboard)
    return () => document.removeEventListener('keydown', keyboard)
  }, [drawer])
  const options = menu.filter(([key]) => key !== 'pengaturan' || data?.user?.owner)
  const [key, label, , Section] = options.find(([k]) => page === k) || menu[0]
  useEffect(() => {
    document.title = label + ' · Admin · ' + (data?.site?.name || 'KodeKita')
  }, [data, label])
  if (!data?.scripts) return <Gate {...{ session: data, error, retry: refresh }} />
  const { site, user, scripts, reports } = data
  const counts = {
    moderasi: scripts.filter((x) => x.state === 'pending').length,
    laporan: reports.filter((x) => x.state === 'open').length,
  }
  function browse(category = '') {
    setFilter(category)
    location.hash = 'skrip'
  }
  const shared = {
    data,
    open: setDialog,
    notify,
    complete,
    browse,
    days,
    setDays,
    filter,
    setFilter,
    section: key,
    loading,
  }
  const add = key === 'kategori' ? 'category' : ['ringkasan', 'skrip'].includes(key) ? 'new' : null
  function toggleMode() {
    setDark(!dark)
    try {
      localStorage.setItem('kk-dark', JSON.stringify(!dark))
    } catch {}
  }
  return (
    <div className="adm">
      {drawer && (
        <button className="admShade" aria-label="Tutup navigasi" onClick={() => setDrawer(false)} />
      )}
      <div
        ref={sideRef}
        className={'admSide' + (drawer ? ' show' : '')}
        role="navigation"
        aria-label="Panel admin"
      >
        <div className="admLogo">
          <a className="brand" href="#ringkasan" onClick={() => setDrawer(false)}>
            <img src={site.logo || '/favicon.svg'} width="38" height="38" alt="" />
            {site.name === 'KodeKita' ? (
              <>
                Kode<span>Kita</span>
              </>
            ) : (
              <strong className="brandCustom">{site.name}</strong>
            )}
          </a>
          <button className="icon admMobile" aria-label="Tutup menu" onClick={() => setDrawer(false)}>
            <X size={19} />
          </button>
        </div>
        <div className="admLinks">
          {options.map(([k, title, Icon]) => (
            <React.Fragment key={k}>
              {(k === 'ringkasan' || k === (user.owner ? 'pengaturan' : 'aktivitas')) && (
                <small>{k === 'ringkasan' ? 'Menu utama' : 'Sistem'}</small>
              )}
              <a
                aria-current={key === k ? 'page' : undefined}
                href={'#' + k}
                onClick={() => {
                  setDrawer(false)
                  setFilter('')
                }}
              >
                <Icon size={19} strokeWidth={1.9} />
                {title}
                {!!counts[k] && <b>{counts[k]}</b>}
              </a>
            </React.Fragment>
          ))}
        </div>
        <a className="admView" href="/">
          <span>
            Buka katalog <ArrowUpRight size={17} />
          </span>
        </a>
      </div>
      <div className="admMain" inert={drawer || undefined}>
        <div className="admTop">
          <div className="admBar">
            <button
              ref={toggleRef}
              className="icon admMobile"
              aria-label="Buka menu"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
            >
              <Menu size={22} />
            </button>
            <div className="admBreadcrumb">
              <a href="#ringkasan">
                <ShieldCheck size={18} /> Admin
              </a>
              <ChevronRight size={14} />
              <b>{label}</b>
            </div>
            <div className="admTools">
              <button
                className="icon mode"
                disabled={loading}
                onClick={refresh}
                title="Muat ulang data"
                aria-label="Muat ulang data"
              >
                <RefreshCw size={18} className={loading ? 'spin' : ''} />
              </button>
              <button
                className="icon mode"
                onClick={toggleMode}
                title="Ganti tema"
                aria-label="Ganti tema"
              >
                {dark ? <Sun /> : <Moon />}
              </button>
              <div className="admIdentity">
                <Avatar name={user.name} size={36} />
                <div>
                  <b>{user.name}</b>
                  <small>{roles[user.role]}</small>
                </div>
              </div>
              {data.logout && <Logout url={data.logout} compact />}
            </div>
          </div>
        </div>
        <main className="admContent">
          {site.maintenance && (
            <div className="warning">
              Mode perawatan aktif. {user.owner && <a href="#pengaturan">Ubah pengaturan</a>}
            </div>
          )}
          <div className="admHeading">
            <div>
              <h1>{label}</h1>
              <p>
                {key === 'ringkasan'
                  ? today()
                  : {
                      moderasi: 'Periksa kode dan dokumentasi sebelum diterbitkan.',
                      skrip: 'Kelola publikasi dan isi skrip di katalog.',
                      kreator: 'Kelola akun, verifikasi, dan akses pengguna.',
                      kategori: 'Atur pilihan kategori untuk katalog dan formulir unggah.',
                      laporan: 'Periksa masalah yang dilaporkan pengguna.',
                      aktivitas: 'Riwayat 300 tindakan terakhir dalam waktu Jakarta.',
                      pengaturan: 'Sesuaikan identitas website dan aturan unggah.',
                    }[key]}
              </p>
            </div>
            {add && (
              <button className="button main" onClick={() => setDialog({ type: add })}>
                <Plus size={18} />
                {add === 'new' ? 'Tambah skrip' : 'Tambah kategori'}
              </button>
            )}
          </div>
          <Section key={key} {...shared} />
        </main>
      </div>
      {dialog && (
        <AdminDialog
          key={dialog.type + (dialog.row?.id || '')}
          dialog={dialog}
          {...shared}
          close={() => setDialog(null)}
          toast={toast}
        />
      )}
      {toast && !dialog && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}
