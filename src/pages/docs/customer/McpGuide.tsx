import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';

const CLIENT_CONFIG_VARIANTS = [
  {
    label: 'Streamable HTTP',
    language: 'json',
    code: `{
  "mcpServers": {
    "vaultscope": {
      "url": "https://mcp.vaultscope.dev/mcp",
      "headers": {
        "Authorization": "Bearer <OPTIONAL_VAULTSCOPE_STOREFRONT_JWT>"
      }
    }
  }
}`,
  },
  {
    label: 'Local stdio',
    language: 'bash',
    code: `# Clone AGPL-3.0-only MCP server repository and start stdio transport
git clone https://github.com/VaultScope/mcp.git
cd mcp
npm install && npm run build
VAULTSCOPE_API_URL="https://api.vaultscope.de/api" VAULTSCOPE_TOKEN="<OPTIONAL_JWT>" node dist/cli.js`,
  },
];

export const McpGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'AI & MCP Server Guide — VaultScope Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'AI & MCP Server' }]}
        title="VaultScope MCP Server"
        description="Connect AI assistants and IDE agents to VaultScope over Streamable HTTP (https://mcp.vaultscope.dev/mcp) or local stdio under GNU AGPL-3.0."
      />

      <div className="space-y-12">
        <section id="endpoints" className="space-y-4 scroll-mt-28">
          <h2>1. Hosted Endpoints &amp; Discovery</h2>
          <p>
            The official VaultScope Model Context Protocol (MCP) server exposes live product pricing, OCD template compatibility checks, platform docs, and optional authenticated container controls for your account.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-mono text-[var(--accent-bright)]">Streamable HTTP</div>
              <div className="text-xs font-mono text-[var(--fg)] break-all">https://mcp.vaultscope.dev/mcp</div>
              <p className="text-xs text-[var(--fg-muted)]">Primary JSON-RPC MCP transport (<code className="font-mono">POST</code> / <code className="font-mono">GET</code> / <code className="font-mono">DELETE</code>).</p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-mono text-[var(--accent-bright)]">Discovery Manifest</div>
              <div className="text-xs font-mono text-[var(--fg)] break-all">https://mcp.vaultscope.dev/.well-known/mcp.json</div>
              <p className="text-xs text-[var(--fg-muted)]">Transport capabilities and tool manifest (<code className="font-mono">protocolVersion: 2025-03-26</code>).</p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-mono text-[var(--accent-bright)]">Source &amp; License</div>
              <div className="text-xs font-mono text-[var(--fg)] break-all">github.com/VaultScope/mcp</div>
              <p className="text-xs text-[var(--fg-muted)]">Open-source (<code className="font-mono">AGPL-3.0-only</code>) with local <code className="font-mono">stdio</code> CLI mode.</p>
            </div>
          </div>
        </section>

        <section id="client-setup" className="space-y-4 scroll-mt-28">
          <h2>2. Client Configuration</h2>
          <p>
            Add VaultScope to any MCP-compatible client. Public catalog and template compatibility tools work without authentication; include your VaultScope Storefront JWT (<code className="font-mono">vs_token</code> from{' '}
            <Link
              to={getPath('/dashboard')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard
            </Link>
            ) only if you want an agent to read or control your own OCD containers.
          </p>

          <CodeBlock title="MCP Client Configuration" variants={CLIENT_CONFIG_VARIANTS} />

          <Callout type="info" title="Stateless Bearer Token Forwarding">
            The hosted MCP server does not store sessions, passwords, or JWTs on disk or in databases. Each incoming Bearer token is forwarded directly per request to the VAMOS Storefront API with strict UUID validation.
          </Callout>
        </section>

        <section id="available-tools" className="space-y-4 scroll-mt-28">
          <h2>3. Tools, Resources &amp; Prompts</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Tool</th>
                  <th>Auth</th>
                  <th>Purpose</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-mono text-[var(--fg)]">vaultscope_list_products</td>
                  <td>Public</td>
                  <td>Live retail plans (`odp`, `dedicated`, `storage`, `vps`) with specs &amp; EUR pricing</td>
                </tr>
                <tr>
                  <td className="font-mono text-[var(--fg)]">vaultscope_search_ocd_apps</td>
                  <td>Public</td>
                  <td>Search OCD app templates by keyword, category, managed hosting, or minimum tier</td>
                </tr>
                <tr>
                  <td className="font-mono text-[var(--fg)]">vaultscope_check_tier_compatibility</td>
                  <td>Public</td>
                  <td>Inspect CPU/RAM/disk requirements, SPDX license policy, and Pelican verification</td>
                </tr>
                <tr>
                  <td className="font-mono text-[var(--fg)]">vaultscope_get_platform_info</td>
                  <td>Public</td>
                  <td>Read structured platform documentation (`overview`, `ocd`, `pricing`, `domains`, `mcp`, `compliance`)</td>
                </tr>
                <tr>
                  <td className="font-mono text-[var(--fg)]">vaultscope_my_ocd_instances</td>
                  <td>Bearer JWT</td>
                  <td>List your active OCD containers and assigned endpoints</td>
                </tr>
                <tr>
                  <td className="font-mono text-[var(--fg)]">vaultscope_manage_ocd_power</td>
                  <td>Bearer JWT</td>
                  <td>Send `start`, `stop`, or `restart` power actions to an owned OCD container</td>
                </tr>
                <tr>
                  <td className="font-mono text-[var(--fg)]">vaultscope_list_my_domains</td>
                  <td>Bearer JWT</td>
                  <td>Inspect verified `*.vaultscope.dev` subdomains, custom domains, and account quota</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p>
            The server also exposes read-only resources (`vaultscope://catalog/products`, `vaultscope://ocd/templates`, `vaultscope://docs/overview`) and the `recommend-ocd-stack` interactive workflow prompt. For operators and self-hosters, see the{' '}
            <Link
              to={getPath('/docs/systems/mcp')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              MCP Systems Architecture Guide &rarr;
            </Link>
            .
          </p>
        </section>

        <DocPagination
          prev={{
            title: 'Support Desk',
            path: '/docs/customer/support',
            category: 'Billing & Support',
          }}
          next={{
            title: 'Troubleshooting & Reports',
            path: '/docs/customer/troubleshooting',
          }}
        />
      </div>
    </article>
  );
};
