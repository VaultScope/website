import { useEffect } from 'react';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';

export const DedicatedGuide = () => {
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
        description="Operational guide for managing single-tenant bare-metal dedicated servers, requesting out-of-band IPMI/KVM HTML5 consoles, executing automated OS deployments, and diagnosing hardware health."
      />

      <div className="space-y-12">
        <section id="hardware-specs" className="space-y-4">
          <h2>Bare-Metal Single-Tenant Architecture</h2>
          <p>
            VaultScope Dedicated Servers provide raw, unvirtualized bare-metal hardware with zero noisy neighbors, no hypervisor overhead, and complete BIOS/UEFI ownership of the chassis:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>100% Dedicated Compute:</strong> Physical processor cores dedicated exclusively to your workload according to your selected tier.
            </li>
            <li>
              <strong>Unshared Memory:</strong> Dedicated physical DDR4/DDR5 RAM according to chassis specification.
            </li>
            <li>
              <strong>Dedicated Storage:</strong> Physical Enterprise drives provisioned directly to your bare-metal server.
            </li>
          </ul>
        </section>

        <section id="ipmi-kvm" className="space-y-4">
          <h2>Out-of-Band IPMI / KVM Access</h2>
          <p>
            Every dedicated chassis features an out-of-band Baseboard Management Controller (BMC / IPMI 2.0 / Redfish). Even if the operating system has crashed or the primary network interface is disabled, you retain independent remote management access:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Navigate to <strong>Dashboard &rarr; Dedicated &rarr; [Your Server]</strong>.
            </li>
            <li>
              Click <strong>Request IPMI / KVM Console</strong> in the remote management section.
            </li>
            <li>
              Open the provisioned HTML5 console session in your browser to inspect BIOS setup, navigate GRUB bootloader options, or mount remote ISO images.
            </li>
          </ol>

          <Callout type="tip" title="Virtual Media ISO Mounting">
            You can mount custom OS images (e.g., Proxmox VE, FreeBSD, OPNsense, Arch Linux) directly through the IPMI virtual media redirector for custom installations.
          </Callout>
        </section>

        <section id="automated-pxe" className="space-y-4">
          <h2>OS Reinstallation</h2>
          <p>
            You can trigger an automated OS reinstallation directly from your Dedicated Server detail page:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Open <strong>Dashboard &rarr; Dedicated &rarr; [Your Server]</strong> and click <strong>Reinstall OS</strong>.
            </li>
            <li>
              Confirm the reinstallation job in the dialog. Our background provisioning runner dispatches the reinstall task using your configured OS template.
            </li>
            <li>
              For custom partitioning, ZFS/RAID layouts, or custom ISOs, use the <strong>IPMI / KVM</strong> console or open a support ticket.
            </li>
          </ol>
        </section>

        <section id="power-cycles" className="space-y-4">
          <h2>Power Controls</h2>
          <p>From your Dedicated Server detail page, you can trigger upstream hardware power actions:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Boot / Start:</strong> Powers on a stopped chassis via the provider BMC API.
            </li>
            <li>
              <strong>Hardware Reboot:</strong> Sends a reboot command to restart the machine.
            </li>
            <li>
              <strong>Power Off:</strong> Sends a power-off command to shut down the machine.
            </li>
          </ul>
        </section>

        <section id="hardware-diagnostics" className="space-y-4">
          <h2>Hardware Diagnostics</h2>
          <p>
            If you suspect hardware degradation (such as failing disk sectors or ECC memory errors), run diagnostics via SSH or IPMI/KVM and attach the output to a support ticket:
          </p>
          <CodeBlock
            language="bash"
            code={`# Inspect SMART disk health attributes
smartctl -x /dev/sda
smartctl -x /dev/sdb

# Run non-destructive self-test
smartctl -t short /dev/sda

# Check CPU temperature and thermal throttling
sensors

# Inspect memory subsystem errors
dmesg | grep -i -E "edac|mce|error"`}
          />
        </section>

        <section id="network-uplinks" className="space-y-4">
          <h2>Network &amp; IP Allocation</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Primary IP Assignment:</strong> Your server&apos;s IPv4 address and hostname are displayed in the dashboard once provisioning completes.
            </li>
            <li>
              <strong>Additional Networking Requests:</strong> For additional IP blocks, reverse DNS (PTR) changes, or custom routing requests, open a ticket in <strong>Dashboard &rarr; Support</strong>.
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
