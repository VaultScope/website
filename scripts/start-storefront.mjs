import { spawn } from 'node:child_process';
import { createSeoServer } from './seo-server.mjs';

const SEO_HOST = process.env.SEO_HOST || '127.0.0.1';
const SEO_PORT = Number(process.env.SEO_PORT || 3100);

const seoServer = createSeoServer();
seoServer.listen(SEO_PORT, SEO_HOST, () => {
  console.log(`[start-storefront] Dynamic SEO server ready on http://${SEO_HOST}:${SEO_PORT}`);
});

const caddy = spawn(
  'caddy',
  ['run', '--config', '/etc/caddy/Caddyfile', '--adapter', 'caddyfile'],
  { stdio: 'inherit' },
);

function shutdown(signal) {
  console.log(`[start-storefront] Received ${signal}, shutting down...`);
  try {
    caddy.kill(signal);
  } catch {
    // ignore
  }
  seoServer.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

caddy.on('exit', (code, signal) => {
  console.error(`[start-storefront] Caddy exited (code=${code}, signal=${signal})`);
  seoServer.close();
  process.exit(code ?? 1);
});
