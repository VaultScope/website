import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';

export const BillingGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'Billing, VAT & GoBD Invoices — VaultScope Customer Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[
          { label: 'Customer Guides', path: '/docs' },
          { label: 'Billing & Invoices' },
        ]}
        title="Billing, VAT & GoBD Invoices Guide"
        description="Guide covering German GoBD / DIN 5008 PDF invoices with SHA-256 checksums, EU VIES VAT verification, additional Invoice Recipients, Stripe Checkout methods, renewal reminders, and cancellations."
      />

      <div className="space-y-12">
        <section id="gobd-compliance" className="space-y-4 scroll-mt-28">
          <h2>1. GoBD Compliance &amp; DIN 5008 Invoices</h2>
          <p>
            Every VaultScope invoice is generated according to German GoBD archiving requirements and DIN 5008 formatting:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Sequential Numbers</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">Unique sequential identifiers (<code className="font-mono">INV-...</code>) issued atomically inside PostgreSQL.</p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">SHA-256 Checksum</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">Generated PDF documents embed a deterministic SHA-256 checksum covering core invoice fields.</p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Statutory Retention (&sect; 147 AO)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">Invoice records are retained cleanly in compliance with German tax law (&sect; 147 AO / &sect; 14b UStG).</p>
            </div>
          </div>
        </section>

        <section id="vat-taxation" className="space-y-4 scroll-mt-28">
          <h2>2. VAT Handling &amp; EU VIES Validation</h2>
          <p>
            Tax calculation follows VaultScope&apos;s active storefront tax policy (including &sect; 19 UStG small-business exemption notices when applicable). EU businesses can verify their VAT ID at any time under{' '}
            <Link
              to={getPath('/dashboard/profile')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; Account (/dashboard/profile)
            </Link>
            :
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Customer Type</th>
                  <th>Tax Handling</th>
                  <th>Where to Configure</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Retail &amp; Standard Orders</td>
                  <td className="font-mono text-[var(--fg)]">Itemized on Checkout &amp; Invoice</td>
                  <td>Calculated automatically before Stripe confirmation (including applicable statutory rate or &sect; 19 UStG notice).</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">EU B2B VAT ID</td>
                  <td className="font-mono text-[var(--fg)]">Verified via EU VIES</td>
                  <td>Enter your VAT ID (e.g. <code className="font-mono">DE123456789</code>) on <strong>Dashboard &rarr; Account</strong> and click verify to store VIES confirmation on your billing entity.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="pdf-and-payment" className="space-y-4 scroll-mt-28">
          <h2>3. Paying Open Invoices &amp; Downloading PDFs</h2>
          <p>
            Open{' '}
            <Link
              to={getPath('/dashboard/profile/billing')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; Account &rarr; Billing (/dashboard/profile/billing)
            </Link>{' '}
            to view your outstanding balance, upcoming renewals within 7 days, active subscriptions, and invoice history:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Supported Payment Methods (Stripe Checkout):</strong> Pay securely via Credit &amp; Debit Cards, Apple Pay, Google Pay, PayPal, Klarna, and SEPA options presented through Stripe Payment Element.
            </li>
            <li>
              <strong>Pay Open Invoices:</strong> Click <strong>Pay Open Invoice</strong> or <strong>Pay Now</strong> next to any <code className="font-mono">pending</code> or <code className="font-mono">overdue</code> invoice.
            </li>
            <li>
              <strong>Download PDF:</strong> Click <strong>PDF</strong> on any invoice row to download its vector DIN 5008 document immediately.
            </li>
          </ul>
        </section>

        <section id="invoice-recipients" className="space-y-4 scroll-mt-28">
          <h2>4. Additional Invoice Recipients</h2>
          <p>
            Under{' '}
            <Link
              to={getPath('/dashboard/profile')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; Account &rarr; Invoice Recipients
            </Link>
            , you can add extra email addresses (such as <code className="font-mono">accounting@company.de</code>) to receive PDF invoices and billing notices. Newly added addresses require clicking a verification link (or using resend) before delivery becomes active.
          </p>
        </section>

        <section id="renewals-and-cancellations" className="space-y-4 scroll-mt-28">
          <h2>5. Renewal Cycles, Domain Add-On &amp; Cancellation</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Invoice Due Window:</strong> Renewal invoices are generated with a <strong>14-day due date</strong> (<code className="font-mono">issue_date + 14 days</code>). Unpaid invoices past due date transition to <code className="font-mono">overdue</code> with automated payment warning emails.
            </li>
            <li>
              <strong>Trial Transitions &amp; Partner Pricing:</strong> Promotional trials (including partner links at <code className="font-mono">/ps/:slug</code>) display both during-trial pricing and regular post-trial renewal pricing clearly prior to checkout.
            </li>
            <li>
              <strong>OCD Domain Add-On (€1.99/mo):</strong> Billed monthly per account (+5 subdomains and unlimited custom domains). When a partner campaign bundles a free Domain Add-On grant (up to 12 months), no add-on fee is charged during the grant window; unpaid renewals suspend the add-on rather than extending its next due date.
            </li>
            <li>
              <strong>Self-Service Cancellation:</strong> Active services can be canceled <strong>At Period End</strong> (stays running until <code className="font-mono">next_due</code> with no further charges, and can be reactivated beforehand) or terminated immediately where supported. Termination permanently deletes service files and domains.
            </li>
          </ul>
        </section>

        <DocPagination
          prev={{ title: 'Dedicated Bare-Metal Servers', path: '/docs/customer/dedicated' }}
          next={{ title: 'Support Desk Guide', path: '/docs/customer/support' }}
        />
      </div>
    </article>
  );
};
