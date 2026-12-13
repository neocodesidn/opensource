import { build, loadEnv } from 'vite'
import { readFile, writeFile, rm } from 'node:fs/promises'
import { connect } from '../server/neon.js'
import { options } from '../server/access.js'
import { list } from '../server/catalog.js'
const env = { ...loadEnv('production', process.cwd(), ''), ...process.env }
let initial = [],
  configuration
if (env.DATABASE_URL) {
  const query = connect(env.DATABASE_URL)
  configuration = await options(query)
  if (!configuration.maintenance) initial = (await list(query, '', 48)).items
} else console.log('Build demo tanpa DATABASE_URL. Kontribusi memerlukan Neon dan GitHub.')
const props = { initial, configuration, showExamples: env.VITE_SHOW_EXAMPLES !== 'false' }
await build({ build: { rolldownOptions: { input: ['index.html', 'admin.html'] } } })
await build({
  build: {
    ssr: 'src/render.jsx',
    outDir: '.render',
    copyPublicDir: false,
    emptyOutDir: true,
    rolldownOptions: { output: { entryFileNames: 'render.js' } },
  },
})
const { default: render } = await import('../.render/render.js')
const html = await readFile('dist/index.html', 'utf8')
const markup = render(props)
const start = markup.indexOf('<div class=')
if (start < 0) throw Error('Markup aplikasi tidak ditemukan.')
const page = html
  .replace('</head>', () => markup.slice(0, start) + '</head>')
  .replace('<!--snapshot-->', () => JSON.stringify(props).replaceAll('<', '\\u003c'))
  .replace('<!--markup-->', () => markup.slice(start))
if (!page.includes('id="root"><div')) throw Error('Prarender gagal.')
await writeFile('dist/index.html', page)
await rm('.render', { recursive: true, force: true })
