import { useEffect } from 'react';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';

export const VpsGuide = () => {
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
        description="Customer operations handbook for connecting to Cloud VPS via SSH, managing instance power states, using the interactive in-browser console, performing operating system reinstalls, and configuring reverse DNS."
      />

      <div className="space-y-12">
        <section id="connecting-ssh" className="space-y-4">
          <h2>Connecting via SSH &amp; Key Management</h2>
          <p>
            VaultScope Cloud VPS instances are provisioned with hardened SSH daemons. We strongly recommend configuring public key authentication using modern Edwards-curve Ed25519 keys rather than legacy RSA keys.
          </p>

          <h3>1. Generating an Ed25519 SSH Keypair</h3>
          <p>On Linux, macOS, or Windows Terminal (PowerShell), execute:</p>
          <CodeBlock language="bash" code={`ssh-keygen -t ed25519 -C "admin@yourcompany.de"`} />
          <p>
            This creates two files in your local <code>~/.ssh/</code> directory:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <code>id_ed25519</code> — Your private key. Keep this private and never share it.
            </li>
            <li>
              <code>id_ed25519.pub</code> — Your public key. Paste this into the VaultScope ordering form or dashboard.
            </li>
          </ul>

          <h3>2. Connecting to Your Instance</h3>
          <CodeBlock language="bash" code={`ssh -i ~/.ssh/id_ed25519 root@<SERVER_IP>`} />

          <Callout type="tip" title="Simplify with SSH Config">
            Add a host entry in <code>~/.ssh/config</code> (<code>Host vs-prod</code>, <code>HostName &lt;SERVER_IP&gt;</code>, <code>User root</code>, <code>IdentityFile ~/.ssh/id_ed25519</code>) so you can connect with <code>ssh vs-prod</code>.
          </Callout>
        </section>

        <section id="power-management" className="space-y-4">
          <h2>Power &amp; Lifecycle Actions</h2>
          <p>
            Inside your server detail view (<strong>Dashboard &rarr; VPS &rarr; [Server Name]</strong>), the action bar provides the following power controls:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Start:</strong> Boots a stopped virtual server instance via the provisioning job queue.
            </li>
            <li>
              <strong>Restart:</strong> Sends an ACPI reboot action to restart the running virtual server cleanly.
            </li>
            <li>
              <strong>Stop:</strong> Powers down the virtual machine when you need to take an instance offline.
            </li>
          </ul>
        </section>

        <section id="web-console" className="space-y-4">
          <h2>Out-of-Band Web Console</h2>
          <p>
            If your server becomes unreachable over SSH due to a firewall misconfiguration, corrupted network configuration, or bootloader failure, click the <strong>Console</strong> button in your VPS detail view to launch a secure out-of-band console session provided by the upstream hypervisor in a new browser tab.
          </p>
        </section>

        <section id="os-reinstall" className="space-y-4">
          <h2>Operating System Reinstall</h2>
          <p>
            You can reinstall your virtual machine with a clean distribution image at any time, including <strong>Ubuntu Server 24.04 &amp; 22.04 LTS</strong>, <strong>Debian 12 (Bookworm)</strong>, <strong>AlmaLinux 9</strong>, and <strong>Alpine Linux</strong>.
          </p>
          <Callout type="danger" title="Irreversible Data Loss">
            Reinstalling an operating system formats the primary disk partition. All existing data, databases, and configuration files will be wiped permanently. Back up critical data before initiating a rebuild.
          </Callout>
        </section>

        <section id="rescue-mode" className="space-y-4">
          <h2>Recovery &amp; Single-User Troubleshooting</h2>
          <p>
            If an operating system fails to boot after a kernel update or you lose SSH access, use the out-of-band <strong>Console</strong> button in your VPS detail page to access the boot menu / single-user mode, or contact support via <strong>Dashboard &rarr; Support</strong> if you need rescue environment assistance.
          </p>
        </section>

        <section id="networking" className="space-y-4">
          <h2>Reverse DNS (PTR) &amp; Network Setup</h2>
          <p>
            For mail servers (SMTP) or services requiring custom Reverse DNS (PTR) records, ensure your domain has a matching forward <code>A</code> / <code>AAAA</code> record pointing to your server IP, then open a ticket in <strong>Dashboard &rarr; Support</strong> with your desired hostname so our team can configure the PTR entry.
          </p>
        </section>

        <DocPagination
          prev={{ title: 'SFTP Storage Guide', path: '/docs/customer/sftp' }}
          next={{ title: 'Dedicated Bare-Metal Servers', path: '/docs/customer/dedicated' }}
        />
      </div>
    </article>
  );
};
