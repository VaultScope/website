# SEO, Structured Data, Social Previews & MCP Integration

This document details how the **VaultScope Storefront** (`vaultscope.de`), **VAMOS API** (`api.vaultscope.de`), **VaultScope Storefront Edge** (Caddy), and **VaultScope MCP** (`mcp.vaultscope.dev`) work together for search engines, AI discovery, and messaging/social link previews.

---

## 1. Two-Stage HTML SEO Architecture

Because the Storefront is a React 19 Single Page Application (`vite build`), social link scrapers (Discord, X, Slack, WhatsApp, LinkedIn) and non-JS crawlers cannot rely purely on client-side React rendering. VaultScope uses two synchronized layers:

### A. Static Pages with Real Text (`scripts/generate-static-pages.js`)

Runs at the end of `npm run build` (`tsc -b && vite build && vite build --ssr src/prerender.ts --outDir dist-ssr && node scripts/generate-static-pages.js`):

1. **Render:** `scripts/render-pages.mjs` opens the unmodified app in jsdom with live public data and records each page's text, title, description and JSON-LD. It runs as a child process and may only send `GET /api/storefront/*`, so it never counts as a visit.
2. **Reduce:** `scripts/plain-html.mjs` keeps headings, paragraphs, lists, tables and links. An allowlist of tags plus escaped text makes the result safe inside `<noscript>`.
3. **Write:** one `dist/<route>/index.html` per page in English and German. The text goes into `<noscript>` inside `#root`, which browsers with JavaScript ignore, so visitors see no difference.

Rules worth knowing:

- **Metadata comes from the page itself** (`<SeoHead />`, `useDocsTitle`). The texts in `BASE_ROUTES` are only used where a page sets none, or when it could not be rendered.
- **JSON-LD:** what the app adds itself goes into `<noscript>`; only the rest stays in `<head>` (`data-vs-static-jsonld="true"`). Otherwise it would appear twice for everyone who runs JavaScript.
- **Docs pages** come from `docs-index.json`, so a page added to `docsNav.ts` is covered automatically.
- **Blog posts are English only.** The German URL has the English one as its canonical (`singleLocale`) and is not in the sitemap.
- **Sitemap:** `lastmod` is only written when a real date is known. `sitemap: false` and `noindex: true` in `BASE_ROUTES` leave a page out.
- **If a page cannot be rendered** (API outage, timeout), it gets a short stub and the build still succeeds.
- `SKIP_SITEMAP_FETCH=1` builds offline with stubs only. `SKIP_SEO_IMAGES=1` skips the preview images.

### A2. Keeping Pages Current in Production (`scripts/refresh-pages.mjs`)

`start-storefront.mjs` starts it 30 seconds after boot and then every 15 minutes, as a separate process.

1. It compares the public API data with the data the current pages were made from. If nothing changed, it stops there (under a second).
2. Otherwise it renders all pages again at low priority and writes them to `/data/pages` (`PAGES_DIR`), together with `sitemap.xml` and the `llms` files.
3. Caddy checks `/data/pages` before the files of the image. The folder is emptied on every start.

If the API is unavailable, the last good pages stay. A blog post that was unpublished gets a `noindex` page, so the copy built into the image is not served any more.

**IndexNow (optional):** set `INDEXNOW_KEY` (8-128 letters, digits or hyphens). New and changed URLs are then reported to Bing and other IndexNow engines. `/data/indexnow.json` remembers what was reported, so `/data` should be a volume.

### A3. Status Codes and Redirects (`Caddyfile`)

- Unknown addresses return **404** with the app, which shows its 404 page.
- Addresses only the app knows (dashboard, login, partner pages, new blog posts) are listed in `@app_route` and return 200 with `app-shell.html`, a page without any metadata of its own. **Add new dynamic routes there.**
- The `map` table mirrors the redirects of `src/App.tsx` and `docsNav.ts`. `scripts/caddy-routes.test.ts` fails when they differ.

### B. Runtime `<SeoHead />` & JSON-LD Helpers

- [`src/components/SeoHead.tsx`](../src/components/SeoHead.tsx): Manages runtime `<title>`, Open Graph tags (including `og:locale:alternate`), Twitter cards, `canonical`, `hreflang`, and injects/cleans `<script type="application/ld+json" data-vs-seo-jsonld="true">` nodes via `useEffect`.
  - Note: Because Vitest mocks `react-helmet-async` `<Helmet>` as a pass-through in [`src/test/setup.ts`](../src/test/setup.ts), pages asserting `document.title` in Vitest (`Odp.tsx`, `InfrastructureStorage.tsx`) retain `useDocumentMeta` alongside `<SeoHead />`.
- [`src/lib/seoSchema.ts`](../src/lib/seoSchema.ts): Shared helpers (`localizedSiteUrl`, `buildBreadcrumbList`, `buildInfrastructureServiceSchema`, `summarizeOfferRange`) used across:
  - [`src/pages/Odp.tsx`](../src/pages/Odp.tsx) (`SoftwareApplication` + `AggregateOffer`, `BreadcrumbList`, and `FAQPage` built from `t.deploy.plans.fairPricing.items`)
  - [`src/pages/InfrastructureOverview.tsx`](../src/pages/InfrastructureOverview.tsx), [`src/pages/InfrastructureCloud.tsx`](../src/pages/InfrastructureCloud.tsx), [`src/pages/InfrastructureDedicated.tsx`](../src/pages/InfrastructureDedicated.tsx), and [`src/pages/InfrastructureStorage.tsx`](../src/pages/InfrastructureStorage.tsx) (`Service` with loaded catalog price bounds + `BreadcrumbList`)

---

## 2. Dynamic Blog & Partner Embed Pipeline (Social / Discord Previews)

Dynamic blog articles (`/resources/blog/:slug`, `/blog/:slug`, `/de/...`) and partner campaign pages (`/ps/:slug`, `/de/ps/:slug`) depend on PostgreSQL rows created after `vite build`.

```
Social / Link Crawler (Discordbot/2.0, Slackbot, Twitterbot, WhatsApp, etc.)
   │
   ▼ HTTPS GET https://vaultscope.de/(de/)?(resources/blog|blog|ps)/:slug
Edge Caddy (VaultScope Storefront Edge, 10.20.10.80)
   ├── Matches @bot (User-Agent + path /resources/blog/*, /blog/*, /ps/*, /de/...)
   │      └── Rewrites -> /api/storefront/meta{uri} -> VAMOS (10.20.10.81:8000)
   │             └── VaultScope-API meta.rs renders <head> OG/Twitter HTML
   │                 and normalizes relative image_url (/uploads/...) -> https://vaultscope.de/uploads/...
   └── Normal browsers / unmatched static routes
          └── Proxies -> Storefront Caddy (10.20.10.81:3000) serving pre-rendered HTML
```

### Key Safeguards in Place

1. **Absolute `og:image` Enforcement (`VaultScope-API/crates/api/src/routes/storefront/meta.rs`):**
   - `blog_posts.image_url` stores upload paths relative to the API upload directory (for example `/uploads/blog/<id>.webp`).
   - Social crawlers reject relative `og:image` / `twitter:image` URLs. `normalize_og_image_url(...)` guarantees every emitted image URL resolves to an absolute `https://vaultscope.de/...` URL (falling back to `https://vaultscope.de/og-image.png`).
2. **Public Caching for Embed Assets (`VaultScope/Caddyfile`):**
   - `@seo_public` serves `/og-image.png` (`1200x630` PNG), `/favicon.svg`, `/icons.svg`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/.well-known/*`, `/logos/*`, and `/diagrams/*` with `Cache-Control: public, max-age=3600` rather than `no-store` so CDN and social image proxies fetch reliably.
   - Note: Discord caches per-URL embed cards upstream for ~1–2 hours after an initial scrape; appending a cache-busting query string (such as `?v=2`) forces a fresh preview check during testing.

---

## 3. Search Engine & AI System Discovery Files

All static discovery endpoints live in `public/` and are served with `Cache-Control: public, max-age=3600`:

| URL | Purpose |
| --- | --- |
| `https://vaultscope.de/robots.txt` | Allows indexing of public pages, `/llms.txt`, `/llms-full.txt`, and `/.well-known/mcp.json`; disallows `/api/`, `/dashboard`, `/login`, `/register`, `/verify-email` (`EN` & `/de/`). |
| `https://vaultscope.de/sitemap.xml` | Canonical bilingual XML sitemap generated by `scripts/generate-static-pages.js` and kept current by `scripts/refresh-pages.mjs`. |
| `https://vaultscope.de/llms.txt` | Concise markdown index of VaultScope products, OCD tier specs, Falkenstein (`DE-FSN1`) location, compliance, and MCP endpoint for LLM clients. Text between `<!-- live:NAME -->` markers is replaced with current catalog data (`scripts/live-blocks.mjs`). |
| `https://vaultscope.de/llms-full.txt` | Detailed technical markdown specification covering OCD tiers, Pelican Panel architecture, domain/TLS provisioning, and MCP tool descriptions. Same live markers as `llms.txt`. |
| `https://vaultscope.de/.well-known/mcp.json` | Storefront discovery JSON pointing AI clients to `https://mcp.vaultscope.dev/mcp`. |

---

## 4. Hosted MCP Server (`VaultScope-MCP`)

- Repository: `https://github.com/VaultScope/mcp.git` (`AGPL-3.0-only`)
- Hosted Endpoint: `https://mcp.vaultscope.dev/mcp` (Streamable HTTP) + `.well-known/mcp.json` + `/health`
- Server topology: Runs in container `vaultscope-mcp` on `VaultScope-APP` (`10.20.10.81:3002`), talking internally to `http://vaultscope-api:3000/api` over `vaultscope_vaultscope-internal`, fronted by `VaultScope Storefront Edge` Caddy.
