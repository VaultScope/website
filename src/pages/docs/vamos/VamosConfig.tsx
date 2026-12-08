import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

type Row = [name: string, def: string, effect: string];

const Rows = ({ label, rows }: { label: string; rows: Row[] }) => (
  <DocTable label={label}>
    <thead>
      <tr>
        <th>Variable</th>
        <th>Default</th>
        <th>Effect</th>
      </tr>
    </thead>
    <tbody>
      {rows.map(([name, def, effect]) => (
        <tr key={name}>
          <td>
            <code>{name}</code>
          </td>
          <td className="min-w-[7rem]">{def}</td>
          <td className="min-w-[16rem]">{effect}</td>
        </tr>
      ))}
    </tbody>
  </DocTable>
);

const CORE: Row[] = [
  ['DATABASE_URL', 'required', 'PostgreSQL connection string.'],
  ['JWT_SECRET', 'required', 'Token signing key. Release builds require 64+ characters, 12+ distinct, and no placeholder text.'],
  ['ENCRYPTION_KEY', 'required', 'AES-256-GCM key for stored secrets. Use 64 hex characters (openssl rand -hex 32).'],
  ['HOST, PORT', '0.0.0.0, 3000', 'Listen address.'],
  ['DB_MAX_CONNECTIONS', '10', 'Connection pool size.'],
  ['DEV_MODE', 'false', 'true enables localhost CORS defaults and the OpenAPI UI at /api/docs. Never in production.'],
  ['ENVIRONMENT', 'production (development if DEV_MODE)', 'In production, weak-looking keys are rejected at startup. Also the Sentry environment.'],
  ['STOREFRONT_URL', 'https://vaultscope.de', 'Used for links in emails and as the CORS fallback.'],
  ['CORS_ORIGINS', 'STOREFRONT_URL', 'Comma-separated allowed origins. Include the CAMOS origin.'],
  ['JWT_EXPIRATION_SECS', '86400', 'Token lifetime, 60 to 2592000.'],
  ['REDIS_URL, REDIS_PASSWORD', 'unset', 'Optional. Needed when running more than one API instance.'],
  ['TRUSTED_PROXY_CIDRS', 'unset', 'Proxies whose X-Forwarded-For is trusted for rate limiting.'],
  ['TRUST_CLOUDFLARE_HEADERS', 'unset', 'Trust CF-Connecting-IP (only behind Cloudflare).'],
  ['UPLOADS_DIR', 'uploads', 'Where attachments and media are written.'],
  ['RUST_LOG', 'info', 'Log filter.'],
];

const BUSINESS: Row[] = [
  ['STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET', 'unset', 'Payments and the Stripe webhook. Without them, paid orders cannot complete.'],
  ['SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD, SMTP_FROM', 'VaultScope’s own mail host and address', 'Outgoing email over implicit TLS (port 465). Set all four when self-hosting; the built-in defaults point at VaultScope’s mail server.'],
  ['TAX_RATE_PERCENT', 'unset', 'Default VAT rate, 0 to 100. Can be changed in CAMOS.'],
  ['JOB_POLL_INTERVAL_SECS', '5', 'How often JobRunner looks for queued jobs.'],
  ['SENTRY_DSN, SENTRY_RELEASE, SENTRY_TRACES_SAMPLE_RATE', 'unset', 'Error reporting.'],
];

const PROVIDERS: Row[] = [
  ['PELICAN_URL', 'https://ocd.vaultscope.de', 'Pelican panel URL.'],
  ['PELICAN_APP_API_KEY (or PELICAN_API_KEY)', 'unset', 'Application API key. Without it the OCD engine does not talk to Pelican.'],
  ['PELICAN_CLIENT_API_KEY', 'unset', 'Client API key. Power signals use it when set; otherwise VAMOS falls back to Application API actions.'],
  ['PELICAN_DEFAULT_EGG_ID, PELICAN_DEFAULT_NODE_ID', '1, unset', 'Used when a product does not name an egg or node.'],
  ['CLOUDFLARE_API_TOKEN', 'unset', 'Zone → DNS → Edit on the subdomain zone.'],
  ['CLOUDFLARE_ZONE_ID', 'unset', 'Zone of OCD_DOMAIN_BASE.'],
  ['CLOUDFLARE_TARGET_IP', '176.9.0.167', 'Where subdomain A records point.'],
  ['OCD_DOMAIN_BASE', 'vaultscope.dev', 'Parent domain of customer subdomains.'],
  ['OCD_INGRESS_SYNC_TOKEN', 'unset', 'Shared secret for the ingress-sync and tls-ask endpoints used by the OCD edge.'],
  ['SFTPGO_URL, SFTPGO_USER, SFTPGO_PASS', 'unset', 'SFTPGo admin API for SFTP Storage.'],
  ['HETZNER_API_TOKEN', 'unset', 'Cloud VPS.'],
  ['RELIABLESITE_API_KEY and RELIABLESITE_*', 'unset', 'Dedicated servers: API URLs, payment method, markup, USD→EUR rate.'],
];

export const VamosConfig = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Configure VAMOS — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'VAMOS', path: '/docs/systems/vamos' }, { label: 'Configure' }]}
        title="Configure VAMOS"
        description="Every environment variable VAMOS reads, with its default, plus which values can be changed at runtime in CAMOS."
        projectKey="vamos"
      />

      <section id="env-matrix">
        <h2>Core variables</h2>
        <p>
          Only the first three are required. This list comes from the code (<code>crates/api/src/config.rs</code> and the
          middleware), not from <code>.env.example</code>, which also contains variables nothing reads.
        </p>
        <Rows label="Core VAMOS variables" rows={CORE} />
        <h3>Billing, email, workers</h3>
        <Rows label="Billing, email and worker variables" rows={BUSINESS} />
      </section>

      <section id="pelican-cloudflare">
        <h2>Provider variables</h2>
        <p>
          Pelican and Cloudflare values can also be set in CAMOS <strong>Settings</strong>; values stored there override
          the environment, so tokens can be rotated without a restart. See{' '}
          <Link to={path('/docs/systems/camos#pelican-cloudflare-settings')} className="vs-link">
            CAMOS settings
          </Link>
          .
        </p>
        <Rows label="Provider variables" rows={PROVIDERS} />
      </section>

      <section id="sample-env">
        <h2>Example .env</h2>
        <CodeBlock
          language="ini"
          title=".env (production, minimal)"
          code={`DATABASE_URL=postgres://vaultscope:CHANGE_ME@127.0.0.1:5432/vaultscope
JWT_SECRET=<openssl rand -base64 64>
ENCRYPTION_KEY=<openssl rand -hex 32>
ENVIRONMENT=production
STOREFRONT_URL=https://shop.example.com
CORS_ORIGINS=https://shop.example.com,https://admin.example.com
TRUSTED_PROXY_CIDRS=127.0.0.1/32

STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
SMTP_HOST=smtp.example.com
SMTP_USERNAME=noreply@example.com
SMTP_PASSWORD=...
SMTP_FROM="VaultScope <noreply@example.com>"

# OCD (optional; can also be set in CAMOS)
PELICAN_URL=https://panel.example.com
PELICAN_APP_API_KEY=papp_...
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ZONE_ID=...
OCD_DOMAIN_BASE=apps.example.com
CLOUDFLARE_TARGET_IP=203.0.113.10`}
        />
      </section>

      <section id="secrets-security">
        <h2>Handling the secrets</h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>ENCRYPTION_KEY</strong> encrypts provider tokens and service credentials in the database. If you lose
            or change it, those values can no longer be decrypted. Back it up separately from the database. A 64-character
            hex key is used as 32 raw bytes; any other value is cut to its first 32 characters, which wastes entropy.
          </li>
          <li>
            <strong>JWT_SECRET</strong> can be rotated at any time. Every existing session becomes invalid and users
            have to sign in again.
          </li>
          <li>
            Startup checks catch obvious placeholders: with <code>ENVIRONMENT=production</code>, an{' '}
            <code>ENCRYPTION_KEY</code> under 64 characters containing words like <code>key</code> or{' '}
            <code>changeme</code> is refused, and release builds refuse a <code>JWT_SECRET</code> under 64 characters or
            containing <code>change-me</code>. Generate both values; do not edit the examples.
          </li>
          <li>
            Keep <code>.env</code> readable only by the service user (<code>chmod 600</code>).
          </li>
        </ul>
      </section>

      <section id="job-queues">
        <h2>Workers</h2>
        <p>
          JobRunner and BillingRunner start with the API in the same process; there is nothing extra to configure or run.
          JobRunner checks the <code>jobs</code> table every <code>JOB_POLL_INTERVAL_SECS</code>. Several API instances
          can run at once because jobs are claimed with <code>FOR UPDATE SKIP LOCKED</code>; in that case configure Redis
          as well.
        </p>
        <Callout type="warning" title="Variables that do nothing">
          <code>.env.example</code> lists <code>JOB_MAX_CONCURRENT</code>, <code>JOB_TIMEOUT_SECS</code>,{' '}
          <code>RATE_LIMIT_ANONYMOUS</code>, <code>RATE_LIMIT_AUTHENTICATED</code>, and <code>REDIS_STATE_TTL_SECS</code>
          . No code reads them. Rate limits are fixed in code (see the{' '}
          <Link to={path('/docs/api#rate-limits')} className="vs-link">
            API reference
          </Link>
          ).
        </Callout>
      </section>

      <DocPagination />
    </article>
  );
};
