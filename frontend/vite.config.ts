import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

/** Le backend est derriere le meme proxy en `dev` et en `preview` (le navigateur reste sur localhost:5173). */
const proxy = {
  '/api': {
    target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:8080',
    changeOrigin: true,
  },
  '/uploads': {
    target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:8080',
    changeOrigin: true,
  },
}

export default defineConfig({
  plugins: [
    // Doit rester avant le plugin React pour generer routeTree.gen.ts.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    // Application installable et consultable hors connexion. Le service worker n'est actif que dans
    // le build de production (`npm run build && npm run preview`), jamais avec `npm run dev`.
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'FitCoach',
        short_name: 'FitCoach',
        description: "Carnet d'entrainement, programmes et coaching.",
        lang: 'fr',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        theme_color: '#6051f2',
        background_color: '#f8f7ff',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['mockServiceWorker.js'],
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//, /^\/v3\//, /^\/actuator\//],
        runtimeCaching: [
          {
            // Seules les donnees personnelles de consultation sont gardees : ni messagerie, ni notes
            // du coach, ni authentification. Le cache est vide a la deconnexion (src/lib/offline.ts).
            urlPattern:
              /\/api\/(training|planning|programs|gamification|stats|catalog|nutrition|users\/me)(\/|\?|$)/,
            handler: 'NetworkFirst',
            method: 'GET',
            options: {
              cacheName: 'fitcoach-api',
              // Pas de networkTimeoutSeconds : sur un reseau lent, il servirait une copie perimee comme si elle
              // etait a jour. Le cache ne sert que si le reseau echoue.
              expiration: { maxEntries: 80, maxAgeSeconds: 7 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'tanstack', test: /node_modules[\\/]@tanstack[\\/]/ },
            {
              name: 'ui',
              test: /node_modules[\\/](radix-ui|@radix-ui|motion|framer-motion|motion-dom)/,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy,
  },
  // `npm run preview` sert le build de production sur le meme port que `dev`, seule origine que le
  // backend autorise (CORS) en local.
  preview: {
    port: 5173,
    strictPort: true,
    proxy,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // 5 s par defaut : insuffisant quand 40 fichiers de tests tournent en parallele sur une machine chargee.
    testTimeout: 20_000,
    hookTimeout: 20_000,
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/mocks/**',
        'src/routeTree.gen.ts',
        'src/lib/api/schema.d.ts',
      ],
    },
  },
})
