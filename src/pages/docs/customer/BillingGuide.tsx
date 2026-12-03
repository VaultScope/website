import { useEffect } from 'react';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';

export const BillingGuide = () => {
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
        description="Guide covering German GoBD tax compliance, DIN 5008 invoice layout standards, VAT and EU B2B VIES validation, downloading PDF invoices, and automated accounting routing."
      />

      <div className="space-y-12">
        <section id="gobd-compliance" className="space-y-4">
          <h2>GoBD Compliance &amp; DIN 5008 Standards</h2>
          <p>
            VaultScope&apos;s invoicing infrastructure is engineered in accordance with German principles of proper accounting (GoBD) and DIN 5008 business document layout specifications:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Unique Invoice Numbers:</strong> Invoices are issued with sequential identifiers (<code>INV-...</code>) persisted in PostgreSQL.
            </li>
            <li>
              <strong>SHA-256 Document Checksum:</strong> Each generated invoice embeds a deterministic SHA-256 checksum over its core invoice fields.
            </li>
            <li>
              <strong>Statutory Retention (&sect; 147 AO):</strong> Billing and invoice records are maintained for statutory retention periods pursuant to German commercial and tax law (&sect; 147 AO / &sect; 14b UStG).
            </li>
          </ul>
        </section>

        <section id="vat-taxation" className="space-y-4">
          <h2>VAT &amp; EU VIES Validation</h2>
          <p>
            Tax calculation follows the active storefront tax configuration, and business customers can validate and store their EU VAT Identification Number on their billing profile:
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Customer Type</th>
                  <th>Tax Handling</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Retail &amp; Standard Orders</td>
                  <td className="font-mono text-[var(--fg)]">Itemized on Checkout</td>
                  <td>Applicable statutory VAT or &sect; 19 UStG notice itemized clearly on order summaries and invoices.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">EU Business VAT ID</td>
                  <td className="font-mono text-[var(--fg)]">Verified via EU VIES</td>
                  <td>Validate your EU VAT ID in Account Settings so it appears on issued invoices.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <Callout type="tip" title="VIES VAT ID Validation">
            EU businesses can enter their VAT Identification Number (e.g. <code>DE123456789</code>) under <strong>Dashboard &rarr; Profile &rarr; Account</strong> and click <strong>Verify</strong> to validate it against the European Commission VIES registry.
          </Callout>
        </section>

        <section id="pdf-invoices" className="space-y-4">
          <h2>Downloading Vector PDF Invoices</h2>
          <p>
            Download finalized invoices by clicking the <strong>PDF</strong> button in <strong>Dashboard &rarr; Profile &rarr; Billing</strong>, and settle open invoices online using <strong>Pay Now</strong>. Each document includes itemized descriptions, EUR totals, provider details, and reference checksums.
          </p>
        </section>

        <section id="payment-methods" className="space-y-4">
          <h2>Payment Methods &amp; Billing Cycles</h2>
          <p>
            VaultScope processes payments securely via Stripe Payment Element for initial orders and open renewal invoices:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Credit &amp; Debit Cards:</strong> Visa, Mastercard, and major cards processed via Stripe.
            </li>
            <li>
              <strong>Wallets &amp; Instant Methods:</strong> Apple Pay, Google Pay, PayPal, and Klarna presented through Stripe Payment Element.
            </li>
            <li>
              <strong>SEPA Direct Debit:</strong> Supported SEPA bank payment options through Stripe.
            </li>
          </ul>
        </section>

        <section id="accounting-cc" className="space-y-4">
          <h2>Automated Accounting Email CC</h2>
          <p>
            In <strong>Dashboard &rarr; Profile &rarr; Billing</strong>, you can configure an <strong>Invoice Dispatch Recipient (CC)</strong> (e.g. <code>accounting@yourcompany.de</code>) so issued invoices are automatically delivered to your finance inbox.
          </p>
        </section>

        <section id="cancellation-terms" className="space-y-4">
          <h2>Cancellation &amp; Grace Period</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Self-Service Cancellation:</strong> Cancel active services at the end of the current billing cycle or immediately from your dashboard.
            </li>
            <li>
              <strong>Grace Period:</strong> In the event of a failed renewal charge, a 7-day grace period allows you to update payment methods before suspension.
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
