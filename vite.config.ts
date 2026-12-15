import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { sentryVitePlugin } from '@sentry/bundler-plugins/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const listmonkUrl = env.VITE_LISTMONK_URL || 'https://sub.vaultscope.de';

  return {
    plugins: [
      react(),
      tailwindcss(),
      sentryVitePlugin({
        org: 'vaultscope-3x',
        project: 'vaultscope-storefront',
        authToken: env.SENTRY_AUTH_TOKEN,
        disable: !env.SENTRY_AUTH_TOKEN,
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.ts',
      exclude: ['**/node_modules/**', '**/e2e/**', '**/dist/**'],
    },
    server: {
      proxy: {
        '/api/listmonk': {
          target: listmonkUrl,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/listmonk/, ''),
          bypass: (req, res) => {
            const urlPath = (req.url || '').split('?')[0];
            if (req.method !== 'POST' || urlPath !== '/api/listmonk/api/public/subscription') {
              if (res) {
                res.statusCode = 403;
                res.end('Forbidden');
              }
              return false;
            }
            return undefined;
          },
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              for (const h of ['cookie', 'authorization', 'x-csrf-token', 'cf-connecting-ip', 'sentry-trace', 'baggage']) {
                proxyReq.removeHeader(h);
              }
            });
          },
        },
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        }
      }
    }
  }
})
