import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';

export const OrderingGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'Ordering, Trials & Partner Campaigns — VaultScope Customer Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[
          { label: 'Customer Guides', path: '/docs' },
          { label: 'Ordering & Trials' },
        ]}
        title="Ordering, Promo Codes & Partner Campaigns"
        description="Deploy new services from Dashboard → Deploy New Service or partner landing pages (/ps/:slug): product categories, Dedicated billing cycles, promotional trials, partner add-on grants, Stripe checkout, and order state tracking."
      />

      <div className="space-y-12">
        <section id="deploy-flow" className="space-y-4 scroll-mt-28">
          <h2>1. Deploying a New Service</h2>
          <p>
            Start any new order from{' '}
            <Link
              to={getPath('/dashboard/new')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; Deploy New Service (/dashboard/new)
            </Link>
            . Four product families are available:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">One-Click Deploy (OCD)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Pick an app template or supply custom Docker Compose (eligible plans). Includes 1 free <code className="font-mono">*.vaultscope.dev</code> subdomain.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">SFTP Storage</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Encrypted ZFS storage vaults in Frankfurt (Germany) and Helsinki (Finland) accessible via port <code className="font-mono">2022</code> and <code className="font-mono">/web/client</code>.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Cloud VPS</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Virtual servers configured with your hostname, OS template selection, and Ed25519/RSA SSH key.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg)]">Dedicated Bare-Metal</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Custom chassis configurator with add-ons quoted live and multi-term billing cycle options.
              </p>
            </div>
          </div>
        </section>

        <section id="billing-cycles-promo" className="space-y-4 scroll-mt-28">
          <h2>2. Billing Cycles, Quotes &amp; Promo Codes</h2>
          <p>
            Standard compute and storage products bill monthly, while configurable Dedicated Servers quote both recurring charges and any applicable one-time setup fee across supported terms before checkout:
          </p>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Option / Feature</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Dedicated Term Options</td>
                  <td>Configurable Dedicated offerings support <code className="font-mono">monthly</code> (1 mo), <code className="font-mono">quarterly</code> (3 mo), <code className="font-mono">semiannually</code> (6 mo), <code className="font-mono">annually</code> (12 mo), and <code className="font-mono">triennially</code> (36 mo) cycles where enabled by the chassis.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Promo Codes</td>
                  <td>Enter valid promotional codes during checkout. Discounts are validated server-side before Stripe Payment Intent creation.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Trial Pricing Transparency</td>
                  <td>Trial offers display both the initial <code className="font-mono">€0.00</code> (or trial-period) amount and the regular post-trial renewal rate prior to confirming your order.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="partner-campaigns" className="space-y-4 scroll-mt-28">
          <h2>3. Partner Campaign Links (<code className="font-mono">/ps/:slug</code>)</h2>
          <p>
            Community and creator partnerships use dedicated storefront landing pages (<code className="font-mono">/ps/:slug</code>) with campaign-specific rules enforced at order time:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Promotional Trial Duration &amp; Quotas:</strong> Campaigns may override default trial days or trial storage quotas while transparently stating regular pricing upon renewal.
            </li>
            <li>
              <strong>Pre-Configured App or Egg Locks:</strong> OCD partner campaigns can lock deployment to a partnered Pelican Egg or app template slug; custom Compose overrides are disabled on locked partner containers.
            </li>
            <li>
              <strong>Single Claim Limit:</strong> Most partner campaigns limit claims to one per customer account (<code className="font-mono">limit_one_per_user</code>).
            </li>
            <li>
              <strong>Bundled Add-On Grants:</strong> Eligible OCD campaigns can grant a free <strong>Account Domain Add-On</strong> (+5 <code className="font-mono">*.vaultscope.dev</code> subdomains and unlimited custom domains) for 1–12 months. The grant remains active until the time limit expires or the claimed OCD instance is deleted, whichever occurs first, and never overwrites a customer&apos;s existing paid add-on.
            </li>
          </ul>
        </section>

        <section id="checkout-and-tracking" className="space-y-4 scroll-mt-28">
          <h2>4. Checkout Confirmations &amp; Order Tracking</h2>
          <p>
            Before submitting an order, review and confirm the storefront legal checkboxes covering VaultScope&apos;s Terms of Service, Cancellation Policy, and consent to immediate provisioning.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-sm font-semibold text-[var(--fg)]">Payment Authorization</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Paid orders use Stripe Payment Element with support for Express Checkout (Apple Pay, Google Pay, Link), cards, PayPal, Klarna, and SEPA options. Paid invoices issue immediately as GoBD PDFs.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-sm font-semibold text-[var(--fg)]">Tracking Order Fulfillment</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Inspect provisioning queue status and hardware delivery updates anytime under{' '}
                <Link
                  to={getPath('/dashboard/orders')}
                  className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                >
                  Dashboard &rarr; Orders (/dashboard/orders)
                </Link>
                .
              </p>
            </div>
          </div>

          <Callout type="info" title="Trial Sign-Up Without Immediate Card Capture">
            Free trial orders complete cleanly via <code className="font-mono">/dashboard/new</code> once legal confirmations are checked; your renewal invoice is generated automatically ahead of your trial end date.
          </Callout>
        </section>

        <DocPagination
          prev={{ title: 'User Login & Account Guide', path: '/docs/customer/getting-started' }}
          next={{ title: 'One-Click Deploy (OCD) Guide', path: '/docs/customer/ocd' }}
        />
      </div>
    </article>
  );
};
