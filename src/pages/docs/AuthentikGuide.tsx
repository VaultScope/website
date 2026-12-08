import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { DocTable } from './components/DocTable';
import { Callout } from './components/Callout';
import { CodeBlock } from './components/CodeBlock';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

/**
 * Route kept at /docs/authentik for existing links. VAMOS authenticates natively; the page
 * documents that and the status of the legacy Authentik variables. Section ids are the old ones.
 */
export const DocsAuthentikGuide = () => {
  const { path } = useDocsLocale();
  useDocsTitle('Authentication — VaultScope Systems');

  return (
    <article lang="en">
      <DocHeader
        breadcrumbs={[{ label: 'Authentication' }]}
        title="Authentication"
        description="How customers, staff, and API clients authenticate against VAMOS: native email and password login, JWT audiences, TOTP, CSRF, SSE tickets, API keys, and revocation."
      />

      <section id="overview">
        <h2>How sign-in works</h2>
        <p>
          VAMOS (the VaultScope API) authenticates users itself. There is no external identity provider in the login
          path. A client posts credentials to <code>POST /api/auth/login</code> with an <code>audience</code> of{' '}
          <code>storefront</code> (customers) or <code>admin</code> (staff, used by CAMOS) and receives a signed JWT.
        </p>
        <CodeBlock
          title="Customer login"
          language="bash"
          code={`curl -sS https://api.vaultscope.de/api/auth/login \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"you@example.com","password":"…","audience":"storefront"}'`}
        />
        <p>The response is one of two shapes:</p>
        <DocTable label="Login responses">
          <thead>
            <tr>
              <th>Case</th>
              <th>Body</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Success</td>
              <td>
                <code>{'{ token, claims, username?, name?, email_verified }'}</code>
              </td>
            </tr>
            <tr>
              <td>TOTP required</td>
              <td>
                <code>{'{ mfa_required: true, email, message }'}</code>. Repeat the request with{' '}
                <code>totp_code</code> set to the 6-digit code or a recovery code.
              </td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          The Storefront keeps the token in <code>localStorage</code> under <code>vs_token</code> and sends it as{' '}
          <code>Authorization: Bearer …</code>. Tokens expire after <code>JWT_EXPIRATION_SECS</code>: default 24 hours,
          allowed range 60 seconds to 30 days.
        </p>
      </section>

      <section id="create-provider">
        <h2>Audiences</h2>
        <p>
          Every token carries an <code>audience</code> claim. Storefront routes (<code>/api/storefront/*</code>) accept
          only <code>storefront</code> tokens and admin routes (<code>/api/admin/*</code>) only <code>admin</code>{' '}
          tokens. A valid token on the wrong surface gets <code>403</code>. Customers and staff live in separate tables
          (<code>customers</code>, <code>staff</code>), so one email address can have both kinds of account.
        </p>
      </section>

      <section id="create-apps">
        <h2>API keys and event streams</h2>
        <h3>Customer API keys</h3>
        <p>
          For scripts and integrations, customers create keys under{' '}
          <Link to={path('/dashboard/api')} className="vs-link">
            Dashboard → API
          </Link>
          . Keys start with <code>vs_live_</code>, are sent as a Bearer token, work only on{' '}
          <code>/api/storefront/*</code>, and carry one or more scopes. Details in the{' '}
          <Link to={path('/docs/api#auth-headers')} className="vs-link">
            API reference
          </Link>
          .
        </p>
        <h3>SSE tickets</h3>
        <p>
          Browsers cannot set headers on <code>EventSource</code>, so live ticket updates use a ticket instead of the
          JWT: call <code>POST /api/auth/sse-ticket</code> with your Bearer token, then open{' '}
          <code>…/tickets/{'{id}'}/events?ticket=…</code>. A ticket is single-use, valid for 30 seconds, and bound to the
          same audience as the token that created it. <code>/events</code> endpoints accept nothing else.
        </p>
      </section>

      <section id="redirect-uris">
        <h2>CSRF</h2>
        <p>
          State-changing requests (<code>POST</code>, <code>PUT</code>, <code>PATCH</code>, <code>DELETE</code>) must
          either carry a Bearer credential that verifies (a signed JWT or an active <code>vs_live_</code> key), or an{' '}
          <code>X-CSRF-Token</code> header matching the CSRF cookie. Get both from <code>GET /api/csrf</code>, which
          returns <code>{'{ "token": "…" }'}</code> and sets the cookie. Unauthenticated forms such as registration use
          this path. Failure returns <code>403</code>.
        </p>
      </section>

      <section id="rbac-groups">
        <h2>Staff permissions and revocation</h2>
        <p>
          Admin routes check named permissions per request, for example <code>services.manage</code>,{' '}
          <code>tickets.manage</code>, <code>settings.manage</code>, or <code>staff.manage</code>. Permissions are
          assigned to staff in CAMOS.
        </p>
        <p>
          Customers and staff each have an <code>auth_version</code>. It is embedded in every token and compared with the
          database on each request. Logging out or an administrative reset increments it, which invalidates all existing
          tokens for that account at once. Suspended or closed customer accounts are rejected the same way.
        </p>
      </section>

      <section id="backend-config">
        <h2>Configuration</h2>
        <DocTable label="Authentication environment variables">
          <thead>
            <tr>
              <th>Variable</th>
              <th>Effect</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>JWT_SECRET</code>
              </td>
              <td>Required. HMAC signing key. VAMOS refuses to start if it is shorter than 32 characters (64 in release builds), has fewer than 12 distinct characters, or contains placeholder text.</td>
            </tr>
            <tr>
              <td>
                <code>JWT_EXPIRATION_SECS</code>
              </td>
              <td>Token lifetime. Default 86400; values outside 60 to 2592000 fall back to the default with a warning.</td>
            </tr>
            <tr>
              <td>
                <code>AUTH_MODE</code>, <code>AUTHENTIK_*</code>
              </td>
              <td>Legacy. Parsed at startup but not used by any login or token check (see below).</td>
            </tr>
          </tbody>
        </DocTable>
        <Callout type="warning" title="Authentik is not used">
          Earlier versions of this page described an Authentik OIDC setup with providers, redirect URIs, and group
          mapping. VAMOS still reads <code>AUTH_MODE</code> (default <code>local</code>),{' '}
          <code>AUTHENTIK_ENABLED</code>, <code>AUTHENTIK_ISSUER</code>, and the <code>AUTHENTIK_CLIENT_SECRET_*</code>{' '}
          variables, but no code path validates Authentik tokens or JWKS. Setting them has no effect on sign-in. You do
          not need an Authentik instance to run VaultScope.
        </Callout>
      </section>

      <section id="troubleshooting">
        <h2>Troubleshooting</h2>
        <DocTable label="Authentication errors">
          <thead>
            <tr>
              <th>Response</th>
              <th>Likely cause</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>401</code> on every request
              </td>
              <td>Token expired, or <code>auth_version</code> changed after a logout or reset. Sign in again.</td>
            </tr>
            <tr>
              <td>
                <code>403</code> on admin routes
              </td>
              <td>A storefront token was sent to <code>/api/admin/*</code>, or the staff member lacks the permission.</td>
            </tr>
            <tr>
              <td>
                <code>403</code> on a POST without Bearer
              </td>
              <td>
                Missing or stale <code>X-CSRF-Token</code>. Fetch <code>/api/csrf</code> again in the same cookie jar.
              </td>
            </tr>
            <tr>
              <td>
                <code>403</code> with an API key
              </td>
              <td>The key lacks the scope for that route, or the route is closed to keys (see API reference).</td>
            </tr>
            <tr>
              <td>
                <code>429</code> on login
              </td>
              <td>Strict auth rate limit (20 requests per minute per client). Wait and retry.</td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <DocPagination />
    </article>
  );
};
