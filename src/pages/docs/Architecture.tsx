import { useEffect } from 'react';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { CodeBlock } from './components/CodeBlock';

export const DocsArchitecture = () => {
  useEffect(() => {
    document.title = 'System Architecture — VaultScope Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'Architecture' }]}
        title="System Architecture & Data Flow"
        description="High-level engineering design of the VaultScope ecosystem, detailing inter-service communication, asynchronous job execution, and cloud connector security."
      />

      <div className="space-y-12">
        <section id="overview" className="space-y-4">
          <h2>Ecosystem Architecture</h2>
          <p>
            VaultScope is architected as a decoupled, multi-tier hosting automation and infrastructure orchestration platform. Rather than a monolithic application, it separates client experiences, administrative operations, REST API routing, and asynchronous background worker daemons into purpose-built systems.
          </p>

          <ul className="list-disc pl-5 space-y-2.5">
            <li>
              <strong>Client Tier (Storefront &amp; CAMOS):</strong> Decoupled Single Page Applications built with React 19 and compiled with Vite. Served via Caddy (Storefront) and Nginx (CAMOS) with zero direct database exposure.
            </li>
            <li>
              <strong>Central Brain (VAMOS Axum API):</strong> Asynchronous Rust Axum gateway executing business logic, payment verifications, token parsing, and dispatching tasks to transactional PostgreSQL queues.
            </li>
            <li>
              <strong>State &amp; Cache Tier (PostgreSQL &amp; Redis):</strong> PostgreSQL 16 as the ACID source of truth for services, invoices, and job queues. Redis 7 providing distributed rate limiting and token validation cache.
            </li>
            <li>
              <strong>Orchestration Tier (JobRunner &amp; Connectors):</strong> Tokio-driven background workers polling job tables to execute multi-step provisioning tasks against upstream providers with AES-256-GCM encrypted credentials.
            </li>
          </ul>
        </section>

        <section id="components" className="space-y-4">
          <h2>System Components</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Runtime</th>
                  <th>Protocol / Ports</th>
                  <th>Access Scope</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Storefront</td>
                  <td className="font-mono">React 19 / Caddy</td>
                  <td className="font-mono">HTTPS (443) / HTTP/3</td>
                  <td>Public Internet</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">CAMOS Admin</td>
                  <td className="font-mono">React 19 / Nginx</td>
                  <td className="font-mono">HTTPS (443)</td>
                  <td>VPN / Allowlisted IP</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">VAMOS API</td>
                  <td className="font-mono">Rust / Tokio</td>
                  <td className="font-mono">HTTP (3000)</td>
                  <td>Reverse Proxy / Internal</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">VAMOS JobRunner</td>
                  <td className="font-mono">Rust / Tokio</td>
                  <td className="font-mono">Internal Daemon</td>
                  <td>DB &amp; Upstream Cloud APIs</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">PostgreSQL</td>
                  <td className="font-mono">PostgreSQL 16</td>
                  <td className="font-mono">TCP (5432)</td>
                  <td>Localhost / Private Network</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Redis</td>
                  <td className="font-mono">Redis 7</td>
                  <td className="font-mono">TCP (6379)</td>
                  <td>Localhost / Private Network</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="data-flow" className="space-y-4">
          <h2>Provisioning Lifecycle Flow</h2>
          <p>
            When a customer orders an infrastructure service on the Storefront, the request transitions through deterministic state changes:
          </p>

          <ol className="list-decimal pl-5 space-y-2.5">
            <li>
              <strong>Order Creation:</strong> Customer selects specifications in Storefront, dispatching an authenticated order request to VAMOS.
            </li>
            <li>
              <strong>Invoice Generation &amp; Payment:</strong> VAMOS validates coupons and tax rates, writes an invoice record to PostgreSQL, and initializes a Stripe PaymentIntent. Upon confirmation, the invoice transitions to <code>PAID</code>.
            </li>
            <li>
              <strong>Job Queue Enqueueing:</strong> VAMOS creates a service record in <code>PROVISIONING</code> state and inserts a task row into the <code>jobs</code> table containing payload parameters.
            </li>
            <li>
              <strong>Tokio Worker Execution:</strong> The background JobRunner locks the job, decrypts provider credentials using AES-256-GCM, and invokes the target upstream connector.
            </li>
            <li>
              <strong>Completion &amp; Live Telemetry:</strong> Upon upstream confirmation, connection identifiers are recorded, the service status flips to <code>ACTIVE</code>, and the customer receives access details.
            </li>
          </ol>
        </section>

        <section id="security-boundaries" className="space-y-4">
          <h2>Security Boundaries</h2>
          <p>The platform enforces defense-in-depth isolation across all tiers:</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Zero Direct DB Access:</strong> Storefront and CAMOS never connect directly to PostgreSQL or Redis; all data operations pass through authenticated VAMOS endpoints.
            </li>
            <li>
              <strong>Encrypted Secret Store:</strong> Provider credentials stored in the database are encrypted at rest with authenticated AES-256-GCM.
            </li>
            <li>
              <strong>Separation of Staff &amp; Customer Contexts:</strong> Audience claims strictly partition customer tokens from administrative tokens.
            </li>
          </ul>
        </section>

        <section id="network-topology" className="space-y-4">
          <h2>Network &amp; Port Topology</h2>
          <CodeBlock
            code={`+--------------------+       +--------------------+
|  Storefront (443)  |       |   CAMOS Admin (443)| (VPN Restricted)
+---------+----------+       +---------+----------+
          |                            |
          +------------+   +-----------+
                       |   |
                  HTTPS / JSON
                       |   |
                       v   v
            +----------------------+
            |   VAMOS API (:3000)   |
            +----------+-----------+
                       |
        +--------------+---------------+
        |                              |
        v                              v
+---------------+             +----------------+
| Postgres:5432 |             |   Redis:6379   |
+---------------+             +----------------+
        ^
        | Poll Jobs
+-------+--------------+
|   VAMOS JobRunner    | ----(AES-256-GCM Decrypt)----> Upstream Providers
+----------------------+`}
            language="text"
            title="System Network Topology"
          />
        </section>

        <DocPagination
          prev={{ title: 'Systems Overview', path: '/docs/systems' }}
          next={{ title: 'Authentik OIDC Setup', path: '/docs/authentik' }}
        />
      </div>
    </article>
  );
};
