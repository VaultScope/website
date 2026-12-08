import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { DocTable } from './components/DocTable';
import { CodeBlock } from './components/CodeBlock';
import { Callout } from './components/Callout';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

type Row = [method: string, path: string, scope: string, what: string];

/** Storefront endpoints grouped by task. Source: utoipa route declarations in VaultScope-API. */
const STOREFRONT_GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: 'Catalog and configuration',
    rows: [
      ['GET', '/catalog', 'public', 'Published products with specs and net EUR prices.'],
      ['GET', '/config', 'public', 'Storefront settings, including tax configuration.'],
      ['GET', '/options', 'read', 'Order form options for the signed-in customer.'],
      ['GET', '/dedicated/products/{id}/options', 'read', 'Hardware options for a configurable dedicated server.'],
      ['POST', '/dedicated/products/{id}/quote', 'full', 'Price quote for a dedicated configuration and term.'],
      ['GET', '/ocd/apps', 'public', 'OCD app catalog.'],
      ['GET', '/ocd/apps/{slug}', 'public', 'One OCD app with requirements and license.'],
      ['GET', '/partners/{slug}', 'public', 'Partner campaign used by /ps/{slug} pages.'],
    ],
  },
  {
    title: 'Services',
    rows: [
      ['GET', '/services', 'read', 'All services on the account.'],
      ['GET', '/services/{id}', 'read', 'One service.'],
      ['POST', '/services/{id}/start · /stop · /restart · /kill', 'services', 'Power actions.'],
      ['POST', '/services/{id}/reinstall', 'services', 'Reinstall the OS or app. Erases data.'],
      ['POST', '/services/{id}/cancel', 'services', 'Body {"mode":"period_end"} or {"mode":"immediate"}, optional reason.'],
      ['POST', '/services/{id}/uncancel', 'services', 'Revoke a period-end cancellation.'],
      ['DELETE', '/services/{id}', 'services', 'Delete the service now.'],
      ['GET', '/services/{id}/credentials', 'session only', 'Decrypted service passwords.'],
      ['POST', '/services/{id}/console · /ipmi', 'session only', 'Open a VPS console or IPMI/KVM session.'],
    ],
  },
  {
    title: 'Orders, invoices, billing',
    rows: [
      ['POST', '/orders/create-payment-intent', 'full', 'Stripe PaymentIntent for an order total.'],
      ['POST', '/orders', 'full', 'Place an order (see example below).'],
      ['GET', '/invoices', 'read', 'Invoices with status.'],
      ['GET', '/invoices/{id}/pdf', 'read', 'Invoice PDF.'],
      ['POST', '/invoices/{id}/create-payment-intent · /pay', 'full', 'Pay an open invoice.'],
      ['GET', '/billing', 'read', 'Balance, upcoming renewals, subscriptions.'],
    ],
  },
  {
    title: 'OCD',
    rows: [
      ['PUT', '/ocd/instances/{id}/env', 'services', 'Replace environment variables.'],
      ['GET', '/ocd/instances/{id}/logs', 'read', 'Recent container logs.'],
      ['GET', '/ocd/instances/{id}/pelican', 'read', 'Pelican panel details.'],
      ['POST', '/ocd/instances/{id}/reinstall', 'services', 'Reinstall the app.'],
      ['GET · POST', '/ocd/instances/{id}/databases', 'read · services', 'List or create databases.'],
      ['POST', '/ocd/instances/{id}/databases/{db_id}/reset-password', 'services', 'Rotate a database password.'],
      ['GET · POST', '/ocd/domains', 'read · services', 'List domains and allowance, or add one.'],
      ['POST', '/ocd/domains/{domain_id}/verify', 'services', 'Check DNS and activate the route.'],
      ['POST · DELETE', '/ocd/domains/addon', 'full', 'Subscribe to or cancel the Domain Add-On.'],
      ['GET · POST', '/ocd/groups', 'read · services', 'OCD groups; PUT/DELETE /ocd/groups/{id}, POST …/action.'],
      ['GET · POST', '/ocd/nodes', 'read · services', 'Your own nodes; POST /ocd/nodes/{id}/verify.'],
      ['POST', '/ocd/parse-compose', 'services', 'Detect services, ports, and variables in a Compose file (max 256 KB).'],
      ['POST', '/ocd/migrate', 'services', 'Start a migration; GET /ocd/migrations[/{id}] for progress.'],
      ['GET', '/ocd/export', 'services', 'Portable bundle: docker-compose.yml, .env, restore.sh, README.md.'],
    ],
  },
  {
    title: 'Support tickets',
    rows: [
      ['GET · POST', '/tickets', 'support', 'List or open tickets.'],
      ['GET', '/tickets/{id}', 'support', 'Ticket with messages.'],
      ['POST', '/tickets/{id}/messages', 'support', 'Reply.'],
      ['POST', '/tickets/{id}/attachments', 'support', 'PNG, JPEG, or WebP, up to 10 MB.'],
      ['GET', '/tickets/{id}/events', 'SSE ticket', 'Live updates (server-sent events).'],
    ],
  },
  {
    title: 'Account',
    rows: [
      ['GET', '/profile', 'read', 'Profile and billing details.'],
      ['PUT · DELETE', '/profile', 'session only', 'Update profile or close the account.'],
      ['POST', '/profile/password · /verify-vat', 'session only', 'Change password, verify EU VAT ID.'],
      ['POST', '/profile/mfa/setup · /enable · /disable', 'session only', 'Manage TOTP.'],
      ['GET · POST', '/profile/billing-emails', 'read · session', 'Invoice recipients; DELETE …/{id}, POST …/{id}/resend.'],
      ['GET', '/activity', 'read', 'Account activity log.'],
      ['GET · POST', '/api-keys', 'read · session', 'List or create API keys; DELETE /api-keys/{id}.'],
    ],
  },
];

export const DocsApiReference = () => {
  const { path } = useDocsLocale();
  useDocsTitle('REST API reference — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'REST API reference' }]}
        title="REST API reference"
        description="Base URL, authentication, scopes, rate limits, errors, and every customer-facing VAMOS endpoint, grouped by task."
      />

      <section id="overview">
        <h2>Conventions</h2>
        <DocTable label="API conventions">
          <tbody>
            <tr>
              <td>Base URL</td>
              <td>
                <code>https://api.vaultscope.de/api</code>
              </td>
            </tr>
            <tr>
              <td>Format</td>
              <td>JSON request and response bodies, UTF-8. Timestamps are ISO 8601 in UTC.</td>
            </tr>
            <tr>
              <td>Money</td>
              <td>
                Decimal strings, for example <code>"4.99"</code>. Parse them as decimals, not floats.
              </td>
            </tr>
            <tr>
              <td>Health</td>
              <td>
                <code>GET /api/health</code> returns <code>{'{"status":"ok"}'}</code> (no trailing slash).
              </td>
            </tr>
            <tr>
              <td>OpenAPI</td>
              <td>
                Only when VAMOS runs in dev mode: <code>/api/openapi.json</code> and an interactive reference at{' '}
                <code>/api/docs</code>. Not exposed in production.
              </td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="auth-headers">
        <h2>Authentication</h2>
        <p>
          Send <code>Authorization: Bearer …</code> with either a session JWT from <code>POST /api/auth/login</code> or
          a customer API key created under{' '}
          <Link to={path('/dashboard/api')} className="vs-link">
            Dashboard → API
          </Link>
          . Keys start with <code>vs_live_</code> and work only on <code>/api/storefront/*</code>. Session tokens,
          audiences, and CSRF are covered in{' '}
          <Link to={path('/docs/authentik')} className="vs-link">
            Authentication
          </Link>
          .
        </p>
        <CodeBlock
          title="List your services"
          language="bash"
          code={`curl -sS https://api.vaultscope.de/api/storefront/services \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY"`}
        />
        <h3>API key scopes</h3>
        <DocTable label="API key scopes">
          <thead>
            <tr>
              <th>Scope (UI label)</th>
              <th>Allows</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>read</code> (Read Only)
              </td>
              <td>All GET requests below, except export.</td>
            </tr>
            <tr>
              <td>
                <code>services</code> (Services &amp; OCD)
              </td>
              <td>
                Reads, plus writes under <code>/services</code> and <code>/ocd</code> (except the Domain Add-On), and{' '}
                <code>GET /ocd/export</code>.
              </td>
            </tr>
            <tr>
              <td>
                <code>support</code> (Support)
              </td>
              <td>
                Tickets, plus reading services and the catalog. A key with only this scope cannot read anything else.
              </td>
            </tr>
            <tr>
              <td>
                <code>full</code> (Full Access)
              </td>
              <td>Everything above, plus orders, invoices, billing, dedicated quotes, and the Domain Add-On.</td>
            </tr>
          </tbody>
        </DocTable>
        <Callout type="info" title="Never available to API keys">
          Creating or deleting API keys, changing the profile, password, or 2FA, closing the account, reading{' '}
          <code>/services/{'{id}'}/credentials</code>, and opening console or IPMI sessions. These are marked{' '}
          <em>session only</em> below and require an interactive login.
        </Callout>
      </section>

      <section id="rate-limits">
        <h2>Rate limits</h2>
        <p>Limits are per client IP, counted in fixed 60-second windows, and held in memory by each VAMOS instance.</p>
        <DocTable label="Rate limits">
          <thead>
            <tr>
              <th>Routes</th>
              <th>Limit</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>/api/storefront/*</code>
              </td>
              <td>120 requests per 60 s</td>
            </tr>
            <tr>
              <td>
                <code>/api/auth/*</code>
              </td>
              <td>120 per 60 s; login and registration 20 per minute</td>
            </tr>
            <tr>
              <td>
                <code>/api/admin/*</code>
              </td>
              <td>2400 per 60 s</td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          Over the limit you get <code>429</code> with{' '}
          <code>{'{"error":"Too many requests. Please wait a moment and try again."}'}</code>. There are no{' '}
          <code>X-RateLimit-*</code> or <code>Retry-After</code> headers; back off for up to a minute and retry.
        </p>
      </section>

      <section id="storefront-api">
        <h2>Storefront endpoints</h2>
        <p>
          Paths are relative to <code>/api/storefront</code>. The scope column shows the minimum API key scope;{' '}
          <code>full</code> always works. <em>public</em> needs no credential; <em>session only</em> means API keys
          are refused.
        </p>
        {STOREFRONT_GROUPS.map((group) => (
          <div key={group.title} data-toc-ignore>
            <h3 className="mt-8">{group.title}</h3>
            <DocTable label={`Storefront endpoints: ${group.title}`}>
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Path</th>
                  <th>Scope</th>
                  <th>What it does</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map(([method, p, scope, what]) => (
                  <tr key={method + p}>
                    <td className="whitespace-nowrap">
                      <code>{method}</code>
                    </td>
                    <td>
                      <code>{p}</code>
                    </td>
                    <td className="whitespace-nowrap">{scope}</td>
                    <td className="min-w-[14rem]">{what}</td>
                  </tr>
                ))}
              </tbody>
            </DocTable>
          </div>
        ))}
        <h3 className="mt-8">Example: place an order</h3>
        <p>
          Paid orders first need a Stripe PaymentIntent from <code>/orders/create-payment-intent</code>; pass its id as{' '}
          <code>payment_intent_id</code>. Orders with a total of zero, such as trials, omit it. Accepted fields:{' '}
          <code>product_id</code> (required), <code>hostname</code>, <code>payment_intent_id</code>,{' '}
          <code>partner_slug</code>, <code>config</code>, <code>billing_cycle</code>, <code>config_options</code>,{' '}
          <code>promo_code</code>, <code>order_notes</code>.
        </p>
        <CodeBlock
          title="POST /api/storefront/orders"
          language="bash"
          code={`curl -sS https://api.vaultscope.de/api/storefront/orders \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "product_id": "PRODUCT_UUID",
    "billing_cycle": "monthly",
    "payment_intent_id": "pi_…",
    "promo_code": "WELCOME10"
  }'`}
        />
      </section>

      <section id="admin-api">
        <h2>Admin endpoints</h2>
        <p>
          <code>/api/admin/*</code> serves CAMOS and requires a staff token with the <code>admin</code> audience. Each
          route checks a named permission such as <code>services.manage</code>. API keys are not accepted. Common
          entry points:
        </p>
        <DocTable label="Selected admin endpoints">
          <thead>
            <tr>
              <th>Method</th>
              <th>Path</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>GET</code>
              </td>
              <td>
                <code>/api/admin/dashboard/stats</code>
              </td>
              <td>Platform counters for the CAMOS dashboard.</td>
            </tr>
            <tr>
              <td>
                <code>GET</code>
              </td>
              <td>
                <code>/api/admin/jobs</code>
              </td>
              <td>Background jobs with status and error.</td>
            </tr>
            <tr>
              <td>
                <code>POST</code>
              </td>
              <td>
                <code>/api/admin/jobs/{'{id}'}/retry</code>
              </td>
              <td>Re-queue a failed job.</td>
            </tr>
            <tr>
              <td>
                <code>GET</code>
              </td>
              <td>
                <code>/api/admin/activity</code>
              </td>
              <td>Audit log of customer and staff actions.</td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          For the complete admin surface, run VAMOS in dev mode and open <code>/api/docs</code>.
        </p>
      </section>

      <section id="errors">
        <h2>Errors</h2>
        <p>
          Failures return a 4xx or 5xx status and a single field. There are no error codes or detail objects; branch on
          the HTTP status.
        </p>
        <CodeBlock language="json" title="Error body" code={`{ "error": "Service not found" }`} />
        <DocTable label="Common statuses">
          <thead>
            <tr>
              <th>Status</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>400</code>
              </td>
              <td>Invalid input; the message says which field.</td>
            </tr>
            <tr>
              <td>
                <code>401</code>
              </td>
              <td>Missing, expired, or revoked credential.</td>
            </tr>
            <tr>
              <td>
                <code>403</code>
              </td>
              <td>Wrong audience, missing scope or permission, or failed CSRF check.</td>
            </tr>
            <tr>
              <td>
                <code>404</code>
              </td>
              <td>Not found, or not owned by your account.</td>
            </tr>
            <tr>
              <td>
                <code>429</code>
              </td>
              <td>Rate limited.</td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <DocPagination />
    </article>
  );
};
