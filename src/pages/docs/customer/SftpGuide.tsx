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
        description="Access your encrypted ZFS storage vault hosted in Frankfurt (Germany) and Helsinki (Finland) via SFTP, SSHFS, Rclone, rsync (always port 2022), the Built-in Web File Manager (/web/client), or the dashboard FTHR clipping preset."
      />

      <div className="space-y-12">
        <section id="connection-details" className="space-y-4 scroll-mt-28">
          <h2>1. Connection Details</h2>
          <p>
            Once your SFTP Storage plan or free partner trial is active, open{' '}
            <Link
              to={getPath('/dashboard/sftp')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; SFTP (/dashboard/sftp)
            </Link>{' '}
            to view your host, port, username, storage quota, and generated credentials.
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
                  <td>Host</td>
                  <td className="font-mono text-[var(--fg)]">sftp.vaultscope.de</td>
                  <td>Shown on each active storage vault card</td>
                </tr>
                <tr>
                  <td>Port</td>
                  <td className="font-mono font-medium text-[var(--fg)]">2022</td>
                  <td>Always use port 2022 (standard port 22 is not used for customer SFTP)</td>
                </tr>
                <tr>
                  <td>Supported Protocols</td>
                  <td className="font-mono text-[var(--fg)]">SFTP, SSHFS, Rclone, rsync over SSH</td>
                  <td>Encrypted ZFS datasets over SSH transport</td>
                </tr>
                <tr>
                  <td>Username &amp; Password</td>
                  <td className="font-mono text-[var(--fg)]">Shown in Dashboard &rarr; SFTP</td>
                  <td>Each vault has its own isolated SFTP user and home directory</td>
                </tr>
              </tbody>
            </table>
          </div>

          <Callout type="warning" title="Important: Use Port 2022">
            VaultScope SFTP Storage runs exclusively on port <strong>2022</strong>. Set port <code>2022</code> explicitly in GUI clients, <code className="font-mono">sftp -P 2022</code>, <code className="font-mono">sshfs -p 2022</code>, and <code className="font-mono">rsync -e "ssh -p 2022"</code>.
          </Callout>
        </section>

        <section id="web-file-manager" className="space-y-3 scroll-mt-28">
          <h2>2. Built-in Web File Manager</h2>
          <p>
            Upload, download, rename, and organize folders directly from any browser without installing desktop software:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Navigate to{' '}
              <Link
                to={getPath('/dashboard/sftp')}
                className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
              >
                Dashboard &rarr; SFTP
              </Link>
              .
            </li>
            <li>
              Click <strong>Open Web File Manager</strong> (or go directly to <code>/web/client</code> on the SFTP host).
            </li>
            <li>
              Sign in with the <strong>Username</strong> and <strong>Password</strong> displayed on your storage vault card.
            </li>
          </ol>
        </section>

        <section id="fthr-integration" className="space-y-4 scroll-mt-28">
          <h2>3. FTHR Clipping Preset</h2>
          <p>
            If you use <strong>FTHR</strong> for automatic gaming clip uploads, copy your pre-filled configuration directly from the dashboard:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Open{' '}
              <Link
                to={getPath('/dashboard/sftp')}
                className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
              >
                Dashboard &rarr; SFTP
              </Link>
              .
            </li>
            <li>
              Click <strong>CONFIGURATIONS</strong> on your active storage card and choose <strong>FTHR</strong> to copy the JSON payload to your clipboard.
            </li>
          </ol>

          <CodeBlock
            language="json"
            title="Copied FTHR Configuration Shape"
            code={`{
  "username": "your_sftp_username",
  "password": "your_sftp_password",
  "port": 2022,
  "domain": "sftp.vaultscope.de",
  "providerName": "VaultScope"
}`}
          />

          <Callout type="info" title="Credential Handling">
            The copied FTHR JSON snippet contains your plaintext SFTP credentials so FTHR can authenticate immediately. Treat the clipboard contents and saved FTHR config carefully.
          </Callout>
        </section>

        <section id="sftp-clients" className="space-y-4 scroll-mt-28">
          <h2>4. CLI, SSHFS, Rclone &amp; GUI Clients</h2>
          <p>
            Connect from FileZilla, WinSCP, Cyberduck (using host <code className="font-mono">sftp.vaultscope.de</code> and port <code className="font-mono">2022</code>) or from Linux/macOS/Windows terminals:
          </p>

          <CodeBlock
            language="bash"
            variants={[
              {
                label: 'SFTP CLI',
                language: 'bash',
                code: `sftp -P 2022 <your_username>@sftp.vaultscope.de`,
              },
              {
                label: 'rsync',
                language: 'bash',
                code: `rsync -avz -e "ssh -p 2022" ./backups/ <your_username>@sftp.vaultscope.de:/backups/`,
              },
              {
                label: 'SSHFS Mount',
                language: 'bash',
                code: `mkdir -p ~/vaultscope-sftp
sshfs -p 2022 <your_username>@sftp.vaultscope.de:/ ~/vaultscope-sftp`,
              },
            ]}
          />
        </section>

        <DocPagination
          prev={{ title: 'One-Click Deploy (OCD) Guide', path: '/docs/customer/ocd' }}
          next={{ title: 'Cloud VPS Management', path: '/docs/customer/vps' }}
        />
      </div>
    </article>
  );
};
