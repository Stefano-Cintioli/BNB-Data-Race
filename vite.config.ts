import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['VERCEL_', 'VITE_SITE_URL', 'SITE_URL'])
  const host =
    env.VERCEL_ENV === 'preview' ? env.VERCEL_URL : env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL
  const site = host ? `https://${host}` : env.VITE_SITE_URL || env.SITE_URL
  const url = site ? new URL(site) : undefined
  if (url && (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)) {
    throw new Error('Configure a public HTTP or HTTPS site URL without credentials.')
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'social-card-url',
        transformIndexHtml(html) {
          if (!url) return html
          // Never include a challenge query or display name in canonical metadata.
          const origin = url.origin
          return html
            .replace('rel="canonical" href="/"', `rel="canonical" href="${origin}/"`)
            .replace('property="og:url" content="/"', `property="og:url" content="${origin}/"`)
            .replaceAll('content="/og-image.jpg"', `content="${origin}/og-image.jpg"`)
        },
      },
    ],
  }
})
