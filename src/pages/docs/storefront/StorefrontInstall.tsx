import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const StorefrontInstall = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Install the Storefront — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'Storefront', path: '/docs/systems/storefront' }, { label: 'Install' }]}
        title="Install the Storefront"
        description="Run it locally against a VAMOS instance, build the production image, or install the whole stack with the installer."
        projectKey="storefront"
      />

      <section id="local-dev">
        <h2>Run locally</h2>
        <p>
          You need Node.js 22 (the version the Dockerfile builds with) and a VAMOS API on{' '}
          <code>http://localhost:3000</code>. The Vite dev server proxies <code>/api</code> there.
        </p>
        <CodeBlock
          language="bash"
          code={`git clone https://github.com/VaultScope/website.git && cd website
npm i
cp .env.example .env     # VITE_API_URL=http://localhost:3000/api
npm run dev`}
        />
        <p>
          <strong>Check it worked:</strong> open the URL Vite prints (normally <code>http://localhost:5173</code>). The
          infrastructure pages list plans only when the API answers; an empty catalog with an error means the API is not
          reachable.
        </p>
      </section>

      <section id="docker">
        <h2>Build the production image</h2>
        <p>
          The <code>Dockerfile</code> builds on <code>node:22-slim</code> and runs Caddy on port <code>3000</code> inside
          the container, plus a small Node server on <code>127.0.0.1:3100</code> that renders social preview images.
          Caddy forwards <code>/api/*</code> to <code>vaultscope-api:3000</code>, so the default{' '}
          <code>VITE_API_URL=/api</code> works when both containers share a Docker network.
        </p>
        <CodeBlock
          language="bash"
          code={`docker build -t vaultscope-storefront \\
  --build-arg VITE_STRIPE_PUBLISHABLE_KEY=pk_live_... \\
  .

# Join the network the vaultscope-api container is on
# (vaultscope-prod when VAMOS runs from docker-compose.prod.yml)
docker run -d --name vaultscope-storefront --restart unless-stopped \\
  --network vaultscope-prod \\
  -p 127.0.0.1:3000:3000 \\
  vaultscope-storefront`}
        />
        <Callout type="warning" title="Build arguments, not runtime variables">
          <code>VITE_*</code> values are compiled into the JavaScript. Pass them with <code>--build-arg</code>;{' '}
          <code>docker run -e</code> has no effect on them. All options are in{' '}
          <Link to={path('/docs/systems/storefront/config')} className="vs-link">
            Configure
          </Link>
          .
        </Callout>
      </section>

      <section id="quickstart">
        <h2>Install the full stack</h2>
        <p>
          <code>installer.sh</code> in the website repository installs Storefront, VAMOS, CAMOS, PostgreSQL, and Redis
          with Docker Compose under <code>/opt/vaultscope</code>, then sets up nginx with Let’s Encrypt certificates on
          the host. It asks for your domains (storefront, <code>api.</code>, <code>admin.</code>), a certificate email,
          and database name and user, and generates the JWT secret and encryption key.
        </p>
        <CodeBlock
          language="bash"
          code={`curl -fsSLO https://raw.githubusercontent.com/VaultScope/website/main/installer.sh
less installer.sh          # read it: it runs as root
sudo bash installer.sh`}
        />
        <Callout type="info" title="About the Authentik questions">
          The installer also asks for Authentik OIDC settings. VAMOS stores them but does not use them for sign-in (see{' '}
          <Link to={path('/docs/authentik#backend-config')} className="vs-link">
            Authentication
          </Link>
          ). The header comment mentions an <code>installer.sh.sha256</code> file; the repository does not currently
          publish one, so review the script instead.
        </Callout>
      </section>

      <section id="systemd">
        <h2>Serve the build without Docker</h2>
        <p>
          Run <code>npm run build</code> and serve <code>dist/</code> with any web server that falls back to{' '}
          <code>index.html</code> for unknown paths. A minimal Caddy site:
        </p>
        <CodeBlock
          language="caddyfile"
          title="/etc/caddy/Caddyfile"
          code={`shop.example.com {
\tencode gzip zstd
\troot * /var/www/vaultscope/dist

\thandle /api/* {
\t\treverse_proxy 127.0.0.1:8000    # VAMOS
\t}
\thandle {
\t\ttry_files {path} /index.html
\t\tfile_server
\t}
}`}
        />
        <p>
          The repository’s own <code>Caddyfile</code> adds the security headers, legacy redirects, and asset caching
          rules; copy what you need from it.
        </p>
      </section>

      <section id="verification">
        <h2>Verify</h2>
        <CodeBlock
          language="bash"
          code={`# SPA served (expect 200 and text/html), deep links fall back to index.html
curl -sI https://shop.example.com/ | head -n 1
curl -sI https://shop.example.com/docs/customer/ordering | grep -i content-type

# API reachable through the same origin
curl -fsS https://shop.example.com/api/health    # {"status":"ok"}`}
        />
      </section>

      <DocPagination />
    </article>
  );
};
