import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocTable } from './components/DocTable';
import { DocPagination } from './components/DocPagination';
import { CodeBlock } from './components/CodeBlock';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

const SYSTEMS = [
  {
    id: 'storefront',
    name: 'Storefront',
    role: 'Public website and customer dashboard',
    stack: 'React 19, TypeScript, Vite 8, Tailwind CSS 4; served by Caddy',
    repo: 'VaultScope/website',
    guide: '/docs/systems/storefront',
  },
  {
    id: 'vamos',
    name: 'VAMOS',
    role: 'API, business logic, background workers, provider connectors',
    stack: 'Rust, Axum, Tokio, SQLx, PostgreSQL 16, optional Redis',
    repo: 'VaultScope/vamos',
    guide: '/docs/systems/vamos',
  },
  {
    id: 'camos',
    name: 'CAMOS',
    role: 'Staff console: products, customers, jobs, tickets, billing, settings',
    stack: 'React 19, TypeScript, Vite 8',
    repo: 'VaultScope/camos',
    guide: '/docs/systems/camos',
  },
  {
    id: 'mcp',
    name: 'MCP server',
    role: 'Model Context Protocol adapter for AI assistants (AGPL-3.0)',
    stack: 'Node.js, TypeScript, MCP SDK',
    repo: 'VaultScope/mcp',
    guide: '/docs/systems/mcp',
  },
];

export const DocsProjects = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Systems overview — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'Systems overview' }]}
        title="Systems overview"
        description="The four open-source systems behind VaultScope, how they connect, and the commands to build and test each one."
      />

      <section id="systems-list">
        <h2>The systems</h2>
        <dl className="vs-doc-rows">
          {SYSTEMS.map((s) => (
            <div key={s.id}>
              <dt>
                <Link to={path(s.guide)} className="vs-link">
                  {s.name}
                </Link>
              </dt>
              <dd>
                {s.role}.
                <span className="block mt-1 text-[0.9375rem]">
                  {s.stack} ·{' '}
                  <a href={`https://github.com/${s.repo}`} className="vs-link" target="_blank" rel="noreferrer">
                    {s.repo}
                  </a>
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p>
          Self-hosting? Start with <Link to={path('/docs/systems/vamos/install')} className="vs-link">Install VAMOS</Link>
          : the installer there sets up all three apps together. For the request path and job queue, see{' '}
          <Link to={path('/docs/architecture')} className="vs-link">
            Architecture
          </Link>
          .
        </p>
      </section>

      <section id="architecture-flow">
        <h2>How they connect</h2>
        <p>
          Every client goes through VAMOS. Storefront and MCP use <code>storefront</code>-audience credentials, CAMOS uses{' '}
          <code>admin</code> tokens, and only VAMOS talks to the database and providers.
        </p>
        <CodeBlock
          language="text"
          title="Data flow"
          code={`Storefront (customers) ──┐
MCP server (assistants) ─┤──HTTPS /api/storefront/*──┐
                         │                           ▼
CAMOS (staff) ───────────┴──HTTPS /api/admin/*──▶  VAMOS ──▶ PostgreSQL
                                                     │
                                                     ├──▶ Pelican panel + Wings  (OCD containers)
                                                     ├──▶ SFTPGo                 (SFTP Storage)
                                                     ├──▶ Hetzner Cloud, ReliableSite
                                                     ├──▶ Cloudflare DNS         (*.vaultscope.dev)
                                                     └──▶ Stripe                 (payments)`}
        />
      </section>

      <section id="sdk-examples">
        <h2>Calling the API</h2>
        <p>
          The same endpoints the Storefront uses are available to your own scripts with an API key. Two examples; the
          full list is in the{' '}
          <Link to={path('/docs/api')} className="vs-link">
            REST API reference
          </Link>
          .
        </p>
        <CodeBlock
          variants={[
            {
              label: 'curl',
              language: 'bash',
              code: `# Public: OCD app catalog
curl -sS https://api.vaultscope.de/api/storefront/ocd/apps

# With a key (scope: services): add a *.vaultscope.dev subdomain to an OCD app
curl -sS https://api.vaultscope.de/api/storefront/ocd/domains \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"service_id":"SERVICE_UUID","domain_type":"vaultscope_subdomain","domain":"my-cloud"}'`,
            },
            {
              label: 'TypeScript',
              language: 'ts',
              code: `const API = 'https://api.vaultscope.de/api/storefront';
const headers = {
  Authorization: \`Bearer \${process.env.VAULTSCOPE_API_KEY}\`,
  'Content-Type': 'application/json',
};

// Restart every running service on the account
const services = await fetch(\`\${API}/services\`, { headers }).then((r) => r.json());
for (const s of services.filter((s: any) => s.status === 'running')) {
  await fetch(\`\${API}/services/\${s.id}/restart\`, { method: 'POST', headers });
}`,
            },
          ]}
        />
      </section>

      <section id="lifecycle-summary">
        <h2>Build and test commands</h2>
        <DocTable label="Build and test commands per repository">
          <thead>
            <tr>
              <th>Task</th>
              <th>Storefront, CAMOS</th>
              <th>VAMOS</th>
              <th>MCP</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Install</td>
              <td>
                <code>npm i</code>
              </td>
              <td>Rust toolchain via rustup</td>
              <td>
                <code>npm install</code>
              </td>
            </tr>
            <tr>
              <td>Run locally</td>
              <td>
                <code>npm run dev</code> (Vite, proxies <code>/api</code>)
              </td>
              <td>
                <code>cargo run -p vaultscope-api</code>
              </td>
              <td>
                <code>npm run dev</code>
              </td>
            </tr>
            <tr>
              <td>Build</td>
              <td>
                <code>npm run build</code>
              </td>
              <td>
                <code>cargo build --release</code>
              </td>
              <td>
                <code>npm run build</code>
              </td>
            </tr>
            <tr>
              <td>Test</td>
              <td>
                <code>npx vitest run</code>
              </td>
              <td>
                <code>cargo test --workspace</code>
              </td>
              <td>
                <code>npm test</code>
              </td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <DocPagination />
    </article>
  );
};
