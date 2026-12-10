// @ts-nocheck — los tipos de @ducanh2912/next-pwa v10 están incompletos; workboxOptions funciona en ejecución
import type { NextConfig } from 'next'
import withPWAInit from '@ducanh2912/next-pwa'

const withPWA = withPWAInit({
  dest: 'public',
  register: true,
  // En desarrollo el service worker estorba (cachea mientras editamos)
  disable: process.env.NODE_ENV === 'development',
  workboxOptions: {
    skipWaiting: true,
    runtimeCaching: [
      {
        urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
        handler: 'CacheFirst',
        options: { cacheName: 'kotiza-imagenes', expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 30 } },
      },
      {
        urlPattern: /\/_next\/static\/.*/i,
        handler: 'CacheFirst',
        options: { cacheName: 'kotiza-estaticos', expiration: { maxEntries: 128, maxAgeSeconds: 60 * 60 * 24 * 30 } },
      },
      {
        // El catálogo cambia poco: se muestra lo guardado y se refresca por detrás
        urlPattern: /\/api\/sectores.*/i,
        handler: 'StaleWhileRevalidate',
        options: { cacheName: 'kotiza-catalogo', expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 7 } },
      },
    ],
  },
})

const nextConfig: NextConfig = {
  reactStrictMode: true,
}

export default withPWA(nextConfig)
