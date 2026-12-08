import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

const ROLES: Array<[string, string]> = [
  ['Owner', 'Every permission (*).'],
  ['Support', 'customers.view, services.view, tickets.view, tickets.reply, tickets.manage'],
  ['Billing', 'customers.view and the invoices.* permissions, among others'],
  ['Technical', 'services.view, services.power, services.manage, and related service permissions'],
];

export const CamosConfig = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Configure CAMOS — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'CAMOS', path: '/docs/systems/camos' }, { label: 'Configure' }]}
        title="Configure CAMOS"
        description="Build variables, product fields, runtime provider settings, staff roles and permissions, and how staff sessions end."
        projectKey="camos"
      />

      <section id="env-matrix">
        <h2>Build variables</h2>
        <p>
          CAMOS reads four variables, all at build time. There are no Authentik or OIDC settings; staff sign in through
          VAMOS.
        </p>
        <DocTable label="CAMOS build variables">
          <thead>
            <tr>
              <th>Variable</th>
              <th>Default</th>
              <th>Effect</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>VITE_API_URL</code>
              </td>
              <td>
                <code>/api</code>
              </td>
              <td className="min-w-[16rem]">
                VAMOS base URL. The image’s nginx does not proxy <code>/api</code>, so in production use an absolute URL
                or route <code>/api</code> to VAMOS on the edge proxy.
              </td>
            </tr>
            <tr>
              <td>
                <code>VITE_SENTRY_DSN</code>, <code>VITE_SENTRY_ENVIRONMENT</code>, <code>VITE_SENTRY_RELEASE</code>
              </td>
              <td>unset, production, unset</td>
              <td>Error reporting.</td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="product-creation">
        <h2>Product fields</h2>
        <p>
          The steps are in the{' '}
          <Link to={path('/docs/systems/camos#product-creation')} className="vs-link">
            CAMOS overview
          </Link>
          . The fields map to the <code>products</code> table:
        </p>
        <CodeBlock
          language="json"
          title="POST /api/admin/products (OCD plan)"
          code={`{
  "name": "OCD Standard",
  "category": "odp",
  "provider": "ocd_engine",
  "target": "ocd-standard",
  "price": 5.99,
  "cost": 3.50,
  "setup_fee": 0,
  "stock": -1,
  "user_limit": 0,
  "billing_cycle": "monthly",
  "hidden": true,
  "trial_days": 0,
  "specs": {
    "cpu": "2 vCPU (shared)", "cpu_pct": 200,
    "ram": "4 GB", "ram_mb": 4096,
    "disk": "40 GB", "disk_mb": 40960,
    "pelican_egg_id": 1
  }
}`}
        />
        <p>
          Human-readable <code>specs</code> values (<code>cpu</code>, <code>ram</code>, <code>disk</code>) are shown to
          customers; the numeric ones are what the OCD engine enforces. Keep them in agreement.
        </p>
      </section>

      <section id="pelican-cloudflare">
        <h2>Runtime provider settings</h2>
        <p>
          Settings saved on the <strong>Settings</strong> page override the matching VAMOS environment variables without a
          restart. The keys and their meaning are listed in the{' '}
          <Link to={path('/docs/systems/camos#pelican-cloudflare-settings')} className="vs-link">
            CAMOS overview
          </Link>{' '}
          and{' '}
          <Link to={path('/docs/systems/vamos/config#pelican-cloudflare')} className="vs-link">
            VAMOS provider variables
          </Link>
          . Use <strong>Test Pelican API</strong> after every change.
        </p>
      </section>

      <section id="rbac-roles">
        <h2>Roles and permissions</h2>
        <p>
          Each staff member has one role; a role is a list of permission strings, managed under <strong>Staff</strong>{' '}
          (needs <code>rbac.manage</code>). VAMOS checks the permission on every admin request. The default roles:
        </p>
        <dl className="vs-doc-rows">
          {ROLES.map(([role, perms]) => (
            <div key={role}>
              <dt>{role}</dt>
              <dd>{perms}</dd>
            </div>
          ))}
        </dl>
        <p>
          Permissions follow the pattern <code>area.action</code>, for example <code>customers.impersonate</code>,{' '}
          <code>services.terminate</code>, <code>settings.manage</code>, <code>staff.manage</code>, or{' '}
          <code>tax.manage</code>. Give new staff the narrowest role that covers their work.
        </p>
        <Callout type="warning" title="The first staff account">
          There is currently no installer step or command that creates the first staff account with a password, and the
          Staff page itself needs an existing account. Treat this as a known gap: the account has to be created directly
          in the database by whoever operates it. Do not reuse the test accounts some development databases contain.
        </Callout>
      </section>

      <section id="session-timeout">
        <h2>Staff sessions</h2>
        <p>
          CAMOS stores the staff token in <code>localStorage</code> (<code>vs_admin_token</code>). A session ends when:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            the token expires (<code>JWT_EXPIRATION_SECS</code> in VAMOS, default 24 hours);
          </li>
          <li>
            the staff member signs out, which increments their <code>auth_version</code> and invalidates every token they
            hold;
          </li>
          <li>an administrator resets or disables the account.</li>
        </ul>
        <Callout type="info" title="Session Timeout setting">
          The <strong>Session Timeout (min)</strong> field on the Settings page is saved but not enforced by CAMOS or
          VAMOS today. Shorten <code>JWT_EXPIRATION_SECS</code> if you need shorter sessions; note that it applies to
          customers too.
        </Callout>
      </section>

      <DocPagination />
    </article>
  );
};
