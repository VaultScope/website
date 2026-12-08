import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const VamosLifecycle = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Upgrade and maintain VAMOS — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'VAMOS', path: '/docs/systems/vamos' }, { label: 'Upgrade & maintain' }]}
        title="Upgrade and maintain VAMOS"
        description="Upgrading safely when migrations run on startup, backing up and restoring the database, and removing an installation."
        projectKey="vamos"
      />

      <section id="upgrades">
        <h2>Upgrade</h2>
        <p>
          Take a backup first: a new release may apply migrations as soon as it starts, and they cannot be undone
          automatically. Installer setups can use <code>update.sh</code>, which backs up and updates all three apps (see{' '}
          <Link to={path('/docs/systems/storefront/lifecycle#upgrades')} className="vs-link">
            Storefront upgrades
          </Link>
          ). For the repository’s Compose file:
        </p>
        <CodeBlock
          language="bash"
          code={`cd /path/to/vamos
docker compose exec -T postgres pg_dump -U vaultscope -Fc vaultscope > pre-upgrade.dump

git fetch && git checkout <tag-or-commit>
docker compose up -d --build api       # postgres keeps running

docker compose logs --since 5m api | grep -E "migrations applied|error"
curl -fsS http://127.0.0.1:3000/api/health`}
        />
        <p>
          With systemd: <code>cargo build --release -p vaultscope-api</code>, then{' '}
          <code>sudo systemctl restart vaultscope-api</code>.
        </p>
      </section>

      <section id="migrations">
        <h2>Migrations</h2>
        <p>
          Migrations live in <code>crates/db/migrations</code> and are embedded in the binary. On every start VAMOS
          applies any that are missing, recorded in the <code>_sqlx_migrations</code> table, before it serves requests.
          A failed migration stops startup and the error is in the log.
        </p>
        <CodeBlock
          language="sql"
          title="Which migrations are applied"
          code={`SELECT version, description, installed_on, success
FROM _sqlx_migrations
ORDER BY version DESC
LIMIT 5;`}
        />
        <Callout type="warning" title="No down migrations">
          There are no revert scripts, so <code>sqlx migrate revert</code> does nothing useful. To go back, restore the
          backup you took before the upgrade and run the previous release.
        </Callout>
      </section>

      <section id="backups">
        <h2>Back up</h2>
        <p>
          Two things are needed to recover: a database dump and the <code>.env</code> file, especially{' '}
          <code>ENCRYPTION_KEY</code>. Without that key, encrypted credentials in the dump are unreadable. A scheduled,
          verified backup script is in the{' '}
          <Link to={path('/docs/runbooks#cron-backups')} className="vs-link">
            operations runbook
          </Link>
          .
        </p>
        <CodeBlock
          language="bash"
          code={`pg_dump --dbname="$DATABASE_URL" -Fc -f vaultscope_$(date +%Y%m%d_%H%M%S).dump
pg_restore --list vaultscope_*.dump > /dev/null && echo "dump readable"`}
        />
        <p>
          Also keep <code>UPLOADS_DIR</code> (ticket attachments, blog media) if you use them; they are files, not
          database rows.
        </p>
      </section>

      <section id="restore">
        <h2>Restore</h2>
        <CodeBlock
          language="bash"
          code={`# 1. Stop the API so nothing writes during the restore
docker compose stop api                # or: sudo systemctl stop vaultscope-api

# 2. Restore into the existing database
pg_restore --dbname="$DATABASE_URL" --clean --if-exists --no-owner vaultscope_YYYYMMDD_HHMMSS.dump

# 3. Start the API with the same ENCRYPTION_KEY as when the dump was taken
docker compose start api
curl -fsS http://127.0.0.1:3000/api/health`}
        />
        <p>
          <strong>Check it worked:</strong> sign in to CAMOS, open a recent customer, and confirm their services and
          invoices are there. Then open <strong>Settings</strong> and run <strong>Test Pelican API</strong>. If provider calls fail
          after a restore while the providers themselves are up, the key most likely does not match the dump.
        </p>
      </section>

      <section id="uninstallation">
        <h2>Remove</h2>
        <Callout type="warning" title="This deletes customer data">
          Dropping the database removes all customers, services, and invoices. Invoices may be subject to statutory
          retention; export what you must keep first.
        </Callout>
        <CodeBlock
          language="bash"
          code={`# Compose setup (-v also removes the database volume)
docker compose down -v

# systemd setup
sudo systemctl disable --now vaultscope-api
sudo rm /etc/systemd/system/vaultscope-api.service && sudo systemctl daemon-reload
dropdb vaultscope`}
        />
        <p>
          Installer setups: <code>uninstall.sh</code> removes the whole stack including volumes.
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
