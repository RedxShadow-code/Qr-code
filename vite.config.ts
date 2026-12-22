import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function guardPwaDevEntryPlugin(): Plugin {
  return {
    name: 'guard-pwa-dev-entry',
    apply: 'serve',
    transform(_code, id) {
      if (!id.includes('pwa-entry-point-loaded')) {
        return null;
      }
      // Replace synchronous import.meta.hot.send() with a WS-connect-guarded listener
      // so disabled HMR or pre-connect WebSockets never throw "send was called before connect".
      return `
const hot = typeof import.meta !== 'undefined' ? import.meta.hot : undefined;
let devReadySent = false;
function notifyDevReady() {
  if (!hot || devReadySent) return;
  devReadySent = true;
  setTimeout(() => {
    try {
      hot.send('vite-pwa-plugin:dev-ready');
    } catch {
      // Ignore if HMR transport disconnected
    }
  }, 0);
}
if (hot) {
  hot.on('vite:ws:connect', notifyDevReady);
  hot.on('vite-plugin-pwa:register-sw', ({ mode, inlinePath, registerPath, scope, swType = 'classic' }) => {
    if (mode == 'inline') {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register(inlinePath, { scope, type: swType });
      }
    } else {
      const registerSW = document.createElement('script');
      registerSW.setAttribute('id', 'vite-plugin-pwa:register-sw');
      if (mode === 'script-defer') registerSW.setAttribute('defer', 'defer');
      registerSW.setAttribute('src', registerPath);
      document.head.appendChild(registerSW);
    }
  });
  hot.on('vite-plugin-pwa:pwa-assets', ({ themeColor, links }) => {
    if (themeColor) {
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        metaThemeColor.content = themeColor.content;
      } else {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        meta.setAttribute('content', themeColor.content);
        document.head.appendChild(meta);
      }
    }
    if (links) {
      links.map((l) => {
        const link = document.querySelector(\`link[href="\${l.href}"]\`) ?? document.createElement('link');
        if (l.id) link.setAttribute('id', l.id);
        else link.removeAttribute('id');
        link.setAttribute('rel', l.rel);
        link.setAttribute('href', l.href);
        if (l.media) link.setAttribute('media', l.media);
        else link.removeAttribute('media');
        if (l.sizes) link.setAttribute('sizes', l.sizes);
        else link.removeAttribute('sizes');
        if (l.type) link.setAttribute('type', l.type);
        else link.removeAttribute('type');
        if (!link.parentNode) document.head.appendChild(link);
      });
    }
  });
}
export default function registerDevSW() {
  // Deferred safely until vite:ws:connect (service worker registration itself runs via virtual:pwa-register)
}
`;
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(), 
      tailwindcss(),
      guardPwaDevEntryPlugin(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'logo.png',
          'favicon.ico',
          'favicon-32x32.png',
          'apple-touch-icon.png',
          'icons/pwa-64x64.png',
          'icons/pwa-192x192.png',
          'icons/pwa-512x512.png',
          'icons/pwa-maskable-192x192.png',
          'icons/pwa-maskable-512x512.png',
          'manifest.json'
        ],
        manifest: {
          name: 'Food Bite - Digital QR Menu SaaS',
          short_name: 'Food Bite',
          description: 'Real-Time QR Digital Menu & Hospitality Platform',
          theme_color: '#D97706',
          background_color: '#FAF9F6',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: '/menu',
          icons: [
            {
              src: '/logo.png',
              sizes: '784x784',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/icons/pwa-64x64.png',
              sizes: '64x64',
              type: 'image/png'
            },
            {
              src: '/icons/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/icons/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/icons/pwa-maskable-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable'
            },
            {
              src: '/icons/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ]
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5 MiB to allow precaching modern bundles
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              // Workbox Background Sync for Customer Orders -> Firestore:
              // Queues POST /api/orders and /api/orders/sync-batch requests in IndexedDB while offline
              // and replays them automatically once connectivity is restored to persist in Firestore.
              urlPattern: ({ url }) =>
                url.pathname === '/api/orders' || url.pathname === '/api/orders/sync-batch',
              method: 'POST',
              handler: 'NetworkOnly',
              options: {
                backgroundSync: {
                  name: 'customer-orders-bg-sync-queue',
                  options: {
                    maxRetentionTime: 24 * 60 // Retry queued customer orders for up to 24 hours
                  }
                }
              }
            },
            {
              // Stale-While-Revalidate for Menu API Data & Pricing (excludes HTML navigations & Vite dev modules):
              // Delivers instant cached menu data while fetching live pricing and stock updates in the background
              urlPattern: ({ url, request }) =>
                request.mode !== 'navigate' &&
                !url.pathname.startsWith('/src/') &&
                !url.pathname.startsWith('/@') &&
                (url.pathname.startsWith('/api/menu') ||
                  url.pathname.startsWith('/api/dishes') ||
                  url.pathname.startsWith('/api/categories') ||
                  url.pathname.startsWith('/api/tenants')),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'menu-api-cache-v2',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24, // 24 hours
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // Firestore Data Synchronization: Stale-While-Revalidate
              urlPattern: /^https:\/\/firestore\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'firestore-data-cache-v1',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 12, // 12 hours
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // Menu images: CacheFirst with long-term retention
              urlPattern: /\.(?:png|jpg|jpeg|svg|webp|gif|ico)$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'menu-images-cache-v1',
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // Typography & Webfonts
              urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'webfonts-cache-v1',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ]
        }
      })
    ],
    build: {
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            const normalized = id.replace(/\\/g, '/');

            // 1. Unified React foundation: React, DOM, Scheduler, and Router only
            if (
              normalized.includes('/node_modules/react/') ||
              normalized.includes('/node_modules/react-dom/') ||
              normalized.includes('/node_modules/scheduler/') ||
              normalized.includes('/node_modules/react-router/') ||
              normalized.includes('/node_modules/react-router-dom/') ||
              normalized.includes('/node_modules/@remix-run/')
            ) {
              return 'vendor-react-core';
            }
            // 2. Heavy Charts & Graphs engine (isolated to analytics)
            if (
              normalized.includes('/node_modules/recharts/') ||
              normalized.includes('/node_modules/d3-') ||
              normalized.includes('/node_modules/victory-vendor/')
            ) {
              return 'vendor-charts';
            }
            // 3. Isolated Firebase & Firestore SDK
            if (
              normalized.includes('/node_modules/firebase/') ||
              normalized.includes('/node_modules/@firebase/')
            ) {
              return 'vendor-firebase';
            }
            // 4. Isolated Icon library
            if (normalized.includes('/node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
            // 5. Isolated Animation engine
            if (
              normalized.includes('/node_modules/framer-motion/') ||
              normalized.includes('/node_modules/motion/') ||
              normalized.includes('/node_modules/motion-dom/') ||
              normalized.includes('/node_modules/motion-utils/')
            ) {
              return 'vendor-animation';
            }
            // 6. Isolated QR Scanning & Generation
            if (
              normalized.includes('/node_modules/qrcode/') ||
              normalized.includes('/node_modules/qrcode.react/') ||
              normalized.includes('/node_modules/jsqr/') ||
              normalized.includes('/node_modules/html-to-image/')
            ) {
              return 'vendor-qr-utils';
            }
            // 7. Isolated Markdown & Validation & Monitoring
            if (
              normalized.includes('/node_modules/react-markdown/') ||
              normalized.includes('/node_modules/remark-') ||
              normalized.includes('/node_modules/unified/') ||
              normalized.includes('/node_modules/micromark') ||
              normalized.includes('/node_modules/mdast-') ||
              normalized.includes('/node_modules/hast-')
            ) {
              return 'vendor-markdown';
            }
            if (normalized.includes('/node_modules/@sentry/')) {
              return 'vendor-sentry';
            }
            if (normalized.includes('/node_modules/zod/')) {
              return 'vendor-validation';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
