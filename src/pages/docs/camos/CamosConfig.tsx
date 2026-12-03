import { useEffect } from 'react';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';

const TOC = [
  { id: 'env-matrix', label: 'Environment Variables' },
  { id: 'product-creation', label: 'Product Creation Reference' },
  { id: 'pelican-cloudflare', label: 'Pelican & Cloudflare Settings' },
  { id: 'rbac-roles', label: 'RBAC & Permission Mapping' },
  { id: 'session-timeout', label: 'Session Management' },
];

export const CamosConfig = () => {
  useEffect(() => {
    document.title = 'CAMOS Configuration — VaultScope Docs';
  }, []);

  const ocdProductJson = `{
  "name": "OCD Container Pro Stack",
  "category": "odp",
  "provider": "ocd_engine",
  "target": "ocd-pro",
  "price": 11.99,
  "cost": 6.90,
  "setup_fee": 0.00,
  "stock": -1,
  "user_limit": 0,
  "billing_cycle": "monthly",
  "hidden": false,
  "trial_days": 0,
  "specs": {
    "cpu": "4 vCPU (Shared)",
    "cpu_pct": 400,
    "ram": "8 GB RAM (Shared)",
    "ram_mb": 8192,
    "disk": "100 GB Enterprise HDD Volume",
    "disk_mb": 102400,
    "runtime": "Pelican Panel (ocd.vaultscope.de)",
    "location": "Frankfurt (DE-FRA1)",
    "pelican_egg_id": 1
  }
}`;

  const sftpProductJson = `{
  "name": "VaultStorage 250 GB",
  "category": "storage",
  "provider": "sftpgo",
  "target": "sftp-250gb",
  "price": 2.99,
  "cost": 1.00,
  "setup_fee": 0.00,
  "stock": -1,
  "user_limit": 0,
  "billing_cycle": "monthly",
  "hidden": false,
  "trial_days": 14,
  "quota_gb": 250,
  "trial_quota_gb": 25,
  "specs": {
    "storage_gb": 250,
    "protocol": "SFTP / SSHFS / Web File Manager",
    "location": "Frankfurt (DE-FRA1)"
  }
}`;

  return (
    <div className="space-y-8">
      <DocHeader
        breadcrumbs={[
          { label: 'Systems', path: '/docs/systems' },
          { label: 'CAMOS', path: '/docs/systems/camos' },
          { label: 'Configuration' },
        ]}
        title="CAMOS Configuration"
        badge={{ label: 'Admin Reference' }}
        description="Detailed reference for CAMOS environment variables, Product Creation schemas, Pelican Panel & Cloudflare Auto-DNS Global Settings, and RBAC permissions."
        projectKey="camos"
        tocItems={TOC}
      />

      <div className="space-y-12 text-sm leading-relaxed">
        {/* Environment Variables Table */}
        <section id="env-matrix" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            Environment Variables
          </h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Variable</th>
                  <th>Required</th>
                  <th>Default / Example</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">VITE_API_URL</td>
                  <td className="font-mono text-[var(--fg)]">Yes</td>
                  <td className="font-mono">https://api.vaultscope.de/api</td>
                  <td>Target VAMOS REST API address.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">VITE_AUTHENTIK_URL</td>
                  <td className="font-mono text-[var(--fg-faint)]">Optional</td>
                  <td className="font-mono">https://auth.vaultscope.de</td>
                  <td>Authentik identity provider endpoint (when OIDC is enabled).</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">VITE_OIDC_CLIENT_ID</td>
                  <td className="font-mono text-[var(--fg-faint)]">Optional</td>
                  <td className="font-mono">vaultscope-admin</td>
                  <td>OIDC client ID configured for admin access.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Product Creation Reference */}
        <section id="product-creation" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            Product Creation Reference (<code className="font-mono">/products</code>)
          </h2>
          <p className="text-foreground/80">
            In <strong>CAMOS &rarr; Products</strong>, clicking <strong>New Product</strong> creates a plan in VAMOS (<code className="font-mono text-foreground">POST /api/admin/products</code>). Below are the canonical configurations for <strong>OCD Compute Plans (Shared vCPU &amp; Shared RAM)</strong> and <strong>SFTP Cloud Storage Plans</strong>:
          </p>
          <CodeBlock
            code={ocdProductJson}
            language="json"
            title="1. OCD Compute Plan (Shared vCPU & Shared RAM)"
          />
          <CodeBlock
            code={sftpProductJson}
            language="json"
            title="2. SFTP Cloud Storage Plan"
          />
        </section>

        {/* Pelican & Cloudflare Global Settings */}
        <section id="pelican-cloudflare" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            Pelican Panel &amp; Cloudflare Auto-DNS Global Settings (<code className="font-mono">/settings</code>)
          </h2>
          <p className="text-foreground/80">
            Under <strong>CAMOS &rarr; Global Settings &rarr; Pelican Panel Integration</strong>, staff can configure and test:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-foreground/70">
            <li>
              <code className="font-mono text-foreground">pelican_url</code>: Base URL of the Pelican Panel (<code className="font-mono text-foreground">https://ocd.vaultscope.de</code>).
            </li>
            <li>
              <code className="font-mono text-foreground">pelican_app_api_key</code>: Masked secret input for the Pelican Application API Bearer token (<code className="font-mono text-foreground">papp_...</code>).
            </li>
            <li>
              <code className="font-mono text-foreground">pelican_default_egg_id</code> &amp; <code className="font-mono text-foreground">pelican_default_node_id</code>: Default Egg ID (<code className="font-mono text-foreground">1</code>) and Node ID (<code className="font-mono text-foreground">1</code> for <code className="font-mono text-foreground">FSN1-Node-01</code>).
            </li>
            <li>
              <code className="font-mono text-foreground">cloudflare_api_token</code>: Masked secret input for the Cloudflare API token (<code className="font-mono text-foreground">Zone &rarr; DNS &rarr; Edit</code> on <code className="font-mono text-foreground">vaultscope.dev</code>) used to automatically create and delete <code className="font-mono text-foreground">*.vaultscope.dev</code> subdomain records.
            </li>
            <li>
              <code className="font-mono text-foreground">cloudflare_zone_id</code> &amp; <code className="font-mono text-foreground">cloudflare_target_ip</code>: Optional Zone ID override (auto-detected if blank) and target IPv4 (<code className="font-mono text-foreground">176.9.0.167</code>).
            </li>
          </ul>
          <Callout type="info" title="Secret Input Handling">
            Secret fields (<code className="font-mono text-foreground">pelican_app_api_key</code>, <code className="font-mono text-foreground">pelican_client_api_key</code>, <code className="font-mono text-foreground">cloudflare_api_token</code>) display a green <code className="font-mono text-foreground">Configured</code> badge once saved and are never echoed back in plaintext by <code className="font-mono text-foreground">GET /api/admin/settings</code>.
          </Callout>
        </section>

        {/* RBAC Roles */}
        <section id="rbac-roles" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            RBAC &amp; Permission Mapping
          </h2>
          <p className="text-foreground/80">
            VAMOS enforces granular RBAC permissions stored in the <code className="font-mono text-foreground">roles</code> table on every <code className="font-mono text-foreground">/api/admin/*</code> route (e.g., <code className="font-mono text-foreground">products.view</code>, <code className="font-mono text-foreground">products.create</code>, <code className="font-mono text-foreground">products.edit</code>, <code className="font-mono text-foreground">customers.edit</code>, <code className="font-mono text-foreground">settings.manage</code>).
          </p>
        </section>

        {/* Session Timeout */}
        <section id="session-timeout" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            Staff Inactivity Timeout
          </h2>
          <p className="text-foreground/80">
            CAMOS tracks operator activity and automatically locks the session after the configured inactivity timeout (<code className="font-mono text-foreground">sessionTimeout</code> in Global Settings).
          </p>
        </section>

        <DocPagination
          prev={{ title: 'CAMOS Installation', path: '/docs/systems/camos/install' }}
          next={{ title: 'CAMOS Lifecycle & Upgrades', path: '/docs/systems/camos/lifecycle' }}
        />
      </div>
    </div>
  );
};
