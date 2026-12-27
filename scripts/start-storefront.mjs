import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createSeoServer } from './seo-server.mjs';

const SEO_HOST = process.env.SEO_HOST || '127.0.0.1';
const SEO_PORT = Number(process.env.SEO_PORT || 3100);
const PAGES_DIR = process.env.PAGES_DIR || '/data/pages';
const REFRESH_SCRIPT = fileURLToPath(new URL('./refresh-pages.mjs', import.meta.url));
const REFRESH_INTERVAL_MS = 15 * 60 * 1000;
const FIRST_REFRESH_MS = 30 * 1000;

const seoServer = createSeoServer();
seoServer.listen(SEO_PORT, SEO_HOST, () => {
  console.log(`[start-storefront] Dynamic SEO server ready on http://${SEO_HOST}:${SEO_PORT}`);
});

// Pages from an earlier image name asset files that no longer exist.
try {
  fs.rmSync(PAGES_DIR, { recursive: true, force: true });
  fs.mkdirSync(PAGES_DIR, { recursive: true });
} catch (err) {
  console.error(`[start-storefront] ${PAGES_DIR} is not writable, crawler pages stay as built: ${err.message}`);
}

const caddy = spawn(
  'caddy',
  ['run', '--config', '/etc/caddy/Caddyfile', '--adapter', 'caddyfile'],
  { stdio: 'inherit' },
);

// Separate process: a failure or its memory use never touches the web server.
let refresh = null;
function refreshPages() {
  if (refresh) return;
  refresh = spawn(process.execPath, [REFRESH_SCRIPT], { stdio: 'inherit' });
  refresh.on('error', (err) => {
    console.error(`[start-storefront] Page refresh could not start: ${err.message}`);
    refresh = null;
  });
  refresh.on('exit', (code) => {
    if (code) console.error(`[start-storefront] Page refresh failed (code=${code}); the current pages stay online.`);
    refresh = null;
  });
}
setTimeout(refreshPages, FIRST_REFRESH_MS).unref();
setInterval(refreshPages, REFRESH_INTERVAL_MS).unref();

function shutdown(signal) {
  console.log(`[start-storefront] Received ${signal}, shutting down...`);
  try {
    refresh?.kill();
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
