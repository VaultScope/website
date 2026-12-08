import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const CamosLifecycle = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Upgrade and maintain CAMOS — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'CAMOS', path: '/docs/systems/camos' }, { label: 'Upgrade & maintain' }]}
        title="Upgrade and maintain CAMOS"
        description="CAMOS is a static build with no state of its own, so upgrades are a rebuild and rollbacks are a tag switch."
        projectKey="camos"
      />

      <section id="upgrades">
        <h2>Upgrade</h2>
        <p>
          Upgrade VAMOS first when a release needs new admin endpoints. Installer setups use <code>update.sh</code> (see{' '}
          <Link to={path('/docs/systems/storefront/lifecycle#upgrades')} className="vs-link">
            Storefront upgrades
          </Link>
          ). Standalone:
        </p>
        <CodeBlock
          language="bash"
          code={`git fetch && git checkout <tag-or-commit>
docker build -t vaultscope-admin:<tag> --build-arg VITE_API_URL=https://api.example.com/api .

docker rm -f vaultscope-admin
docker run -d --name vaultscope-admin --restart unless-stopped \\
  --read-only --tmpfs /var/cache/nginx --tmpfs /tmp \\
  -p 127.0.0.1:8081:8080 vaultscope-admin:<tag>`}
        />
      </section>

      <section id="cache">
        <h2>Caching after a deploy</h2>
        <p>
          <code>nginx.conf</code> serves <code>index.html</code> without caching and the hashed files in{' '}
          <code>/assets/</code> with long-lived cache headers. New builds have new file names, so staff get the new version
          on their next page load. Nothing needs purging; if your edge proxy or a CDN caches HTML, exclude{' '}
          <code>index.html</code>.
        </p>
      </section>

      <section id="backups">
        <h2>What to back up</h2>
        <p>
          Nothing in the container. All data CAMOS shows lives in VAMOS; back up the database and{' '}
          <code>ENCRYPTION_KEY</code> as described in{' '}
          <Link to={path('/docs/systems/vamos/lifecycle#backups')} className="vs-link">
            VAMOS backups
          </Link>
          . Keep your <code>nginx.conf</code> changes (CSP) in version control.
        </p>
      </section>

      <section id="rollback">
        <h2>Roll back</h2>
        <CodeBlock
          language="bash"
          code={`docker rm -f vaultscope-admin
docker run -d --name vaultscope-admin --restart unless-stopped \\
  --read-only --tmpfs /var/cache/nginx --tmpfs /tmp \\
  -p 127.0.0.1:8081:8080 vaultscope-admin:<previous-tag>`}
        />
      </section>

      <section id="uninstallation">
        <h2>Remove</h2>
        <CodeBlock
          language="bash"
          code={`docker rm -f vaultscope-admin && docker rmi vaultscope-admin
sudo rm /etc/nginx/sites-enabled/admin.example.com && sudo systemctl reload nginx`}
        />
        <p>Removing CAMOS does not affect VAMOS or customer data.</p>
      </section>

      <DocPagination />
    </article>
  );
};
