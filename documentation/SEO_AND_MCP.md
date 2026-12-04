# SEO, Structured Data, Social Previews & MCP Integration

This document details how the **VaultScope Storefront** (`vaultscope.de`), **VAMOS API** (`api.vaultscope.de`), **VaultScope Storefront Edge** (Caddy), and **VaultScope MCP** (`mcp.vaultscope.dev`) work together for search engines, AI discovery, and messaging/social link previews.

---

## 1. Two-Stage HTML SEO Architecture

Because the Storefront is a React 19 Single Page Application (`vite build`), social link scrapers (Discord, X, Slack, WhatsApp, LinkedIn) and non-JS crawlers cannot rely purely on client-side React rendering. VaultScope uses two synchronized layers:

### A. Build-Time Static Page Pre-Generation (`scripts/generate-static-pages.js`)

Executed automatically by `npm run build` (`tsc -b && vite build && node scripts/generate-static-pages.js`):

1. Generates standalone `dist/<route>/index.html` and `dist/de/<route>/index.html` files across localized English (`/`) and German (`/de/`) routes.
2. Replaces `<title>` and `<meta name="description">` cleanly and injects into `</head>`:
   - `<meta name="robots" content="index, follow" />`
   - `<link rel="canonical" ... />`
   - `<link rel="alternate" hreflang="en" / "de" / "x-default" ... />`
   - Open Graph (`og:site_name`, `og:type`, `og:locale`, `og:locale:alternate`, `og:url`, `og:title`, `og:description`, `og:image`, `og:image:width: 1200`, `og:image:height: 630`)
   - Twitter Card (`twitter:card="summary_large_image"`, `twitter:site="@vaultscope"`, `twitter:title`, `twitter:description`, `twitter:image`)
   - Route-specific Schema.org JSON-LD (`<script type="application/ld+json" data-vs-static-jsonld="true">`):
     - Homepage: `Organization` + `WebSite`
     - `/deploy` & `/de/deploy`: `Organization` + `WebSite` + `SoftwareApplication` (including `AggregateOffer` and individual `Offer` entries for OCD tiers)
     - `/infrastructure/*`: `Organization` + `WebSite` + `Service`
     - `/guides/*`: `Organization` + `WebSite` + `TechArticle`
3. Injects semantic `<noscript><main>...</main></noscript>` fallback navigation and summary copy (avoiding hidden `display:none` containers).
4. Builds `dist/sitemap.xml` (synced to `public/sitemap.xml`) with `<lastmod>` ISO dates, bi-directional `xhtml:link hreflang` alternates, and dynamic published blog posts when `VITE_API_URL` is an absolute URL reachable during build.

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
| `https://vaultscope.de/sitemap.xml` | Canonical bilingual XML sitemap generated from `scripts/generate-static-pages.js`. |
| `https://vaultscope.de/llms.txt` | Concise markdown index of VaultScope products, OCD tier specs, Falkenstein (`DE-FSN1`) location, compliance, and MCP endpoint for LLM clients. |
| `https://vaultscope.de/llms-full.txt` | Detailed technical markdown specification covering OCD tiers, Pelican Panel architecture, domain/TLS provisioning, and MCP tool descriptions. |
| `https://vaultscope.de/.well-known/mcp.json` | Storefront discovery JSON pointing AI clients to `https://mcp.vaultscope.dev/mcp`. |

---

## 4. Hosted MCP Server (`VaultScope-MCP`)

- Repository: `https://github.com/VaultScope/mcp.git` (`AGPL-3.0-only`)
- Hosted Endpoint: `https://mcp.vaultscope.dev/mcp` (Streamable HTTP) + `.well-known/mcp.json` + `/health`
- Server topology: Runs in container `vaultscope-mcp` on `VaultScope-APP` (`10.20.10.81:3002`), talking internally to `http://vaultscope-api:3000/api` over `vaultscope_vaultscope-internal`, fronted by `VaultScope Storefront Edge` Caddy.
