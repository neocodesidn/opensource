import { zipSync, strToU8, unzipSync } from 'fflate'
import { checkFiles, checkPath, maxBytes, docs } from './model.js'
export async function readFiles(selection) {
  const sources = Array.from(selection)
  const decode = (data) => new TextDecoder('utf-8', { fatal: true }).decode(data)
  if (!sources.length) throw Error('Pilih kode sumber.')
  if (sources.length === 1 && /\.zip$/i.test(sources[0].name)) {
    if (sources[0].size > 1024 * 1024) throw Error('Ukuran ZIP maksimal 1 MiB.')
    let size = 0,
      count = 0
    const entries = unzipSync(new Uint8Array(await sources[0].arrayBuffer()), {
      filter(x) {
        if (x.name.endsWith('/') || x.name.startsWith('__MACOSX/') || x.name.endsWith('.DS_Store'))
          return false
        if (!checkPath(x.name))
          throw Error(
            'Berkas tidak didukung di dalam ZIP. Hanya sertakan kode sumber, tanpa .env, aset biner, .git, atau node_modules.',
          )
        if (++count > 50 || (size += x.originalSize) > maxBytes)
          throw Error('Isi ZIP melebihi batas 50 berkas atau 512 KiB.')
        return true
      },
    })
    return checkFiles(Object.entries(entries).map(([path, bytes]) => ({ path, text: decode(bytes) })))
  }
  if (sources.length > 50 || sources.reduce((n, f) => n + f.size, 0) > maxBytes)
    throw Error('Pilih maksimal 50 berkas dengan total 512 KiB.')
  return checkFiles(
    await Promise.all(sources.map(async (f) => ({ path: f.name, text: decode(await f.arrayBuffer()) }))),
  )
}
export function archive(item) {
  const tree = Object.create(null)
  for (const f of checkFiles(item.files)) tree['kode/' + f.path] = strToU8(f.text)
  tree['PANDUAN.md'] = strToU8(
    '# ' +
      item.title +
      '\n\n' +
      item.description +
      '\n\nKreator: ' +
      item.author +
      '  \nLisensi: ' +
      item.license +
      ' (https://spdx.org/licenses/' +
      item.license +
      '.html)\n\nBuka folder kode sebelum menjalankan panduan ini. Periksa sumber dan dependensi terlebih dahulu.\n\n' +
      docs.map(([key, label]) => '## ' + label + '\n\n' + item[key]).join('\n\n'),
  )
  if (item.demo)
    tree['LICENSE'] = strToU8(`MIT License

Copyright (c) 2026 KodeKita

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`)
  return zipSync(tree, { level: 4 })
}
export function download(item) {
  const url = URL.createObjectURL(new Blob([archive(item)], { type: 'application/zip' }))
  const a = document.createElement('a')
  a.href = url
  a.download =
    (item.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'kodekita') + '.zip'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 15000)
}
