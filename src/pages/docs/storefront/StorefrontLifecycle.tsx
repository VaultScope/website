import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';
import { useDocsTitle } from '../useDocsLocale';

export const StorefrontLifecycle = () => {
  useDocsTitle('Upgrade and maintain the Storefront — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'Storefront', path: '/docs/systems/storefront' }, { label: 'Upgrade & maintain' }]}
        title="Upgrade and maintain the Storefront"
        description="Updating an installer-managed stack or a single image, switching versions without downtime, rolling back, and removing it."
        projectKey="storefront"
      />

      <section id="upgrades">
        <h2>Upgrade</h2>
        <h3>Installed with installer.sh</h3>
        <p>
          <code>update.sh</code> updates all three apps together. It takes a database dump and a file backup into{' '}
          <code>/opt/vaultscope/backups</code> first, aborts if the dump fails, pulls each repository, rebuilds, and
          waits for the containers to report healthy.
        </p>
        <CodeBlock
          language="bash"
          code={`cd /opt/vaultscope/website
sudo ./update.sh              # or --branch=main, --dev`}
        />
        <h3>Single image</h3>
        <CodeBlock
          language="bash"
          code={`git fetch && git checkout <tag-or-commit>
docker build -t vaultscope-storefront:<tag> --build-arg VITE_API_URL=/api .

docker rm -f vaultscope-storefront
docker run -d --name vaultscope-storefront --restart unless-stopped \\
  --network vaultscope-prod -p 127.0.0.1:3000:3000 vaultscope-storefront:<tag>`}
        />
        <p>
          <strong>Check it worked:</strong> <code>docker ps</code> shows the container as <code>healthy</code> (the image
          checks both Caddy and the preview-image server), and the site loads in a private window.
        </p>
      </section>

      <section id="zero-downtime">
        <h2>Switch without downtime</h2>
        <p>
          The Storefront holds no state, so two versions can run side by side. Start the new one on another local port,
          check it, then point the edge proxy at it:
        </p>
        <CodeBlock
          language="bash"
          code={`docker run -d --name vaultscope-storefront-next --network vaultscope-prod \\
  -p 127.0.0.1:3010:3000 vaultscope-storefront:<tag>
curl -sI http://127.0.0.1:3010/ | head -n 1

# change the upstream to 127.0.0.1:3010 in the edge proxy, then reload it
sudo nginx -t && sudo systemctl reload nginx      # installer setups use nginx

docker rm -f vaultscope-storefront`}
        />
        <Callout type="info" title="Visitors with an open tab">
          After a deploy, old chunk names return 404. The app detects a failed chunk load and reloads once (with a
          cooldown) to pick up the new build, so no manual cache purge is needed.
        </Callout>
      </section>

      <section id="backups">
        <h2>What to back up</h2>
        <p>
          Nothing in the Storefront container is unique: customer data lives in VAMOS. Keep your build inputs (the{' '}
          <code>.env</code> or build arguments, and any Caddyfile changes) in version control or with your secrets. On
          installer setups, <code>/etc/vaultscope</code> and the edge proxy configuration are the parts worth saving;
          certbot can re-issue certificates.
        </p>
      </section>

      <section id="rollback">
        <h2>Roll back</h2>
        <p>Keep the previous image tag until the new release has run for a while:</p>
        <CodeBlock
          language="bash"
          code={`docker rm -f vaultscope-storefront
docker run -d --name vaultscope-storefront --restart unless-stopped \\
  --network vaultscope-prod -p 127.0.0.1:3000:3000 vaultscope-storefront:<previous-tag>`}
        />
        <p>
          Rolling back the Storefront alone is safe as long as it does not depend on API endpoints that the matching VAMOS
          release introduced.
        </p>
      </section>

      <section id="uninstallation">
        <h2>Remove</h2>
        <p>
          On installer setups, <code>uninstall.sh</code> asks for confirmation, stops the stack, removes the nginx sites,
          and deletes <code>/opt/vaultscope</code> and <code>/etc/vaultscope</code>. That removes VAMOS and its database
          too: take a backup first.
        </p>
        <CodeBlock
          language="bash"
          code={`# Whole stack (installer)
sudo /opt/vaultscope/website/uninstall.sh

# Storefront container only
docker rm -f vaultscope-storefront && docker rmi vaultscope-storefront`}
        />
      </section>

      <DocPagination />
    </article>
  );
};
