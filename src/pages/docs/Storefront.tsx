import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { DocTable } from './components/DocTable';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

export const DocsStorefront = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Storefront overview — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'Storefront' }]}
        title="Storefront overview"
        description="The public website and the customer dashboard: what it does, how it talks to VAMOS, and the parts that most often need attention."
        projectKey="storefront"
      />

      <section id="overview">
        <h2>Role</h2>
        <p>
          The Storefront (repository <code>VaultScope/website</code>) is a React single-page app. It talks only to VAMOS
          under <code>/api/storefront/*</code>, through <code>src/lib/api.ts</code>. That client attaches the session JWT
          from <code>localStorage</code> (<code>vs_token</code>) as a Bearer token and fetches a CSRF token from{' '}
          <code>/api/csrf</code> for requests made without one.
        </p>
        <p>
          Marketing pages and these customer guides are available in English and German; German routes use the{' '}
          <code>/de</code> prefix. The dashboard under <code>/dashboard</code> is currently English only.
        </p>
      </section>

      <section id="capabilities">
        <h2>What it covers</h2>
        <DocTable label="Storefront areas">
          <thead>
            <tr>
              <th>Area</th>
              <th>Routes</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Dynamic Product Catalog</td>
              <td>
                <code>/infrastructure/*</code>, <code>/deploy</code>
              </td>
              <td className="min-w-[14rem]">
                Plans and availability come live from <code>GET /catalog</code>; nothing is hard-coded.
              </td>
            </tr>
            <tr>
              <td>Automated Ordering Workflow</td>
              <td>
                <code>/dashboard/new</code>
              </td>
              <td>Plan choice, dedicated configurator, promo codes, VAT, Stripe payment, order creation.</td>
            </tr>
            <tr>
              <td>OCD console</td>
              <td>
                <code>/dashboard/odp</code>, <code>/dashboard/odp/:id</code>
              </td>
              <td>Power, domains, Compose editor, environment variables, databases, logs, migration and export.</td>
            </tr>
            <tr>
              <td>Servers</td>
              <td>
                <code>/dashboard/vps</code>, <code>/dashboard/ds</code>
              </td>
              <td>Power, console, IPMI/KVM, reinstall, cancellation.</td>
            </tr>
            <tr>
              <td>SFTP Storage</td>
              <td>
                <code>/dashboard/sftp</code>
              </td>
              <td>Credentials, Copy CLI, and the FTHR configuration preset.</td>
            </tr>
            <tr>
              <td>Account</td>
              <td>
                <code>/dashboard/profile/*</code>, <code>/dashboard/api</code>
              </td>
              <td>Profile, 2FA, billing and invoices, activity, API keys.</td>
            </tr>
            <tr>
              <td>Documentation</td>
              <td>
                <code>/docs/*</code>
              </td>
              <td>These pages, with client-side search.</td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="ocd-domains">
        <h2>OCD domains in detail</h2>
        <p>
          Domain handling spans the Storefront, VAMOS, and Cloudflare, and is the most common source of support questions:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            When an OCD app is provisioned, VAMOS creates <code>&lt;slug&gt;-&lt;short-id&gt;.vaultscope.dev</code> in
            Cloudflare automatically. Customers can replace it in the Domains &amp; Routing tab.
          </li>
          <li>
            The Domain Add-On (€1.99/month, per account) adds five <code>*.vaultscope.dev</code> subdomains and unlimited
            custom domains.
          </li>
          <li>
            A custom domain needs <code>TXT _vaultscope-challenge.&lt;domain&gt;</code> with value{' '}
            <code>vs-verify=&lt;token&gt;</code>, plus a CNAME to <code>fsn1.vaultscope.dev</code> (or an A record to{' '}
            <code>176.9.0.167</code>). Verify succeeds only when both resolve.
          </li>
        </ul>
      </section>

      <section id="code-examples">
        <h2>Example: domain calls from the dashboard</h2>
        <p>
          This mirrors <code>src/pages/dashboard/OdpDetail.tsx</code>. Paths are relative to <code>/api</code>.
        </p>
        <CodeBlock
          language="ts"
          title="Add and verify a custom domain"
          code={`import { api } from '../../lib/api';

// Domains, allowance, and add-on status for one app
const domains = await api.get(\`/storefront/ocd/domains?service_id=\${serviceId}\`);

// Create the route; the response contains the TXT token to publish
const created = await api.post('/storefront/ocd/domains', {
  service_id: serviceId,
  domain_type: 'custom_domain',      // or 'vaultscope_subdomain'
  domain: 'cloud.example.com',
  target_port: 3005,                 // optional; detected when omitted
});

// After DNS is published: check TXT + CNAME and activate
await api.post(\`/storefront/ocd/domains/\${created.id}/verify\`, {
  set_as_primary_hostname: true,     // default true
});`}
        />
      </section>

      <section id="tech-stack">
        <h2>Stack</h2>
        <DocTable label="Storefront technology">
          <thead>
            <tr>
              <th>Part</th>
              <th>Choice</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>UI</td>
              <td>React 19, function components and hooks, routes lazy-loaded with <code>React.lazy</code></td>
            </tr>
            <tr>
              <td>Build</td>
              <td>Vite 8, TypeScript</td>
            </tr>
            <tr>
              <td>Styling</td>
              <td>
                Tailwind CSS 4 with CSS variables for dark and light themes; <code>clsx</code> and{' '}
                <code>tailwind-merge</code>
              </td>
            </tr>
            <tr>
              <td>Serving</td>
              <td>
                Caddy inside the container on <code>:3000</code>: static files, SPA fallback, legacy redirects, security
                headers. TLS is handled by the edge proxy in front.
              </td>
            </tr>
            <tr>
              <td>Tests and lint</td>
              <td>
                Vitest with Testing Library; oxlint
              </td>
            </tr>
          </tbody>
        </DocTable>
        <Callout type="warning" title="VITE_* variables are fixed at build time">
          Vite inlines <code>VITE_*</code> values when you run <code>npm run build</code> or <code>docker build</code>.
          Changing them on a running container has no effect; rebuild instead. See{' '}
          <Link to={path('/docs/systems/storefront/config')} className="vs-link">
            Configure
          </Link>
          .
        </Callout>
      </section>

      <DocPagination />
    </article>
  );
};
