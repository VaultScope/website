/**
 * Keeps the crawler-facing files current while the storefront runs, so new blog posts and price
 * changes reach search engines without a deploy. start-storefront.mjs runs it every few minutes.
 *
 * The public API data is compared first. When nothing changed since the last pages were written, the
 * run ends there. Results go to PAGES_DIR, which Caddy checks before the files of the image.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { APP_SHELL, BUILD_STATE_PATH, createSite, DOMAIN, pageFile, readApi, readLlmsTemplates, writeFileInside } from './generate-static-pages.js';

const SERVE_DIR = process.env.SEO_STATIC_DIR || '/srv';
const PAGES_DIR = process.env.PAGES_DIR || '/data/pages';
const API_BASE = (process.env.INTERNAL_API_URL || 'http://vaultscope-api:3000/api').replace(/\/$/, '');
const STATE_FILE = '.state.json';
/** Outside PAGES_DIR, which is emptied on every start. */
const INDEXNOW_STATE_PATH = path.join(path.dirname(PAGES_DIR), 'indexnow.json');
const INDEXNOW_KEY = (process.env.INDEXNOW_KEY || '').trim();
const INDEXNOW_ENDPOINT = process.env.INDEXNOW_ENDPOINT || 'https://api.indexnow.org/indexnow';

const log = (message) => console.log(`[refresh-pages] ${message}`);

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** 'current', 'changed', or 'unavailable' when the API did not answer. */
async function compareWithApi(known) {
  if (!known) return 'changed';
  const now = {};
  const paths = Object.keys(known);
  const answers = await Promise.all(paths.map((apiPath) => readApi(API_BASE, apiPath, now)));
  if (paths.some((apiPath) => now[apiPath] && now[apiPath] !== known[apiPath])) return 'changed';
  return answers.includes(null) ? 'unavailable' : 'current';
}

/** Tells Bing and other IndexNow engines which public pages are new or changed. */
async function submitToIndexNow(routes, files) {
  if (!INDEXNOW_KEY) return;
  if (!/^[A-Za-z0-9-]{8,128}$/.test(INDEXNOW_KEY)) return log('INDEXNOW_KEY must be 8-128 letters, digits or hyphens; nothing was submitted.');
  writeFileInside(PAGES_DIR, `${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);

  const listed = new Set([...files['sitemap.xml'].matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  const before = readJson(INDEXNOW_STATE_PATH) ?? {};
  const now = { ...before };
  for (const route of routes) {
    // Compare what a reader sees; asset file names change with every build.
    const text = files[pageFile(route.path)].match(/<noscript>[\s\S]*<\/noscript>/)?.[0] ?? '';
    now[`${DOMAIN}${route.path}`] = crypto.createHash('sha1').update(`${route.title}\n${route.description}\n${text}`).digest('hex');
  }
  const urlList = Object.keys(now).filter((url) => listed.has(url) && now[url] !== before[url]);
  if (urlList.length > 0) {
    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(DOMAIN).host, key: INDEXNOW_KEY, keyLocation: `${DOMAIN}/${INDEXNOW_KEY}.txt`, urlList }),
      signal: AbortSignal.timeout(10_000),
    });
    // Unsaved state means the same pages are offered again after the next change.
    if (!res.ok) return log(`IndexNow answered ${res.status}; nothing was recorded.`);
    log(`Submitted ${urlList.length} changed URLs to IndexNow.`);
  }
  fs.writeFileSync(INDEXNOW_STATE_PATH, JSON.stringify(now));
}

async function main() {
  const previous = readJson(path.join(PAGES_DIR, STATE_FILE));
  const status = await compareWithApi((previous ?? readJson(BUILD_STATE_PATH))?.data);
  if (status === 'unavailable') return log('The API is not available; keeping the current pages.');
  // With IndexNow enabled the first run after a deploy also has to look for changed pages.
  if (status === 'current' && !(INDEXNOW_KEY && !previous)) return;

  const template = fs.readFileSync(path.join(SERVE_DIR, APP_SHELL), 'utf8');
  const { routes, files, failures, data } = await createSite({
    template,
    llms: readLlmsTemplates(),
    apiBase: API_BASE,
    pauseRatio: 1,
    timeoutMs: 13 * 60_000,
  });
  if (!data['/storefront/blog'] || !data['/storefront/catalog']) return log('The API stopped answering; keeping the current pages.');

  for (const route of routes) {
    if (!failures[route.path]) writeFileInside(PAGES_DIR, pageFile(route.path), files[pageFile(route.path)]);
  }
  const reasons = Object.entries(failures);
  if (reasons.length > 0) log(`Kept the previous version of ${reasons.length} pages, e.g. ${reasons[0][0]}: ${reasons[0][1]}`);
  for (const [file, contents] of Object.entries(files)) {
    if (!file.endsWith('index.html')) writeFileInside(PAGES_DIR, file, contents);
  }

  // A post that was removed since the build must not live on as a copy in the image.
  const current = new Set(routes.map((route) => route.path));
  const published = [...Object.keys(readJson(path.join(SERVE_DIR, 'seo-routes.json')) ?? {}), ...(previous?.routes ?? [])];
  for (const removed of published.filter((routePath) => !current.has(routePath))) {
    writeFileInside(PAGES_DIR, pageFile(removed), template.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>'));
  }

  // Pages that failed are tried again on the next run. If the same ones fail twice in a row, they wait
  // for the next change of the data instead of being rendered every time.
  const failed = Object.keys(failures).sort().join(' ');
  const settled = failed === '' || failed === previous?.failed;
  writeFileInside(PAGES_DIR, STATE_FILE, JSON.stringify({ data: settled ? data : null, failed, routes: [...new Set([...current, ...published])] }));
  log(`Updated ${routes.length - Object.keys(failures).length} of ${routes.length} pages.`);
  await submitToIndexNow(routes.filter((route) => !failures[route.path]), files);
}

await main();
