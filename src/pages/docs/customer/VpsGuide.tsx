import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';

export const VpsGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'Cloud VPS Management — VaultScope Customer Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[
          { label: 'Customer Guides', path: '/docs' },
          { label: 'Cloud VPS Management' },
        ]}
        title="Cloud VPS Management Guide"
        description="Operational guide for Cloud VPS: generating Ed25519 SSH keys, controlling instance power states, launching the web Console, reinstalling the OS, and requesting Reverse DNS (PTR) updates."
      />

      <div className="space-y-12">
        <section id="connecting-ssh" className="space-y-4 scroll-mt-28">
          <h2>1. Connecting via SSH &amp; Ed25519 Keys</h2>
          <p>
            VaultScope Cloud VPS instances support SSH key authentication. We recommend generating an Edwards-curve Ed25519 keypair before provisioning or reinstallation. Your server IPv4 address and hostname appear in{' '}
            <Link
              to={getPath('/dashboard/vps')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; VPS (/dashboard/vps)
            </Link>
            .
          </p>

          <CodeBlock
            language="bash"
            title="Generate an Ed25519 Keypair & Connect"
            code={`# 1. Generate keypair (~/.ssh/id_ed25519 + ~/.ssh/id_ed25519.pub)
ssh-keygen -t ed25519 -C "admin@yourcompany.de"

# 2. Connect to your provisioned VPS IP
ssh -i ~/.ssh/id_ed25519 root@<SERVER_IP>`}
          />

          <Callout type="tip" title="Simplify with SSH Config">
            Add a host block in <code>~/.ssh/config</code> (<code>Host vs-prod</code>, <code>HostName &lt;SERVER_IP&gt;</code>, <code>User root</code>, <code>IdentityFile ~/.ssh/id_ed25519</code>) so you can connect directly with <code>ssh vs-prod</code>.
          </Callout>
        </section>

        <section id="power-management" className="space-y-4 scroll-mt-28">
          <h2>2. Power, Console &amp; Reinstall Controls</h2>
          <p>
            Open your VPS detail view (<strong>Dashboard &rarr; VPS &rarr; [Server]</strong>) to access instance actions in the top action bar:
          </p>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Behavior</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Start / Restart / Stop</td>
                  <td>Dispatches power state commands (<code className="font-mono">start</code>, <code className="font-mono">restart</code>, <code className="font-mono">stop</code>) to your VM cleanly.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Console</td>
                  <td>Requests a validated <code className="font-mono">https:</code>/<code className="font-mono">wss:</code> out-of-band console session and opens it in a new browser tab for emergency recovery if SSH is unreachable.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Reinstall</td>
                  <td>Prompts for confirmation via the <strong>Reinstall Operating System</strong> dialog and rebuilds the primary disk volume using your server&apos;s configured OS template (default <code className="font-mono">debian-12</code> if unspecified).</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Cancel / Reactivate</td>
                  <td>Schedules cancellation at the end of the current billing period (or immediate termination where selected); you can undo a scheduled period-end cancellation prior to expiry.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <Callout type="danger" title="Irreversible Data Loss on Reinstall or Termination">
            Reinstalling the operating system formats the primary disk volume, and termination permanently wipes all data, credentials, and configurations. Export or back up critical files first.
          </Callout>
        </section>

        <section id="networking-rdns" className="space-y-4 scroll-mt-28">
          <h2>3. Using a VPS as an OCD Target Node &amp; PTR Setup</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Attach to One-Click Deploy (OCD)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                You can register any running Cloud VPS inside <strong>Dashboard &rarr; OCD &rarr; My Nodes</strong> and deploy or migrate container stacks directly onto it via the Migration Wizard.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Reverse DNS (PTR) Requests</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                For SMTP or services requiring matching rDNS, first configure your forward <code>A</code> / <code>AAAA</code> record pointing to the VPS IP, then open a ticket under <strong>Dashboard &rarr; Support</strong> with category <strong>Network / BGP</strong>.
              </p>
            </div>
          </div>
        </section>

        <DocPagination
          prev={{ title: 'SFTP Storage Guide', path: '/docs/customer/sftp' }}
          next={{ title: 'Dedicated Bare-Metal Servers', path: '/docs/customer/dedicated' }}
        />
      </div>
    </article>
  );
};
