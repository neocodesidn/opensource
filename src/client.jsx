import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.jsx'
import './site.css'
import './interior.css'
const root = document.getElementById('root')
const raw = document.getElementById('snapshot').textContent
if (raw.startsWith('{')) {
  const props = JSON.parse(raw)
  hydrateRoot(root, <App {...props} />)
} else createRoot(root).render(<App showExamples={import.meta.env.VITE_SHOW_EXAMPLES !== 'false'} />)
