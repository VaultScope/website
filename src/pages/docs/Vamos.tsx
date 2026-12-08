import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { DocTable } from './components/DocTable';
import { CodeBlock } from './components/CodeBlock';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

export const DocsVamos = () => {
  const { path } = useDocsLocale();
  useDocsTitle('VAMOS overview — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'VAMOS' }]}
        title="VAMOS overview"
        description="The Rust API and worker process behind VaultScope: what it owns, how it provisions services through each connector, and how the code is organised."
        projectKey="vamos"
      />

      <section id="overview">
        <h2>Role</h2>
        <p>
          VAMOS (repository <code>VaultScope/vamos</code>) is a Rust service built on Axum, Tokio, and SQLx with
          PostgreSQL. It serves the Storefront under <code>/api/storefront/*</code>, CAMOS under <code>/api/admin/*</code>
          , and login under <code>/api/auth/*</code>, with token audiences keeping customers and staff apart.
        </p>
        <p>
          The same process runs two background loops from <code>crates/jobs</code>: <code>JobRunner</code> works through
          the <code>jobs</code> table (provisioning, power actions, reinstalls), and <code>BillingRunner</code> creates
          renewal invoices, sends 7-day reminders, marks invoices overdue, and suspends services more than 7 days
          overdue. Request flow and status values are in{' '}
          <Link to={path('/docs/architecture')} className="vs-link">
            Architecture
          </Link>
          .
        </p>
      </section>

      <section id="architecture">
        <h2>Connectors</h2>
        <p>
          A product’s <code>provider</code> field selects the connector that provisions it. Provider tokens, for example{' '}
          <code>PELICAN_APP_API_KEY</code>, <code>CLOUDFLARE_API_TOKEN</code>, and <code>HETZNER_API_TOKEN</code>, come
          from the environment and can be overridden at runtime in CAMOS settings.
        </p>
        <DocTable label="Provisioning connectors">
          <thead>
            <tr>
              <th>Provider value</th>
              <th>Connector</th>
              <th>Used for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>ocd_engine</code> (also <code>odp</code>, <code>ocd</code>, <code>pelican</code>)
              </td>
              <td>
                <code>crates/connectors/src/ocd_engine.rs</code>
              </td>
              <td className="min-w-[12rem]">OCD apps on Pelican and Wings; Cloudflare subdomains; Compose export</td>
            </tr>
            <tr>
              <td>
                <code>sftpgo</code>
              </td>
              <td>
                <code>sftpgo.rs</code>
              </td>
              <td>SFTP Storage accounts and quotas</td>
            </tr>
            <tr>
              <td>
                <code>hetzner_cloud</code>
              </td>
              <td>
                <code>hetzner_cloud.rs</code>
              </td>
              <td>Cloud VPS</td>
            </tr>
            <tr>
              <td>
                <code>reliablesite</code>
              </td>
              <td>
                <code>reliablesite/</code>
              </td>
              <td>Dedicated servers, IPMI/KVM sessions</td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="pelican-integration">
        <h2>Pelican and Wings</h2>
        <p>
          The OCD engine uses the Pelican Application API on <code>ocd.vaultscope.de</code> and talks to Wings, the node
          daemon, directly for speed:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Accounts.</strong> Each customer has a Pelican user with <code>is_managed_externally: true</code> and
            their customer id as <code>external_id</code>. <code>sync_user_credentials</code> keeps username, email, and
            password in step on registration, login, profile and password changes, and admin edits, and the Pelican user
            is removed when the account is closed.
          </li>
          <li>
            <strong>Provisioning.</strong> VAMOS reads the egg with{' '}
            <code>GET /api/application/eggs/{'{id}'}?include=variables</code> to fill in the Docker image, startup
            command, and required variables, overlays the customer’s values, and takes the first free allocation on the
            node.
          </li>
          <li>
            <strong>Power and logs.</strong> Using the daemon token from{' '}
            <code>/api/application/nodes/{'{id}'}/configuration</code>, VAMOS sends power signals to Wings (
            <code>POST /api/servers/{'{uuid}'}/power</code>) and reads recent output (
            <code>GET /api/servers/{'{uuid}'}/logs?size=100</code>).
          </li>
        </ul>
      </section>

      <section id="cloudflare-dns">
        <h2>Cloudflare DNS and custom domains</h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>VaultScope subdomains</strong> (<code>domain_type = 'vaultscope_subdomain'</code>): on provisioning,
            and when a customer adds one, <code>upsert_cloudflare_subdomain_record</code> creates an A record to{' '}
            <code>176.9.0.167</code> and stores its <code>cloudflare_record_id</code> in <code>ocd_domains</code>.
            Deleting the domain deletes the record.
          </li>
          <li>
            <strong>Custom domains</strong> (<code>domain_type = 'custom_domain'</code>): verification resolves the TXT
            record <code>_vaultscope-challenge.&lt;domain&gt;</code> (value <code>vs-verify=&lt;token&gt;</code>) and the
            CNAME or A record through Cloudflare DNS-over-HTTPS. Both must match. Nothing is ever created in the
            customer’s own zone.
          </li>
          <li>
            <strong>Domain Add-On</strong>: one row per customer in <code>ocd_domain_addons</code>; adds five
            subdomains and unlimited custom domains; renewed by BillingRunner.
          </li>
        </ul>
      </section>

      <section id="products-engine">
        <h2>Products and app licensing</h2>
        <p>
          Staff create products in CAMOS (<code>POST /api/admin/products</code>). For an OCD tier, use{' '}
          <code>category: "odp"</code> and <code>provider: "ocd_engine"</code>; the OCD engine reads resource limits and
          the egg from <code>specs</code>:
        </p>
        <CodeBlock
          language="json"
          title="specs for an OCD product (keys read by the OCD engine)"
          code={`{
  "cpu": "2 vCPU (shared)",
  "cpu_pct": 200,
  "ram": "4 GB",
  "ram_mb": 4096,
  "disk": "40 GB",
  "disk_mb": 40960,
  "pelican_egg_id": 1
}`}
        />
        <p>
          Catalog apps are checked by an SPDX license engine (<code>POST /api/admin/ocd/verify-license</code>) that
          decides whether an app may be offered as managed commercial hosting (<code>allow_managed_commercial</code>).
        </p>
      </section>

      <section id="crates">
        <h2>Code layout</h2>
        <DocTable label="Cargo workspace crates">
          <thead>
            <tr>
              <th>Crate</th>
              <th>Path</th>
              <th>Contents</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>vaultscope-api</code>
              </td>
              <td>
                <code>crates/api</code>
              </td>
              <td className="min-w-[14rem]">
                Binary. Axum routes, auth, CSRF, rate limits, mailer, PDF invoices, OpenAPI (dev mode).
              </td>
            </tr>
            <tr>
              <td>
                <code>vaultscope-jobs</code>
              </td>
              <td>
                <code>crates/jobs</code>
              </td>
              <td>JobRunner and BillingRunner.</td>
            </tr>
            <tr>
              <td>
                <code>vaultscope-connectors</code>
              </td>
              <td>
                <code>crates/connectors</code>
              </td>
              <td>OCD engine, SFTPGo, Hetzner Cloud, ReliableSite.</td>
            </tr>
            <tr>
              <td>
                <code>vaultscope-db</code>
              </td>
              <td>
                <code>crates/db</code>
              </td>
              <td>Models and SQL migrations (59 files, applied automatically at startup).</td>
            </tr>
            <tr>
              <td>
                <code>vaultscope-common</code>
              </td>
              <td>
                <code>crates/common</code>
              </td>
              <td>AES-256-GCM helpers and shared types.</td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          Next: <Link to={path('/docs/systems/vamos/install')} className="vs-link">install VAMOS</Link>.
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
