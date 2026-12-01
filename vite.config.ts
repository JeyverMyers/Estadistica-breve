import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Solo se usa process.env aquí; evita instalar @types/node para una línea.
declare const process: { env: Record<string, string | undefined> }

export default defineConfig({
  // GitHub Pages sirve la app en /<repositorio>/; el flujo de publicación define BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      manifest: {
        name: 'Estadística Breve',
        short_name: 'Estadística',
        description: 'Calcula medidas de tendencia central y dispersión, y genera gráficos, sin conexión.',
        lang: 'es-CO',
        // Relativo al manifiesto: sirve igual en la raíz o en una subcarpeta (GitHub Pages).
        start_url: '.',
        scope: '.',
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#0f766e',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,xlsx}'],
        // El OCR (~6 MB) no se precarga al instalar: se guarda la primera vez que se usa, para funcionar sin conexión.
        globIgnores: ['ocr/**'],
        runtimeCaching: [{
          urlPattern: ({ url }) => url.pathname.includes('/ocr/'),
          handler: 'CacheFirst',
          options: {
            cacheName: 'ocr-modelos',
            expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
            cacheableResponse: { statuses: [0, 200] },
          },
        }],
      },
    }),
  ],
})
