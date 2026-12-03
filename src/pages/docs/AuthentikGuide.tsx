import { useEffect } from 'react';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { CodeBlock } from './components/CodeBlock';
import { Callout } from './components/Callout';

export const DocsAuthentikGuide = () => {
  useEffect(() => {
    document.title = 'Authentik OIDC Single Sign-On Guide — VaultScope Docs';
  }, []);

  const providerSettings = `Provider Name: VaultScope Core OIDC
Authorization Flow: default-authorization-flow
Client Type: Public
Redirect URIs:
  - https://vaultscope.de/auth/callback
  - https://admin.vaultscope.de/callback
  - http://localhost:5173/auth/callback (Local Dev)
Signing Key: Authentik Self-signed Certificate (or Let's Encrypt)
Scopes:
  - openid
  - profile
  - email
  - groups`;

  const vamosConfig = `# Authentik OIDC Issuer (Must match the Issuer Claim in Authentik)
AUTHENTIK_ISSUER_URL=https://auth.vaultscope.de/application/o/vaultscope/
AUTHENTIK_CLIENT_ID=vaultscope-backend
AUTHENTIK_AUDIENCE=vaultscope`;

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'Authentik OIDC' }]}
        title="Authentik OIDC Single Sign-On"
        description="Step-by-step instructions for configuring Authentik as the centralized identity provider for customer authentication and staff RBAC authorization."
      />

      <div className="space-y-12">
        <section id="overview" className="space-y-4">
          <h2>Identity Architecture</h2>
          <p>
            VaultScope uses Authentik for centralized identity management, WebAuthn/TOTP multi-factor authentication, and federated Single Sign-On (SSO). Both the public Storefront and the CAMOS admin portal authenticate users via the OpenID Connect (OIDC) Authorization Code Flow with PKCE (Proof Key for Code Exchange).
          </p>
          <p>
            When a user signs in, Authentik generates an RSA-signed JSON Web Token (JWT). The VAMOS API validates these tokens against Authentik&apos;s JWKS discovery endpoint and extracts identity and permission claims.
          </p>
        </section>

        <section id="create-provider" className="space-y-4">
          <h2>1. Create OAuth2 Provider in Authentik</h2>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Log in to your Authentik Administrative Interface (<code>https://auth.your-domain.com</code>).
            </li>
            <li>
              Navigate to <strong>Applications &rarr; Providers</strong> and click <strong>Create</strong>.
            </li>
            <li>
              Select <strong>OAuth2/OpenID Provider</strong> and click <strong>Next</strong>.
            </li>
            <li>Configure the provider settings according to the specifications below:</li>
          </ol>
          <CodeBlock
            code={providerSettings}
            language="yaml"
            title="Authentik Provider Configuration"
          />
          <Callout type="tip" title="PKCE Requirement">
            Always set <strong>Client Type</strong> to <code>Public</code>. Public clients require PKCE (<code>code_challenge</code> and <code>code_verifier</code>), eliminating the need to expose client secrets in browser bundles.
          </Callout>
        </section>

        <section id="create-apps" className="space-y-4">
          <h2>2. Register Applications in Authentik</h2>
          <p>
            Under <strong>Applications &rarr; Applications</strong>, create two distinct application entries bound to your newly created provider:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>VaultScope Storefront:</strong> Slug <code>vaultscope-storefront</code>, Launch URL <code>https://vaultscope.de</code>, Provider <code>VaultScope Core OIDC</code>.
            </li>
            <li>
              <strong>VaultScope CAMOS Admin:</strong> Slug <code>vaultscope-camos</code>, Launch URL <code>https://admin.vaultscope.de</code>, Provider <code>VaultScope Core OIDC</code>.
            </li>
          </ul>
        </section>

        <section id="redirect-uris" className="space-y-4">
          <h2>3. Configure Redirect URIs</h2>
          <p>
            Authentik strictly validates redirect targets to prevent authorization code leakage. Ensure the following callback patterns are configured:
          </p>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Redirect Callback URI</th>
                  <th>Post-Logout URI</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Storefront</td>
                  <td className="font-mono">https://vaultscope.de/auth/callback</td>
                  <td className="font-mono">https://vaultscope.de</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">CAMOS Admin</td>
                  <td className="font-mono">https://admin.vaultscope.de/callback</td>
                  <td className="font-mono">https://admin.vaultscope.de/login</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="rbac-groups" className="space-y-4">
          <h2>4. Staff Group &amp; Scope Mapping</h2>
          <p>
            Administrative access to CAMOS and VAMOS admin endpoints requires the <code>vaultscope-admin</code> group:
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              In Authentik, go to <strong>Directory &rarr; Groups</strong> and create a group named <code>vaultscope-admin</code>.
            </li>
            <li>
              Add all staff and engineering team members who require administrator access to this group.
            </li>
            <li>
              Navigate to <strong>Customization &rarr; Property Mappings</strong>, select <strong>Scope Mapping - OpenID &apos;groups&apos;</strong>, and verify that user groups are emitted in the <code>groups</code> or <code>ak_groups</code> token claim.
            </li>
          </ol>
        </section>

        <section id="backend-config" className="space-y-4">
          <h2>5. VAMOS Token Verification</h2>
          <p>Configure VAMOS to download and cache Authentik public signing keys:</p>
          <CodeBlock code={vamosConfig} language="ini" title="/opt/vaultscope/vamos/.env" />
          <p>
            VAMOS queries <code>/.well-known/openid-configuration</code> on boot and periodically refreshes the public key cache every 6 hours.
          </p>
        </section>

        <section id="troubleshooting" className="space-y-4">
          <h2>Troubleshooting OIDC Flows</h2>
          <ul className="list-disc pl-5 space-y-2.5">
            <li>
              <strong>Error: redirect_uri_mismatch</strong> — Verify that the URL registered in Authentik exactly matches the URL sent by the client, including trailing slashes, protocol (<code>https://</code>), and port.
            </li>
            <li>
              <strong>Error: 403 Forbidden on CAMOS Admin</strong> — The authenticated user is not in the <code>vaultscope-admin</code> Authentik group. Ensure the group mapping is attached to the OIDC provider.
            </li>
          </ul>
        </section>

        <DocPagination
          prev={{ title: 'System Architecture', path: '/docs/architecture' }}
          next={{ title: 'VAMOS API Reference', path: '/docs/api' }}
        />
      </div>
    </article>
  );
};
