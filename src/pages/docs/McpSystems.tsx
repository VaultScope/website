import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { DocTable } from './components/DocTable';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

export const DocsMcpSystems = () => {
  const { path } = useDocsLocale();
  useDocsTitle('MCP architecture — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'MCP architecture' }]}
        title="MCP architecture"
        description="How the stateless MCP server isolates requests, where it runs in production, and how to run your own. For connecting a client, see the customer MCP guide."
      />

      <section id="overview">
        <h2>Design and request isolation</h2>
        <p>
          <code>@vaultscope/mcp</code> (repository <code>VaultScope/mcp</code>, AGPL-3.0-only) is built on{' '}
          <code>@modelcontextprotocol/sdk</code>. It holds no state between requests:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Each <code>POST /mcp</code> creates a fresh <code>McpServer</code> and{' '}
            <code>StreamableHTTPServerTransport</code> (<code>sessionIdGenerator: undefined</code>,{' '}
            <code>enableJsonResponse: true</code>) and disposes both when the response closes.
          </li>
          <li>
            The optional <code>Authorization: Bearer</code> header is passed to the VAMOS client for that request only.
            Session JWTs and <code>vs_live_</code> API keys both work; nothing is written to disk.
          </li>
          <li>
            The server calls only <code>/api/storefront/*</code>, never <code>/api/admin/*</code>.
          </li>
        </ul>
        <DocTable label="MCP server limits">
          <thead>
            <tr>
              <th>Limit</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Request body</td>
              <td>
                1 MiB (<code>MAX_BODY_BYTES</code>)
              </td>
            </tr>
            <tr>
              <td>Upstream timeout</td>
              <td>10 s per VAMOS call</td>
            </tr>
            <tr>
              <td>ID parameters</td>
              <td>Validated as UUIDs before any request is made</td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="network-topology">
        <h2>Production network path</h2>
        <DocTable label="Production network path">
          <thead>
            <tr>
              <th>Layer</th>
              <th>Endpoint</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>DNS</td>
              <td>
                <code>mcp.vaultscope.dev</code> → <code>176.9.0.171</code>
              </td>
              <td className="min-w-[14rem]">Cloudflare A record, not proxied.</td>
            </tr>
            <tr>
              <td>Edge proxy</td>
              <td>
                <code>10.20.10.80</code>
              </td>
              <td>Caddy: Let’s Encrypt TLS and streaming reverse proxy.</td>
            </tr>
            <tr>
              <td>MCP container</td>
              <td>
                <code>vaultscope-mcp</code> on <code>10.20.10.81:3002</code>
              </td>
              <td>
                Firewalled to the edge proxy. Reaches VAMOS at <code>http://vaultscope-api:3000/api</code>.
              </td>
            </tr>
          </tbody>
        </DocTable>
        <CodeBlock
          language="caddyfile"
          title="Edge proxy site block"
          code={`mcp.vaultscope.dev {
\tencode gzip zstd
\treverse_proxy 10.20.10.81:3002 {
\t\tlb_try_duration 4s
\t\tflush_interval -1    # do not buffer streamed responses
\t}
}`}
        />
      </section>

      <section id="self-host">
        <h2>Run your own</h2>
        <CodeBlock
          language="bash"
          code={`git clone https://github.com/VaultScope/mcp.git && cd mcp

# Local compose binds to 127.0.0.1:3002
docker compose up -d --build

# Point it at another VAMOS (default: https://api.vaultscope.de/api)
# VAULTSCOPE_API_URL=https://api.example.com/api docker compose up -d

curl -fsS http://127.0.0.1:3002/health
curl -fsS http://127.0.0.1:3002/.well-known/mcp.json`}
        />
        <p>
          <strong>Verify:</strong> <code>/health</code> responds and the manifest lists seven tools. Then follow the
          client setup in the{' '}
          <Link to={path('/docs/customer/mcp#client-setup')} className="vs-link">
            customer MCP guide
          </Link>{' '}
          with your own URL.
        </p>
        <Callout type="info" title="Production overrides">
          <code>docker-compose.prod.yml</code> binds to <code>VAULTSCOPE_MCP_BIND_ADDR</code> (default{' '}
          <code>10.20.10.81</code>) and sets <code>VAULTSCOPE_API_URL</code> to the internal VAMOS address. Use it with{' '}
          <code>docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build</code>.
        </Callout>
      </section>

      <DocPagination />
    </article>
  );
};
