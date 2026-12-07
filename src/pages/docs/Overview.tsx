import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';

export const DocsOverview = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'Documentation Overview — VaultScope';
  }, []);

  const guideCards = [
    {
      title: 'User Login & Account',
      path: '/docs/customer/getting-started',
      summary: 'EU registration, email verification, TOTP 2FA & recovery codes, invoice recipients, and VIES VAT IDs.',
    },
    {
      title: 'Ordering & Partner Trials',
      path: '/docs/customer/ordering',
      summary: 'Service provisioning, Dedicated multi-term quotes, promo codes, /ps/:slug campaigns, and order tracking.',
    },
    {
      title: 'One-Click Deploy (OCD)',
      path: '/docs/customer/ocd',
      summary: 'Pelican containers, free *.vaultscope.dev subdomains, €1.99/mo custom domains, databases, groups, and stack export.',
    },
    {
      title: 'SFTP Storage',
      path: '/docs/customer/sftp',
      summary: 'Encrypted ZFS storage via SFTP, SSHFS, Rclone, rsync (port 2022), Web File Manager, and FTHR JSON presets.',
    },
    {
      title: 'Cloud VPS',
      path: '/docs/customer/vps',
      summary: 'Ed25519 SSH setup, power actions, out-of-band console links, OS reinstalls, and PTR support requests.',
    },
    {
      title: 'Dedicated Servers',
      path: '/docs/customer/dedicated',
      summary: 'Bare-metal provisioning tracking, hardware add-ons, inline IPMI/KVM console credentials, and SMART diagnostics.',
    },
    {
      title: 'Billing, VAT & Invoices',
      path: '/docs/customer/billing',
      summary: 'Stripe Checkout methods, 14-day invoice cycles, DIN 5008 / GoBD PDFs with SHA-256 checksums, and cancellations.',
    },
    {
      title: 'Support Desk',
      path: '/docs/customer/support',
      summary: 'Ticket categories (Technical, Billing, Network/BGP, Sales), severity levels, and 10MB diagnostic image uploads.',
    },
    {
      title: 'MCP Server (mcp.vaultscope.dev)',
      path: '/docs/customer/mcp',
      summary: 'Connect AI assistants via Streamable HTTP or local stdio to inspect catalogs, templates, and containers.',
    },
    {
      title: 'Troubleshooting & Reports',
      path: '/docs/customer/troubleshooting',
      summary: '2FA recovery codes, DNS TXT/CNAME checks, port 2022 SFTP debugging, consoles, and Abuse/DMCA intake.',
    },
  ];

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'Overview' }]}
        title="VaultScope Documentation"
        description="Clear, step-by-step guides for signing in to your VaultScope account, deploying containers with One-Click Deploy (OCD), managing Cloud VPS and Dedicated Servers, handling GoBD billing, and connecting to your SFTP Storage."
      />

      <div className="space-y-12">
        <section id="welcome" className="space-y-4 scroll-mt-28">
          <h2>Introduction</h2>
          <p>
            Welcome to the VaultScope customer documentation. Use the guides below—or press <code className="font-mono">Ctrl K</code> / <code className="font-mono">/</code> to search—to set up your account, operate every service in your customer dashboard, and connect tooling cleanly.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3 pt-2">
            {guideCards.map((card) => (
              <Link
                key={card.path}
                to={getPath(card.path)}
                className="group p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] hover:border-[var(--accent-bright)] hover:bg-[var(--bg-elevated)] transition-colors flex flex-col justify-between gap-2"
              >
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-[var(--fg)] group-hover:text-[var(--accent-bright)] transition-colors">
                    {card.title}
                  </div>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    {card.summary}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[var(--fg-faint)] group-hover:text-[var(--fg)] transition-colors">
                  Open guide &rarr;
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section id="user-login" className="space-y-3 scroll-mt-28">
          <h2>User Login &amp; Account</h2>
          <p>
            Customer accounts are available across all 27 EU member states and provide unified control over infrastructure, Two-Factor Authentication (2FA), invoice recipients, and VIES VAT validation.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Registering (/register)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Create an account at{' '}
                <Link
                  to={getPath('/register')}
                  className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                >
                  /register
                </Link>{' '}
                with live street/PLZ/city address autofill and optional company details and EU VAT ID.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Signing In (/login)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Access your portal at{' '}
                <Link
                  to={getPath('/login')}
                  className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                >
                  /login
                </Link>{' '}
                using email/password and optional 6-digit TOTP or recovery code.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Security &amp; Recipients</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Enable TOTP 2FA under <strong>Dashboard &rarr; Account &rarr; Security</strong> and manage extra verified invoice recipients under <strong>Account</strong>.
              </p>
            </div>
          </div>
          <p className="pt-1">
            Read the full{' '}
            <Link
              to={getPath('/docs/customer/getting-started')}
              className="text-[var(--fg)] font-medium underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              User Login &amp; Account Guide &rarr;
            </Link>
          </p>
        </section>

        <section id="ocd-overview" className="space-y-3 scroll-mt-28">
          <h2>One-Click Deploy (OCD)</h2>
          <p>
            Deploy managed open-source templates or custom Docker Compose workloads on Pelican Panel (<code className="font-mono">ocd.vaultscope.de</code>) or BYO VPS nodes under{' '}
            <Link
              to={getPath('/dashboard/odp')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; OCD
            </Link>
            . Every active instance includes one free <code className="font-mono">*.vaultscope.dev</code> subdomain, and the account-level Domain Add-On (<code className="font-mono">€1.99/mo</code>) unlocks +5 subdomains and unlimited verified custom domains.
          </p>
          <p className="pt-1">
            Read the full{' '}
            <Link
              to={getPath('/docs/customer/ocd')}
              className="text-[var(--fg)] font-medium underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              One-Click Deploy (OCD) Guide &rarr;
            </Link>
          </p>
        </section>

        <section id="sftp-overview" className="space-y-3 scroll-mt-28">
          <h2>SFTP Storage Guide</h2>
          <p>
            VaultScope SFTP Storage provides encrypted ZFS datasets hosted in Germany. Once active under{' '}
            <Link
              to={getPath('/dashboard/sftp')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; SFTP
            </Link>
            , you can connect via:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Built-in Web File Manager:</strong> Manage files directly in your browser at <code>/web/client</code>.
            </li>
            <li>
              <strong>FTHR Clipping Preset:</strong> Open <strong>CONFIGURATIONS</strong> on your storage card to copy the ready-to-paste FTHR JSON snippet.
            </li>
            <li>
              <strong>SFTP, SSHFS, Rclone &amp; rsync:</strong> Connect from FileZilla, WinSCP, Cyberduck, or CLI tooling on port <code>2022</code>.
            </li>
          </ul>
          <p className="pt-1">
            Read the full{' '}
            <Link
              to={getPath('/docs/customer/sftp')}
              className="text-[var(--fg)] font-medium underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              SFTP Storage Guide &rarr;
            </Link>
          </p>
        </section>

        <section id="connection-details" className="space-y-4 scroll-mt-28">
          <h2>Connection Details</h2>
          <p>
            Use the following server endpoints and connection settings across VaultScope services:
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Endpoint / Setting</th>
                  <th>Port / Protocol</th>
                  <th>Where to Find Credentials</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">SFTP Storage</td>
                  <td className="font-mono text-[var(--fg)]">sftp.vaultscope.de</td>
                  <td className="font-mono font-medium text-[var(--fg)]">2022</td>
                  <td className="text-[var(--fg)]">
                    <Link
                      to={getPath('/dashboard/sftp')}
                      className="underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                    >
                      Dashboard &rarr; SFTP Storage
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">One-Click Deploy (OCD)</td>
                  <td className="font-mono text-[var(--fg)]">ocd.vaultscope.de</td>
                  <td className="font-mono text-[var(--fg)]">HTTPS (Pelican Panel &amp; *.vaultscope.dev)</td>
                  <td className="text-[var(--fg)]">
                    <Link
                      to={getPath('/dashboard/odp')}
                      className="underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                    >
                      Dashboard &rarr; OCD
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Cloud VPS &amp; Dedicated</td>
                  <td className="font-mono text-[var(--fg)]">Assigned IPv4 / Hostname</td>
                  <td className="font-mono text-[var(--fg)]">SSH (22) &middot; Web Console / IPMI-KVM</td>
                  <td className="text-[var(--fg)]">
                    <Link
                      to={getPath('/dashboard/vps')}
                      className="underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                    >
                      VPS
                    </Link>{' '}
                    /&nbsp;
                    <Link
                      to={getPath('/dashboard/ds')}
                      className="underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                    >
                      Dedicated
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">AI &amp; MCP Server</td>
                  <td className="font-mono text-[var(--fg)]">https://mcp.vaultscope.dev/mcp</td>
                  <td className="font-mono text-[var(--fg)]">Streamable HTTP / local stdio</td>
                  <td className="text-[var(--fg)]">
                    Optional Bearer JWT (<code className="font-mono">vs_token</code>)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="mcp-integration" className="space-y-3 scroll-mt-28">
          <h2>AI &amp; MCP Server (mcp.vaultscope.dev)</h2>
          <p>
            Connect MCP-compatible AI assistants and developer tools to VaultScope over Streamable HTTP at{' '}
            <code className="font-mono text-[var(--fg)]">https://mcp.vaultscope.dev/mcp</code> (or run locally over{' '}
            <code className="font-mono text-[var(--fg)]">stdio</code> via{' '}
            <code className="font-mono text-[var(--fg)]">github.com/VaultScope/mcp</code> under GNU AGPL-3.0). Query live OCD tiers, search open-source templates, or pass your Storefront JWT to manage instances.
          </p>
          <p className="pt-1">
            Read the{' '}
            <Link
              to={getPath('/docs/customer/mcp')}
              className="text-[var(--fg)] font-medium underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              AI &amp; MCP Server Guide &rarr;
            </Link>
          </p>
        </section>

        <DocPagination
          next={{
            title: 'User Login & Account Guide',
            path: '/docs/customer/getting-started',
          }}
        />
      </div>
    </article>
  );
};
