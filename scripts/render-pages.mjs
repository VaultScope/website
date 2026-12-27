/**
 * Renders public pages of the unmodified app in jsdom and returns their text and metadata.
 *
 * Runs as a child process of generate-static-pages.js, because the app needs browser globals and
 * because the memory it uses is released when the process ends.
 *
 *   node scripts/render-pages.mjs <input.json> <output.json>
 *
 * Input:  { apiBase, bundle, routes: string[], pauseRatio }
 * Output: { pages: { [route]: RenderedPage }, failures: { [route]: reason }, hashes: { [apiPath]: sha1 } }
 *
 * @typedef {{ title?: string, description?: string, robots?: string, type?: string, publishedTime?: string,
 *   jsonLd: object[], html: string, footer: string, words: number }} RenderedPage
 *
 * The page may only read: GET /api/storefront/*. Every other request is refused, so rendering can
 * never count as a visit, submit anything or reach a third party.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { countWords, toPlainHtml } from './plain-html.mjs';

const ORIGIN = 'https://vaultscope.de';
const PAGE_TIMEOUT_MS = 15_000;
const REQUEST_TIMEOUT_MS = 10_000;
/** The 404 page has about 20 words; every real page has well over twice that. */
const MIN_WORDS = 45;

/** Captured before the app's globals are installed, which replace `fetch` with the read-only one. */
const nativeFetch = globalThis.fetch;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Shared GET cache: ~160 pages need only a handful of distinct API responses. */
function createReadOnlyFetch(apiBase) {
  const cache = new Map();
  const state = { pending: 0, failed: false, hashes: {} };

  const read = async (path) => {
    const res = await nativeFetch(`${apiBase}${path}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return { ok: res.ok, status: res.status, type: res.headers.get('content-type') || 'application/json', body: await res.text() };
  };

  const pageFetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url || String(input), ORIGIN);
    const method = (init.method || input.method || 'GET').toUpperCase();
    const path = url.pathname.replace(/^\/api(?=\/)/, '') + url.search;
    if (method !== 'GET' || !path.startsWith('/storefront/')) throw new TypeError(`Blocked while rendering: ${method} ${url.pathname}`);

    state.pending += 1;
    try {
      if (!cache.has(path)) cache.set(path, read(path));
      const hit = await cache.get(path);
      if (hit.ok) state.hashes[path] = crypto.createHash('sha1').update(hit.body).digest('hex');
      // A 404 is a normal answer the page handles itself; outages and rate limits are not.
      else if (hit.status >= 500 || hit.status === 408 || hit.status === 429) state.failed = true;
      return new Response(hit.body, { status: hit.status, headers: { 'content-type': hit.type } });
    } catch (err) {
      cache.delete(path);
      state.failed = true;
      throw new TypeError(`fetch failed: ${err.message}`);
    } finally {
      state.pending -= 1;
    }
  };
  return { pageFetch, state };
}

function installBrowser(pageFetch) {
  const virtualConsole = new VirtualConsole();
  const dom = new JSDOM('<!doctype html><html lang="en"><head></head><body></body></html>', {
    url: `${ORIGIN}/`,
    pretendToBeVisual: true,
    virtualConsole,
  });
  const { window } = dom;

  const inertObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  };
  window.matchMedia = (query) => ({
    matches: /prefers-reduced-motion/.test(query) || /min-width/.test(query),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  });
  // Report everything as visible so content that waits for scrolling is rendered too.
  window.IntersectionObserver = class extends inertObserver {
    constructor(callback) {
      super();
      this.callback = callback;
    }
    observe(target) {
      queueMicrotask(() => this.callback([{ isIntersecting: true, intersectionRatio: 1, target, boundingClientRect: target.getBoundingClientRect() }], this));
    }
  };
  window.ResizeObserver = inertObserver;
  window.scrollTo = () => {};
  window.Element.prototype.scrollIntoView = () => {};
  window.HTMLCanvasElement.prototype.getContext = () => null;
  Object.assign(window.HTMLMediaElement.prototype, { play: () => Promise.resolve(), pause() {}, load() {} });
  window.fetch = pageFetch;

  for (const key of Object.getOwnPropertyNames(window)) {
    if (key in globalThis && !['navigator', 'location', 'history', 'Event', 'EventTarget', 'CustomEvent', 'localStorage', 'sessionStorage'].includes(key)) continue;
    try {
      Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: window[key] });
    } catch {
      // Read-only Node global; the app uses window.* for these.
    }
  }
  Object.defineProperty(globalThis, 'window', { configurable: true, value: window });
  Object.defineProperty(globalThis, 'self', { configurable: true, value: window });
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: pageFetch });
  return window;
}

async function waitUntilSettled(window, state) {
  const deadline = Date.now() + PAGE_TIMEOUT_MS;
  let previous = '';
  let stable = 0;
  while (Date.now() < deadline) {
    await sleep(25);
    const html = window.document.body.innerHTML;
    const busy = state.pending > 0 || html.includes('animate-spin');
    stable = !busy && html === previous ? stable + 1 : 0;
    previous = html;
    if (stable >= 3) return true;
  }
  return false;
}

function readHead(document) {
  const meta = (selector) => document.head.querySelector(selector)?.getAttribute('content')?.trim() || undefined;
  const jsonLd = [];
  for (const script of document.head.querySelectorAll('script[type="application/ld+json"]')) {
    const parsed = JSON.parse(script.textContent);
    jsonLd.push(...(Array.isArray(parsed) ? parsed : [parsed]));
  }
  return {
    title: document.title.trim() || undefined,
    description: meta('meta[name="description"]'),
    robots: meta('meta[name="robots"]'),
    type: meta('meta[property="og:type"]'),
    publishedTime: meta('meta[property="article:published_time"]'),
    jsonLd,
  };
}

async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  const { apiBase, bundle, routes, pauseRatio = 0 } = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  // Visitors come first when this shares a container with the web server.
  if (pauseRatio > 0) os.setPriority(os.constants.priority.PRIORITY_LOW);

  const { pageFetch, state } = createReadOnlyFetch(apiBase);
  const window = installBrowser(pageFetch);
  const { document } = window;
  for (const level of ['log', 'info', 'debug', 'warn', 'error']) console[level] = () => {};
  process.on('unhandledRejection', () => {}); // e.g. the refused visit counter

  const { App, createElement, createRoot } = await import(pathToFileURL(bundle).href);
  const pages = {};
  const failures = {};

  for (const route of routes) {
    const started = Date.now();
    let root;
    try {
      state.failed = false;
      document.head.innerHTML = '';
      document.body.innerHTML = '<div id="root"></div>';
      window.history.replaceState(null, '', route);
      root = createRoot(document.getElementById('root'), {
        onUncaughtError: (err) => { failures[route] = `render error: ${err.message}`; },
        onCaughtError: (err) => { failures[route] = `render error: ${err.message}`; },
      });
      root.render(createElement(App));
      const settled = await waitUntilSettled(window, state);

      const content = toPlainHtml(document.getElementById('main-content'));
      const words = countWords(content);
      if (failures[route]) continue;
      if (!settled) failures[route] = 'did not finish loading';
      else if (state.failed) failures[route] = 'an API request failed';
      else if (window.location.pathname !== route) failures[route] = `redirects to ${window.location.pathname}`;
      else if (words < MIN_WORDS || /^404\b/.test(document.title)) failures[route] = `only ${words} words`;
      else pages[route] = { ...readHead(document), html: content, footer: toPlainHtml(document.querySelector('footer')), words };
    } catch (err) {
      failures[route] = err.message;
    } finally {
      root?.unmount();
      window.localStorage.clear();
      window.sessionStorage.clear();
      await sleep(pauseRatio * (Date.now() - started));
    }
  }

  fs.writeFileSync(outputPath, JSON.stringify({ pages, failures, hashes: state.hashes }));
  process.exit(0); // timers of unmounted animations must not keep the process alive
}

main().catch((err) => {
  process.stderr.write(`[render-pages] ${err.stack}\n`);
  process.exit(1);
});
