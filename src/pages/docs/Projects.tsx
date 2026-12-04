import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { DocHeader } from './components/DocHeader';
import { SystemDataFlowDiagram } from './components/SystemDataFlowDiagram';
import { CodeBlock } from './components/CodeBlock';

export const DocsProjects = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'Core Projects — VaultScope Documentation';
  }, []);

  const projects = [
    {
      id: 'storefront',
      name: 'VaultScope Storefront',
      path: '/docs/systems/storefront',
      role: 'Customer Web Application & Self-Service Dashboard',
      repo: 'https://github.com/VaultScope/website',
      repoName: 'VaultScope/website',
      stack: 'React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · Caddy 2',
      ports: 'Dev: :5173 | Prod: :3000',
      description:
        'The public website and authenticated customer portal for browsing infrastructure plans, deploying One-Click Deploy (OCD) containers from the Docker App Store, managing Cloudflare auto-subdomains and custom domain DNS verification, launching Pelican Panel, and managing SFTP Cloud Storage.',
      highlights: [
        'Dynamic Product Catalog & multi-step OCD deployment wizard (/deploy & /dashboard/new)',
        'Domains & Routing manager: 1 free Cloudflare auto-subdomain per OCD + €1.99/mo Account Add-On',
        'Direct Pelican Panel launch, Wings daemon power/logs, Pelican databases, and .env startup sync',
        'Customer profile password & Pelican OCD credential synchronization (/dashboard/profile)',
      ],
    },
    {
      id: 'vamos',
      name: 'VAMOS API & Engine',
      path: '/docs/systems/vamos',
      role: 'Core Rust Backend, Provisioning & DNS/Container Orchestration',
      repo: 'https://github.com/VaultScope/vamos',
      repoName: 'VaultScope/vamos',
      stack: 'Rust 2021 · Axum 0.8 · Tokio · SQLx 0.8 · PostgreSQL 16 · Redis 7',
      ports: 'API: :3000',
      description:
        'Asynchronous backend engine written in Rust. Governs authentication (Argon2id + OIDC + TOTP 2FA), product catalog & order checkout, Pelican Panel v1.0 & Wings (:8080) container orchestration, Cloudflare DNS v4 auto-subdomain provisioning, custom domain DoH verification, and SFTPGo storage.',
      highlights: [
        'Pelican Panel v1.0 Application API + direct Wings daemon (:8080) power & log streaming',
        'Externally-managed Pelican account & password sync (is_managed_externally: true)',
        '31 Pelican Eggs & 76 verified Docker images with auto-merged Egg defaults on ports 3000–8000',
        'Cloudflare DNS v4 auto-creation/deletion for *.vaultscope.dev + TXT/CNAME verification',
      ],
    },
    {
      id: 'camos',
      name: 'CAMOS Admin Panel',
      path: '/docs/systems/camos',
      role: 'Staff & Administrative Control Plane',
      repo: 'https://github.com/VaultScope/camos',
      repoName: 'VaultScope/camos',
      stack: 'React 19 · TypeScript · Vite 8 · Recharts · TipTap · Nginx Alpine',
      ports: 'Dev: :5174 | Prod: :8080',
      description:
        'Internal administrative portal used by staff and operators to create products & OCD Docker App Store templates, configure Pelican Panel and Cloudflare DNS tokens at runtime, oversee customer accounts and provisioning jobs, resolve support tickets, and manage GoBD billing.',
      highlights: [
        'Product Creation UI (/products) for OCD Shared vCPU/RAM tiers and SFTP Storage quotas',
        'OCD App Store Template manager with SPDX open-source license compliance verification',
        'Global Settings (/settings) for Pelican Application API & Cloudflare Zone DNS tokens',
        'Customer 360 management with automatic Pelican credential synchronization on edit',
      ],
    },
    {
      id: 'mcp',
      name: 'VaultScope MCP Server',
      path: '/docs/systems/mcp',
      ctaLabel: 'Read MCP Architecture',
      role: 'Model Context Protocol Server (Streamable HTTP & stdio)',
      repo: 'https://github.com/VaultScope/mcp',
      repoName: 'VaultScope/mcp',
      stack: 'Node.js 22 · TypeScript · @modelcontextprotocol/sdk · GNU AGPL-3.0-only',
      ports: 'Prod: :3002 (mcp.vaultscope.dev)',
      description:
        'Open-source MCP adapter exposing live VAMOS product catalogs, 100+ OCD open-source templates, tier compatibility verification, platform docs, and stateless Bearer-authenticated customer container controls.',
      highlights: [
        'Stateless Streamable HTTP transport (https://mcp.vaultscope.dev/mcp) plus stdio CLI transport',
        'Discovery endpoint (/.well-known/mcp.json) and 7 tools + 3 resources + recommend-ocd-stack prompt',
        'Per-request Bearer JWT forwarding to VAMOS with zero persisted credentials on the MCP host',
      ],
    },
  ];

  const crossSystemVariants = [
    {
      label: 'TypeScript',
      language: 'ts',
      code: `// Storefront / CAMOS API Client (TypeScript)
import { api } from '../lib/api';

// 1. Fetch public OCD App Store templates
const templates = await api.get('/storefront/ocd/apps?category=all');

// 2. Add a VaultScope subdomain (auto-created in Cloudflare DNS)
const subdomain = await api.post('/storefront/ocd/domains', {
  service_id: '0195f3e0-7b1a-7000-8000-000000000001',
  domain_type: 'vaultscope_subdomain',
  domain: 'my-cloud',
});`,
    },
    {
      label: 'Node.js',
      language: 'js',
      code: `// Node.js Automation / CLI Integration (fetch)
const API_BASE = 'https://api.vaultscope.de/api';

async function createOcdProduct(adminJwt, csrfToken) {
  const res = await fetch(\`\${API_BASE}/admin/products\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${adminJwt}\`,
      'X-CSRF-Token': csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'OCD Container Standard',
      category: 'odp',
      provider: 'ocd_engine',
      target: 'ocd-standard',
      price: 5.99,
      cost: 3.50,
      stock: -1,
      billing_cycle: 'monthly',
      specs: {
        cpu: '2 vCPU (Shared)',
        cpu_pct: 200,
        ram: '4 GB RAM (Shared)',
        ram_mb: 4096,
        disk: '40 GB Enterprise HDD Volume',
        disk_mb: 40960,
        pelican_egg_id: 1,
      },
    }),
  });
  return await res.json();
}`,
    },
    {
      label: 'Rust',
      language: 'rust',
      code: `// VAMOS Backend Connector Resolution (Rust / Axum)
let engine = state.config.ocd_engine_connector(Some(&state.db)).await;

// 1. Sync externally-managed customer credentials to Pelican Panel
let pelican_user = engine
    .sync_user_credentials(
        &customer.id.to_string(),
        &customer.email,
        customer.username.as_deref().unwrap_or("vsuser"),
        Some(plaintext_password),
        Some("en"),
    )
    .await?;

// 2. Auto-create *.vaultscope.dev A record in Cloudflare DNS v4
let cf_record_id = engine
    .upsert_cloudflare_subdomain_record("my-cloud.vaultscope.dev")
    .await?;`,
    },
  ];

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'Systems Overview' }]}
        title="VaultScope Core Projects"
        description="Technical documentation for the three open-source systems powering VaultScope: Storefront, VAMOS, and CAMOS. Covers architecture, product creation, Pelican Panel v1.0 & Wings integration, and Cloudflare DNS v4 automation."
      />

      <div className="space-y-12">
        <section id="systems-list" className="divide-y divide-[var(--line)] border-b border-[var(--line)]">
          {projects.map((project) => (
            <div key={project.id} className="py-8 first:pt-0 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-[var(--fg)]">
                    {project.name}
                  </h2>
                  <p className="text-xs text-[var(--fg-faint)] mt-0.5">{project.role}</p>
                </div>
                <span className="font-mono text-xs text-[var(--fg-faint)]">
                  {project.stack} &middot; {project.ports}
                </span>
              </div>

              <p>{project.description}</p>

              <ul className="list-disc pl-5 space-y-1 text-[13.5px]">
                {project.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-4 pt-1 not-prose">
                <Link
                  to={getPath(project.path)}
                  className="vs-btn-primary h-8.5 px-3.5 text-xs"
                >
                  <span>{project.ctaLabel ?? 'Read Lifecycle Guide'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href={project.repo}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
                >
                  <span>{project.repoName}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </section>

        <section id="architecture-flow" className="space-y-3">
          <h2>System Communication &amp; Data Flow</h2>
          <p>
            All client and administrative interactions pass through the VAMOS Rust API Gateway (<code>:3000</code>), which enforces strict JWT audience isolation (<code>Audience::Storefront</code> vs. <code>Audience::Admin</code>) and orchestrates PostgreSQL, Pelican Panel &amp; Wings, Cloudflare DNS v4, and SFTPGo:
          </p>
          <SystemDataFlowDiagram />
        </section>

        <section id="sdk-examples" className="space-y-3">
          <h2>Cross-System API Examples</h2>
          <p>
            Switch between <strong>TypeScript</strong>, <strong>Node.js</strong>, and <strong>Rust</strong> below to inspect how the Storefront, CAMOS automation scripts, and VAMOS interact:
          </p>
          <CodeBlock title="Ecosystem Integration" variants={crossSystemVariants} />
        </section>

        <section id="lifecycle-summary" className="space-y-3">
          <h2>Lifecycle Operations Summary</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Operation</th>
                  <th>Storefront (`website`)</th>
                  <th>VAMOS (`vamos`)</th>
                  <th>CAMOS (`camos`)</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs">
                <tr>
                  <td className="font-sans font-medium text-[var(--fg)]">Development</td>
                  <td>npm i &amp;&amp; npm run dev</td>
                  <td>cargo run --bin vaultscope-api</td>
                  <td>npm i &amp;&amp; npm run dev</td>
                </tr>
                <tr>
                  <td className="font-sans font-medium text-[var(--fg)]">Production Build</td>
                  <td>npm run build</td>
                  <td>cargo build --release</td>
                  <td>npm run build</td>
                </tr>
                <tr>
                  <td className="font-sans font-medium text-[var(--fg)]">Verification</td>
                  <td>npx vitest run</td>
                  <td>cargo check &amp;&amp; cargo test</td>
                  <td>npx vitest run</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </article>
  );
};
