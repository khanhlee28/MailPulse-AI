import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  let apiOrigin = ''
  if (mode === 'production') {
    const apiBaseUrl = env.VITE_API_BASE_URL?.trim()
    if (!apiBaseUrl) {
      throw new Error('VITE_API_BASE_URL must be set for production builds.')
    }

    let apiUrl
    try {
      apiUrl = new URL(apiBaseUrl)
    } catch {
      throw new Error('VITE_API_BASE_URL must be an absolute HTTPS URL.')
    }
    if (
      apiUrl.protocol !== 'https:' ||
      !apiUrl.hostname ||
      apiUrl.username || apiUrl.password || apiUrl.search || apiUrl.hash ||
      ['localhost', '127.0.0.1', '::1'].includes(apiUrl.hostname) ||
      !/\/api(?:\/v1)?$/.test(apiUrl.pathname)
    ) {
      throw new Error('Production VITE_API_BASE_URL must be a remote HTTPS API URL ending in /api or /api/v1.')
    }
    apiOrigin = apiUrl.origin
  }

  return {
    plugins: [react(), {
      name: 'production-content-security-policy',
      transformIndexHtml() {
        if (mode !== 'production') return []
        return [{
          tag: 'meta',
          attrs: {
            'http-equiv': 'Content-Security-Policy',
            content: `default-src 'self'; script-src 'self'; connect-src 'self' ${apiOrigin}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests`,
          },
          injectTo: 'head-prepend',
        }]
      },
    }],
    server: {
      port: 5173,
      host: true
    }
  }
})
