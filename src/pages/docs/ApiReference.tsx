import { useEffect } from 'react';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { CodeBlock } from './components/CodeBlock';
import { Callout } from './components/Callout';

export const DocsApiReference = () => {
  useEffect(() => {
    document.title = 'VAMOS REST API Reference — VaultScope Docs';
  }, []);

  const authExample = `# Query customer services with Bearer token
curl -X GET https://api.vaultscope.de/api/storefront/services \\
  -H "Authorization: Bearer <ACCESS_TOKEN>" \\
  -H "Accept: application/json"`;

  const orderExample = `curl -X POST https://api.vaultscope.de/api/storefront/orders \\
  -H "Authorization: Bearer <ACCESS_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "product_id": "0195f8d0-7c4b-7b20-9a10-000000000001",
    "hostname": "node-01.example.com",
    "os_template": "debian-12",
    "billing_cycle": "monthly"
  }'`;

  const errorExample = `{
  "error": "Resource not found",
  "code": "SERVICE_NOT_FOUND",
  "details": {
    "service_id": "0195f8d0-7c4b-7b20-9a10-000000000099",
    "timestamp": "2026-09-16T14:30:00Z"
  }
}`;

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'API Reference' }]}
        title="VAMOS REST API Reference"
        description="Technical reference for VAMOS REST endpoints, authentication headers, rate limiting behavior, and error representations."
      />

      <div className="space-y-12">
        <section id="overview" className="space-y-4">
          <h2>API Conventions</h2>
          <p>
            The VAMOS REST API is served under <code>https://api.vaultscope.de/api</code>. All request bodies must be JSON, and responses are formatted with UTF-8 encoding. Timestamps are formatted per ISO 8601 (<code>YYYY-MM-DDTHH:MM:SSZ</code>), and monetary values are serialized as decimal strings.
          </p>
        </section>

        <section id="auth-headers" className="space-y-4">
          <h2>Authentication</h2>
          <p>
            With the exception of public catalog listings and health checks, all endpoints require an HTTP <code>Authorization</code> header containing either an interactive session JWT or a scoped Customer API Key (<code>vs_live_...</code>) created in the Dashboard under <strong>API</strong> (<code>/dashboard/api</code>):
          </p>
          <CodeBlock
            code={authExample}
            language="bash"
            title="Authenticate with Bearer Token"
          />
          <Callout type="info" title="API Key Scope &amp; Security Boundaries">
            Customer API Keys enforce their configured scopes (<code>read</code>, <code>services</code>, <code>support</code>, <code>full</code>) across <code>/api/storefront/*</code> and never expire browser sessions. Account deletion, password changes, 2FA management, and API key creation/revocation always require an interactive login JWT.
          </Callout>
        </section>

        <section id="rate-limits" className="space-y-4">
          <h2>Rate Limiting</h2>
          <p>
            VAMOS utilizes a distributed token bucket algorithm backed by Redis. Responses include standard rate limiting headers:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <code>X-RateLimit-Limit</code>: Maximum allowed requests in the current window.
            </li>
            <li>
              <code>X-RateLimit-Remaining</code>: Number of requests left in the active window.
            </li>
            <li>
              <code>X-RateLimit-Reset</code>: Epoch timestamp (in seconds) when the bucket refills.
            </li>
          </ul>
          <Callout type="warning" title="HTTP 429 Too Many Requests">
            Clients exceeding the rate quota will receive an HTTP 429 status code with a <code>Retry-After</code> header in seconds.
          </Callout>
        </section>

        <section id="storefront-api" className="space-y-4">
          <h2>Storefront Endpoints</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Path</th>
                  <th>Auth</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/catalog</td>
                  <td className="font-mono text-[var(--fg-faint)]">Public</td>
                  <td>List published products, hardware specifications, and net EUR pricing.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">POST</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/orders</td>
                  <td className="font-mono">Customer</td>
                  <td>Submit a new order and initiate payment/provisioning workflow.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/services</td>
                  <td className="font-mono">Customer</td>
                  <td>Retrieve all active and pending infrastructure services for the authenticated account.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">POST</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/services/:id/restart</td>
                  <td className="font-mono">Customer</td>
                  <td>Execute power or lifecycle actions (start, stop, restart, reinstall, cancel).</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/invoices</td>
                  <td className="font-mono">Customer</td>
                  <td>List customer invoices, payment status, and downloadable PDF documents.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/tickets</td>
                  <td className="font-mono">Customer</td>
                  <td>List and manage customer support tickets and image attachments.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/invoices/:id/pdf</td>
                  <td className="font-mono">Customer</td>
                  <td>Download DIN 5008 / GoBD compliant PDF invoice document.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">POST</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/profile/verify-vat</td>
                  <td className="font-mono">Customer</td>
                  <td>Validate EU B2B VAT Identification Number via EU VIES registry.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET / POST</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/ocd/apps &middot; /groups &middot; /nodes</td>
                  <td className="font-mono">Public / Customer</td>
                  <td>Browse OCD app templates, manage Docker bridge groups, and register BYO VPS nodes.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET / POST</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/ocd/domains</td>
                  <td className="font-mono">Customer</td>
                  <td>List subdomain/custom-domain quota, create routes, verify DNS records, and manage the Account Domain Add-On.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">POST</td>
                  <td className="font-mono text-[var(--fg)]">/api/storefront/ocd/migrate &middot; /export</td>
                  <td className="font-mono">Customer</td>
                  <td>Execute stack migrations or generate portable docker-compose bundles.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <CodeBlock code={orderExample} language="bash" title="Create Order Example" />
        </section>

        <section id="admin-api" className="space-y-4">
          <h2>CAMOS Admin Endpoints</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Path</th>
                  <th>Required Role</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/admin/dashboard</td>
                  <td className="font-mono">vaultscope-admin</td>
                  <td>Aggregate platform metrics, revenue summary, and job queue counters.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/admin/jobs</td>
                  <td className="font-mono">vaultscope-admin</td>
                  <td>Filter and inspect queued, running, and failed background provisioning jobs.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/admin/audit</td>
                  <td className="font-mono">vaultscope-admin</td>
                  <td>Inspect platform audit logs and administrative security events.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">GET</td>
                  <td className="font-mono text-[var(--fg)]">/api/admin/connectors</td>
                  <td className="font-mono">vaultscope-admin</td>
                  <td>List configured cloud provider connectors (credentials masked at rest).</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="errors" className="space-y-4">
          <h2>Error Representation</h2>
          <p>
            When an API request fails, VAMOS returns an appropriate HTTP 4xx or 5xx status code with a deterministic error object:
          </p>
          <CodeBlock code={errorExample} language="json" title="Standard Error JSON" />
        </section>

        <DocPagination
          prev={{ title: 'Authentik OIDC Setup', path: '/docs/authentik' }}
          next={{ title: 'Production Runbooks', path: '/docs/runbooks' }}
        />
      </div>
    </article>
  );
};
