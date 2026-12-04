import { useEffect } from 'react';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';

export const DocsMcpSystems = () => {
  useEffect(() => {
    document.title = 'VaultScope MCP Architecture — VaultScope Docs';
  }, []);

  const deployVariants = [
    {
      label: 'Docker Compose',
      language: 'bash',
      code: `# Production deployment on VaultScope-APP (/opt/vaultscope/VaultScope-MCP)
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build

# Verify health & discovery manifest
curl -fsS http://127.0.0.1:3002/health
curl -fsS https://mcp.vaultscope.dev/.well-known/mcp.json`,
    },
    {
      label: 'Caddy Edge',
      language: 'caddyfile',
      code: `mcp.vaultscope.dev {
\tencode gzip zstd
\treverse_proxy 10.20.10.81:3002 {
\t\tlb_try_duration 4s
\t\tflush_interval -1
\t}
}`,
    },
  ];

  return (
    <article>
      <DocHeader
        breadcrumbs={[
          { label: 'Systems', path: '/docs/systems' },
          { label: 'VaultScope MCP' },
        ]}
        title="VaultScope MCP Server Architecture"
        description="Stateless Streamable HTTP and stdio Model Context Protocol adapter backed by VAMOS Storefront APIs (`github.com/VaultScope/mcp`, GNU AGPL-3.0-only)."
      />

      <div className="space-y-12">
        <section id="overview" className="space-y-4 scroll-mt-28">
          <h2>1. Design &amp; Transport Isolation</h2>
          <p>
            <code>@vaultscope/mcp</code> lives in a standalone TypeScript repository (`VaultScope/mcp`, GNU `AGPL-3.0-only`) using `@modelcontextprotocol/sdk`. Every incoming `POST /mcp` request creates an isolated `McpServer` + `StreamableHTTPServerTransport` instance (`sessionIdGenerator: undefined`, `enableJsonResponse: true`), forwards the optional `Authorization: Bearer` header directly to `VaultScopeApiClient`, and disposes resources on response close.
          </p>

          <Callout type="info" title="Security Boundaries">
            Payload parsing enforces a 1 MiB ceiling (`MAX_BODY_BYTES`), tool parameters enforce strict Zod schemas including UUID format checks (`UUID_REGEX`), and HTTP requests use a 10s `AbortController` timeout. The MCP server never accesses `/api/admin/*` routes.
          </Callout>
        </section>

        <section id="network-topology" className="space-y-4 scroll-mt-28">
          <h2>2. Production Network Topology</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Layer</th>
                  <th>Endpoint / Container</th>
                  <th>Responsibility</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>DNS</td>
                  <td className="font-mono text-[var(--fg)]">mcp.vaultscope.dev -&gt; 176.9.0.171</td>
                  <td>Direct Cloudflare `A` record (`proxied: false`) to Edge proxy</td>
                </tr>
                <tr>
                  <td>Edge Proxy</td>
                  <td className="font-mono text-[var(--fg)]">VaultScope Storefront Edge (10.20.10.80)</td>
                  <td>Let&apos;s Encrypt TLS termination &amp; streaming proxy (`flush_interval -1`)</td>
                </tr>
                <tr>
                  <td>MCP Container</td>
                  <td className="font-mono text-[var(--fg)]">vaultscope-mcp (10.20.10.81:3002)</td>
                  <td>UFW-restricted to `10.20.10.80`; reaches VAMOS at `http://vaultscope-api:3000/api`</td>
                </tr>
              </tbody>
            </table>
          </div>

          <CodeBlock title="Deployment & Edge Proxy Config" variants={deployVariants} />
        </section>

        <DocPagination
          prev={{
            title: 'CAMOS Lifecycle',
            path: '/docs/systems/camos/lifecycle',
            category: 'CAMOS (Control Plane)',
          }}
        />
      </div>
    </article>
  );
};
