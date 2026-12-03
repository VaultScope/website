import { useEffect } from 'react';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';

export const SupportGuide = () => {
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
        description="Handbook for contacting VaultScope support, understanding priority target response times, utilizing live ticket updates, and attaching diagnostic screenshots up to 10MB."
      />

      <div className="space-y-12">
        <section id="submitting-tickets" className="space-y-4">
          <h2>Opening a Support Ticket</h2>
          <p>
            VaultScope provides direct technical support without outsourced first-tier call centers or automated chatbots. To submit a request, navigate to <strong>Dashboard &rarr; Support &rarr; Open New Ticket</strong>:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              <strong>Select Category:</strong> Choose Technical Infrastructure, Dedicated Bare-Metal, SFTP Storage, Billing &amp; Accounting, or General Inquiry.
            </li>
            <li>
              <strong>Link Service ID:</strong> Optionally link your ticket directly to the affected service so diagnostic context is attached automatically.
            </li>
            <li>
              <strong>Include Symptoms:</strong> Provide reproduction steps, timestamps, ping/traceroute outputs, or relevant log extracts.
            </li>
          </ol>
        </section>

        <section id="priority-slas" className="space-y-4">
          <h2>Priority Levels &amp; Target Response Times</h2>
          <p>
            Tickets are triaged according to impact. Listed response times are non-binding target windows rather than contractual SLA guarantees:
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Target Response Window</th>
                  <th>Definition &amp; Typical Scope</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Urgent</td>
                  <td className="font-mono text-[var(--fg)]">Best-effort priority</td>
                  <td>Total service outage, unbootable instance, or unreachable node.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">High</td>
                  <td className="font-mono text-[var(--fg)]">Same day target</td>
                  <td>Severe performance degradation or connectivity issues.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Normal</td>
                  <td className="font-mono text-[var(--fg)]">Within 24 hours</td>
                  <td>Standard operational requests, technical questions, and configuration help.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Low</td>
                  <td className="font-mono text-[var(--fg)]">Within 48 hours</td>
                  <td>General product inquiries, billing questions, or documentation feedback.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="realtime-updates" className="space-y-4">
          <h2>Real-Time Messaging &amp; Updates</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Live Updates:</strong> Incoming staff responses appear directly in the ticket conversation view.
            </li>
            <li>
              <strong>Status Tracking:</strong> Follow ticket state transitions from <em>Open</em> to <em>In Progress</em> and <em>Resolved</em>.
            </li>
            <li>
              <strong>Code Formatting:</strong> Format console logs and configuration snippets using standard fenced code blocks.
            </li>
          </ul>
        </section>

        <section id="file-attachments" className="space-y-4">
          <h2>Diagnostic File Attachments (10MB Limit)</h2>
          <p>
            You can upload diagnostic screenshots directly to any ticket message to help diagnose kernel panics, IPMI console errors, or routing issues.
          </p>
          <Callout type="info" title="Attachment Security Requirements">
            Maximum file size is 10MB per attachment. Allowed formats are diagnostic images (<code>.png</code>, <code>.jpg</code>, <code>.jpeg</code>, <code>.webp</code>, <code>.gif</code>). Paste log text directly into the message body rather than uploading executable binaries or archives.
          </Callout>
        </section>

        <section id="smtp-alerts" className="space-y-4">
          <h2>Automated Email Notification Alerts</h2>
          <p>
            Whenever an engineer replies to your ticket, an automated SMTP notification email with a direct link to the thread is sent to your registered account email.
          </p>
        </section>

        <section id="outage-escalation" className="space-y-4">
          <h2>Outage Status &amp; Escalation</h2>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              Open a ticket marked with <strong>Urgent</strong> priority in your Support Dashboard or email <code>support@vaultscope.de</code>.
            </li>
            <li>
              Include the affected Service ID, IP/hostname, and relevant error outputs.
            </li>
            <li>
              Service status notices are published at{' '}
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
          </ol>
        </section>

        <DocPagination
          prev={{ title: 'Billing, VAT & GoBD Invoices', path: '/docs/customer/billing' }}
          next={{ title: 'Documentation Overview', path: '/docs' }}
        />
      </div>
    </article>
  );
};
