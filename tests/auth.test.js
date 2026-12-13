import { test } from 'node:test'
import assert from 'node:assert/strict'
import { auth } from '../server/auth.js'
import { randomBytes, createHash } from 'node:crypto'
const origin = 'https://kode.example'
const opts = {
  SITE_URL: origin,
  GITHUB_CLIENT_ID: 'local-test',
  GITHUB_CLIENT_SECRET: 'local-test-only',
  SESSION_SECRET: randomBytes(48).toString('hex'),
  ADMIN_GITHUB_IDS: '123',
}
test('Konfigurasi belum lengkap tidak memberikan akses', async () => {
  const s = auth({})
  const req = new Request(origin + '/api/auth?mode=login')
  assert.equal(s.identity(req).login, null)
  assert.equal((await s.handle(req)).status, 503)
})
test('Simulasi GitHub OAuth memeriksa state, PKCE, sesi, admin, dan logout', async (t) => {
  const { handle, identity } = auth(opts)
  const login = await handle(new Request(origin + '/api/auth?mode=login'))
  const url = new URL(login.headers.get('location'))
  assert.equal(url.hostname, 'github.com')
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
  assert.equal(url.searchParams.get('redirect_uri'), origin + '/api/auth')
  const cookie = login.headers.get('set-cookie').split(';')[0]
  const callback = (state) =>
    new Request(origin + '/api/auth?code=contoh&state=' + state, { headers: { cookie } })
  const denied = await handle(callback('salah'))
  assert.match(denied.headers.get('location'), /gagal/)
  let pkce = false
  t.mock.method(globalThis, 'fetch', async (addr, args) => {
    if (addr.includes('access_token')) {
      const challenge = createHash('sha256').update(args.body.get('code_verifier')).digest('base64url')
      pkce = challenge === url.searchParams.get('code_challenge')
      return Response.json({ access_token: 'contoh-sementara' })
    }
    return Response.json({ login: 'Dewi', id: 123 })
  })
  const result = await handle(callback(url.searchParams.get('state')))
  assert.ok(pkce)
  const header = result.headers.getSetCookie()[0]
  assert.match(header, /Secure; HttpOnly; SameSite=Lax/)
  assert.doesNotMatch(header, /contoh-sementara/)
  const session = header.split(';')[0]
  const request = new Request(origin, { headers: { cookie: session } })
  assert.deepEqual(identity(request).user, { id: '123', name: 'Dewi', admin: true })
  assert.equal(auth({ ...opts, ADMIN_GITHUB_IDS: '124' }).identity(request).user.admin, false)
  assert.equal(identity(new Request(origin, { headers: { cookie: session + 'x' } })).user, null)
  const ownerAuth = auth({ ...opts, ADMIN_GITHUB_IDS: '', OWNER_GITHUB_ID: '123' })
  assert.equal(ownerAuth.identity(request).user.owner, true)
  const start = await ownerAuth.handle(new Request(origin + '/api/auth?mode=login&return=admin'))
  const nonce = new URL(start.headers.get('location')).searchParams.get('state')
  const adminPage = await ownerAuth.handle(
    new Request(origin + '/api/auth?code=contoh&state=' + nonce, {
      headers: { cookie: start.headers.get('set-cookie').split(';')[0] },
    }),
  )
  assert.equal(adminPage.headers.get('location'), origin + '/admin')
  for (const [target, path] of [
    ['skrip/wa-reply', '/#skrip/wa-reply'],
    ['https://luar.example', '/#unggah'],
  ]) {
    const start = await handle(
      new Request(origin + '/api/auth?mode=login&return=' + encodeURIComponent(target)),
    )
    const nonce = new URL(start.headers.get('location')).searchParams.get('state')
    const callback = await handle(
      new Request(origin + '/api/auth?code=contoh&state=' + nonce, {
        headers: { cookie: start.headers.get('set-cookie').split(';')[0] },
      }),
    )
    assert.equal(callback.headers.get('location'), origin + path)
  }
  const out = await handle(
    new Request(origin + '/api/auth?mode=logout', {
      method: 'POST',
      headers: { origin, 'x-kodekita': '1', cookie: session },
    }),
  )
  assert.match(out.headers.get('set-cookie'), /Max-Age=0/)
})
