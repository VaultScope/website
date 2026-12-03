import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';

export const SftpGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'SFTP Storage Guide — VaultScope Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'SFTP Storage' }]}
        title="SFTP Storage Guide"
        description="How to find your SFTP credentials in the dashboard, manage files in your browser using the Web File Manager, copy your FTHR clipping preset, or connect with any SFTP client on port 2022."
      />

      <div className="space-y-12">
        <section id="connection-details" className="space-y-4 scroll-mt-28">
          <h2>1. Connection Details</h2>
          <p>
            Once your SFTP Storage plan or free trial is active, your connection details are displayed inside{' '}
            <Link
              to={getPath('/dashboard/sftp')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; SFTP Storage (/dashboard/sftp)
            </Link>
            .
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Setting</th>
                  <th>Value</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Protocol</td>
                  <td className="font-mono text-[var(--fg)]">SFTP (SSH File Transfer Protocol)</td>
                  <td>Encrypted SFTP</td>
                </tr>
                <tr>
                  <td>Hostname</td>
                  <td className="font-mono text-[var(--fg)]">sftp.vaultscope.de</td>
                  <td>Shown on your storage card</td>
                </tr>
                <tr>
                  <td>Port</td>
                  <td className="font-mono font-medium text-[var(--fg)]">2022</td>
                  <td>Always use port 2022 (not 22)</td>
                </tr>
                <tr>
                  <td>Username</td>
                  <td className="font-mono text-[var(--fg)]">Your SFTP username</td>
                  <td>Copy from Dashboard &rarr; SFTP Storage</td>
                </tr>
                <tr>
                  <td>Password</td>
                  <td className="font-mono text-[var(--fg)]">Your SFTP password</td>
                  <td>Shown in Dashboard on initial setup</td>
                </tr>
              </tbody>
            </table>
          </div>

          <Callout type="warning" title="Important: Use Port 2022">
            VaultScope SFTP Storage runs on port <strong>2022</strong>. Make sure you enter <code>2022</code> in the port field of your SFTP client.
          </Callout>
        </section>

        <section id="web-file-manager" className="space-y-3 scroll-mt-28">
          <h2>2. Built-in Web File Manager</h2>
          <p>
            You can upload, download, and organize files directly in your browser without installing any software:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Go to{' '}
              <Link
                to={getPath('/dashboard/sftp')}
                className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
              >
                Dashboard &rarr; SFTP Storage
              </Link>
              .
            </li>
            <li>
              Click <strong>Open Web File Manager</strong> (or visit <code>/web/client</code>).
            </li>
            <li>
              Sign in with the <strong>Username</strong> and <strong>Password</strong> from your SFTP Storage card.
            </li>
          </ol>
        </section>

        <section id="fthr-integration" className="space-y-3 scroll-mt-28">
          <h2>3. FTHR Clipping Preset</h2>
          <p>
            If you use <strong>FTHR</strong> for game clipping and automatic video uploads, you can copy a ready-made configuration directly from your dashboard:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Open{' '}
              <Link
                to={getPath('/dashboard/sftp')}
                className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
              >
                Dashboard &rarr; SFTP Storage
              </Link>
              .
            </li>
            <li>
              Click <strong>CONFIGURATIONS</strong> on your active storage card and select <strong>FTHR &mdash; Copy clipping JSON</strong>.
            </li>
            <li>Paste the copied JSON directly into FTHR:</li>
          </ol>

          <CodeBlock
            language="json"
            code={`{
  "username": "your_sftp_username",
  "password": "your_sftp_password",
  "port": 2022,
  "domain": "sftp.vaultscope.de",
  "providerName": "VaultScope"
}`}
          />
        </section>

        <section id="sftp-clients" className="space-y-4 scroll-mt-28">
          <h2>4. SFTP Clients &amp; Command Line</h2>
          <p>
            You can connect from any standard SFTP client (such as FileZilla, WinSCP, or Cyberduck) or from your terminal:
          </p>

          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>FileZilla / WinSCP / Cyberduck:</strong> Choose protocol <strong>SFTP</strong>, set Host to <code>sftp.vaultscope.de</code>, set Port to <code>2022</code>, and sign in with your dashboard username and password.
            </li>
            <li>
              <strong>Command Line (macOS, Linux, Windows PowerShell):</strong> Pass <code>-P 2022</code> to the <code>sftp</code> command:
            </li>
          </ul>

          <CodeBlock language="bash" code={`sftp -P 2022 <your_username>@sftp.vaultscope.de`} />
        </section>

        <DocPagination
          prev={{ title: 'User Login & Account Guide', path: '/docs/customer/getting-started' }}
          next={{ title: 'Cloud VPS Management', path: '/docs/customer/vps' }}
        />
      </div>
    </article>
  );
};
