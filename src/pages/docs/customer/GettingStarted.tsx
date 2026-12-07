import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';

export const GettingStarted = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'User Login & Account Guide — VaultScope Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'User Login & Account' }]}
        title="User Login & Account Guide"
        description="Create your VaultScope EU customer account, verify your email address, configure TOTP Two-Factor Authentication with recovery codes, verify an EU VAT ID via VIES, add invoice recipients, and customize your dashboard."
      />

      <div className="space-y-12">
        <section id="create-account" className="space-y-4 scroll-mt-28">
          <h2>1. Create an Account (EU Member States)</h2>
          <p>
            Customer registration on{' '}
            <Link
              to={getPath('/register')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              /register
            </Link>{' '}
            is available for residents and businesses within the <strong>27 EU member states</strong>:
          </p>
          <ol className="list-decimal pl-5 space-y-2.5">
            <li>
              <strong>Account Credentials:</strong> Enter your <strong>Username</strong>, <strong>Full Name</strong>, <strong>Email Address</strong>, and a <strong>Password</strong> (minimum 8 characters).
            </li>
            <li>
              <strong>Billing Address (with Live Lookup):</strong> Start typing your <strong>Street Address</strong>—the form queries address suggestions filtered to your selected EU country and fills in your <strong>Postal Code (PLZ)</strong> and <strong>City</strong> cleanly.
            </li>
            <li>
              <strong>Company &amp; EU VAT ID (Optional):</strong> Business customers can supply their <strong>Company</strong> name and <strong>EU VAT ID</strong> (e.g., <code>DE123456789</code>) during registration or validate it later via EU VIES under{' '}
              <Link
                to={getPath('/dashboard/profile')}
                className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
              >
                Dashboard &rarr; Account
              </Link>
              .
            </li>
          </ol>

          <Callout type="info" title="Partner Campaign Links (/ps/:slug)">
            If you arrive from a verified partner link (<code className="font-mono">/ps/:slug</code>), create your account or sign in first and complete checkout from that partner page so promotional trial durations, locked app/egg presets, and bundled add-on grants attach to your order.
          </Callout>
        </section>

        <section id="verify-email" className="space-y-3 scroll-mt-28">
          <h2>2. Verify Your Email</h2>
          <p>
            After registration, VaultScope sends a time-limited verification link to your primary email address. Click the link before it expires to confirm ownership of your mailbox.
          </p>
          <Callout type="tip" title="Didn't receive the verification link?">
            Check your spam folder first. You can request a fresh verification email at any time from <strong>Dashboard &rarr; Account</strong> (<code className="font-mono">/dashboard/profile</code>).
          </Callout>
        </section>

        <section id="sign-in" className="space-y-3 scroll-mt-28">
          <h2>3. Sign In to Your Dashboard</h2>
          <p>
            Sign in at{' '}
            <Link
              to={getPath('/login')}
              className="text-[var(--fg)] font-mono underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              /login
            </Link>{' '}
            with your registered email and password. If Two-Factor Authentication is enabled, enter the 6-digit code from your authenticator app or a single-use recovery code. Once signed in, you land on <code className="font-mono">/dashboard</code>.
          </p>
        </section>

        <section id="two-factor-auth" className="space-y-4 scroll-mt-28">
          <h2>4. Two-Factor Authentication (2FA) &amp; Recovery Codes</h2>
          <p>
            Protect your account with TOTP Two-Factor Authentication using any authenticator app (Ente Auth, Bitwarden, 1Password, Apple Passwords, Google Authenticator):
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Enabling 2FA</div>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs">
                <li>
                  Open <strong>Dashboard &rarr; Account &rarr; Security</strong> (<code className="font-mono">/dashboard/profile/mfa</code>).
                </li>
                <li>Click <strong>Set up 2FA</strong> to generate your QR code and manual secret.</li>
                <li>Scan the code in your authenticator app and confirm with a current 6-digit code.</li>
                <li>Store the displayed single-use recovery codes offline.</li>
              </ol>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Disabling 2FA</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                To remove 2FA from your account, open the same Security tab and provide both your <strong>current account password</strong> and either a valid <strong>6-digit TOTP code</strong> or one of your saved <strong>recovery codes</strong>.
              </p>
            </div>
          </div>
        </section>

        <section id="account-settings" className="space-y-4 scroll-mt-28">
          <h2>5. Profile, Invoice Recipients, Activity &amp; Account Closure</h2>
          <p>
            Inside <code className="font-mono">/dashboard/profile</code>, four sub-tabs organize account operations:
          </p>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Tab</th>
                  <th>Path</th>
                  <th>What You Can Manage</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Account</td>
                  <td className="font-mono text-[var(--fg)]">/dashboard/profile</td>
                  <td>Contact/billing details, EU VIES VAT ID verification, password change, customizable dashboard <strong>Quick Navigation</strong> shortcuts, verified <strong>Invoice Recipients</strong>, and <strong>Close Account</strong>.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Security</td>
                  <td className="font-mono text-[var(--fg)]">/dashboard/profile/mfa</td>
                  <td>Enable/disable TOTP 2FA and inspect recovery status.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Billing</td>
                  <td className="font-mono text-[var(--fg)]">/dashboard/profile/billing</td>
                  <td>View open balances, upcoming 7-day renewals, Stripe payment flow, active subscriptions, and GoBD invoice PDFs.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Activity</td>
                  <td className="font-mono text-[var(--fg)]">/dashboard/profile/activity</td>
                  <td>Paginated customer audit log tracking logins, billing events, service changes, and domain actions.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <Callout type="warning" title="Closing Your Account">
            You can permanently close your account under <strong>Account &rarr; Close Account</strong> by entering your current password, but only after all active infrastructure services have been terminated.
          </Callout>
        </section>

        <DocPagination
          prev={{ title: 'Documentation Overview', path: '/docs' }}
          next={{ title: 'Ordering, Trials & Partner Campaigns', path: '/docs/customer/ordering' }}
        />
      </div>
    </article>
  );
};
