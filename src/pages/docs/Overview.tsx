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

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'Overview' }]}
        title="VaultScope Documentation"
        description="Clear, step-by-step guides for signing in to your VaultScope account and connecting to your SFTP Storage."
      />

      <div className="space-y-11">
        <section id="welcome" className="space-y-3 scroll-mt-28">
          <h2>Introduction</h2>
          <p>
            Welcome to the VaultScope documentation. Here you will find straightforward instructions for managing your VaultScope customer account, configuring infrastructure services, and connecting to your SFTP Storage.
          </p>
        </section>

        <section id="user-login" className="space-y-3 scroll-mt-28">
          <h2>User Login &amp; Account</h2>
          <p>
            Your VaultScope account gives you access to the customer dashboard where you can view your active storage, manage credentials, and configure Two-Factor Authentication (2FA).
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Registering:</strong> Create an account at{' '}
              <Link
                to={getPath('/register')}
                className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
              >
                /register
              </Link>{' '}
              with your account credentials, billing address (with live street, postal code, and city autofill), and optional company name and EU VAT ID.
            </li>
            <li>
              <strong>Signing in:</strong> Log in at{' '}
              <Link
                to={getPath('/login')}
                className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
              >
                /login
              </Link>{' '}
              to open your customer dashboard.
            </li>
            <li>
              <strong>Two-Factor Authentication (2FA):</strong> Protect your account with any TOTP authenticator app under <strong>Dashboard &rarr; Profile &rarr; 2FA / Security</strong>.
            </li>
          </ul>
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

        <section id="sftp-overview" className="space-y-3 scroll-mt-28">
          <h2>SFTP Storage Guide</h2>
          <p>
            VaultScope SFTP Storage provides encrypted storage hosted in Germany. Once your storage plan is active, you can access it in three ways:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Built-in Web File Manager:</strong> Upload, download, and manage folders directly in your browser at <code>/web/client</code>.
            </li>
            <li>
              <strong>FTHR Clipping Preset:</strong> Copy a ready-to-use JSON configuration from your dashboard and paste it directly into FTHR.
            </li>
            <li>
              <strong>Standard SFTP Clients:</strong> Connect via FileZilla, WinSCP, Cyberduck, or the command line on port <code>2022</code>.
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
            Use the following server settings when connecting to VaultScope SFTP Storage:
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Setting</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Hostname</td>
                  <td className="font-mono text-[var(--fg)]">sftp.vaultscope.de</td>
                </tr>
                <tr>
                  <td>Port</td>
                  <td className="font-mono font-medium text-[var(--fg)]">2022</td>
                </tr>
                <tr>
                  <td>Protocol</td>
                  <td className="font-mono text-[var(--fg)]">SFTP (SSH)</td>
                </tr>
                <tr>
                  <td>Username &amp; Password</td>
                  <td className="text-[var(--fg)]">
                    Shown in{' '}
                    <Link
                      to={getPath('/dashboard/sftp')}
                      className="underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                    >
                      Dashboard &rarr; SFTP Storage
                    </Link>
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
