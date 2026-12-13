import { randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto'
const random = () => randomBytes(32).toString('base64url')
const digest = (s) => createHash('sha256').update(s).digest('base64url')
const noStore = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' }
const cookie = (key, value, age) =>
  '__Host-kk-' + key + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + age
function read(req, name) {
  const prefix = '__Host-kk-' + name + '='
  return req.headers
    .get('cookie')
    ?.split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(prefix))
    ?.slice(prefix.length)
}
export function auth(env) {
  const { SITE_URL, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, SESSION_SECRET, ADMIN_GITHUB_IDS } = env
  const origin = SITE_URL && URL.canParse(SITE_URL) ? new URL(SITE_URL).origin : null
  const ownerId = /^[1-9]\d*$/.test(env.OWNER_GITHUB_ID || '') ? env.OWNER_GITHUB_ID : null
  const admins = (ADMIN_GITHUB_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter((x) => /^[1-9]\d*$/.test(x))
  const enabled =
    origin?.startsWith('https://') &&
    GITHUB_CLIENT_ID &&
    GITHUB_CLIENT_SECRET &&
    SESSION_SECRET?.length >= 32 &&
    (!!ownerId || admins.length > 0)
  const sign = (raw) => createHmac('sha256', SESSION_SECRET).update(raw).digest('base64url')
  const seal = (data) => {
    const raw = Buffer.from(JSON.stringify(data)).toString('base64url')
    return raw + '.' + sign(raw)
  }
  const open = (raw) => {
    if (!enabled || !raw) return null
    try {
      const [payload, mac] = raw.split('.')
      if (!timingSafeEqual(Buffer.from(mac), Buffer.from(sign(payload)))) return null
      const data = JSON.parse(Buffer.from(payload, 'base64url'))
      if (data.exp > Date.now()) return data
    } catch {}
    return null
  }
  const identity = (req) => {
    const data = open(read(req, 'session'))
    const user =
      data?.type === 'account'
        ? {
            id: data.id,
            name: data.name,
            admin: admins.includes(data.id) || data.id === ownerId,
            ...(data.id === ownerId ? { owner: true } : {}),
          }
        : null
    return {
      user,
      provider: 'GitHub',
      login: enabled ? '/api/auth?mode=login' : null,
      logout: user ? '/api/auth?mode=logout' : null,
    }
  }
  const handle = async (req) => {
    if (!enabled)
      return new Response('Lengkapi konfigurasi GitHub dan SITE_URL di Vercel.', {
        status: 503,
        headers: noStore,
      })
    const url = new URL(req.url)
    const callback = origin + '/api/auth'
    const redirect = (url, header) =>
      new Response(null, { status: 303, headers: { ...noStore, Location: url, 'Set-Cookie': header } })
    if (
      req.method === 'POST' &&
      url.searchParams.get('mode') === 'logout' &&
      req.headers.get('origin') === origin &&
      req.headers.get('x-kodekita') === '1'
    ) {
      return new Response(null, {
        status: 204,
        headers: { ...noStore, 'Set-Cookie': cookie('session', '', 0) },
      })
    }
    if (req.method !== 'GET') return new Response(null, { status: 405, headers: noStore })
    if (url.searchParams.get('mode') === 'login') {
      const to = url.searchParams.get('return') || ''
      const destination =
        to === 'admin' ? '/admin' : /^skrip\/[a-zA-Z0-9-]{1,75}$/.test(to) ? '/#' + to : '/#unggah'
      const state = random(),
        verifier = random()
      const target = new URL('https://github.com/login/oauth/authorize')
      target.search = new URLSearchParams({
        client_id: GITHUB_CLIENT_ID,
        redirect_uri: callback,
        state,
        code_challenge: digest(verifier),
        code_challenge_method: 'S256',
      })
      return redirect(
        target.href,
        cookie(
          'flow',
          seal({ type: 'flow', destination, state, verifier, exp: Date.now() + 600000 }),
          600,
        ),
      )
    }
    const flow = open(read(req, 'flow'))
    const code = url.searchParams.get('code')
    const denied = () => redirect(origin + '/#unggah/gagal', cookie('flow', '', 0))
    if (!code || flow?.type !== 'flow' || flow.state !== url.searchParams.get('state')) return denied()
    try {
      const tokenResult = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({
          client_id: GITHUB_CLIENT_ID,
          client_secret: GITHUB_CLIENT_SECRET,
          redirect_uri: callback,
          code_verifier: flow.verifier,
          code,
        }),
        signal: AbortSignal.timeout(10000),
      })
      const token = (await tokenResult.json()).access_token
      if (!tokenResult.ok || !token) return denied()
      const profile = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: 'Bearer ' + token,
          'User-Agent': 'KodeKita',
          Accept: 'application/vnd.github+json',
        },
        signal: AbortSignal.timeout(10000),
      })
      const account = await profile.json()
      if (!profile.ok || !Number.isSafeInteger(account.id) || !account.login) return denied()
      const session = seal({
        type: 'account',
        id: String(account.id),
        name: account.login,
        exp: Date.now() + 8 * 3600000,
      })
      const res = redirect(
        origin + (flow.destination || '/#unggah'),
        cookie('session', session, 8 * 3600),
      )
      res.headers.append('Set-Cookie', cookie('flow', '', 0))
      return res
    } catch {
      return denied()
    }
  }
  return { handle, identity, origin }
}
