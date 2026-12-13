import { auth } from '../server/auth.js'
import { connect } from '../server/neon.js'
import { catalog } from '../server/catalog.js'
export default {
  fetch(request) {
    if (!process.env.DATABASE_URL) {
      const mode = new URL(request.url).searchParams.get('mode')
      if (request.method === 'GET' && mode === 'list') return Response.json({ items: [], next: '' })
      if (request.method === 'GET' && mode === 'me')
        return Response.json(
          { user: null, login: null, provider: 'GitHub' },
          { headers: { 'Cache-Control': 'private, no-store' } },
        )
      return Response.json({ error: 'Database belum dikonfigurasi.' }, { status: 503 })
    }
    const access = auth(process.env)
    const query = (q, v) => connect(process.env.DATABASE_URL)(q, v)
    return catalog(request, {
      query,
      identity: () => access.identity(request),
      origin: access.origin,
      examplesOn: process.env.VITE_SHOW_EXAMPLES !== 'false',
    })
  },
}
