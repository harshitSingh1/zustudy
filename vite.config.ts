import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';
import { mcqBankPlugin } from './scripts/mcq-vite-plugin';

export default defineConfig({
  base: '/',
  plugins: [
    mcqBankPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.ico',
        'favicon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-192x192.png',
        'pwa-maskable-512x512.png',
        'assets/aistudio/zustudy_8338b01b.png',
      ],
      manifest: {
        id: '/',
        name: 'ZUSTUDY',
        short_name: 'ZUSTUDY',
        description:
          'A personalized study planner, productivity and practice platform for students.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#080D1B',
        background_color: '#080D1B',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Focus Timer',
            short_name: 'Focus',
            description: 'Start a Pomodoro or deep study timer',
            url: '/app/focus',
          },
          {
            name: 'Practice Arena',
            short_name: 'Practice',
            description: 'Solve questions and take quizzes',
            url: '/app/practice',
          },
          {
            name: 'Timetable',
            short_name: 'Timetable',
            description: 'View study calendar and sessions',
            url: '/app/timetable',
          },
          {
            name: 'Revision Centre',
            short_name: 'Revision',
            description: 'Spaced repetition and due cards',
            url: '/app/revision',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api/, /^\/cdn-cgi\//, /^\/auth\/callback/],
        runtimeCaching: [
          {
            urlPattern: /\/mcq-bank\/(?:index|[A-Z]{2}-[A-Z]{2,4}-\d{3})\.json(?:\?|$)/,
            handler: 'NetworkFirst',
            options: { cacheName: 'published-topic-mcqs', networkTimeoutSeconds: 5,
              expiration: { maxEntries: 8, maxAgeSeconds: 24 * 60 * 60 }, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
        type: 'module',
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return undefined;
          }
          // Strictly acyclic leaf/standalone vendor chunks (no back-edges from vendor -> these chunks)
          if (id.includes('/@supabase/')) {
            return 'vendor-supabase';
          }
          if (id.includes('/xlsx/')) {
            return 'vendor-xlsx';
          }
          if (
            id.includes('/recharts/') ||
            id.includes('/d3-') ||
            id.includes('/victory-vendor/')
          ) {
            return 'vendor-charts';
          }
          if (
            id.includes('/framer-motion/') ||
            id.includes('/motion-dom/') ||
            id.includes('/motion-utils/')
          ) {
            return 'vendor-motion';
          }
          if (id.includes('/lucide-react/')) {
            return 'vendor-icons';
          }
          // Keep React, react-dom, scheduler, react-router, @radix-ui, @floating-ui,
          // sonner, zustand, react-hook-form, zod, date-fns, and other interdependent
          // runtime packages in a single cohesive vendor chunk to prevent circular chunk TDZ errors.
          return 'vendor';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
  },
});
