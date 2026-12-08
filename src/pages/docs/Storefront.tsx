import { useEffect } from 'react';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';

const TOC = [
  { id: 'overview', label: 'Ecosystem Role' },
  { id: 'ocd-domains', label: 'OCD, Pelican & Domains' },
  { id: 'code-examples', label: 'Code Examples (TS / Node / Rust)' },
  { id: 'capabilities', label: 'Core Capabilities' },
  { id: 'tech-stack', label: 'Technology Stack' },
];

export const DocsStorefront = () => {
  useEffect(() => {
    document.title = 'Customer Experience Documentation — VaultScope';
  }, []);

  const domainRoutingVariants = [
    {
      label: 'TypeScript',
      language: 'ts',
      code: `// Storefront Domains & Routing Client (src/pages/dashboard/OdpDetail.tsx)
import { api } from '../../lib/api';

// 1. Load configured domains, free subdomain quota, and €1.99/mo Account Add-On status
const data = await api.get(\`/storefront/ocd/domains?service_id=\${serviceId}\`);

// 2. Activate the €1.99/mo Account-Level Domain Add-On (+5 Subdomains & Unlimited Custom Domains)
await api.post('/storefront/ocd/domains/addon', {});

// 3. Add a custom domain and trigger DNS-over-HTTPS TXT + CNAME verification
const customDom = await api.post('/storefront/ocd/domains', {
  service_id: serviceId,
  domain_type: 'custom_domain',
  domain: 'cloud.example.com',
  target_port: 3005,
});
const verification = await api.post(\`/storefront/ocd/domains/\${customDom.id}/verify\`, {
  set_as_primary_hostname: true,
});`,
    },
    {
      label: 'Node.js',
      language: 'js',
      code: `// Node.js Client Script — Querying OCD Instance & Pelican Info
const API_URL = 'https://api.vaultscope.de/api';

async function inspectOcdInstance(customerJwt, serviceId) {
  const headers = { 'Authorization': \`Bearer \${customerJwt}\` };

  const [pelican, logs, domains] = await Promise.all([
    fetch(\`\${API_URL}/storefront/ocd/instances/\${serviceId}/pelican\`, { headers }).then(r => r.json()),
    fetch(\`\${API_URL}/storefront/ocd/instances/\${serviceId}/logs\`, { headers }).then(r => r.json()),
    fetch(\`\${API_URL}/storefront/ocd/domains?service_id=\${serviceId}\`, { headers }).then(r => r.json()),
  ]);

  console.log('Pelican Panel URL:', pelican.panel_url);
  console.log('Subdomain Quota:', domains.quota);
  return { pelican, logs, domains };
}`,
    },
    {
      label: 'Rust',
      language: 'rust',
      code: `// VAMOS Storefront Route Handler (crates/api/src/routes/storefront/ocd.rs)
pub(crate) async fn get_pelican_server_info(
    auth: AuthCustomer,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, ApiError> {
    let srv: Service = sqlx::query_as("SELECT * FROM services WHERE id = $1 AND customer_id = $2")
        .bind(id)
        .bind(auth.0.sub)
        .fetch_optional(&state.db)
        .await?
        .ok_or_else(|| ApiError::NotFound("OCD service not found".into()))?;

    let engine = state.config.ocd_engine_connector(Some(&state.db)).await;
    let ident = engine.parse_pelican_identifier(&srv.provider_resource_id);
    let panel_url = match ident {
        Some(i) => format!("{}/server/{}", engine.pelican_url, i),
        None => engine.pelican_url.clone(),
    };
    Ok(Json(json!({ "service_id": srv.id, "panel_url": panel_url })))
}`,
    },
  ];

  const credentialSyncVariants = [
    {
      label: 'TypeScript',
      language: 'ts',
      code: `// Storefront Profile Password & Pelican OCD Credential Sync (Account.tsx)
import { api } from '../../../lib/api';

await api.post('/storefront/profile/password', {
  current_password: currentPassword,
  new_password: newPassword,
});`,
    },
    {
      label: 'Node.js',
      language: 'js',
      code: `// Node.js — Rotate Customer Password & Sync to Pelican Panel
async function rotateCustomerPassword(apiUrl, jwt, csrfToken, currentPassword, newPassword) {
  const res = await fetch(\`\${apiUrl}/storefront/profile/password\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${jwt}\`,
      'X-CSRF-Token': csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  });
  return await res.json();
}`,
    },
    {
      label: 'Rust',
      language: 'rust',
      code: `// VAMOS Password Update & Pelican Sync (crates/api/src/routes/storefront/profile.rs)
let engine = state.config.ocd_engine_connector(Some(&state.db)).await;
if engine.is_live_pelican() {
    let _ = engine
        .sync_user_credentials(
            &customer.id.to_string(),
            &customer.email,
            &uname,
            Some(&new_password),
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
          { label: 'Storefront' },
        ]}
        title="Customer Experience (Storefront)"
        description="The public website and authenticated customer portal for browsing infrastructure plans, deploying One-Click Deploy (OCD) containers, managing Cloudflare auto-subdomains & custom domains, and controlling Pelican & SFTP services."
        projectKey="storefront"
        tocItems={TOC}
      />

      {/* Ecosystem Role */}
      <section id="overview" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Ecosystem Role
        </h2>
        <p>
          The VaultScope Storefront is built with React, TypeScript, Vite 8, and Tailwind CSS 4. It communicates exclusively with the VAMOS backend REST API (<code className="font-mono text-xs text-[var(--fg)]">/api/storefront/*</code>) via <code className="font-mono text-xs text-[var(--fg)]">src/lib/api.ts</code>, which automatically attaches <code className="font-mono text-xs text-[var(--fg)]">Audience::Storefront</code> Bearer tokens and double-submit CSRF headers.
        </p>
        <p>
          All public and dashboard routes support bilingual English and German (<code className="font-mono text-xs text-[var(--fg)]">/de/</code> prefix) localization.
        </p>
      </section>

      {/* OCD, Pelican & Domain Routing */}
      <section id="ocd-domains" className="space-y-3">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          One-Click Deploy (OCD), Pelican Panel &amp; Cloudflare Domain Routing
        </h2>
        <p>
          The Storefront provides a complete self-service interface for deploying and managing containerized applications hosted on VaultScope&apos;s Pelican Panel cluster (<code className="font-mono text-xs text-[var(--fg)]">https://ocd.vaultscope.de</code>):
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Docker App Store &amp; Shared vCPU/RAM Plans (<code className="font-mono text-xs text-[var(--fg)]">/deploy</code> &amp; <code className="font-mono text-xs text-[var(--fg)]">/dashboard/new?category=odp</code>):</strong> Customers browse SPDX-verified open&#8209;source applications from the live OCD catalog and deploy them onto Shared vCPU &amp; Shared RAM compute tiers or export stacks for BYO VPS nodes.
          </li>
          <li>
            <strong>1 Free Cloudflare Auto-Subdomain per OCD Instance:</strong> When an OCD container is provisioned, VAMOS automatically creates a free <code className="font-mono text-xs text-[var(--fg)]">&lt;slug&gt;-&lt;id&gt;.vaultscope.dev</code> DNS <code className="font-mono text-xs text-[var(--fg)]">A</code> record in Cloudflare pointing to <code className="font-mono text-xs text-[var(--fg)]">176.9.0.167</code> (<code className="font-mono text-xs text-[var(--fg)]">fsn1.vaultscope.dev:&lt;port&gt;</code>). Customers can also create or replace their free <code className="font-mono text-xs text-[var(--fg)]">*.vaultscope.dev</code> subdomains in the <strong>Domains &amp; Routing</strong> tab, which auto-creates and deletes records via the Cloudflare DNS v4 API.
          </li>
          <li>
            <strong>Optional Account-Level Domain Add-On (€1.99 / Month per Account):</strong> Available directly inside <code className="font-mono text-xs text-[var(--fg)]">/dashboard/odp</code> and <code className="font-mono text-xs text-[var(--fg)]">/dashboard/odp/:id</code> (Domains &amp; Routing tab). Billed <strong>per Account</strong> (not per Service), it unlocks:
            <ul className="list-disc pl-5 mt-1 space-y-1">
              <li>
                <strong>Unlimited Custom Domains</strong> with per-domain/per-subdomain DNS verification (<code className="font-mono text-xs text-[var(--fg)]">TXT _vaultscope-challenge.&lt;domain&gt; &rarr; vs-verify=&lt;token&gt;</code> and <code className="font-mono text-xs text-[var(--fg)]">CNAME &rarr; fsn1.vaultscope.dev</code>). Each added custom domain or subdomain requires the same verification setup so wildcard subdomains are never auto-created on the user&apos;s own domain.
              </li>
              <li>
                <strong>+5 Additional VaultScope Subdomains</strong> (<code className="font-mono text-xs text-[var(--fg)]">*.vaultscope.dev</code>) across the customer&apos;s account, auto-created in Cloudflare DNS.
              </li>
            </ul>
          </li>
          <li>
            <strong>Direct Pelican Panel &amp; Wings Controls (<code className="font-mono text-xs text-[var(--fg)]">/dashboard/odp/:id</code>):</strong> One-click launch into <code className="font-mono text-xs text-[var(--fg)]">https://ocd.vaultscope.de/server/&#123;identifier&#125;</code>, direct Wings daemon power actions (<code className="font-mono text-xs text-[var(--fg)]">start</code>, <code className="font-mono text-xs text-[var(--fg)]">stop</code>, <code className="font-mono text-xs text-[var(--fg)]">restart</code>), container reinstall, live Wings stdout console logs, <code className="font-mono text-xs text-[var(--fg)]">.env</code> startup synchronization, Pelican database creation/rotation, and an interactive Docker Compose v2 editor with <code className="font-mono text-xs text-[var(--fg)]">$&#123;VAR&#125;</code> auto-detection.
          </li>
        </ul>
      </section>

      {/* Multi-Language Code Examples */}
      <section id="code-examples" className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--fg)] tracking-tight">
          Implementation Examples (TypeScript, Node.js &amp; Rust)
        </h2>
        <CodeBlock
          title="1. OCD Domain Routing & €1.99/mo Account Add-On"
          variants={domainRoutingVariants}
        />
        <CodeBlock
          title="2. Profile Password & Pelican OCD Credential Sync"
          variants={credentialSyncVariants}
        />
      </section>

      {/* Core Capabilities */}
      <section id="capabilities" className="space-y-3">
        <h2>Core Capabilities</h2>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Subsystem</th>
                <th>Storefront Route</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium text-[var(--fg)]">Dynamic Product Catalog</td>
                <td className="font-mono">/deploy, /infrastructure/*</td>
                <td>
                  Real-time synchronization with VAMOS product plans for OCD Shared vCPU/RAM tiers and SFTP Cloud Storage.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Automated Ordering Workflow</td>
                <td className="font-mono">/dashboard/new</td>
                <td>
                  Multi-step deployment wizard with coupon validation, EU VAT calculation, Stripe PaymentIntent verification, and instant job queueing.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">OCD Stack &amp; Domain Console</td>
                <td className="font-mono">/dashboard/odp, /dashboard/odp/:id</td>
                <td>
                  Pelican Panel launch, Wings power/logs, Cloudflare auto-subdomains, custom domain DNS verification, databases, and Docker Compose editor.
                </td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">SFTP Storage Console</td>
                <td className="font-mono">/dashboard/sftp</td>
                <td>
                  Browser Web File Manager (/web/client), SSH key management, and 1-click FTHR clipping configuration preset.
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
                <th>Specification</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium text-[var(--fg)]">UI Architecture</td>
                <td className="font-mono">Modern SPA (v19)</td>
                <td>Functional components with hooks and lazy-loaded routes</td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Build Tool</td>
                <td className="font-mono">Vite 8</td>
                <td>TypeScript compilation and code-splitting</td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Styling</td>
                <td className="font-mono">Tailwind CSS v4</td>
                <td>CSS theme variables supporting dark and light mode parity</td>
              </tr>
              <tr>
                <td className="font-medium text-[var(--fg)]">Web Server</td>
                <td className="font-mono">Caddy 2.7+</td>
                <td>Automated ACME TLS, HTTP/3, and SPA index fallback</td>
              </tr>
            </tbody>
          </table>
        </div>

        <Callout type="tip" title="Build Environment Notice">
          Because Vite substitutes <code className="text-[var(--fg)] font-mono">VITE_*</code> environment variables at build time, pass dynamic values as build arguments during <code className="text-[var(--fg)] font-mono">npm run build</code> or <code className="text-[var(--fg)] font-mono">docker build</code>.
        </Callout>
      </section>

      <DocPagination
        prev={{ title: 'Systems Overview', path: '/docs/systems' }}
        next={{ title: 'Storefront Installation', path: '/docs/systems/storefront/install' }}
      />
    </div>
  );
};
