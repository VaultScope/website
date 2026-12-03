import { useEffect } from 'react';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';

const TOC = [
  { id: 'overview', label: 'Ecosystem Role' },
  { id: 'product-creation', label: 'Product Creation Guide' },
  { id: 'pelican-cloudflare-settings', label: 'Pelican & Cloudflare Settings' },
  { id: 'capabilities', label: 'Core Capabilities' },
  { id: 'tech-stack', label: 'Technology Stack' },
  { id: 'security', label: 'Security & Access Control' },
];

export const DocsCamos = () => {
  useEffect(() => {
    document.title = 'CAMOS Documentation — VaultScope';
  }, []);

  const productCreationVariants = [
    {
      label: 'TypeScript',
      language: 'ts',
      code: `// CAMOS Admin Product Creation (src/pages/Products.tsx)
import { api } from '../lib/api';

// Create an OCD Shared vCPU & Shared RAM Compute Plan
const ocdPlan = await api.post('/admin/products', {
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
      code: `// Node.js — Bulk Seed OCD & SFTP Storage Products via Admin API
const API_URL = 'https://api.vaultscope.de/api';

async function createSftpStoragePlan(adminJwt, csrfToken) {
  const res = await fetch(\`\${API_URL}/admin/products\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${adminJwt}\`,
      'X-CSRF-Token': csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'VaultStorage 500 GB',
      category: 'storage',
      provider: 'sftpgo',
      target: 'sftp-500gb',
      price: 4.99,
      cost: 1.80,
      setup_fee: 0.00,
      stock: -1,
      user_limit: 0,
      billing_cycle: 'monthly',
      hidden: false,
      trial_days: 14,
      quota_gb: 500,
      trial_quota_gb: 25,
      specs: {
        storage_gb: 500,
        protocol: 'SFTP / SSHFS / Web File Manager',
        location: 'Frankfurt (DE-FRA1)',
      },
    }),
  });
  return await res.json();
}`,
    },
    {
      label: 'Rust',
      language: 'rust',
      code: `// VAMOS Admin Product Handler (crates/api/src/routes/admin/products.rs)
pub(crate) async fn create_product(
    auth: AuthAdmin,
    State(state): State<AppState>,
    Json(payload): Json<CreateProductPayload>,
) -> Result<Json<Product>, ApiError> {
    crate::require_permission!(auth, state, "products.create");

    let product: Product = sqlx::query_as(
        r#"INSERT INTO products (
               name, category, provider, target, specs, cost, price, setup_fee,
               stock, user_limit, billing_cycle, hidden, trial_days, quota_gb, trial_quota_gb
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::billing_cycle, $12, $13, $14, $15)
           RETURNING *"#,
    )
    .bind(payload.name.trim())
    .bind(payload.category.trim())
    .bind(payload.provider.trim())
    .bind(payload.target.trim())
    .bind(payload.specs)
    .bind(payload.cost)
    .bind(payload.price)
    .bind(payload.setup_fee)
    .bind(payload.stock)
    .bind(payload.user_limit)
    .bind(&payload.billing_cycle)
    .bind(payload.hidden)
    .bind(payload.trial_days)
    .bind(payload.quota_gb)
    .bind(payload.trial_quota_gb)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(product))
}`,
    },
  ];

  const settingsSyncVariants = [
    {
      label: 'TypeScript',
      language: 'ts',
      code: `// CAMOS Global Settings — Save Pelican & Cloudflare Tokens (src/pages/Settings.tsx)
import { api } from '../lib/api';

await api.put('/admin/settings', [
  { key: 'pelican_url', value: 'https://ocd.vaultscope.de' },
  { key: 'pelican_app_api_key', value: 'papp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
  { key: 'pelican_default_egg_id', value: 1 },
  { key: 'pelican_default_node_id', value: 1 },
  { key: 'cloudflare_api_token', value: 'cf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
  { key: 'cloudflare_target_ip', value: '176.9.0.167' },
]);

// Test live Pelican Application API connectivity
const status = await api.get('/admin/ocd/pelican/status');`,
    },
    {
      label: 'Node.js',
      language: 'js',
      code: `// Node.js — Update Customer Account in CAMOS & Sync Credentials to Pelican Panel
async function adminUpdateCustomer(apiUrl, adminJwt, csrfToken, customerId, updates) {
  const res = await fetch(\`\${apiUrl}/admin/customers/\${customerId}\`, {
    method: 'PUT',
    headers: {
      'Authorization': \`Bearer \${adminJwt}\`,
      'X-CSRF-Token': csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: updates.email,
      username: updates.username,
      password: updates.password, // Automatically synced to Pelican Panel
    }),
  });
  return await res.json();
}`,
    },
    {
      label: 'Rust',
      language: 'rust',
      code: `// VAMOS Admin Customer Edit -> Pelican Sync Hook (crates/api/src/routes/admin/customers.rs)
let engine = state.config.ocd_engine_connector(Some(&state.db)).await;
if engine.is_live_pelican() {
    let uname = updated
        .username
        .clone()
        .unwrap_or_else(|| updated.email.split('@').next().unwrap_or("vsuser").to_string());
    let _ = engine
        .sync_user_credentials(
            &updated.id.to_string(),
            &updated.email,
            &uname,
            new_plaintext_password.as_deref(),
            Some("en"),
        )
        .await;
}`,
    },
  ];

  return (
    <div className="space-y-10 text-sm text-[var(--fg-muted)] leading-relaxed">
      <DocHeader
        breadcrumbs={[
          { label: 'Systems', path: '/docs/systems' },
          { label: 'CAMOS' },
        ]}
        title="CAMOS (Admin Panel)"
        description="The internal management portal empowering engineering and support teams to create products, configure Pelican Panel and Cloudflare DNS integrations, monitor job queues, and govern billing operations."
        projectKey="camos"
        tocItems={TOC}
      />

      {/* Ecosystem Role */}
      <section id="overview" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Ecosystem Role
        </h2>
        <p>
          CAMOS serves as the dedicated internal control plane for VaultScope operators, staff, and system administrators. It interfaces directly with administrative endpoints in VAMOS (<code className="font-mono text-xs text-[var(--fg)]">/api/admin/*</code>) to oversee customer accounts, product creation, Pelican Panel &amp; Cloudflare DNS settings, and automated billing.
        </p>
        <p>
          Every administrative endpoint requires an <code className="font-mono text-xs text-[var(--fg)]">Audience::Admin</code> JWT and granular RBAC permission verification against the PostgreSQL <code className="font-mono text-xs text-[var(--fg)]">roles</code> table (<code className="font-mono text-xs text-[var(--fg)]">products.create</code>, <code className="font-mono text-xs text-[var(--fg)]">settings.manage</code>, <code className="font-mono text-xs text-[var(--fg)]">customers.edit</code>, etc.).
        </p>
      </section>

      {/* Product Creation Guide */}
      <section id="product-creation" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Step-by-Step Product Creation Guide
        </h2>
        <p>
          Operators create and update infrastructure plans in <strong>CAMOS &rarr; Products (<code className="font-mono text-xs text-[var(--fg)]">/products</code>)</strong>, which submits <code className="font-mono text-xs text-[var(--fg)]">POST /api/admin/products</code> or <code className="font-mono text-xs text-[var(--fg)]">PUT /api/admin/products/&#123;id&#125;</code> to VAMOS:
        </p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>
            <strong>Basic Metadata:</strong> Enter the <strong>Product Name</strong> (e.g. <code className="font-mono text-xs text-[var(--fg)]">OCD Container Standard</code>), select the <strong>Category</strong> (<code className="font-mono text-xs text-[var(--fg)]">odp</code> for One-Click Deploy containers or <code className="font-mono text-xs text-[var(--fg)]">storage</code> for SFTP Cloud Storage), and select the <strong>Provider Connector</strong> (<code className="font-mono text-xs text-[var(--fg)]">ocd_engine</code> or <code className="font-mono text-xs text-[var(--fg)]">sftpgo</code>).
          </li>
          <li>
            <strong>Pricing, Stock &amp; Limits:</strong> Set the monthly net <strong>Price (EUR)</strong>, internal <strong>Cost (EUR)</strong> (used for profit margin calculations), <strong>Setup Fee</strong>, <strong>Stock</strong> (<code className="font-mono text-xs text-[var(--fg)]">-1</code> for unlimited), <strong>Per-User Limit</strong> (<code className="font-mono text-xs text-[var(--fg)]">0</code> for unlimited), and optional <strong>Free Trial Days</strong> (e.g. <code className="font-mono text-xs text-[var(--fg)]">7</code> or <code className="font-mono text-xs text-[var(--fg)]">14</code> days).
          </li>
          <li>
            <strong>OCD Shared vCPU &amp; Shared RAM Hardware Specs (<code className="font-mono text-xs text-[var(--fg)]">specs</code> JSONB):</strong> For OCD plans, configure CPU and RAM as <strong>Shared vCPU</strong> and <strong>Shared RAM</strong>. VAMOS passes <code className="font-mono text-xs text-[var(--fg)]">ram_mb</code>, <code className="font-mono text-xs text-[var(--fg)]">disk_mb</code>, and <code className="font-mono text-xs text-[var(--fg)]">cpu_pct</code> (<code className="font-mono text-xs text-[var(--fg)]">100</code> = 1 vCPU weight) directly to Pelican&apos;s <code className="font-mono text-xs text-[var(--fg)]">POST /api/application/servers</code> limits block:
          </li>
        </ol>
        <CodeBlock
          title="Creating OCD & SFTP Products"
          variants={productCreationVariants}
        />
      </section>

      {/* Pelican & Cloudflare Global Settings */}
      <section id="pelican-cloudflare-settings" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Pelican Panel &amp; Cloudflare Auto-DNS Settings in CAMOS
        </h2>
        <p>
          In <strong>CAMOS &rarr; Global Settings (<code className="font-mono text-xs text-[var(--fg)]">/settings</code>)</strong> under the <strong>Pelican Panel Integration (VaultScope OCD — ocd.vaultscope.de)</strong> section, administrators configure both Pelican and Cloudflare DNS at runtime:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Pelican Panel Base URL (<code className="font-mono text-xs text-[var(--fg)]">pelican_url</code>):</strong> <code className="font-mono text-xs text-[var(--fg)]">https://ocd.vaultscope.de</code>
          </li>
          <li>
            <strong>Default Egg ID (<code className="font-mono text-xs text-[var(--fg)]">pelican_default_egg_id</code>) &amp; Default Node ID (<code className="font-mono text-xs text-[var(--fg)]">pelican_default_node_id</code>):</strong> Defaults to Egg <code className="font-mono text-xs text-[var(--fg)]">1</code> and Node <code className="font-mono text-xs text-[var(--fg)]">1</code> (<code className="font-mono text-xs text-[var(--fg)]">FSN1-Node-01</code>).
          </li>
          <li>
            <strong>Application API Bearer Token (<code className="font-mono text-xs text-[var(--fg)]">pelican_app_api_key</code>):</strong> Your <code className="font-mono text-xs text-[var(--fg)]">papp_...</code> token from Pelican Panel. Click <strong>Test Pelican API</strong> (<code className="font-mono text-xs text-[var(--fg)]">GET /api/admin/ocd/pelican/status</code>) to verify live connectivity and inspect active nodes, eggs, database hosts, and running servers.
          </li>
          <li>
            <strong>Cloudflare API Token (<code className="font-mono text-xs text-[var(--fg)]">cloudflare_api_token</code>):</strong> A Cloudflare API Bearer token with <code className="font-mono text-xs text-[var(--fg)]">Zone &rarr; DNS &rarr; Edit</code> permission on <code className="font-mono text-xs text-[var(--fg)]">vaultscope.dev</code>. VAMOS uses this token to automatically create and delete <code className="font-mono text-xs text-[var(--fg)]">*.vaultscope.dev</code> DNS <code className="font-mono text-xs text-[var(--fg)]">A</code> records pointing to <code className="font-mono text-xs text-[var(--fg)]">cloudflare_target_ip</code> (<code className="font-mono text-xs text-[var(--fg)]">176.9.0.167</code>).
          </li>
          <li>
            <strong>Customer Credential Sync from CAMOS:</strong> When an administrator edits a customer&apos;s email, username, or password in <strong>CAMOS &rarr; Customers</strong> (<code className="font-mono text-xs text-[var(--fg)]">PUT /api/admin/customers/&#123;id&#125;</code>), VAMOS automatically synchronizes those updated credentials to the customer&apos;s externally-managed Pelican Panel account.
          </li>
        </ul>
        <CodeBlock
          title="Global Settings & Customer Credential Sync"
          variants={settingsSyncVariants}
        />
      </section>

      {/* Core Capabilities */}
      <section id="capabilities" className="space-y-3">
        <h2>Core Capabilities</h2>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Module</th>
                <th>CAMOS Route</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium text-[var(--fg)]">Product &amp; Catalog Management</td>
                <td className="font-mono">/products</td>
                <td>
                  Configure OCD Shared vCPU/RAM plans, SFTP storage quotas, pricing tiers, free trials, stock controls, and SPDX-verified Docker App Store templates.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Job Queue Inspection &amp; Retry</td>
                <td className="font-mono">/jobs</td>
                <td>
                  Real-time visibility into asynchronous provisioning tasks, error logs, and one-click manual retry for container and storage operations.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Customer 360 &amp; Pelican Sync</td>
                <td className="font-mono">/customers</td>
                <td>
                  Manage customer accounts, invoices, and active services with automatic username, email, and password synchronization to Pelican Panel.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Pelican &amp; Cloudflare Global Settings</td>
                <td className="font-mono">/settings</td>
                <td>
                  Configure Pelican Application API tokens, default Eggs/Nodes, and Cloudflare DNS v4 tokens with live connection testing.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Technology Stack */}
      <section id="tech-stack" className="space-y-3">
        <h2>Technology Stack</h2>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Component</th>
                <th>Technology</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium text-[var(--fg)]">Framework</td>
                <td className="font-mono">React 19</td>
                <td>Modern component architecture with Vite bundler.</td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Charts &amp; Telemetry</td>
                <td className="font-mono">Recharts</td>
                <td>Real-time revenue, job throughput, and active instance charts.</td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Rich Editor</td>
                <td className="font-mono">TipTap</td>
                <td>WYSIWYG editor for email templates and announcements.</td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Web Server</td>
                <td className="font-mono">Nginx Alpine</td>
                <td>High-concurrency static delivery with IP allowlisting rules.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Security &amp; Access Control
        </h2>
        <p>
          Access to CAMOS is protected by <code className="font-mono text-xs text-[var(--fg)]">Audience::Admin</code> JWT tokens, optional TOTP MFA enforcement for staff accounts, and granular RBAC permissions checked via <code className="font-mono text-xs text-[var(--fg)]">require_permission!</code> in VAMOS.
        </p>
        <Callout type="tip" title="Network Isolation">
          We recommend running CAMOS behind an internal management domain or WireGuard VPN tunnel in production.
        </Callout>
      </section>

      <DocPagination
        prev={{ title: 'VAMOS Maintenance', path: '/docs/systems/vamos/lifecycle' }}
        next={{ title: 'CAMOS Installation', path: '/docs/systems/camos/install' }}
      />
    </div>
  );
};
