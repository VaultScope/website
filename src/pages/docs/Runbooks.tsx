import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';
import { useDocsTitle } from './useDocsLocale';

export const DocsRunbooks = () => {
  useDocsTitle('Operations runbooks — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'Operations runbooks' }]}
        title="Operations runbooks"
        description="Procedures for the Docker-based production stack: database backups, failed provisioning jobs, logs, TLS checks, and an outage checklist."
      />

      <Callout type="info" title="Assumptions">
        Commands assume the production compose file (containers <code>vaultscope-api</code>,{' '}
        <code>vaultscope-storefront</code>, <code>vaultscope-admin</code>) and that <code>DATABASE_URL</code> in your
        shell points at the same database VAMOS uses.
      </Callout>

      <section id="cron-backups" className="mt-10">
        <h2>Database backups</h2>
        <p>
          Save as <code>/usr/local/bin/vaultscope-backup.sh</code>, make it executable with <code>chmod +x</code>, and run
          it once by hand before scheduling it.
        </p>
        <CodeBlock
          language="bash"
          title="/usr/local/bin/vaultscope-backup.sh"
          code={`#!/usr/bin/env bash
set -euo pipefail
umask 077

BACKUP_DIR="/var/backups/vaultscope"
FILE="$BACKUP_DIR/vaultscope_$(date +%Y%m%d_%H%M%S).dump"
mkdir -p "$BACKUP_DIR"

# Custom-format dump: compressed, restorable table by table with pg_restore
pg_dump --dbname="$DATABASE_URL" -Fc -f "$FILE"

# Fail loudly if the dump is unreadable
pg_restore --list "$FILE" > /dev/null

# Keep 14 days locally; copy off-host as well (e.g. rclone to SFTP Storage)
find "$BACKUP_DIR" -name 'vaultscope_*.dump' -mtime +14 -delete`}
        />
        <CodeBlock
          language="cron"
          title="crontab -e (root)"
          code={`DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/vaultscope
0 2 * * * /usr/local/bin/vaultscope-backup.sh >> /var/log/vaultscope-backup.log 2>&1`}
        />
        <p>
          <strong>Verify:</strong> restore the latest dump into a scratch database at least monthly (
          <code>createdb vs_restore_test &amp;&amp; pg_restore -d vs_restore_test FILE</code>). A backup you have never
          restored is not a backup.
        </p>
      </section>

      <section id="job-triage">
        <h2>Failed provisioning jobs</h2>
        <p>
          When a provider API is down, jobs retry until <code>attempts</code> reaches <code>max_attempts</code> and then
          stay <code>failed</code>. Fix the cause first, then retry:
        </p>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            In CAMOS, open <strong>Provisioning Queue</strong> (<code>/jobs</code>, needs the <code>jobs.view</code>{' '}
            permission). Read the error of the failed job.
          </li>
          <li>
            Select retry, or call <code>POST /api/admin/jobs/{'{id}'}/retry</code>. To give up on a job, use cancel (
            <code>POST /api/admin/jobs/{'{id}'}/cancel</code>).
          </li>
          <li>Confirm the job moves to <code>completed</code> and the service to <code>running</code>.</li>
        </ol>
        <p>To look at the queue directly (read-only):</p>
        <CodeBlock
          language="sql"
          title="Recent failed jobs"
          code={`SELECT id, task, target_api, service_id, attempts, max_attempts,
       error, scheduled_at, completed_at
FROM jobs
WHERE status = 'failed'
  AND created_at > now() - interval '24 hours'
ORDER BY created_at DESC
LIMIT 20;`}
        />
        <Callout type="warning" title="Prefer the retry endpoint over SQL">
          Editing rows skips the checks the retry endpoint performs. If you must, change only <code>status</code> to{' '}
          <code>'queued'</code> and <code>attempts</code> to <code>0</code> for a single id, and note it in the incident.
        </Callout>
      </section>

      <section id="log-inspection">
        <h2>Logs</h2>
        <p>
          VAMOS logs to stdout through <code>tracing</code>. The level comes from <code>RUST_LOG</code> (default{' '}
          <code>info</code>); for example <code>RUST_LOG=info,vaultscope_jobs=debug</code> adds detail for workers only.
        </p>
        <CodeBlock
          language="bash"
          code={`# Follow API and worker logs
docker logs -f --since 15m vaultscope-api

# Errors and connector failures in the last hour
docker logs --since 1h vaultscope-api 2>&1 | grep -iE "error|connector"

# Front ends (static servers)
docker logs --since 1h vaultscope-storefront
docker logs --since 1h vaultscope-admin`}
        />
      </section>

      <section id="ssl-certificates">
        <h2>TLS certificates</h2>
        <p>
          Certificates are issued by the edge reverse proxy in front of the containers, not by the containers themselves.
          If a certificate is expired or wrong:
        </p>
        <CodeBlock
          language="bash"
          code={`# What is actually served, and until when
echo | openssl s_client -connect vaultscope.de:443 -servername vaultscope.de 2>/dev/null \\
  | openssl x509 -noout -subject -enddate

# DNS must point at this host for ACME HTTP-01 to succeed
dig +short A vaultscope.de
dig +short AAAA vaultscope.de`}
        />
        <p>
          Ports 80 and 443 must be reachable from the internet for HTTP-01 challenges. Then check the edge proxy’s own
          logs for ACME errors.
        </p>
      </section>

      <section id="incident-checklist">
        <h2>Outage checklist</h2>
        <p>Work top to bottom; each step narrows where the fault is.</p>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            API alive? <code>curl -fsS https://api.vaultscope.de/api/health</code> should print{' '}
            <code>{'{"status":"ok"}'}</code>.
          </li>
          <li>
            Containers up and not restarting? <code>docker ps --filter name=vaultscope</code>
          </li>
          <li>
            Recent errors? <code>docker logs --since 10m vaultscope-api</code>
          </li>
          <li>
            Database reachable and not saturated?{' '}
            <code>psql "$DATABASE_URL" -c "SELECT count(*) FROM pg_stat_activity;"</code>
          </li>
          <li>
            Disk or inodes full? <code>df -h; df -i</code>
          </li>
          <li>
            Redis (only if configured): <code>redis-cli ping</code>. VAMOS keeps running without Redis but logs a warning.
          </li>
          <li>
            Update the public status page at <code>status.vaultscope.de</code> once the impact is clear.
          </li>
        </ol>
      </section>

      <DocPagination />
    </article>
  );
};
