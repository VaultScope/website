# VaultScope Storefront

[![License](https://img.shields.io/badge/license-AGPL--3.0--only-blue.svg)](LICENSE)
[![Node Version](https://img.shields.io/badge/node-22.x-brightgreen.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/react-19-blue.svg)](https://react.dev)

The customer-facing website and self-service cloud dashboard for the VaultScope ecosystem. Built with React 19, TypeScript, Vite 8, and Tailwind CSS 4, this application provides real-time product discovery, One-Click Deploy (OCD) container orchestration, Cloudflare auto-subdomain & custom domain routing, Pelican Panel controls, and SFTP Cloud Storage management.

![VaultScope System Communication & Data Flow](public/diagrams/system-data-flow.svg)

---

## 🌟 Key Features

- **🚀 One-Click Deploy (OCD) & Docker App Store (`/deploy`, `/dashboard/odp`)**:
  - Browse and deploy 65+ SPDX-verified self-hosted open-source applications onto **Shared vCPU & Shared RAM** container plans powered by **Pelican Panel v1.0 & Wings (`ocd.vaultscope.de`)**.
  - Interactive **Docker Compose v2 Editor** with automatic `${VAR}` environment variable detection and zero-lock-in portable stack bundle export.
  - Live **Pelican Panel** launch (`https://ocd.vaultscope.de/server/{identifier}`), direct Wings daemon power controls (`start`, `stop`, `restart`), container reinstall, live stdout console logs, `.env` startup sync, and Pelican database management.
- **🌐 Cloudflare Auto-Subdomains & Custom Domain Routing (`/dashboard/odp/:id` → Domains & Routing)**:
  - **1 Free VaultScope Subdomain (`*.ocd.vaultscope.de`) per OCD Instance**: automatically created in **Cloudflare DNS** (`A -> 176.9.0.167`) upon provisioning and managed via the Cloudflare DNS v4 API.
  - **Optional Account-Level Domain Add-On (`€1.99 / Month per Account`, not per Service)**: unlocks **+5 additional VaultScope subdomains** (auto-created in Cloudflare DNS) and **Unlimited Custom Domains** across the customer's entire account.
  - **Per-Domain DNS Record Verification**: custom domains and custom subdomains require explicit `TXT` (`_vaultscope-challenge.<domain> -> vs-verify=<token>`) and `CNAME` (`-> fsn1.ocd.vaultscope.de`) verification so adding a domain never auto-creates unwanted wildcard subdomains on the customer's own domain.
- **🔐 Unified Account & Pelican OCD Credential Sync (`/dashboard/profile`)**:
  - Local Argon2id authentication and OIDC SSO with TOTP Two-Factor Authentication (2FA) and CSRF protection.
  - Automatic synchronization of **Username, Email, and Password** with the customer's externally-managed Pelican Panel account (`is_managed_externally: true`), including a dedicated **Password & Pelican OCD Credential Sync** card in the profile dashboard.
- **💾 Encrypted SFTP Cloud Storage (`/infrastructure/storage`, `/dashboard/sftp`)**:
  - Manage SFTP storage quotas, SSH keys, browser-based Web File Manager (`/web/client`), and 1-click FTHR clipping presets on `sftp.vaultscope.de:2022`.
- **📚 Split Documentation Portal (`/docs` vs `/docs/systems`)**:
  - **`/docs`**: Dedicated customer-facing guides for VaultScope account login, 2FA, and SFTP storage.
  - **`/docs/systems`**: Open-source systems documentation for **VaultScope Storefront**, **VAMOS**, and **CAMOS**, linked exclusively from the **Open Source (`/company/open-source`)** page.
- **🌍 Bilingual Internationalization (`EN` / `DE`)**:
  - Native English and German translations with `/de/` locale routing.

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Start development server (http://127.0.0.1:5173)
npm run dev
```

---

## 🔧 Environment Variables

| Variable | Description | Required | Default |
|---|---|---|---|
| `VITE_API_URL` | VAMOS API base URL | Yes | `http://localhost:3000/api` |
| `VITE_AUTHENTIK_URL` | Authentik OIDC provider URL | Optional | `https://auth.vaultscope.de` |
| `VITE_OIDC_CLIENT_ID` | OIDC client ID for storefront | Optional | `vaultscope-storefront` |
| `VITE_OIDC_REDIRECT_URI` | OAuth2 callback URL | Optional | `http://localhost:5173/auth/callback` |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key for checkout | Optional | - |

---

## 📚 Documentation

- **[Documentation Index](docs/README.md)** — Overview of customer and systems documentation.
- **[SEO, Structured Data & MCP](documentation/SEO_AND_MCP.md)** — Static pre-rendering, Schema.org JSON-LD, Discord/social link previews, `llms.txt`, and `mcp.vaultscope.dev`.
- **[API Integration Guide](documentation/API_INTEGRATION.md)** — Complete reference for `/api/storefront/*` and `/api/storefront/ocd/*` endpoints.
- **[In-App Systems Documentation (`/docs/systems`)](src/pages/docs/Projects.tsx)** — Interactive documentation for **Storefront**, **VAMOS**, and **CAMOS** (accessible via `/company/open-source` → **Systems Documentation**).

---

## 🧪 Testing & Production Build

```bash
# Run unit tests (Vitest)
npx vitest run

# Run linter (oxlint)
npm run lint

# Build production bundle
npm run build
```

---

## 📄 License & Open-Source Contact

Licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)** — see [LICENSE](LICENSE) for full terms.
- **Open-Source Contact**: `opensource@vaultscope.de`

## 🔗 Related Projects

- **[VAMOS (`VaultScope-API`)](https://github.com/VaultScope/vamos)** — Rust/Axum backend API & provisioning engine
- **[CAMOS (`VaultScope-Admin`)](https://github.com/VaultScope/camos)** — Administrative control plane
- **[VaultScope MCP (`@vaultscope/mcp`)](https://github.com/VaultScope/mcp)** — AGPL-3.0 Streamable HTTP & stdio Model Context Protocol server (`https://mcp.vaultscope.dev/mcp`)
