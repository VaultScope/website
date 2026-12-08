import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const VamosInstall = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Install VAMOS — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'VAMOS', path: '/docs/systems/vamos' }, { label: 'Install' }]}
        title="Install VAMOS"
        description="Three ways to run the API: the repository’s Docker Compose file, a local cargo build, or the full-stack installer. All need PostgreSQL and two secrets."
        projectKey="vamos"
      />

      <Callout type="info" title="Before you start">
        VAMOS refuses to start without <code>DATABASE_URL</code>, <code>JWT_SECRET</code>, and{' '}
        <code>ENCRYPTION_KEY</code>. Migrations run automatically at startup; there is no separate migrate step. Variable
        details are in{' '}
        <Link to={path('/docs/systems/vamos/config')} className="vs-link">
          Configure
        </Link>
        .
      </Callout>

      <section id="docker-compose" className="mt-10">
        <h2>Docker Compose</h2>
        <p>
          The repository’s <code>docker-compose.yml</code> runs two services: <code>api</code> (published on{' '}
          <code>127.0.0.1:3000</code>) and <code>postgres</code> 16. Redis is not included; add it if you run more
          than one API instance.
        </p>
        <CodeBlock
          language="bash"
          code={`git clone https://github.com/VaultScope/vamos.git && cd vamos
cp .env.example .env

# Required secrets
sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -base64 64 | tr -d '\\n')|" .env
sed -i "s|^ENCRYPTION_KEY=.*|ENCRYPTION_KEY=$(openssl rand -hex 32)|" .env
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)" >> .env

docker compose up -d --build
docker compose logs -f api`}
        />
        <p>
          Compose builds <code>DATABASE_URL</code> from the <code>POSTGRES_*</code> values, so you do not need to set it
          in <code>.env</code> for this setup.
        </p>
      </section>

      <section id="cargo-build">
        <h2>Build and run with cargo</h2>
        <p>For development. You need a current stable Rust toolchain and a reachable PostgreSQL database.</p>
        <CodeBlock
          language="bash"
          code={`curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh    # if Rust is missing

createdb vaultscope
export DATABASE_URL=postgres://$USER@localhost:5432/vaultscope
export JWT_SECRET=$(openssl rand -base64 64 | tr -d '\\n')
export ENCRYPTION_KEY=$(openssl rand -hex 32)
export DEV_MODE=true          # local CORS defaults, OpenAPI at /api/docs

cargo run -p vaultscope-api    # migrates the database, then listens on :3000`}
        />
        <p>
          For a release binary use <code>cargo build --release -p vaultscope-api</code>; the result is{' '}
          <code>target/release/vaultscope-api</code>.
        </p>
      </section>

      <section id="systemd">
        <h2>Run as a systemd service</h2>
        <p>Without Docker, run the release binary under its own user:</p>
        <CodeBlock
          language="ini"
          title="/etc/systemd/system/vaultscope-api.service"
          code={`[Unit]
Description=VaultScope API (VAMOS)
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
User=vaultscope
Group=vaultscope
WorkingDirectory=/opt/vaultscope/vamos
EnvironmentFile=/opt/vaultscope/vamos/.env
ExecStart=/opt/vaultscope/vamos/target/release/vaultscope-api
Restart=on-failure
RestartSec=5s

NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/vaultscope/vamos/uploads

[Install]
WantedBy=multi-user.target`}
        />
        <CodeBlock
          language="bash"
          code={`sudo systemctl daemon-reload
sudo systemctl enable --now vaultscope-api
journalctl -u vaultscope-api -f`}
        />
        <p>
          <code>ReadWritePaths</code> must include the upload directory: <code>UPLOADS_DIR</code>, default{' '}
          <code>uploads</code> relative to the working directory.
        </p>
      </section>

      <section id="quickstart">
        <h2>Full stack with the installer</h2>
        <p>
          To install VAMOS together with the Storefront, CAMOS, PostgreSQL, Redis, nginx, and certificates, use{' '}
          <code>installer.sh</code> from the website repository. See{' '}
          <Link to={path('/docs/systems/storefront/install#quickstart')} className="vs-link">
            Install the full stack
          </Link>{' '}
          for what it asks and the Authentik note.
        </p>
        <CodeBlock
          language="bash"
          code={`curl -fsSLO https://raw.githubusercontent.com/VaultScope/website/main/installer.sh
less installer.sh
sudo bash installer.sh`}
        />
      </section>

      <section id="verification">
        <h2>Verify</h2>
        <CodeBlock
          language="bash"
          code={`curl -fsS http://127.0.0.1:3000/api/health
# {"status":"ok"}

# Public catalog answers (empty list on a fresh database)
curl -fsS http://127.0.0.1:3000/api/storefront/catalog`}
        />
        <p>
          The startup log should contain <code>database connected and migrations applied</code>,{' '}
          <code>job runner started</code>, and <code>billing runner started</code>. If it stops with a message about{' '}
          <code>ENCRYPTION_KEY</code> or <code>JWT_SECRET</code>, the value is missing or too short.
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
