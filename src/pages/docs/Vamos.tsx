import { useEffect } from 'react';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';

const TOC = [
  { id: 'overview', label: 'Ecosystem Role' },
  { id: 'pelican-integration', label: 'Pelican & Wings Integration' },
  { id: 'cloudflare-dns', label: 'Cloudflare Auto-DNS & Domains' },
  { id: 'products-engine', label: 'Product Creation & Provisioning' },
  { id: 'architecture', label: 'Core Capabilities' },
  { id: 'crates', label: 'Modular Crates' },
];

export const DocsVamos = () => {
  useEffect(() => {
    document.title = 'VAMOS Documentation — VaultScope';
  }, []);

  const pelicanProvisionVariants = [
    {
      label: 'Rust',
      language: 'rust',
      code: `// VAMOS Pelican v1.0 Provisioning & Wings Integration (crates/connectors/src/ocd_engine.rs)
// 1. Fetch Egg defaults (docker_images, startup, variables) so Pelican never rejects with 422
let egg_raw = self.get_egg_raw_with_variables(egg_id).await.ok();

// 2. Pick a free port allocation from 3000..8000 on Node #1 (FSN1-Node-01)
let allocs = self.list_node_allocations(1).await?;
let free_alloc = allocs.into_iter().find(|a| !a.assigned).unwrap();

// 3. Create container on Pelican Panel (/api/application/servers)
let created: PelicanObject<PelicanServerAttributes> = self
    .app_request_json(reqwest::Method::POST, "/servers", Some(&create_body))
    .await?;

// 4. Query live stdout logs directly from Pelican Wings Daemon (:8080)
let logs = self.fetch_wings_server_logs(created.attributes.id).await?;`,
    },
    {
      label: 'TypeScript',
      language: 'ts',
      code: `// TypeScript — Triggering Pelican Power, Reinstall & Database Actions via VAMOS
import { api } from '../../lib/api';

// 1. Fetch live Pelican server metadata & SSO panel URL
const peli = await api.get(\`/storefront/ocd/instances/\${serviceId}/pelican\`);

// 2. Provision a Pelican managed database for the container
const db = await api.post(\`/storefront/ocd/instances/\${serviceId}/databases\`, {
  database: 'app_prod',
  remote: '%',
  host: 1,
});

// 3. Sync updated .env variables to Pelican (/api/application/servers/{id}/startup)
await api.put(\`/storefront/ocd/instances/\${serviceId}/env\`, {
  env: { TZ: 'Europe/Berlin', NODE_ENV: 'production' },
});`,
    },
    {
      label: 'Node.js',
      language: 'js',
      code: `// Node.js — Direct Pelican Application API v1.0 & Wings Health Check
const PELICAN_URL = 'https://ocd.vaultscope.de';

async function checkPelicanCluster(appToken) {
  const headers = {
    'Authorization': \`Bearer \${appToken}\`,
    'Accept': 'Application/vnd.pelican.v1+json',
  };

  const [nodesRes, eggsRes] = await Promise.all([
    fetch(\`\${PELICAN_URL}/api/application/nodes\`, { headers }).then(r => r.json()),
    fetch(\`\${PELICAN_URL}/api/application/eggs\`, { headers }).then(r => r.json()),
  ]);

  console.log(\`Active Nodes: \${nodesRes.data.length}, Eggs: \${eggsRes.data.length}\`);
  return { nodes: nodesRes.data, eggs: eggsRes.data };
}`,
    },
  ];

  const cloudflareDnsVariants = [
    {
      label: 'Rust',
      language: 'rust',
      code: `// VAMOS Cloudflare DNS v4 Auto-Subdomain & DoH Verification (crates/connectors/src/ocd_engine.rs)
// 1. Auto-create *.vaultscope.dev A record -> 176.9.0.167 in Cloudflare DNS
pub async fn upsert_cloudflare_subdomain_record(&self, fqdn: &str) -> ConnectorResult<Option<String>> {
    let zone_id = self.resolve_cloudflare_zone_id().await?;
    let create_url = format!("https://api.cloudflare.com/client/v4/zones/{}/dns_records", zone_id);
    let payload = serde_json::json!({
        "type": "A",
        "name": fqdn,
        "content": self.cloudflare_target_ip,
        "ttl": 60,
        "proxied": false,
        "comment": "VaultScope OCD Auto-Provisioned Subdomain"
    });
    // Returns Cloudflare record_id persisted in ocd_domains.cloudflare_record_id
    let resp: serde_json::Value = self.client.post(&create_url).json(&payload).send().await?.json().await?;
    Ok(resp["result"]["id"].as_str().map(str::to_string))
}

// 2. Verify Custom Domain TXT (_vaultscope-challenge.<domain>) + CNAME via Cloudflare DoH
let (verified, records) = engine
    .verify_custom_domain_dns(domain, &record_name, &expected_token, "fsn1.vaultscope.dev")
    .await;`,
    },
    {
      label: 'TypeScript',
      language: 'ts',
      code: `// TypeScript — Managing Subdomains, Custom Domains & €1.99/mo Account Add-On
import { api } from '../../lib/api';

// 1. Add a VaultScope Subdomain (auto-created in Cloudflare DNS & verified immediately)
const vsSub = await api.post('/storefront/ocd/domains', {
  service_id: serviceId,
  domain_type: 'vaultscope_subdomain',
  domain: 'nextcloud-team',
});

// 2. Unlock Unlimited Custom Domains + 5 Extra Subdomains (€1.99/mo per Account)
await api.post('/storefront/ocd/domains/addon', {});

// 3. Delete a subdomain (automatically removes the DNS A record from Cloudflare)
await api.delete(\`/storefront/ocd/domains/\${vsSub.id}\`);`,
    },
    {
      label: 'Node.js',
      language: 'js',
      code: `// Node.js — Verify Custom Domain TXT & CNAME via Cloudflare DNS-over-HTTPS
async function verifyCustomDomainDoH(domain, expectedToken) {
  const txtUrl = \`https://cloudflare-dns.com/dns-query?name=_vaultscope-challenge.\${domain}&type=TXT\`;
  const cnameUrl = \`https://cloudflare-dns.com/dns-query?name=\${domain}&type=CNAME\`;
  const headers = { 'Accept': 'application/dns-json' };

  const [txtData, cnameData] = await Promise.all([
    fetch(txtUrl, { headers }).then(r => r.json()),
    fetch(cnameUrl, { headers }).then(r => r.json()),
  ]);

  const txtOk = (txtData.Answer || []).some(a => a.data.includes(expectedToken));
  const cnameOk = (cnameData.Answer || []).some(a => a.data.includes('fsn1.vaultscope.dev'));
  return { verified: txtOk && cnameOk, txtOk, cnameOk };
}`,
    },
  ];

  const productCreationVariants = [
    {
      label: 'Rust',
      language: 'rust',
      code: `// VAMOS Admin Product Creation & License Compliance Guard (crates/api/src/routes/admin/products.rs)
let product: Product = sqlx::query_as(
    r#"INSERT INTO products (
           name, category, provider, target, specs, cost, price, setup_fee,
           stock, user_limit, billing_cycle, hidden, trial_days
       )
       VALUES ($1, 'odp', 'ocd_engine', $2, $3, $4, $5, 0.00, -1, 0, 'monthly'::billing_cycle, false, $6)
       RETURNING *"#,
)
.bind(&payload.name)
.bind(&payload.target)
.bind(&payload.specs)
.bind(payload.cost)
.bind(payload.price)
.bind(payload.trial_days)
.fetch_one(&state.db)
.await?;`,
    },
    {
      label: 'TypeScript',
      language: 'ts',
      code: `// TypeScript — Create an OCD Shared vCPU/RAM Product from CAMOS
import { api } from '../lib/api';

const created = await api.post('/admin/products', {
  name: 'OCD Container Standard',
  category: 'odp',
  provider: 'ocd_engine',
  target: 'ocd-standard',
  price: 5.99,
  cost: 3.50,
  setup_fee: 0.00,
  stock: -1,
  user_limit: 0,
  billing_cycle: 'monthly',
  hidden: false,
  trial_days: 7,
  specs: {
    cpu: '2 vCPU (Shared)',
    cpu_pct: 200,
    ram: '4 GB RAM (Shared)',
    ram_mb: 4096,
    disk: '40 GB Enterprise HDD Volume',
    disk_mb: 40960,
    runtime: 'Pelican Panel (ocd.vaultscope.de)',
    location: 'Frankfurt (DE-FRA1)',
    pelican_egg_id: 1,
  },
});`,
    },
    {
      label: 'Node.js',
      language: 'js',
      code: `// Node.js — Verify SPDX License & Create OCD App Store Template
async function registerOcdAppTemplate(apiUrl, adminJwt, csrfToken) {
  // 1. Check SPDX License Compliance
  const verdict = await fetch(\`\${apiUrl}/admin/ocd/verify-license\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${adminJwt}\`,
      'X-CSRF-Token': csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      spdx_license: 'AGPL-3.0-or-later',
      is_first_party: false,
      source_code_url: 'https://github.com/nextcloud/server',
    }),
  }).then(r => r.json());

  console.log('Commercial Hosting Allowed:', verdict.allow_managed_commercial);
  return verdict;
}`,
    },
  ];

  return (
    <div className="space-y-10 text-sm text-[var(--fg-muted)] leading-relaxed">
      <DocHeader
        breadcrumbs={[
          { label: 'Systems', path: '/docs/systems' },
          { label: 'VAMOS' },
        ]}
        title="VAMOS (API & Backend)"
        description="High-performance asynchronous backend and orchestration engine powering the VaultScope catalog, billing, Pelican Panel & Wings container provisioning, Cloudflare DNS automation, and SFTPGo storage."
        projectKey="vamos"
        tocItems={TOC}
      />

      {/* Ecosystem Role */}
      <section id="overview" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Ecosystem Role
        </h2>
        <p>
          VAMOS is a modular backend engine written in Rust using the Axum web framework, Tokio asynchronous runtime, SQLx, and PostgreSQL. It acts as the central brain of VaultScope, serving both public Storefront operations (<code className="font-mono text-xs text-[var(--fg)]">/api/storefront/*</code>) and administrative CAMOS commands (<code className="font-mono text-xs text-[var(--fg)]">/api/admin/*</code>) with strict JWT audience separation.
        </p>
        <p>
          Beyond HTTP endpoints, VAMOS runs two background daemons in <code className="font-mono text-xs text-[var(--fg)]">crates/jobs</code>: <code className="font-mono text-xs text-[var(--fg)]">JobRunner</code> (asynchronous container and storage provisioning with AES-256-GCM credential encryption) and <code className="font-mono text-xs text-[var(--fg)]">BillingRunner</code> (recurring service renewals, 7-day reminders, and monthly renewals for the €1.99/mo Account-Level OCD Domain Add-On).
        </p>
      </section>

      {/* Pelican Panel & Wings Daemon Integration */}
      <section id="pelican-integration" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Pelican Panel v1.0 &amp; Wings Daemon Integration
        </h2>
        <p>
          The <code className="font-mono text-xs text-[var(--fg)]">OcdEngine</code> connector (<code className="font-mono text-xs text-[var(--fg)]">crates/connectors/src/ocd_engine.rs</code>) integrates directly with the Pelican Panel Application API (<code className="font-mono text-xs text-[var(--fg)]">https://ocd.vaultscope.de/api/application</code>) and the Pelican Wings Daemon (<code className="font-mono text-xs text-[var(--fg)]">https://fsn1.ocd.vaultscope.de:8080</code>) on Node #1 (<code className="font-mono text-xs text-[var(--fg)]">FSN1-Node-01</code>, <code className="font-mono text-xs text-[var(--fg)]">176.9.0.167</code>, 8 vCPU / 32 GiB RAM / 200 GiB Disk):
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Externally-Managed User Account &amp; Password Synchronization (<code className="font-mono text-xs text-[var(--fg)]">sync_user_credentials</code>):</strong> Every customer account is automatically created and updated on Pelican with <code className="font-mono text-xs text-[var(--fg)]">is_managed_externally: true</code> and <code className="font-mono text-xs text-[var(--fg)]">external_id: &lt;customer_uuid&gt;</code>. VAMOS synchronizes the customer&apos;s exact <strong>Username, Email, and Password</strong> on registration (<code className="font-mono text-xs text-[var(--fg)]">POST /api/auth/register</code>), login (<code className="font-mono text-xs text-[var(--fg)]">POST /api/auth/login</code>), profile edit (<code className="font-mono text-xs text-[var(--fg)]">PUT /api/storefront/profile</code>), password change (<code className="font-mono text-xs text-[var(--fg)]">POST /api/storefront/profile/password</code>), and admin customer edit (<code className="font-mono text-xs text-[var(--fg)]">PUT /api/admin/customers/&#123;id&#125;</code>), and deletes the Pelican account on account closure.
          </li>
          <li>
            <strong>31 Pelican Eggs, 76 Verified Docker Images &amp; Auto-Merged Egg Defaults:</strong> During provisioning (<code className="font-mono text-xs text-[var(--fg)]">OcdEngine::provision</code>), VAMOS queries <code className="font-mono text-xs text-[var(--fg)]">GET /api/application/eggs/&#123;egg_id&#125;?include=variables</code> to automatically populate a valid <code className="font-mono text-xs text-[var(--fg)]">docker_image</code>, default <code className="font-mono text-xs text-[var(--fg)]">startup</code> command, and all required Egg environment variables before overlaying customer <code className="font-mono text-xs text-[var(--fg)]">.env</code> overrides and allocating a free port from the <code className="font-mono text-xs text-[var(--fg)]">3000–8000</code> pool (5,001 TCP/UDP ports).
          </li>
          <li>
            <strong>Direct Wings Daemon Control (<code className="font-mono text-xs text-[var(--fg)]">:8080</code>):</strong> VAMOS retrieves the node daemon token from <code className="font-mono text-xs text-[var(--fg)]">GET /api/application/nodes/&#123;node&#125;/configuration</code> to execute real-time container power signals (<code className="font-mono text-xs text-[var(--fg)]">POST /api/servers/&#123;uuid&#125;/power</code>) and stream live stdout container logs (<code className="font-mono text-xs text-[var(--fg)]">GET /api/servers/&#123;uuid&#125;/logs?size=100</code>).
          </li>
        </ul>
        <CodeBlock
          title="Pelican Panel & Wings Provisioning"
          variants={pelicanProvisionVariants}
        />
      </section>

      {/* Cloudflare Auto-DNS & Custom Domain Routing */}
      <section id="cloudflare-dns" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Cloudflare DNS v4 Auto-Subdomains &amp; Custom Domain Verification
        </h2>
        <p>
          VAMOS integrates with the <strong>Cloudflare DNS v4 API</strong> (<code className="font-mono text-xs text-[var(--fg)]">https://api.cloudflare.com/client/v4/zones/&#123;zone_id&#125;/dns_records</code>) and Cloudflare DNS-over-HTTPS (<code className="font-mono text-xs text-[var(--fg)]">https://cloudflare-dns.com/dns-query</code>) to manage <code className="font-mono text-xs text-[var(--fg)]">*.vaultscope.dev</code> subdomains and verify customer-owned custom domains:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Auto-Created VaultScope Subdomains (<code className="font-mono text-xs text-[var(--fg)]">domain_type = &apos;vaultscope_subdomain&apos;</code>):</strong> Every active OCD instance grants the customer <strong>1 free VaultScope subdomain</strong>. On container provisioning (and whenever a customer adds a <code className="font-mono text-xs text-[var(--fg)]">&lt;prefix&gt;.vaultscope.dev</code> subdomain via <code className="font-mono text-xs text-[var(--fg)]">POST /api/storefront/ocd/domains</code>), VAMOS calls <code className="font-mono text-xs text-[var(--fg)]">upsert_cloudflare_subdomain_record()</code> to create an <code className="font-mono text-xs text-[var(--fg)]">A</code> record in Cloudflare DNS pointing to <code className="font-mono text-xs text-[var(--fg)]">176.9.0.167</code> and stores the returned <code className="font-mono text-xs text-[var(--fg)]">cloudflare_record_id</code> in the <code className="font-mono text-xs text-[var(--fg)]">ocd_domains</code> table. Deleting the subdomain (<code className="font-mono text-xs text-[var(--fg)]">DELETE /api/storefront/ocd/domains/&#123;id&#125;</code>) automatically deletes the DNS record from Cloudflare.
          </li>
          <li>
            <strong>Account-Level Domain Add-On (<code className="font-mono text-xs text-[var(--fg)]">€1.99 / Month per Account</code>):</strong> Stored in <code className="font-mono text-xs text-[var(--fg)]">ocd_domain_addons</code> (keyed by <code className="font-mono text-xs text-[var(--fg)]">customer_id</code>, billed per Account — not per Service). Activating the add-on (<code className="font-mono text-xs text-[var(--fg)]">POST /api/storefront/ocd/domains/addon</code>) unlocks <strong>+5 additional VaultScope subdomains</strong> across the account and <strong>Unlimited Custom Domains</strong>.
          </li>
          <li>
            <strong>Custom Domain Per-Record Verification (<code className="font-mono text-xs text-[var(--fg)]">domain_type = &apos;custom_domain&apos;</code>):</strong> Each added custom domain (<code className="font-mono text-xs text-[var(--fg)]">example.com</code>) or custom subdomain (<code className="font-mono text-xs text-[var(--fg)]">app.example.com</code>) requires explicit DNS record verification (<code className="font-mono text-xs text-[var(--fg)]">TXT _vaultscope-challenge.&lt;domain&gt; &rarr; vs-verify=&lt;token&gt;</code> and <code className="font-mono text-xs text-[var(--fg)]">CNAME &rarr; fsn1.vaultscope.dev</code>) verified via <code className="font-mono text-xs text-[var(--fg)]">POST /api/storefront/ocd/domains/&#123;id&#125;/verify</code>. This guarantees that adding a custom domain never auto-creates unwanted wildcard subdomains on the customer&apos;s domain.
          </li>
        </ul>
        <CodeBlock
          title="Cloudflare Auto-DNS & Custom Domain DoH Verification"
          variants={cloudflareDnsVariants}
        />
      </section>

      {/* Product Creation & Provisioning Engine */}
      <section id="products-engine" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Product Creation &amp; SPDX Compliance Engine
        </h2>
        <p>
          Products are created via <code className="font-mono text-xs text-[var(--fg)]">POST /api/admin/products</code>. For OCD container tiers, set <code className="font-mono text-xs text-[var(--fg)]">category: &quot;odp&quot;</code> and <code className="font-mono text-xs text-[var(--fg)]">provider: &quot;ocd_engine&quot;</code> with Shared vCPU and Shared RAM specifications in <code className="font-mono text-xs text-[var(--fg)]">specs</code>:
        </p>
        <CodeBlock
          title="Product Creation & SPDX License Verification"
          variants={productCreationVariants}
        />
      </section>

      {/* Core Capabilities */}
      <section id="architecture" className="space-y-3">
        <h2>Core Capabilities</h2>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Capability</th>
                <th>Implementation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium text-[var(--fg)]">Centralized API Gateway</td>
                <td>
                  Unified REST API serving Storefront catalog, orders, and customer dashboards alongside CAMOS admin endpoints with strict RBAC permission enforcement.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Asynchronous Job &amp; Billing Runners</td>
                <td>
                  Background worker daemons polling PostgreSQL job queues for container provisioning, power actions, service renewals, and the €1.99/mo Account Domain Add-On.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Pelican, Wings &amp; Cloudflare Connectors</td>
                <td>
                  First-party drivers for Pelican Panel v1.0 Application API, Pelican Wings Daemon (:8080), Cloudflare DNS v4 auto-subdomains, and SFTPGo storage.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Zero-Trust Credential Security</td>
                <td>
                  All service passwords, API tokens, and SSH private keys are encrypted at rest with authenticated AES-256-GCM.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Modular Crates */}
      <section id="crates" className="space-y-3">
        <h2>Cargo Workspace Architecture</h2>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Crate</th>
                <th>Path</th>
                <th>Responsibility</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium text-[var(--fg)]">vaultscope-api</td>
                <td className="font-mono">crates/api</td>
                <td>
                  Axum routing, JWT audience validation, Pelican user sync hooks, and HTTP handlers.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">vaultscope-jobs</td>
                <td className="font-mono">crates/jobs</td>
                <td>
                  Async JobRunner queue processor and BillingRunner recurring renewal scheduler.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">vaultscope-connectors</td>
                <td className="font-mono">crates/connectors</td>
                <td>
                  OcdEngine (Pelican Panel v1.0, Wings daemon, Cloudflare DNS v4, SPDX license engine) and SFTPGo drivers.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">vaultscope-db</td>
                <td className="font-mono">crates/db</td>
                <td>
                  SQLx models, connection pooling, and versioned database migrations (0001..0049).
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">vaultscope-common</td>
                <td className="font-mono">crates/common</td>
                <td>
                  AES-256-GCM cryptography, shared types, and validation helpers.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <Callout type="info" title="Zero External Runtimes">
          Compiled VAMOS binaries have zero runtime dependencies beyond standard system libraries, yielding compact container footprints and fast startup times.
        </Callout>
      </section>

      <DocPagination
        prev={{ title: 'Storefront Maintenance', path: '/docs/systems/storefront/lifecycle' }}
        next={{ title: 'VAMOS Installation', path: '/docs/systems/vamos/install' }}
      />
    </div>
  );
};
