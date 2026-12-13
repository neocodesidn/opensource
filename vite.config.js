import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'kodekita-local-only',
      apply: 'serve',
      async configureServer(server) {
        const { middleware } = await import('./server/local.js')
        server.middlewares.use((req, res, next) => {
          if (['/admin', '/admin/'].includes(req.url.split('?')[0])) req.url = '/admin.html'
          next()
        })
        server.middlewares.use('/api/catalog', middleware)
      },
    },
  ],
  server: {
    host: '127.0.0.1',
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*.sqlite*', '**/server/**', '**/api/**'],
    },
  },
})
