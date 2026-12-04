# VaultScope Storefront Documentation

Complete documentation for the VaultScope Storefront web application, customer dashboard, One-Click Deploy (OCD) UI, and VAMOS API integration.

---

## 📚 Documentation Structure

### 1. In-App Web Documentation Routes
The Storefront serves two strictly separated documentation portals inside the web app:
- **Customer Documentation (`/docs`)**:
  - `/docs` — Customer Documentation Overview
  - `/docs/customer/getting-started` — User Login, Account & TOTP 2FA Guide
  - `/docs/customer/sftp` — SFTP Storage, Web File Manager & FTHR Preset Guide
- **Open-Source Systems Documentation (`/docs/systems`)**:
  - Linked exclusively from the **Open Source (`/company/open-source`)** page (never shown on the main `/docs` customer sidebar):
  - `/docs/systems` — Systems Overview (Storefront, VAMOS, CAMOS)
  - `/docs/systems/storefront` (`/install`, `/config`, `/lifecycle`) — Storefront Architecture, OCD & Domain Routing UI
  - `/docs/systems/vamos` (`/install`, `/config`, `/lifecycle`) — VAMOS Rust API, Pelican Panel v1.0 & Wings Daemon Integration, Cloudflare Auto-DNS (`*.vaultscope.dev`), Custom Domain Verification, and Product Creation API
  - `/docs/systems/camos` (`/install`, `/config`, `/lifecycle`) — CAMOS Admin Portal, Step-by-Step Product Creation, and Pelican/Cloudflare Global Settings

### 2. Developer & Operator Guides in This Repository
- **[API Integration Guide](../documentation/API_INTEGRATION.md)** — How the Storefront communicates with VAMOS (`/api/storefront/*`, `/api/storefront/ocd/*`, `/api/storefront/profile/password`).
- **[Architecture](../documentation/ARCHITECTURE.md)** — Component hierarchy, lazy route loading, and state management.
- **[Authentication](../documentation/AUTHENTICATION.md)** — Local auth, OIDC, TOTP 2FA, and CSRF protection.
- **[Internationalization (i18n)](../documentation/I18N.md)** — English and German (`/de/`) routing and translation dictionaries.
- **[Configuration](../documentation/CONFIGURATION.md)** — Build-time `VITE_*` variables and Caddy setup.
- **[SEO, Structured Data & MCP](../documentation/SEO_AND_MCP.md)** — Static HTML pre-rendering, JSON-LD schemas, social/Discord preview pipeline, `llms.txt`, and `mcp.vaultscope.dev` integration.
- **[Testing](../documentation/TESTING.md)** — Vitest unit tests and Playwright E2E tests.
