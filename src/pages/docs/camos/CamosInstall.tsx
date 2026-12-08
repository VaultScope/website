import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const CamosInstall = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Install CAMOS — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'CAMOS', path: '/docs/systems/camos' }, { label: 'Install' }]}
        title="Install CAMOS"
        description="Run the staff console locally, build its nginx image, and put it behind a proxy. You need a running VAMOS and a staff account."
        projectKey="camos"
      />

      <section id="local-dev">
        <h2>Run locally</h2>
        <p>
          Node.js 22 and VAMOS on <code>http://localhost:3000</code>. The dev server proxies <code>/api</code> and{' '}
          <code>/uploads</code> there.
        </p>
        <CodeBlock
          language="bash"
          code={`git clone https://github.com/VaultScope/camos.git && cd camos
npm i
cp .env.example .env     # VITE_API_URL=http://localhost:3000/api
npm run dev`}
        />
        <p>
          With VAMOS in <code>DEV_MODE</code>, its CORS defaults allow <code>http://localhost:5173</code> and{' '}
          <code>:5174</code>. If the Storefront dev server already holds 5173, CAMOS gets 5174.
        </p>
      </section>

      <section id="docker">
        <h2>Build the image</h2>
        <p>
          The image builds with Node 22 and serves the result with unprivileged nginx on port <code>8080</code>. Bake in
          the public API URL:
        </p>
        <CodeBlock
          language="bash"
          code={`docker build -t vaultscope-admin \\
  --build-arg VITE_API_URL=https://api.example.com/api .

docker run -d --name vaultscope-admin --restart unless-stopped \\
  --read-only --tmpfs /var/cache/nginx --tmpfs /tmp \\
  -p 127.0.0.1:8081:8080 vaultscope-admin`}
        />
        <Callout type="warning" title="Edit the Content-Security-Policy for your domain">
          <code>nginx.conf</code> allows API calls only to the VaultScope production domains (<code>connect-src</code>
          ). On another domain, add your API origin there before building, or every request is blocked by the browser.
          Also add the CAMOS origin to <code>CORS_ORIGINS</code> in VAMOS.
        </Callout>
      </section>

      <section id="nginx">
        <h2>Put it behind a proxy</h2>
        <p>
          The container speaks plain HTTP. Terminate TLS on the host and restrict who can reach it: the container does no
          IP filtering.
        </p>
        <CodeBlock
          language="nginx"
          title="/etc/nginx/sites-available/admin.example.com"
          code={`server {
    listen 443 ssl http2;
    server_name admin.example.com;

    ssl_certificate     /etc/letsencrypt/live/admin.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/admin.example.com/privkey.pem;

    # Staff only: office or VPN ranges
    allow 203.0.113.0/24;
    deny  all;

    location / {
        proxy_pass http://127.0.0.1:8081;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}`}
        />
      </section>

      <section id="quickstart">
        <h2>With the full-stack installer</h2>
        <p>
          <code>installer.sh</code> builds CAMOS with <code>VITE_API_URL=https://&lt;api domain&gt;/api</code> and
          creates the nginx site for the admin domain. See{' '}
          <Link to={path('/docs/systems/storefront/install#quickstart')} className="vs-link">
            Install the full stack
          </Link>
          .
        </p>
      </section>

      <section id="verification">
        <h2>Verify</h2>
        <CodeBlock
          language="bash"
          code={`curl -sI https://admin.example.com/ | head -n 1                 # 200
curl -sI https://admin.example.com/ | grep -i content-security-policy`}
        />
        <p>
          Then sign in with a staff account. If the login form shows a network error, open the browser console: a CSP
          or CORS message means the API origin is missing from <code>nginx.conf</code> or <code>CORS_ORIGINS</code>.
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
