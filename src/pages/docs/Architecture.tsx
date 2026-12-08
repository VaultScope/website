import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { DocTable } from './components/DocTable';
import { CodeBlock } from './components/CodeBlock';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

export const DocsArchitecture = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Architecture — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'Architecture' }]}
        title="Architecture"
        description="The components of a VaultScope deployment, what talks to what, and how an order becomes a running service."
      />

      <section id="overview">
        <h2>In one paragraph</h2>
        <p>
          Two React single-page apps, the customer Storefront and the staff console CAMOS, talk only to VAMOS, a Rust
          (Axum) API. VAMOS owns all business logic and is the only component that touches PostgreSQL. Provisioning and
          billing run as background workers inside the same VAMOS process, coordinated through a <code>jobs</code> table.
          Connectors call upstream providers (Pelican through the OCD engine, SFTPGo, Hetzner Cloud, ReliableSite) with
          credentials encrypted in the database; VAMOS also manages Cloudflare DNS records for OCD subdomains.
        </p>
      </section>

      <section id="components">
        <h2>Components</h2>
        <DocTable label="System components">
          <thead>
            <tr>
              <th>Component</th>
              <th>Runtime</th>
              <th>Listens on</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Storefront</td>
              <td>React 19, served by Caddy</td>
              <td>
                <code>:3000</code> in container
              </td>
              <td className="min-w-[14rem]">Static files plus legacy-path redirects and security headers.</td>
            </tr>
            <tr>
              <td>CAMOS</td>
              <td>React 19, static server</td>
              <td>
                <code>:8080</code> in container
              </td>
              <td>Staff console. Uses <code>admin</code>-audience tokens.</td>
            </tr>
            <tr>
              <td>VAMOS API</td>
              <td>Rust, Axum, Tokio</td>
              <td>
                <code>:3000</code> (<code>PORT</code>)
              </td>
              <td>
                Binary <code>vaultscope-api</code>. Runs migrations on start, then serves <code>/api/*</code>.
              </td>
            </tr>
            <tr>
              <td>JobRunner, BillingRunner</td>
              <td>Tokio tasks in VAMOS</td>
              <td>none</td>
              <td>Provisioning jobs; renewals, reminders, overdue handling, suspension.</td>
            </tr>
            <tr>
              <td>PostgreSQL</td>
              <td>16</td>
              <td>
                <code>:5432</code>
              </td>
              <td>Source of truth: customers, services, invoices, jobs, audit log.</td>
            </tr>
            <tr>
              <td>Redis</td>
              <td>7, optional</td>
              <td>
                <code>:6379</code>
              </td>
              <td>
                Short-lived single-use values: SSE tickets, TOTP replay markers, impersonation codes. Without it VAMOS
                falls back to process memory, which only works with a single instance.
              </td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          In the production compose file the three app containers (<code>vaultscope-api</code>,{' '}
          <code>vaultscope-storefront</code>, <code>vaultscope-admin</code>) publish only on <code>127.0.0.1</code>.
          TLS is terminated by an edge reverse proxy on the host, which is not part of these repositories. Rate limits
          are kept in VAMOS process memory, not in Redis.
        </p>
      </section>

      <section id="data-flow">
        <h2>From order to running service</h2>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            The Storefront asks VAMOS for a Stripe PaymentIntent (<code>POST /orders/create-payment-intent</code>). VAMOS
            computes the price, including promo codes and tax, on the server.
          </li>
          <li>
            After Stripe confirms payment in the browser, the Storefront calls <code>POST /orders</code> with the
            PaymentIntent id. Zero-total orders skip payment.
          </li>
          <li>
            VAMOS verifies the payment, writes the order, invoice, and a service row with status <code>pending</code>,
            and inserts a row into <code>jobs</code> with status <code>queued</code>.
          </li>
          <li>
            The JobRunner claims queued jobs with <code>FOR UPDATE SKIP LOCKED</code>, so several workers never take the
            same job. It decrypts the provider credentials and calls the connector.
          </li>
          <li>
            On success the job becomes <code>completed</code>, the service <code>running</code>, and the customer gets a
            welcome email. On failure the job records <code>error</code> and is retried up to <code>max_attempts</code>,
            then marked <code>failed</code> for staff to retry from CAMOS.
          </li>
        </ol>
        <DocTable label="Status values">
          <thead>
            <tr>
              <th>Type</th>
              <th>Values</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>service_status</code>
              </td>
              <td>
                <code>pending</code>, <code>running</code>, <code>suspended</code>, <code>terminated</code>
              </td>
            </tr>
            <tr>
              <td>
                <code>job_status</code>
              </td>
              <td>
                <code>queued</code>, <code>in_progress</code>, <code>completed</code>, <code>failed</code>,{' '}
                <code>cancelled</code>
              </td>
            </tr>
            <tr>
              <td>
                <code>invoice_status</code>
              </td>
              <td>
                <code>draft</code>, <code>pending</code>, <code>paid</code>, <code>overdue</code>, <code>void</code>
              </td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="security-boundaries">
        <h2>Security boundaries</h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Only VAMOS connects to PostgreSQL and Redis. The front ends hold no database credentials.</li>
          <li>
            Provider credentials and service secrets are encrypted at rest with AES-256-GCM (
            <code>crates/common/src/crypto.rs</code>).
          </li>
          <li>
            Token audiences separate customers from staff; <code>auth_version</code> revokes all tokens of an account at
            once. See{' '}
            <Link to={path('/docs/authentik')} className="vs-link">
              Authentication
            </Link>
            .
          </li>
          <li>
            Customer API keys are scope-limited and can never manage keys, credentials, consoles, or account security.
          </li>
          <li>Issued invoices cannot be deleted while their statutory retention period applies (enforced by a database trigger).</li>
        </ul>
      </section>

      <section id="network-topology">
        <h2>Network diagram</h2>
        <CodeBlock
          language="text"
          title="Request paths"
          code={`Browser ──HTTPS──▶ edge proxy ──▶ vaultscope-storefront :3000   (static)
                       │
                       ├──────▶ vaultscope-admin      :8080   (static)
                       │
                       └──────▶ vaultscope-api        :3000   /api/*
                                   │  ├─ JobRunner ─────▶ Pelican · SFTPGo · Hetzner Cloud
                                   │  │                   ReliableSite
                                   │  └─ BillingRunner
                                   ├──▶ Cloudflare DNS (*.vaultscope.dev records)
                                   ├──▶ PostgreSQL :5432
                                   └──▶ Redis      :6379  (optional)`}
        />
      </section>

      <DocPagination />
    </article>
  );
};
