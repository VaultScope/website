/**
 * Dynamic OpenGraph / SEO PNG Card HTTP Server for VaultScope Storefront.
 *
 * Serves every /seo/*.png and /og-image.png dynamically on request:
 *   - Resolves live Partners (/ps/:slug) and Blog/Guides from VaultScope-API
 *   - Resolves static storefront routes from dist/seo-routes.json + pre-warmed PNGs
 *   - Generates tailored cards cleanly onto public/assets/seo/seo-template.png
 *   - Caches rendered PNG buffers in a bounded LRU map (fast <1ms repeat hits)
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatRouteEyebrow, renderSeoCard, routeToSeoImagePath } from './render-seo-card.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const HOST = process.env.SEO_HOST || '127.0.0.1';
const PORT = Number(process.env.SEO_PORT || 3100);
const SERVE_DIR = process.env.SEO_STATIC_DIR || path.join(ROOT_DIR, 'dist');
const ROUTES_JSON_PATH = process.env.SEO_ROUTES_PATH || path.join(SERVE_DIR, 'seo-routes.json');
const TEMPLATE_PATH =
  process.env.SEO_TEMPLATE_PATH || path.join(ROOT_DIR, 'public', 'assets', 'seo', 'seo-template.png');

const INTERNAL_API_BASE = (
  process.env.INTERNAL_API_URL || 'http://vaultscope-api:3000/api'
).replace(/\/$/, '');
const FALLBACK_API_BASE = (process.env.SEO_FALLBACK_API_URL || '').trim().replace(/\/$/, '');

const STATIC_CACHE_TTL_MS = 60 * 60 * 1000;
const DYNAMIC_CACHE_TTL_MS = 2 * 60 * 1000;
const NEGATIVE_CACHE_TTL_MS = 30 * 1000;
const BLOG_LIST_TTL_MS = 60 * 1000;
const MAX_CACHE_ENTRIES = 320;
const MAX_NEGATIVE_CACHE_ENTRIES = 2000;
const DYNAMIC_RATE_WINDOW_MS = 60 * 1000;
const DYNAMIC_RATE_MAX_RENDERS = 60;
const MAX_RATE_BUCKETS = 2000;

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function isTrustedProxyAddress(rawAddr) {
  const addr = String(rawAddr || '').replace(/^::ffff:/i, '').trim();
  if (!addr) return false;
  if (addr === '127.0.0.1' || addr === '::1') return true;
  if (addr.startsWith('10.') || addr.startsWith('192.168.')) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(addr)) return true;
  if (/^f[cd][0-9a-f]{2}:/i.test(addr)) return true;
  const extraTrusted = (process.env.TRUSTED_PROXY_IPS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return extraTrusted.includes(addr);
}

function resolveClientIp(req) {
  const remote = String(req.socket?.remoteAddress || 'unknown').replace(/^::ffff:/i, '').trim();
  if (isTrustedProxyAddress(remote)) {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      const hops = xff
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      for (let i = hops.length - 1; i >= 0; i--) {
        if (!isTrustedProxyAddress(hops[i])) {
          return hops[i];
        }
      }
      if (hops.length > 0) return hops[0];
    }
  }
  return remote;
}

let staticRoutes = {};
try {
  if (fs.existsSync(ROUTES_JSON_PATH)) {
    staticRoutes = JSON.parse(fs.readFileSync(ROUTES_JSON_PATH, 'utf8'));
  }
} catch (err) {
  console.warn('[seo-server] Could not read seo-routes.json:', err?.message || err);
}

const pngCache = new Map();
let cachedBlogList = { at: 0, items: [] };

function getCachedPng(key) {
  const entry = pngCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > entry.ttlMs) {
    pngCache.delete(key);
    return null;
  }
  // Refresh LRU order
  pngCache.delete(key);
  pngCache.set(key, entry);
  return entry;
}

function setCachedPng(key, buffer, ttlMs, isDynamic) {
  if (pngCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = pngCache.keys().next().value;
    if (oldestKey) pngCache.delete(oldestKey);
  }
  pngCache.set(key, { buffer, ttlMs, isDynamic, at: Date.now() });
}

async function fetchApiJson(endpointPath, extraHeaders = {}) {
  const bases =
    FALLBACK_API_BASE && FALLBACK_API_BASE !== INTERNAL_API_BASE
      ? [INTERNAL_API_BASE, FALLBACK_API_BASE]
      : [INTERNAL_API_BASE];

  let sawTransientFailure = false;
  for (const base of bases) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    try {
      const res = await fetch(`${base}${endpointPath}`, {
        headers: extraHeaders,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        return await res.json();
      }
      if (res.status === 404) return null;
      sawTransientFailure = true;
      if (res.status === 429) break;
    } catch {
      clearTimeout(timer);
      sawTransientFailure = true;
    }
  }
  if (sawTransientFailure) {
    throw new HttpError(503, 'Upstream lookup temporarily unavailable');
  }
  return null;
}

async function getBlogPosts(fetchApi = fetchApiJson) {
  if (Date.now() - cachedBlogList.at < BLOG_LIST_TTL_MS && cachedBlogList.items.length > 0) {
    return cachedBlogList.items;
  }
  const posts = await fetchApi('/storefront/blog');
  if (Array.isArray(posts)) {
    cachedBlogList = { at: Date.now(), items: posts };
    return posts;
  }
  return cachedBlogList.items;
}

/**
 * Converts an incoming /seo/...png or /og-image.png path back to the storefront route path.
 */
export function imageUrlPathToRoute(urlPath) {
  const rawSegment = String(urlPath || '').split(/[?#]/)[0];
  let cleanPath;
  try {
    cleanPath = decodeURIComponent(rawSegment);
  } catch {
    throw new HttpError(400, 'Invalid URL encoding');
  }
  if (cleanPath.includes('\0') || cleanPath.includes('\\')) {
    throw new HttpError(400, 'Invalid URL path');
  }
  if (!cleanPath || cleanPath === '/' || cleanPath === '/og-image.png' || cleanPath === '/seo/home.png') {
    return '/';
  }
  if (cleanPath === '/seo/de.png') return '/de';
  let stripped = cleanPath.startsWith('/seo/') ? cleanPath.slice(4) : cleanPath;
  stripped = stripped.replace(/\.png$/i, '');
  if (!stripped.startsWith('/')) stripped = `/${stripped}`;
  if (stripped === '/home') return '/';
  return stripped.length > 1 ? stripped.replace(/\/+$/, '') : '/';
}

function titleFromSegments(routePath, isDe) {
  const segments = routePath
    .replace(/^\/de(?=\/|$)/, '')
    .split('/')
    .filter(Boolean);
  if (segments.length === 0) {
    return isDe
      ? 'Infrastruktur und Software, gemeinsam entwickelt'
      : 'Infrastructure and Software, Engineered Together';
  }
  const last = segments[segments.length - 1]
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return last || 'VaultScope';
}

async function resolveRouteMeta(routePath, { routeManifest = staticRoutes, fetchApi = fetchApiJson } = {}) {
  const isDe = routePath === '/de' || routePath.startsWith('/de/');
  const unlocalized = isDe ? routePath.slice(3) || '/' : routePath;

  // 1. Dynamic Partner Campaigns (/ps/:slug, /partners/:slug, /company/partners/:slug)
  const partnerMatch =
    unlocalized.match(/^\/ps\/([a-z0-9_-]+)$/i) ||
    unlocalized.match(/^\/partners\/([a-z0-9_-]+)$/i) ||
    unlocalized.match(/^\/company\/partners\/([a-z0-9_-]+)$/i);

  if (partnerMatch) {
    const slug = partnerMatch[1].toLowerCase();
    const eyebrow = `${isDe ? '/de' : ''}/ps/${slug}`;
    const payload = await fetchApi(`/storefront/partners/${encodeURIComponent(slug)}`, {
      'X-VaultScope-Meta': '1',
    });

    if (payload?.partner) {
      const p = payload.partner;
      const prod = payload.product;
      const trialDays = p.trial_days ?? prod?.trial_days ?? 31;
      const trialQuota = p.trial_quota_gb ?? prod?.trial_quota_gb;
      const title = isDe ? `${p.name} × VaultScope Partnerangebot` : `${p.name} × VaultScope`;
      const fallbackDesc = isDe
        ? `Exklusives Partnerangebot von ${p.name}: ${trialDays} Tage kostenlos testen${trialQuota ? ` (${trialQuota} GB)` : ''} auf europäischer Infrastruktur.`
        : `Exclusive ${p.name} partner offer: ${trialDays}-day free trial${trialQuota ? ` with ${trialQuota} GB storage` : ''} on European infrastructure.`;

      return {
        isDynamic: true,
        ttlMs: DYNAMIC_CACHE_TTL_MS,
        eyebrow,
        title,
        description: p.description || p.headline || fallbackDesc,
      };
    }

    return null;
  }

  // 2. Dynamic Blog Articles & Unlisted CMS Guides (/resources/blog/:slug, /blog/:slug, /guides/:slug)
  const articleMatch =
    unlocalized.match(/^\/resources\/blog\/([a-z0-9-]+)$/i) ||
    unlocalized.match(/^\/blog\/([a-z0-9-]+)$/i) ||
    unlocalized.match(/^\/guides\/([a-z0-9-]+)$/i);

  if (articleMatch) {
    const slug = articleMatch[1];
    const posts = await getBlogPosts(fetchApi);
    const matched = posts.find(
      (post) => typeof post?.slug === 'string' && post.slug.toLowerCase() === slug.toLowerCase(),
    );

    if (matched) {
      const plainExcerpt =
        matched.excerpt ||
        (typeof matched.content === 'string'
          ? matched.content.replace(/<[^>]+>/g, '').slice(0, 180)
          : '');

      return {
        isDynamic: true,
        ttlMs: DYNAMIC_CACHE_TTL_MS,
        eyebrow: formatRouteEyebrow(routePath),
        title: matched.title || titleFromSegments(routePath, isDe),
        description:
          plainExcerpt ||
          (isDe
            ? 'Technischer Artikel & Architektur-Einblick von VaultScope.'
            : 'Technical article and infrastructure insight from VaultScope.'),
      };
    }
    return null;
  }

  // 3. Authoritative static storefront route manifest (no wildcard preview spoofing)
  const exactStatic = routeManifest[routePath];
  if (exactStatic) {
    return {
      isDynamic: false,
      ttlMs: STATIC_CACHE_TTL_MS,
      eyebrow: formatRouteEyebrow(routePath),
      title: exactStatic.title,
      description: exactStatic.description,
    };
  }

  return null;
}

function readPrewarmedDiskPng(routePath) {
  try {
    const resolvedRoot = path.resolve(SERVE_DIR);
    const rel = routeToSeoImagePath(routePath).replace(/^\//, '');
    const fullPath = path.resolve(SERVE_DIR, rel);
    if (!fullPath.startsWith(resolvedRoot + path.sep)) return null;
    if (!fs.existsSync(fullPath)) return null;
    return fs.readFileSync(fullPath);
  } catch {
    return null;
  }
}

export function createSeoServer(options = {}) {
  const routeManifest = options.staticRoutes ?? staticRoutes;
  const fetchApi = options.fetchApi ?? fetchApiJson;
  const dynamicRenderBuckets = new Map();
  const negativeCache = new Map();

  function isNegativelyCached(key) {
    const exp = negativeCache.get(key);
    if (!exp) return false;
    if (Date.now() > exp) {
      negativeCache.delete(key);
      return false;
    }
    return true;
  }

  function setNegativeCache(key) {
    const now = Date.now();
    if (negativeCache.size >= MAX_NEGATIVE_CACHE_ENTRIES) {
      for (const [k, exp] of negativeCache) {
        if (exp <= now) negativeCache.delete(k);
      }
      if (negativeCache.size >= MAX_NEGATIVE_CACHE_ENTRIES) {
        const oldestKey = negativeCache.keys().next().value;
        if (oldestKey) negativeCache.delete(oldestKey);
      }
    }
    negativeCache.set(key, now + NEGATIVE_CACHE_TTL_MS);
  }

  function consumeDynamicQuota(ip) {
    const now = Date.now();
    const cutoff = now - DYNAMIC_RATE_WINDOW_MS;
    const prev = dynamicRenderBuckets.get(ip) || [];
    const recent = prev.filter((ts) => ts > cutoff);
    if (recent.length >= DYNAMIC_RATE_MAX_RENDERS) {
      dynamicRenderBuckets.delete(ip);
      dynamicRenderBuckets.set(ip, recent);
      return false;
    }
    recent.push(now);
    if (dynamicRenderBuckets.size >= MAX_RATE_BUCKETS) {
      for (const [k, timestamps] of dynamicRenderBuckets) {
        if (!timestamps.some((ts) => ts > cutoff)) {
          dynamicRenderBuckets.delete(k);
        }
      }
      let evictCount = Math.ceil(MAX_RATE_BUCKETS * 0.2);
      while (dynamicRenderBuckets.size >= MAX_RATE_BUCKETS && evictCount > 0) {
        const oldestKey = dynamicRenderBuckets.keys().next().value;
        if (!oldestKey) break;
        dynamicRenderBuckets.delete(oldestKey);
        evictCount--;
      }
    }
    dynamicRenderBuckets.delete(ip);
    dynamicRenderBuckets.set(ip, recent);
    return true;
  }

  return http.createServer(async (req, res) => {
    try {
      const urlPath = (req.url || '/').split('?')[0];
      if (urlPath === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"status":"ok"}');
        return;
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain' });
        res.end('Method Not Allowed');
        return;
      }

      const routePath = imageUrlPathToRoute(req.url || '/');
      const cacheKey = routePath;
      const cached = getCachedPng(cacheKey);
      if (cached) {
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Content-Length': cached.buffer.length,
          'Cache-Control': `public, max-age=${cached.isDynamic ? 120 : 3600}`,
          'X-Content-Type-Options': 'nosniff',
          'X-SEO-Cache': 'HIT',
        });
        res.end(req.method === 'HEAD' ? undefined : cached.buffer);
        return;
      }

      if (!consumeDynamicQuota(resolveClientIp(req))) {
        res.writeHead(429, {
          'Content-Type': 'text/plain',
          'Retry-After': '60',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end('Too Many Requests');
        return;
      }

      if (isNegativelyCached(cacheKey)) {
        res.writeHead(404, {
          'Content-Type': 'text/plain',
          'X-Content-Type-Options': 'nosniff',
          'X-Robots-Tag': 'noindex',
        });
        res.end('SEO card route not found');
        return;
      }

      const meta = await resolveRouteMeta(routePath, { routeManifest, fetchApi });
      if (!meta) {
        setNegativeCache(cacheKey);
        res.writeHead(404, {
          'Content-Type': 'text/plain',
          'X-Content-Type-Options': 'nosniff',
          'X-Robots-Tag': 'noindex',
        });
        res.end('SEO card route not found');
        return;
      }

      // Use pre-rendered disk PNG cleanly for non-CMS static routes when available
      let pngBuf = null;
      if (!meta.isDynamic) {
        pngBuf = readPrewarmedDiskPng(routePath);
      }

      if (!pngBuf) {
        const rendered = await renderSeoCard({
          eyebrow: meta.eyebrow,
          title: meta.title,
          description: meta.description,
          templatePath: TEMPLATE_PATH,
          outBuffer: true,
          width: 1200,
        });
        pngBuf = rendered.buffer;
      }

      setCachedPng(cacheKey, pngBuf, meta.ttlMs, meta.isDynamic);

      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': pngBuf.length,
        'Cache-Control': `public, max-age=${meta.isDynamic ? 120 : 3600}`,
        'X-Content-Type-Options': 'nosniff',
        'X-SEO-Cache': meta.isDynamic ? 'DYNAMIC' : 'STATIC',
      });
      res.end(req.method === 'HEAD' ? undefined : pngBuf);
    } catch (err) {
      if (err instanceof HttpError) {
        res.writeHead(err.statusCode, {
          'Content-Type': 'text/plain',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(err.message);
        return;
      }
      console.error('[seo-server] Error generating card:', err);
      res.writeHead(500, {
        'Content-Type': 'text/plain',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end('Failed to render SEO card');
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const server = createSeoServer();
  server.listen(PORT, HOST, () => {
    console.log(`[seo-server] Listening dynamically on http://${HOST}:${PORT}`);
  });
}
