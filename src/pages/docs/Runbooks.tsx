import { useEffect } from 'react';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { CodeBlock } from './components/CodeBlock';

export const DocsRunbooks = () => {
  useEffect(() => {
    document.title = 'Production Operations Runbooks — VaultScope Docs';
  }, []);

  const cronScript = `#!/usr/bin/env bash
set -euo pipefail
umask 077

BACKUP_DIR="/var/backups/vaultscope"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="$BACKUP_DIR/vamos_backup_$TIMESTAMP.dump"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

# 1. Take compressed custom PostgreSQL dump (mode 0600 via umask 077)
pg_dump -U postgres -d vaultscope -Fc -f "$FILENAME"

# 2. Prune local backups older than 14 days
find "$BACKUP_DIR" -name "vamos_backup_*.dump" -mtime +14 -delete`;

  const jobSql = `-- Find all failed jobs in the last 24 hours
SELECT id, job_type, attempts, last_error, updated_at
FROM jobs
WHERE status = 'failed'
ORDER BY updated_at DESC
LIMIT 20;

-- Manually re-queue a stuck or failed job
UPDATE jobs
SET status = 'queued', attempts = 0, last_error = NULL, updated_at = NOW()
WHERE id = 'job_98a2f140';`;

  const journalSnippet = `# Stream live VAMOS API logs with error filtering
sudo journalctl -u vamos -f -p err..emerg

# Search for specific upstream provider errors
sudo journalctl -u vamos --since "1 hour ago" | grep -i "connector"`;

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'Runbooks' }]}
        title="Production Operations Runbooks"
        description="Standard operating procedures, disaster recovery scripts, job queue troubleshooting, and diagnostic workflows for on-call engineers."
      />

      <div className="space-y-12">
        <section id="cron-backups" className="space-y-4">
          <h2>1. Automated Database Backups</h2>
          <p>
            Save the following bash script to <code>/usr/local/bin/vaultscope-backup.sh</code> and configure executable permissions (<code>chmod +x</code>):
          </p>
          <CodeBlock
            code={cronScript}
            language="bash"
            title="/usr/local/bin/vaultscope-backup.sh"
          />
          <p>
            Install a nightly cron job under root crontab (<code>crontab -e</code>):
          </p>
          <CodeBlock
            code="0 2 * * * /usr/local/bin/vaultscope-backup.sh >> /var/log/vaultscope-backup.log 2>&1"
            language="cron"
            title="Nightly Backup Cron"
          />
        </section>

        <section id="job-triage" className="space-y-4">
          <h2>2. Job Queue Triage &amp; Failure Recovery</h2>
          <p>
            When an upstream cloud provider API suffers an outage, provisioning tasks will exhaust their retry quota and enter the <code>failed</code> state. Operators can inspect failed jobs in CAMOS under <strong>System &rarr; Job Queue</strong>, or query PostgreSQL directly:
          </p>
          <CodeBlock code={jobSql} language="sql" title="PostgreSQL Job Queue Diagnostics" />
        </section>

        <section id="ssl-certificates" className="space-y-4">
          <h2>3. SSL Certificate &amp; ACME Triage</h2>
          <p>
            Caddy automatically provisions Let&apos;s Encrypt certificates for the Storefront. If a certificate fails to renew:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Verify that port 80 and 443 are unobstructed by host firewalls: <code>sudo ufw status</code>.
            </li>
            <li>
              Verify DNS propagation for domain A and AAAA records: <code>dig +short A vaultscope.de</code>.
            </li>
            <li>
              Inspect Caddy internal TLS logs: <code>docker logs vaultscope-storefront | grep tls</code>.
            </li>
          </ul>
        </section>

        <section id="log-inspection" className="space-y-4">
          <h2>4. Telemetry &amp; Log Inspection</h2>
          <p>
            VAMOS utilizes Tokio&apos;s <code>tracing</code> ecosystem. Logs are emitted to standard output in structured JSON or human-readable format according to the <code>RUST_LOG</code> configuration:
          </p>
          <CodeBlock code={journalSnippet} language="bash" title="Systemd Journal Queries" />
        </section>

        <section id="incident-checklist" className="space-y-4">
          <h2>5. Incident Response Checklist</h2>
          <p>For Severity 1 Storefront or API outages, verify in order:</p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              Check VAMOS daemon status: <code>sudo systemctl status vamos</code>.
            </li>
            <li>
              Check PostgreSQL connection limit: <code>SELECT count(*) FROM pg_stat_activity;</code>.
            </li>
            <li>
              Check Redis memory consumption: <code>redis-cli info memory</code>.
            </li>
            <li>
              Check host disk space and inode exhaustion: <code>df -h &amp;&amp; df -i</code>.
            </li>
          </ol>
        </section>

        <DocPagination
          prev={{ title: 'VAMOS API Reference', path: '/docs/api' }}
          next={{ title: 'Systems Overview', path: '/docs/systems' }}
        />
      </div>
    </article>
  );
};
