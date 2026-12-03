# Storefront API Integration Guide

This document explains how the VaultScope Storefront (`src/lib/api.ts`) integrates with the **VAMOS (`VaultScope-API`)** backend.

---

## 1. API Client Overview (`src/lib/api.ts`)

All backend communication goes through `api` in `src/lib/api.ts`:
- **JWT Authentication**: Automatically attaches the customer's Bearer token from `localStorage` (`vs_token`).
- **CSRF Protection**: Automatically fetches `/api/csrf` and attaches `X-CSRF-Token` on all mutating (`POST`, `PUT`, `PATCH`, `DELETE`) requests.
- **Audience Isolation**: Storefront tokens carry `Audience::Storefront` and are scoped exclusively to `/api/storefront/*` and `/api/auth/*`.

---

## 2. Authentication & Pelican Credential Sync Endpoints

### Register, Login & 2FA
- `POST /api/auth/register` — Registers a new customer account and automatically provisions an externally-managed Pelican Panel account (`is_managed_externally: true`) on `https://ocd.vaultscope.de` with the customer's exact **Username, Email, and Password**.
- `POST /api/auth/login` — Authenticates the customer (with optional TOTP 2FA code) and synchronizes their Pelican Panel credentials.

### Profile & Password Sync (`src/pages/dashboard/profile/Account.tsx`)
- `GET /api/storefront/profile` — Returns customer profile and billing details.
- `PUT /api/storefront/profile` — Updates customer profile and syncs `username` & `email` to Pelican Panel.
- `POST /api/storefront/profile/password` — Verifies `current_password`, updates the customer's VaultScope Argon2id password hash, and immediately updates their Pelican Panel password:
  ```json
  {
    "current_password": "OldPassword123!",
    "new_password": "NewSecurePassword456!"
  }
  ```
- `DELETE /api/storefront/profile` — Closes the customer account and removes their externally-managed Pelican Panel user.

---

## 3. Product Catalog & Order Checkout Endpoints

- `GET /api/storefront/catalog` — Lists all public products (`category: "odp"` for OCD Shared vCPU/RAM container plans, `category: "storage"` for SFTP Cloud Storage).
- `POST /api/storefront/orders/create-payment-intent` — Creates a verified Stripe `PaymentIntent` in EUR with statutory VAT calculation.
- `POST /api/storefront/orders` — Places an order in an atomic SQL transaction, creates the `services` row and paid `invoices` record, and enqueues an asynchronous `provision` job for `JobRunner`.

---

## 4. One-Click Deploy (OCD), Pelican Panel & Wings Endpoints

Used by `src/pages/Odp.tsx`, `src/pages/dashboard/OdpList.tsx`, and `src/pages/dashboard/OdpDetail.tsx`:

| Method & Path | Description |
|---|---|
| `GET /api/storefront/ocd/apps` | Lists 65+ SPDX-verified Docker App Store templates |
| `GET /api/storefront/ocd/apps/{slug}` | Returns template details, `env_schema`, `volumes_schema`, and SPDX license metadata |
| `POST /api/storefront/ocd/parse-compose` | Parses custom `docker-compose.yml` YAML and auto-detects `${VAR}` variables, services, images, ports, and volumes |
| `GET /api/storefront/ocd/groups` | Lists customer OCD Groups (`vs_ocd_<slug>` isolated bridge networks) |
| `POST /api/storefront/ocd/groups` | Creates a new OCD Group |
| `POST /api/storefront/ocd/groups/{id}/action` | Dispatches group-wide `start`, `stop`, or `restart` power actions |
| `GET /api/storefront/ocd/instances/{id}/pelican` | Returns live Pelican Panel server details and direct panel URL (`https://ocd.vaultscope.de/server/{identifier}`) |
| `POST /api/storefront/ocd/instances/{id}/reinstall` | Triggers container reinstall on Pelican Panel (`POST /api/application/servers/{server}/reinstall`) |
| `PUT /api/storefront/ocd/instances/{id}/env` | Saves container `.env` variables and syncs them live to Pelican (`PATCH /api/application/servers/{server}/startup`) |
| `GET /api/storefront/ocd/instances/{id}/logs` | Streams live container console output directly from the Pelican Wings daemon (`https://fsn1.ocd.vaultscope.de:8080/api/servers/{uuid}/logs`) |
| `GET /api/storefront/ocd/instances/{id}/databases` | Lists Pelican databases attached to the container |
| `POST /api/storefront/ocd/instances/{id}/databases` | Creates a new Pelican database for the container |
| `POST /api/storefront/ocd/instances/{id}/databases/{db_id}/reset-password` | Rotates the Pelican database password |
| `DELETE /api/storefront/ocd/instances/{id}/databases/{db_id}` | Deletes the Pelican database |

---

## 5. Subdomains (Cloudflare Auto-DNS), Custom Domains & €1.99/mo Account Add-On

Used by the **Domains & Routing** tab in `src/pages/dashboard/OdpDetail.tsx` and the quota banner in `src/pages/dashboard/OdpList.tsx`:

- **`GET /api/storefront/ocd/domains?service_id={optional_uuid}`**
  Returns configured domains, account-wide subdomain quota (`1 free per active OCD instance + 5 if Account Add-On is active`), and the €1.99/mo Account Add-On status:
  ```json
  {
    "domains": [...],
    "quota": {
      "active_ocd_count": 2,
      "free_subdomains_included": 2,
      "addon_extra_subdomains": 5,
      "total_subdomain_limit": 7,
      "used_subdomains": 2,
      "remaining_subdomains": 5,
      "custom_domains_unlocked": true,
      "custom_domains_limit": "unlimited",
      "used_custom_domains": 1
    },
    "addon": {
      "active": true,
      "price_eur": "1.99",
      "billing_cycle": "monthly",
      "billing_scope": "account",
      "extra_subdomains": 5,
      "unlimited_custom_domains": true
    }
  }
  ```
- **`POST /api/storefront/ocd/domains/addon`** — Activates the **Account-Level OCD Domain Add-On (`€1.99 / Month per Account`)**, unlocking **Unlimited Custom Domains** and **+5 VaultScope Subdomains** across the entire account.
- **`DELETE /api/storefront/ocd/domains/addon`** — Schedules the Account-Level OCD Domain Add-On for cancellation at period end.
- **`POST /api/storefront/ocd/domains`** — Adds a new domain route:
  - `domain_type: "vaultscope_subdomain"`: Automatically creates `<prefix>.ocd.vaultscope.de` in **Cloudflare DNS** (`A -> 176.9.0.167`), stores `cloudflare_record_id`, and activates immediately.
  - `domain_type: "custom_domain"`: Requires the €1.99/mo Account Add-On. Generates a unique `TXT` challenge (`_vaultscope-challenge.<domain> -> vs-verify=<token>`) and `CNAME` target (`fsn1.ocd.vaultscope.de`). Each added custom domain or subdomain requires the same verification setup so wildcard subdomains are never auto-created on the customer's domain.
- **`POST /api/storefront/ocd/domains/{domain_id}/verify`** — Verifies custom domain `TXT` and `CNAME`/`A` records live via Cloudflare DNS-over-HTTPS (`https://cloudflare-dns.com/dns-query`) and activates routing.
- **`DELETE /api/storefront/ocd/domains/{domain_id}`** — Removes the domain route (and automatically deletes the DNS record from Cloudflare for `*.ocd.vaultscope.de` subdomains).
