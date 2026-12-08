import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { CodeBlock } from '../components/CodeBlock';
import { Callout } from '../components/Callout';
import { useDocsTitle } from '../useDocsLocale';

const VARS: Array<[string, string, string]> = [
  ['VITE_API_URL', '/api (Docker), http://localhost:3000/api (.env.example)', 'Base URL of VAMOS. Relative values use the same origin.'],
  ['VITE_STRIPE_PUBLISHABLE_KEY', 'none', 'Fallback Stripe key for invoice and add-on payments. Normally VAMOS supplies the key via /storefront/config.'],
  ['VITE_STRIPE_PUBLIC_KEY', 'none', 'Same fallback, read by the order page. Set both to the same value if you rely on the fallback.'],
  ['VITE_LISTMONK_URL', 'none', 'Newsletter (Listmonk). Leave unset to hide the signup.'],
  ['VITE_LISTMONK_LIST_UUID', 'none', 'Listmonk list to subscribe to.'],
  ['VITE_SENTRY_DSN', 'none', 'Error reporting. Unset disables Sentry.'],
  ['VITE_SENTRY_ENVIRONMENT', 'production (Docker)', 'Sentry environment tag.'],
  ['VITE_SENTRY_RELEASE', 'none', 'Sentry release name.'],
  ['VITE_GTM_IDS', 'none', 'Comma-separated Google Tag Manager IDs, loaded only after consent.'],
];

export const StorefrontConfig = () => {
  useDocsTitle('Configure the Storefront — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'Storefront', path: '/docs/systems/storefront' }, { label: 'Configure' }]}
        title="Configure the Storefront"
        description="Build-time variables, how they reach the bundle, locale routing, and the headers Caddy sends."
        projectKey="storefront"
      />

      <section id="env-matrix">
        <h2>Build variables</h2>
        <p>
          All variables are optional. Every one listed here is read somewhere in <code>src/</code>; there are no Authentik
          or OIDC variables, because the Storefront signs in through VAMOS directly.
        </p>
        <DocTable label="Storefront build variables">
          <thead>
            <tr>
              <th>Variable</th>
              <th>Default</th>
              <th>Effect</th>
            </tr>
          </thead>
          <tbody>
            {VARS.map(([name, def, effect]) => (
              <tr key={name}>
                <td>
                  <code>{name}</code>
                </td>
                <td className="min-w-[8rem]">{def}</td>
                <td className="min-w-[16rem]">{effect}</td>
              </tr>
            ))}
          </tbody>
        </DocTable>
        <Callout type="info" title="Inconsistent Stripe variable names">
          The code reads both <code>VITE_STRIPE_PUBLISHABLE_KEY</code> and <code>VITE_STRIPE_PUBLIC_KEY</code>, and the
          Dockerfile only declares the first as a build argument. In normal operation neither is needed, because the key
          comes from the API.
        </Callout>
      </section>

      <section id="env-sample">
        <h2>Example .env</h2>
        <CodeBlock
          language="ini"
          title=".env"
          code={`VITE_API_URL=https://api.example.com/api

# Optional
# VITE_LISTMONK_URL=https://newsletter.example.com
# VITE_LISTMONK_LIST_UUID=00000000-0000-0000-0000-000000000000
# VITE_SENTRY_DSN=https://<key>@o<org>.ingest.de.sentry.io/<project>
# VITE_GTM_IDS=GTM-XXXXXXX`}
        />
        <p>
          <code>SENTRY_AUTH_TOKEN</code> (source map upload) is a build secret, not a <code>VITE_</code> variable. With
          Docker, pass it as <code>--secret id=sentry_auth_token,src=token.txt</code> so it never ends up in an image
          layer.
        </p>
      </section>

      <section id="build-mechanics">
        <h2>Why changes need a rebuild</h2>
        <p>
          Vite replaces <code>import.meta.env.VITE_*</code> with literal strings during <code>npm run build</code>. A
          running container serves those files unchanged, so new values only take effect after a rebuild with new
          build arguments. Runtime variables of the container (<code>PORT</code>, <code>SEO_*</code>,{' '}
          <code>INTERNAL_API_URL</code>) configure the servers, not the app.
        </p>
      </section>

      <section id="i18n-routing">
        <h2>Locale routing</h2>
        <p>
          English is served without a prefix and German under <code>/de</code> (for example{' '}
          <code>/de/docs/customer/ordering</code>). Translations live in <code>src/i18n</code>. For internal links use{' '}
          <code>LocaleLink</code> or <code>useLocalePath()</code> from <code>src/i18n/context.tsx</code> so a German
          visitor stays on German pages. The dashboard is English only.
        </p>
      </section>

      <section id="security-headers">
        <h2>Headers and caching</h2>
        <p>The container’s Caddyfile sets these on every response:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <code>Strict-Transport-Security: max-age=31536000; includeSubDomains; preload</code>
          </li>
          <li>
            <code>X-Content-Type-Options: nosniff</code>, <code>X-Frame-Options: DENY</code>,{' '}
            <code>Referrer-Policy: strict-origin-when-cross-origin</code>
          </li>
          <li>
            A <code>Content-Security-Policy</code> that allows scripts only from the site, Stripe, and Google Tag Manager
          </li>
        </ul>
        <p>
          Hashed files under <code>/assets/</code> are cached for a year (<code>immutable</code>); a missing asset returns{' '}
          <code>no-store</code> so a stale chunk name is never cached after a deploy. Edit the CSP in the{' '}
          <code>Caddyfile</code> when you add a third-party script.
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
