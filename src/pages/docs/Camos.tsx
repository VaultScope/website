import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { DocTable } from './components/DocTable';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

export const DocsCamos = () => {
  const { path } = useDocsLocale();
  useDocsTitle('CAMOS overview — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'CAMOS' }]}
        title="CAMOS overview"
        description="The staff console: what each area does, how to create a product customers can order, and the runtime settings for Pelican and Cloudflare."
        projectKey="camos"
      />

      <section id="overview">
        <h2>Role</h2>
        <p>
          CAMOS (repository <code>VaultScope/camos</code>) is the internal control plane for VaultScope staff. It is a
          React app that calls only <code>/api/admin/*</code> on VAMOS. Every request carries an <code>admin</code>
          -audience token, and each route checks a named permission such as <code>products.create</code>,{' '}
          <code>settings.manage</code>, or <code>jobs.view</code>.
        </p>
      </section>

      <section id="capabilities">
        <h2>Areas</h2>
        <DocTable label="CAMOS areas">
          <thead>
            <tr>
              <th>Area</th>
              <th>Route</th>
              <th>Used for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Product &amp; Catalog Management</td>
              <td>
                <code>/products</code>
              </td>
              <td className="min-w-[14rem]">Plans, prices, stock, trials, OCD app templates and license checks.</td>
            </tr>
            <tr>
              <td>Customers, services</td>
              <td>
                <code>/customers</code>, <code>/services</code>
              </td>
              <td>Accounts, their services and invoices. Edits sync to the customer’s Pelican user.</td>
            </tr>
            <tr>
              <td>Provisioning Queue</td>
              <td>
                <code>/jobs</code>
              </td>
              <td>
                Failed jobs, their errors, retry and cancel. See the{' '}
                <Link to={path('/docs/runbooks#job-triage')} className="vs-link">
                  runbook
                </Link>
                .
              </td>
            </tr>
            <tr>
              <td>Billing, coupons</td>
              <td>
                <code>/billing</code>, <code>/coupons</code>
              </td>
              <td>Invoices, payments, promo codes.</td>
            </tr>
            <tr>
              <td>Tickets</td>
              <td>
                <code>/tickets</code>
              </td>
              <td>Customer support conversations.</td>
            </tr>
            <tr>
              <td>Staff</td>
              <td>
                <code>/staff</code>
              </td>
              <td>Staff accounts and their permissions.</td>
            </tr>
            <tr>
              <td>Content, email</td>
              <td>
                <code>/blog</code>, <code>/email-templates</code>, <code>/email-logs</code>, <code>/notifications</code>
              </td>
              <td>Posts, templates (TipTap editor), delivery log, announcements.</td>
            </tr>
            <tr>
              <td>Partners, reports, activity</td>
              <td>
                <code>/partners</code>, <code>/reports</code>, <code>/activity</code>
              </td>
              <td>Partner inquiries, revenue and usage charts (Recharts), audit trail.</td>
            </tr>
            <tr>
              <td>Settings</td>
              <td>
                <code>/settings</code>
              </td>
              <td>Runtime provider settings (below).</td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="product-creation">
        <h2>Create a product</h2>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            Open <strong>Products</strong> and create a product. Choose the category (<code>odp</code> for OCD; existing storage plans use <code>Storage</code>) and
            the provider connector (<code>ocd_engine</code>,{' '}
            <code>sftpgo</code>, <code>hetzner_cloud</code>, <code>reliablesite</code>).
          </li>
          <li>
            Set the monthly net price and internal cost in EUR, setup fee, stock (<code>-1</code> = unlimited), per-customer
            limit (<code>0</code> = unlimited), and optional trial days.
          </li>
          <li>
            Fill in <code>specs</code>. For OCD, the engine passes <code>cpu_pct</code> (100 = one vCPU),{' '}
            <code>ram_mb</code>, and <code>disk_mb</code> to Pelican as server limits, and uses{' '}
            <code>pelican_egg_id</code> if set.
          </li>
          <li>Leave it hidden until you have checked it, then unhide it.</li>
        </ol>
        <p>
          <strong>Check it worked:</strong> the plan appears on the matching <code>/infrastructure/*</code> page and in
          the public catalog:
        </p>
        <CodeBlock language="bash" code={`curl -sS https://api.vaultscope.de/api/storefront/catalog | jq '.[] | {name, category, price}'`} />
      </section>

      <section id="pelican-cloudflare-settings">
        <h2>Pelican and Cloudflare settings</h2>
        <p>
          Values set in <strong>Settings</strong> override the environment at runtime, so tokens can be rotated without a
          redeploy.
        </p>
        <DocTable label="Provider settings">
          <thead>
            <tr>
              <th>Setting</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>pelican_url</code>
              </td>
              <td>
                Pelican panel base URL, e.g. <code>https://ocd.vaultscope.de</code>.
              </td>
            </tr>
            <tr>
              <td>
                <code>pelican_default_egg_id</code>, <code>pelican_default_node_id</code>
              </td>
              <td>Used when a product does not name an egg or node.</td>
            </tr>
            <tr>
              <td>
                <code>pelican_app_api_key</code>
              </td>
              <td>
                Pelican Application API key. <strong>Test Pelican API</strong> calls{' '}
                <code>GET /api/admin/ocd/pelican/status</code> and lists nodes, eggs, and servers.
              </td>
            </tr>
            <tr>
              <td>
                <code>cloudflare_api_token</code>, <code>cloudflare_zone_id</code>
              </td>
              <td>
                Token with Zone → DNS → Edit on the subdomain zone (<code>vaultscope.dev</code>).
              </td>
            </tr>
            <tr>
              <td>
                <code>cloudflare_target_ip</code>
              </td>
              <td>
                Address the A records point to (<code>176.9.0.167</code> in production).
              </td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="tech-stack">
        <h2>Stack</h2>
        <p>
          React 19, TypeScript, and Vite 8; Recharts for charts and TipTap for rich text. The production image serves the
          build with unprivileged nginx on port <code>8080</code>, with security headers and a strict
          Content-Security-Policy.
        </p>
      </section>

      <section id="security">
        <h2>Access control</h2>
        <p>
          Staff sign in with an <code>admin</code>-audience login and can enable TOTP. VAMOS checks permissions on every
          request with <code>require_permission!</code>, so hiding a menu item is never the only protection.
        </p>
        <Callout type="tip" title="Restrict who can reach it">
          The CAMOS container does not filter by IP. In production, put it behind an internal domain, a VPN, or an
          allowlist on the edge proxy.
        </Callout>
      </section>

      <DocPagination />
    </article>
  );
};
