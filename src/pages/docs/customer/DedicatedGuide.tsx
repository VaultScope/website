import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';

export const DedicatedGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'Dedicated Bare-Metal Servers Guide — VaultScope Customer Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[
          { label: 'Customer Guides', path: '/docs' },
          { label: 'Dedicated Servers' },
        ]}
        title="Dedicated Bare-Metal Servers Guide"
        description="Operational guide for managing single-tenant bare-metal dedicated servers, tracking hardware provisioning, launching IPMI/KVM consoles with session credentials, triggering OS reinstalls, and running diagnostics."
      />

      <div className="space-y-12">
        <section id="hardware-specs" className="space-y-4 scroll-mt-28">
          <h2>1. Single-Tenant Bare-Metal &amp; Provisioning Tracking</h2>
          <p>
            VaultScope Dedicated Servers provide unvirtualized single-tenant hardware with custom chassis options and add-ons quoted cleanly before checkout. Manage your servers in{' '}
            <Link
              to={getPath('/dashboard/ds')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; Dedicated (/dashboard/ds)
            </Link>{' '}
            and track hardware fulfillment steps under{' '}
            <Link
              to={getPath('/dashboard/orders')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; Orders (/dashboard/orders)
            </Link>
            .
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Dedicated Compute</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">Physical CPU cores reserved strictly to your machine without shared hypervisor contention.</p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Unshared Memory &amp; Storage</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">Physical ECC memory and enterprise NVMe/SAS/SATA drives as configured at checkout.</p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Full Order Visibility</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">Follow provisioning milestones and hardware delivery notes inside Dashboard &rarr; Orders.</p>
            </div>
          </div>
        </section>

        <section id="ipmi-kvm" className="space-y-4 scroll-mt-28">
          <h2>2. Out-of-Band IPMI / KVM Access</h2>
          <p>
            For eligible bare-metal servers, out-of-band BMC management lets you inspect BIOS/UEFI, bootloader screens, and virtual media even if the operating system is down:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Navigate to <strong>Dashboard &rarr; Dedicated &rarr; [Your Server]</strong> (<code className="font-mono">/dashboard/ds/:id</code>).
            </li>
            <li>
              Click <strong>IPMI / KVM</strong> in the top control bar.
            </li>
            <li>
              An inline <strong>IPMI / KVM Out-of-Band Session Active</strong> panel displays the provisioned console URL alongside temporary session <code className="font-mono">username</code> and <code className="font-mono">password</code> credentials.
            </li>
          </ol>

          <Callout type="tip" title="Virtual Media ISO Mounting">
            Once connected through the IPMI/KVM session, you can mount custom ISO images via virtual media redirection when custom partitioning or non-standard distributions are needed.
          </Callout>
        </section>

        <section id="power-reinstall" className="space-y-4 scroll-mt-28">
          <h2>3. Power Controls &amp; OS Reinstallation</h2>
          <p>
            From the server action bar on <code className="font-mono">/dashboard/ds/:id</code>, you can control chassis state and OS reloads:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Start / Restart / Stop:</strong> Dispatches upstream hardware power actions via the provisioning backend.
            </li>
            <li>
              <strong>Reinstall OS:</strong> Opens the <strong>Reinstall Bare-Metal OS</strong> confirmation dialog and dispatches a fresh installation of the configured OS template.
            </li>
          </ul>
          <Callout type="danger" title="Warning">
            Reinstalling the OS wipes existing partitions and data on the server. Always copy critical data and configurations off the machine beforehand.
          </Callout>
        </section>

        <section id="hardware-diagnostics" className="space-y-4 scroll-mt-28">
          <h2>4. Hardware Diagnostics</h2>
          <p>
            If you suspect disk wear, thermal throttling, or ECC memory errors, collect diagnostics over SSH or IPMI and attach the output to a ticket under <strong>Dashboard &rarr; Support</strong> (<code className="font-mono">Technical Support</code>):
          </p>
          <CodeBlock
            language="bash"
            code={`# Inspect SMART disk health attributes
smartctl -x /dev/sda
smartctl -x /dev/sdb

# Run non-destructive self-test
smartctl -t short /dev/sda

# Check CPU temperatures and thermal sensors
sensors

# Inspect kernel hardware / ECC memory events
dmesg | grep -i -E "edac|mce|error"`}
          />
        </section>

        <section id="network-uplinks" className="space-y-4 scroll-mt-28">
          <h2>5. Network &amp; Additional IP Requests</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Primary IPv4 &amp; Hostname:</strong> Visible in your Dedicated Server detail panel once provisioning completes.
            </li>
            <li>
              <strong>Reverse DNS (PTR) &amp; Additional Subnets:</strong> Open a support ticket using category <strong>Network / BGP</strong> with your target IP and desired hostname.
            </li>
          </ul>
        </section>

        <DocPagination
          prev={{ title: 'Cloud VPS Management', path: '/docs/customer/vps' }}
          next={{ title: 'Billing, VAT & GoBD Invoices', path: '/docs/customer/billing' }}
        />
      </div>
    </article>
  );
};
