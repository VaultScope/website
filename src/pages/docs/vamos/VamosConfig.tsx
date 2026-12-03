import { useEffect } from 'react';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';

const TOC = [
  { id: 'env-matrix', label: 'Environment Variables' },
  { id: 'pelican-cloudflare', label: 'Pelican & Cloudflare Keys' },
  { id: 'sample-env', label: 'Sample .env File' },
  { id: 'secrets-security', label: 'Secret Key Management' },
  { id: 'job-queues', label: 'Job & Billing Runners' },
];

export const VamosConfig = () => {
  useEffect(() => {
    document.title = 'VAMOS Configuration — VaultScope Docs';
  }, []);

  const sampleEnv = `# ==============================================================================
# VAMOS Backend Configuration
# ==============================================================================

# HTTP Server Listener
PORT=3000
HOST=0.0.0.0

# PostgreSQL Database (SQLx Connection Pool)
DATABASE_URL=postgres://vaultscope:vaultscope_dev@localhost:5432/vaultscope
DB_MAX_CONNECTIONS=20

# Redis Distributed Cache & Rate Limiter
REDIS_URL=redis://127.0.0.1:6379

# Cryptography & Security Secrets
# Generate via: openssl rand -base64 64
JWT_SECRET=c29tZXNlY3JldGtleXRvYmVyZXBsYWNlZGluYXBw...
# Generate via: openssl rand -hex 32 (64-char hex AES-256-GCM key)
ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef

# Pelican Panel v1.0 & Wings Integration (OCD Container Engine)
PELICAN_URL=https://ocd.vaultscope.de
PELICAN_APP_API_KEY=papp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
PELICAN_DEFAULT_EGG_ID=1
PELICAN_DEFAULT_NODE_ID=1

# Cloudflare DNS v4 Auto-Subdomain Integration (*.vaultscope.dev)
OCD_DOMAIN_BASE=vaultscope.dev
CLOUDFLARE_API_TOKEN=cf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
CLOUDFLARE_ZONE_ID=auto_detected_if_omitted
CLOUDFLARE_TARGET_IP=176.9.0.167

# SFTPGo Cloud Storage Integration
SFTPGO_URL=http://10.20.10.60:8080
SFTPGO_USER=semi
SFTPGO_PASS=xxxxxxxxxxxxxxxxxxxx`;

  return (
    <div className="space-y-8">
      <DocHeader
        breadcrumbs={[
          { label: 'Systems', path: '/docs/systems' },
          { label: 'VAMOS', path: '/docs/systems/vamos' },
          { label: 'Configuration' },
        ]}
        title="VAMOS Configuration"
        badge={{ label: 'Engine Reference' }}
        description="Configuration reference for database connection pooling, AES-256-GCM encryption secrets, Pelican Panel v1.0 & Wings keys, Cloudflare Auto-DNS tokens, and background worker queues."
        projectKey="vamos"
        tocItems={TOC}
      />

      <div className="space-y-12 text-sm leading-relaxed">
        {/* Variables Table */}
        <section id="env-matrix" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            Core Configuration Matrix
          </h2>
          <p className="text-foreground/80">
            VAMOS reads its configuration on startup from the host environment or a local <code className="font-mono text-foreground">.env</code> file, and dynamically merges runtime overrides from the PostgreSQL <code className="font-mono text-foreground">settings</code> table.
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Variable / Setting Key</th>
                  <th>Required</th>
                  <th>Default / Format</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">DATABASE_URL</td>
                  <td className="font-mono text-[var(--fg)]">Yes</td>
                  <td className="font-mono">postgres://...</td>
                  <td>Full PostgreSQL connection string.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">JWT_SECRET</td>
                  <td className="font-mono text-[var(--fg)]">Yes</td>
                  <td className="font-mono">&ge; 64 characters</td>
                  <td>HMAC-SHA256 signing key for Storefront and Admin JWT tokens.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">ENCRYPTION_KEY</td>
                  <td className="font-mono text-[var(--fg)]">Yes</td>
                  <td className="font-mono">64 hex chars (32B)</td>
                  <td>AES-256-GCM master key used to encrypt provisioned service passwords and SSH keys.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">PELICAN_URL / pelican_url</td>
                  <td className="font-mono text-[var(--fg-secondary)]">OCD Engine</td>
                  <td className="font-mono">https://ocd.vaultscope.de</td>
                  <td>Base URL of the Pelican Panel v1.0 instance.</td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">
                    PELICAN_APP_API_KEY / pelican_app_api_key
                  </td>
                  <td className="font-mono text-[var(--fg-secondary)]">OCD Engine</td>
                  <td className="font-mono">papp_...</td>
                  <td>
                    Pelican Application API Bearer token for user sync, server provisioning, eggs, and node tokens.
                  </td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">
                    CLOUDFLARE_API_TOKEN / cloudflare_api_token
                  </td>
                  <td className="font-mono text-[var(--fg-secondary)]">Auto-DNS</td>
                  <td className="font-mono">Bearer Token</td>
                  <td>
                    Cloudflare API token (Zone &rarr; DNS &rarr; Edit) for auto-creating and deleting <code>*.vaultscope.dev</code> records.
                  </td>
                </tr>
                <tr>
                  <td className="font-mono font-medium text-[var(--fg)]">
                    CLOUDFLARE_TARGET_IP / cloudflare_target_ip
                  </td>
                  <td className="font-mono text-[var(--fg-faint)]">Optional</td>
                  <td className="font-mono">176.9.0.167</td>
                  <td>
                    Target IPv4 address for auto-created <code>*.vaultscope.dev</code> DNS <code>A</code> records.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Pelican & Cloudflare Integration Details */}
        <section id="pelican-cloudflare" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            Pelican Panel &amp; Cloudflare Auto-DNS Resolution Order
          </h2>
          <p className="text-foreground/80">
            When <code className="font-mono text-foreground">Config::ocd_engine_connector(Some(&amp;db))</code> is called, VAMOS first reads <code className="font-mono text-foreground">PELICAN_*</code> and <code className="font-mono text-foreground">CLOUDFLARE_*</code> from <code className="font-mono text-foreground">.env</code> and then overrides them with any non-empty values saved in the PostgreSQL <code className="font-mono text-foreground">settings</code> table via CAMOS Global Settings.
          </p>
        </section>

        {/* Sample Env */}
        <section id="sample-env" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            Production .env Specification
          </h2>
          <CodeBlock code={sampleEnv} language="ini" title="/opt/vaultscope/vamos/.env" />
        </section>

        {/* Secrets Management */}
        <section id="secrets-security" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            Secret Key Management
          </h2>
          <CodeBlock
            code={`# 64-byte JWT secret\nopenssl rand -base64 64\n\n# 32-byte (256-bit) AES-GCM encryption key (64 hex chars)\nopenssl rand -hex 32`}
            language="bash"
            title="Generate Cryptographic Keys"
          />
          <Callout type="danger" title="Key Loss Warning">
            If <code className="font-mono text-foreground">ENCRYPTION_KEY</code> is lost or changed, previously encrypted service passwords and SSH keys cannot be decrypted.
          </Callout>
        </section>

        {/* Job Queues */}
        <section id="job-queues" className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">
            JobRunner &amp; BillingRunner Daemons
          </h2>
          <p className="text-foreground/80">
            <code className="font-mono text-foreground">JobRunner</code> polls the <code className="font-mono text-foreground">jobs</code> table every <code className="font-mono text-foreground">JOB_POLL_INTERVAL_SECS</code> (default 5 seconds) to execute <code className="font-mono text-foreground">provision</code>, <code className="font-mono text-foreground">power_action</code>, <code className="font-mono text-foreground">reinstall</code>, <code className="font-mono text-foreground">modify</code>, and <code className="font-mono text-foreground">delete</code> tasks. <code className="font-mono text-foreground">BillingRunner</code> processes service renewals and monthly renewals for the €1.99/mo Account-Level OCD Domain Add-On.
          </p>
        </section>

        <DocPagination
          prev={{ title: 'VAMOS Installation', path: '/docs/systems/vamos/install' }}
          next={{ title: 'VAMOS Lifecycle & Upgrades', path: '/docs/systems/vamos/lifecycle' }}
        />
      </div>
    </div>
  );
};
