import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VERCEL_')
  const host =
    env.VERCEL_ENV === 'preview' ? env.VERCEL_URL : env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'social-card-url',
        transformIndexHtml(html) {
          // Social crawlers need an absolute image URL in the static HTML.
          if (!host || !/^[a-z0-9.-]+$/i.test(host)) return html
          return html.replaceAll('content="/og-image.jpg"', `content="https://${host}/og-image.jpg"`)
        },
      },
    ],
  }
})
