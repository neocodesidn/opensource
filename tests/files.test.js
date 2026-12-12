import test from 'node:test'
import assert from 'node:assert/strict'
import { zipSync, unzipSync, strFromU8, strToU8 } from 'fflate'
import { checkFiles, checkPath, maxBytes, validate, findScripts } from '../src/model.js'
import { readFiles, archive } from '../src/files.js'
import { examples } from '../src/examples.js'
import { samples } from '../src/samples.js'
test('Pencarian singkatan, nama, bahasa, dan filter', () => {
  for (const [term, expected] of [
    ['wa bot', 'wa-reply'],
    ['bot tele', 'telegram-notes'],
    ['dc py', 'discord-roll'],
    ['@DimasByte JS', 'wa-reply'],
  ]) {
    assert.deepEqual(
      findScripts(samples, term, 'Semua', 'Terbaru').map((x) => x.id),
      [expected],
    )
  }
  assert.deepEqual(
    findScripts(samples, '', 'Website', 'A–Z').map((x) => x.id),
    ['pomodoro', 'pixel-portfolio'],
  )
  assert.equal(findScripts(samples, 'bot', 'API', 'Terbaru').length, 0)
})
test('Nama berkas, berkas rahasia, biner, dan batas ukuran', () => {
  for (const p of [
    '../app.js',
    'C:/abc.js',
    '/app.js',
    'a\\\\file.js',
    'node_modules/a.js',
    '.env',
    'src/.env',
    'foo.exe',
    'a/.git/x.py',
    'constructor/a.js',
    'foo//b.js',
    './x.py',
    '__proto__/x.js',
  ])
    assert.equal(checkPath(p), false, p)
  for (const p of [
    'api/index.js',
    'README.md',
    'bot.py',
    '.env.example',
    'Dockerfile',
    'LICENSE',
    'src/lib/util.ts',
  ])
    assert.ok(checkPath(p), p)
  for (const files of [
    [],
    [{ path: 'x.js', text: '\0abc' }],
    [{ path: 'app.py', text: ' ' }],
    [{ path: 'x.js', text: 'x'.repeat(maxBytes + 1) }],
    [
      { path: 'x.js', text: 'a' },
      { path: 'X.js', text: 'b' },
    ],
    Array(51).fill({ path: 'f.js', text: 'a' }),
  ])
    assert.throws(() => checkFiles(files))
})
test('ZIP dan berkas teks asli melalui jalur impor yang sama dengan formulir', async () => {
  const zip = (data) => new File([zipSync(data)], 'contoh.zip')
  const rows = await readFiles([
    zip({ 'src/index.js': strToU8('tes'), 'README.md': strToU8('baca dulu') }),
  ])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].path, 'src/index.js')
  assert.deepEqual(await readFiles([new File(['teks'], 'main.py')]), [{ path: 'main.py', text: 'teks' }])
  await assert.rejects(() => readFiles([zip({ '../kode.js': strToU8('x') })]))
  await assert.rejects(() => readFiles([zip({ 'besar.txt': new Uint8Array(maxBytes + 1) })]))
})
test('Kesembilan contoh memiliki dokumentasi, sumber dan lisensi di dalam unduhan', () => {
  assert.equal(samples.length, 9)
  for (const card of samples) {
    const entry = { ...card, ...examples[card.id] }
    validate(entry)
    const bytes = archive(entry)
    const obj = unzipSync(bytes)
    assert.match(strFromU8(obj['PANDUAN.md']), /## Cara pakai/)
    assert.match(strFromU8(obj['LICENSE']), /MIT License/)
    for (const f of entry.files) assert.equal(strFromU8(obj['kode/' + f.path]), f.text)
  }
})
