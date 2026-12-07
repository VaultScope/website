import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';

export const SupportGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'Support Desk Guide — VaultScope Customer Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[
          { label: 'Customer Guides', path: '/docs' },
          { label: 'Support Desk' },
        ]}
        title="Support Desk Guide"
        description="Contact VaultScope engineering support directly without outsourced call centers: open tickets with exact categories and severity levels, track ticket status, upload up to 10MB diagnostic screenshots, and escalate outages."
      />

      <div className="space-y-12">
        <section id="submitting-tickets" className="space-y-4 scroll-mt-28">
          <h2>1. Opening a Support Ticket</h2>
          <p>
            VaultScope provides direct support through{' '}
            <Link
              to={getPath('/dashboard/support')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; Support (/dashboard/support)
            </Link>
            . Click <strong>Open Ticket</strong> and complete the fields:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Ticket Categories</div>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                <li><strong>Technical Support:</strong> Compute, OS, daemon, SFTP, or container issues.</li>
                <li><strong>Billing:</strong> Invoices, EU VIES VAT verification, or Stripe payments.</li>
                <li><strong>Network / BGP:</strong> Routing, Reverse DNS (PTR), or DDoS reports.</li>
                <li><strong>Sales:</strong> Custom chassis quotes or volume inquiries.</li>
              </ul>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Helpful Diagnostic Context</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Include the affected Service ID or hostname, reproduction steps, timestamps (UTC or CET/CEST), and console/CLI log snippets in the ticket description so engineering can investigate immediately.
              </p>
            </div>
          </div>
        </section>

        <section id="priority-slas" className="space-y-4 scroll-mt-28">
          <h2>2. Priorities &amp; Target Response Windows</h2>
          <p>
            When creating a ticket, select the priority matching the operational impact (target windows are best-effort targets rather than contractual SLA guarantees):
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>Dashboard Hint</th>
                  <th>Target Response</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Urgent</td>
                  <td>Production outage</td>
                  <td className="font-mono text-[var(--fg)]">Best-effort priority triage</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">High</td>
                  <td>Degraded workload</td>
                  <td className="font-mono text-[var(--fg)]">Same-day target</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Normal</td>
                  <td>Standard engineering request</td>
                  <td className="font-mono text-[var(--fg)]">Within 24 hours</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Low</td>
                  <td>General inquiry</td>
                  <td className="font-mono text-[var(--fg)]">Within 48 hours</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="ticket-lifecycle-attachments" className="space-y-4 scroll-mt-28">
          <h2>3. Conversation Thread, Statuses &amp; Image Attachments</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Status Tracking:</strong> Tickets move through <em>Open</em>, <em>In Progress</em>, <em>Waiting Customer</em>, and closed/resolved states inside <strong>Dashboard &rarr; Support &rarr; [Ticket]</strong>.
            </li>
            <li>
              <strong>Email Notifications:</strong> Staff replies trigger an automated email alert with a direct link to the ticket thread.
            </li>
            <li>
              <strong>Image Attachments (10MB Max):</strong> Upload diagnostic screenshots directly inside the ticket reply box. Supported formats are <code className="font-mono">.png</code>, <code className="font-mono">.jpg</code>/<code className="font-mono">.jpeg</code>, <code className="font-mono">.webp</code>, and <code className="font-mono">.gif</code> up to <strong>10MB per file</strong>. Paste plain log text directly into your reply message.
            </li>
          </ul>
          <Callout type="info" title="Security & Credential Safety">
            Never include your account password or payment credentials in a support ticket. If engineering requires temporary account-view diagnostics, staff impersonation sessions use single-use expiring codes with clear UI banners.
          </Callout>
        </section>

        <section id="outage-escalation" className="space-y-4 scroll-mt-28">
          <h2>4. Service Status &amp; Direct Escalation</h2>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Check live system availability and incident updates at{' '}
              <a
                href="https://status.vaultscope.de/status/vs"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
              >
                status.vaultscope.de
              </a>
              .
            </li>
            <li>
              For critical outages, submit a ticket with <strong>Urgent</strong> priority in Dashboard &rarr; Support or email <code className="font-mono">support@vaultscope.de</code> including your Service ID and error details.
            </li>
          </ol>
        </section>

        <DocPagination
          prev={{ title: 'Billing, VAT & GoBD Invoices', path: '/docs/customer/billing' }}
          next={{ title: 'AI & MCP Server (mcp.vaultscope.dev)', path: '/docs/customer/mcp' }}
        />
      </div>
    </article>
  );
};
