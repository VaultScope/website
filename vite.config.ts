import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { sentryVitePlugin } from '@sentry/bundler-plugins/vite'

// https://vite.dev/config/
export default defineConfig(({ mode, isSsrBuild }) => {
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
        // The SSR bundle only feeds scripts/render-pages.mjs; its source maps are not needed in Sentry.
        disable: !env.SENTRY_AUTH_TOKEN || isSsrBuild,
      }),
    ],
    build: {
      copyPublicDir: !isSsrBuild,
      // A font for letters nobody on the page uses must not be part of the styles everyone waits for.
      assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.ts',
      // Nothing listens there. On port 3000, an API that happens to run on this computer decides how tests end.
      env: { VITE_API_URL: 'http://localhost:9/api' },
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
        },
        // Where MCP clients read how signing in works. In production, the Caddyfile does the same.
        '/.well-known/oauth-authorization-server': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
      }
    }
  }
})
