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
const FALLBACK_API_BASE = 'https://api.vaultscope.de/api';

const STATIC_CACHE_TTL_MS = 60 * 60 * 1000;
const DYNAMIC_CACHE_TTL_MS = 2 * 60 * 1000;
const BLOG_LIST_TTL_MS = 60 * 1000;
const MAX_CACHE_ENTRIES = 320;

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

async function fetchApiJson(endpointPath) {
  const bases = INTERNAL_API_BASE === FALLBACK_API_BASE
    ? [INTERNAL_API_BASE]
    : [INTERNAL_API_BASE, FALLBACK_API_BASE];

  for (const base of bases) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    try {
      const res = await fetch(`${base}${endpointPath}`, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        return await res.json();
      }
      if (res.status === 404) return null;
    } catch {
      clearTimeout(timer);
    }
  }
  return null;
}

async function getBlogPosts() {
  if (Date.now() - cachedBlogList.at < BLOG_LIST_TTL_MS && cachedBlogList.items.length > 0) {
    return cachedBlogList.items;
  }
  const posts = await fetchApiJson('/storefront/blog');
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
  const cleanPath = decodeURIComponent(String(urlPath || '').split(/[?#]/)[0]);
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

async function resolveRouteMeta(routePath) {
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
    const payload = await fetchApiJson(`/storefront/partners/${encodeURIComponent(slug)}`);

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

    return {
      isDynamic: true,
      ttlMs: DYNAMIC_CACHE_TTL_MS,
      eyebrow,
      title: isDe ? 'Exklusives Partnerangebot' : 'Exclusive Partner Offer',
      description: isDe
        ? 'Sichere dir exklusive Cloud-Infrastruktur- und Container-Angebote mit VaultScope.'
        : 'Claim exclusive high-performance cloud infrastructure and container offers with VaultScope.',
    };
  }

  // 2. Dynamic Blog Articles & Unlisted CMS Guides (/resources/blog/:slug, /blog/:slug, /guides/:slug)
  const articleMatch =
    unlocalized.match(/^\/resources\/blog\/([a-z0-9-]+)$/i) ||
    unlocalized.match(/^\/blog\/([a-z0-9-]+)$/i) ||
    unlocalized.match(/^\/guides\/([a-z0-9-]+)$/i);

  if (articleMatch) {
    const slug = articleMatch[1];
    const posts = await getBlogPosts();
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
  }

  // 3. Authoritative static storefront route manifest
  const exactStatic = staticRoutes[routePath];
  if (exactStatic) {
    return {
      isDynamic: false,
      ttlMs: STATIC_CACHE_TTL_MS,
      eyebrow: formatRouteEyebrow(routePath),
      title: exactStatic.title,
      description: exactStatic.description,
    };
  }

  // 4. Dynamic fallback for any unlisted or future route (never returns wrong home image!)
  return {
    isDynamic: true,
    ttlMs: DYNAMIC_CACHE_TTL_MS,
    eyebrow: formatRouteEyebrow(routePath),
    title: titleFromSegments(routePath, isDe),
    description: isDe
      ? 'Souveräne europäische Cloud-VPS, Dedizierte Server, SFTP-Storage und One-Click Container Deploy.'
      : 'Sovereign European Cloud VPS, Dedicated Bare-Metal Servers, SFTP Storage, and One-Click Container Deploy.',
  };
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

export function createSeoServer() {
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

      const meta = await resolveRouteMeta(routePath);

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
      console.error('[seo-server] Error generating card:', err);
      res.writeHead(500, { 'Content-Type': 'text/plain' });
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
