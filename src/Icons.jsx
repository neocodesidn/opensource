import { Globe, LayoutGrid, Braces, Ellipsis, Wrench, CodeXml, SquareTerminal } from 'lucide-react'
export const covers = {
  'Bot Discord': 0,
  Website: 1,
  'Bot WhatsApp': 2,
  'Bot Telegram': 3,
  API: 4,
  Tools: 5,
  Lainnya: 3,
}
export function Glyph({ name, size = 18, large = false }) {
  const C = {
    Semua: LayoutGrid,
    Website: large ? CodeXml : Globe,
    API: Braces,
    Tools: large ? SquareTerminal : Wrench,
    Lainnya: large ? CodeXml : Ellipsis,
  }[name]
  if (!Object.hasOwn(covers, name) && name !== 'Semua') return <CodeXml aria-hidden="true" size={size} />
  if (C) return <C aria-hidden="true" size={size} strokeWidth={large ? 2.6 : 1.9} />
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor">
      {name === 'Bot Discord' && (
        <path
          fillRule="evenodd"
          d="M20.3 4.46a18.9 18.9 0 0 0-4.82-1.5l-.62 1.26a17.8 17.8 0 0 0-5.72 0l-.62-1.26a19.1 19.1 0 0 0-4.84 1.5C.71 8.9-.08 13.2.32 17.46c1.88 1.4 3.72 2.23 5.52 2.79l1.16-1.9a11.1 11.1 0 0 1-1.85-.89l.45-.35a13.54 13.54 0 0 0 12.8 0l.45.35a11 11 0 0 1-1.85.89l1.16 1.9c1.8-.56 3.64-1.39 5.52-2.79.48-5.01-.84-9.27-3.38-13ZM8 15.07c-1.23 0-2.2-1.12-2.2-2.5 0-1.4.96-2.51 2.2-2.51 1.25 0 2.24 1.12 2.21 2.51 0 1.38-.96 2.5-2.21 2.5Zm8 0c-1.23 0-2.2-1.12-2.2-2.5s.96-2.51 2.2-2.51 2.24 1.12 2.21 2.51c0 1.38-.96 2.5-2.21 2.5Z"
        />
      )}
      {name === 'Bot WhatsApp' && (
        <>
          <path
            fillRule="evenodd"
            d="M1 23.2 2.55 17.5A10.85 10.85 0 1 1 6.6 21.43Zm5.85-3.88.4.23a9 9 0 1 0-3-2.45l.25.42-.85 3.03Z"
          />
          <path d="M7.5 6.9c.42-.43.63-.53 1.12-.53h.64c.34 0 .49.15.69.62l1.01 2.4c.12.32.08.55-.13.83l-.87 1.1c-.18.22-.18.4-.04.63a7.53 7.53 0 0 0 3.85 3.28c.22.1.5.12.66-.07l1.07-1.35c.22-.27.45-.33.78-.19l2.39 1.15c.38.18.4.26.37.65-.17 1.56-1.27 2.45-2.66 2.59-3.39.32-9.78-4.68-9.77-8.74 0-.93.29-1.65.89-2.37Z" />
        </>
      )}
      {name === 'Bot Telegram' && (
        <path d="M22.94 3.48c.2-1.15-.54-1.57-1.48-1.21L1.94 9.94c-1.29.5-1.26 1.17-.13 1.53l5.02 1.56 11.6-7.31c.54-.34.93-.12.52.24l-9.42 8.51-.37 5.15c.53 0 .76-.24 1.05-.51l2.49-2.41 5.17 3.81c1.01.55 1.71.27 1.97-.95z" />
      )}
    </svg>
  )
}
export function Avatar({ name, size = 28 }) {
  const n = Array.from(name).reduce((a, c) => ((a * 11) % 13457) + c.charCodeAt(0), 0)
  const number =
    new Map([
      ['RakaDev', 0],
      ['NaraCodes', 1],
      ['DimasByte', 2],
      ['AlyaDev', 3],
    ]).get(name) ?? n % 5
  const [bg, hair, shirt, skin] = [
    ['#dad4fa', '#252144', '#6560bc', '#ffbf91'],
    ['#ffd4dc', '#853553', '#e95176', '#ffdbc5'],
    ['#b0e4da', '#153839', '#108576', '#d49268'],
    ['#c3deff', '#4b3462', '#4293cc', '#f7c19f'],
    ['#ffe58d', '#413925', '#df7537', '#eab885'],
  ][number]
  return (
    <svg
      width={size}
      height={size}
      aria-hidden="true"
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
      style={{ borderRadius: '50%', background: bg, flexShrink: 0 }}
    >
      <path
        fill={hair}
        d={number % 2 ? 'M3 16V6h1V4h2V3h2V2h5v1h2v1h1v2h1v10Z' : 'M4 12V6h1V4H4V3h3V2h5v1h3v1h1v8Z'}
      />
      <path fill={shirt} d="M2 20v-2h2v-2h3v-1h6v1h3v2h2v2Z" />
      <path fill={skin} d="M5 9h1V7h4V6h1v1h2v1h2v5h-1v1h-2v2H8v-2H6v-1H5Z" />
      <path fill={hair} d="M7 9h1v2H7zM12 9h1v2h-1zM9 12h2v1H9z" />
      {number === 2 && <path fill="none" stroke={hair} d="M6 9h3v2H6zM11 9h3v2h-3zM9 9h2" />}
      {number === 1 && <path fill="#fff1b2" d="M4 5h3v2H4z" />}
    </svg>
  )
}
