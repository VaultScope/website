import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';

export const OcdGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'One-Click Deploy (OCD) Guide — VaultScope Customer Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[
          { label: 'Customer Guides', path: '/docs' },
          { label: 'One-Click Deploy (OCD)' },
        ]}
        title="One-Click Deploy (OCD) Guide"
        description="Deploy managed Docker containers on Pelican Panel (ocd.vaultscope.de), route free *.vaultscope.dev subdomains or custom domains, manage databases and environment variables, group services cleanly, or export your entire stack at any time."
      />

      <div className="space-y-12">
        <section id="what-is-ocd" className="space-y-4 scroll-mt-28">
          <h2>1. How OCD Works</h2>
          <p>
            <strong>One-Click Deploy (OCD)</strong> runs containerised workloads inside isolated instances orchestrated through{' '}
            <code className="font-mono">ocd.vaultscope.de</code> (Pelican Panel) in Falkenstein (<code className="font-mono">DE-FSN1</code>), or on your own attached Bring-Your-Own (BYO) server nodes. Manage every instance from{' '}
            <Link
              to={getPath('/dashboard/odp')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; OCD (/dashboard/odp)
            </Link>
            .
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)]">Zero Lock-In</div>
              <div className="text-sm font-semibold text-[var(--fg)]">Portable Docker Compose</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Every workload can be inspected and exported as standard <code className="font-mono">docker-compose.yml</code>, <code className="font-mono">.env</code>, and restore scripts at any time.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)]">Instant URLs</div>
              <div className="text-sm font-semibold text-[var(--fg)]">1 Free *.vaultscope.dev Slot</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Every active OCD instance includes one free VaultScope subdomain automatically provisioned in Cloudflare DNS with TLS ingress.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-1.5">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-bright)]">Full Control</div>
              <div className="text-sm font-semibold text-[var(--fg)]">Pelican + Databases + Logs</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Inspect container logs, manage environment variables, provision databases, and open Pelican Panel credentials directly from the instance view.
              </p>
            </div>
          </div>
        </section>

        <section id="apps-compose-partners" className="space-y-4 scroll-mt-28">
          <h2>2. App Templates, Custom Compose &amp; Partner Trials</h2>
          <p>
            When creating an OCD service under{' '}
            <Link
              to={getPath('/dashboard/new')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; Deploy New Service (/dashboard/new)
            </Link>
            , you can either pick a verified catalog app or supply custom container configuration depending on your plan:
          </p>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Deployment Mode</th>
                  <th>Minimum Checks Enforced</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Catalog App Templates</td>
                  <td>Validates selected plan CPU, RAM, and disk meet template minimums (<code className="font-mono">min_cpu_cores</code>, <code className="font-mono">min_ram_mb</code>, <code className="font-mono">min_disk_gb</code>).</td>
                  <td>Each template includes its SPDX license badge and upstream source URL. Managed hosting obeys SPDX license eligibility rules.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Partner Campaigns (<code>/ps/:slug</code>)</td>
                  <td>Enforces campaign rules (e.g., locked app/egg, custom trial days, and optional 1-claim-per-user limit).</td>
                  <td>Some partner campaigns bundle a time-limited Domain Add-On grant alongside a promotional trial or container tier.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Custom Docker Compose</td>
                  <td>Supported only on eligible non-partner / BYO deployments.</td>
                  <td>Paste custom YAML in the composer or modify and export it later via the <strong>Portable Docker Compose &amp; Migration</strong> tab.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="instance-management" className="space-y-4 scroll-mt-28">
          <h2>3. Container Controls, Env Vars &amp; Databases</h2>
          <p>
            Opening any instance under <code className="font-mono">/dashboard/odp/:id</code> gives you six management tabs:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Overview &amp; Power Controls</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Send <code className="font-mono">Start</code>, <code className="font-mono">Restart</code>, <code className="font-mono">Stop</code>, <code className="font-mono">Kill</code>, or <code className="font-mono">Reinstall</code> commands to Pelican Wings, assign the container to an OCD Group, and inspect Pelican Panel connection details (<code className="font-mono">ocd.vaultscope.de</code>).
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Environment Variables (<code>env</code> Tab)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Update runtime variables cleanly. Protected runtime/docker keys (<code className="font-mono">PATH</code>, <code className="font-mono">LD_PRELOAD</code>, <code className="font-mono">DOCKER_HOST</code>, etc.) and locked template schema violations are automatically rejected server-side.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Pelican Databases</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Create databases directly attached to your Pelican server, view generated connection hosts/usernames, rotate passwords via <strong>Reset Password</strong>, or delete unused databases.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Live Console &amp; Logs</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Read recent Wings container logs and inspect live container health and startup output directly from the dashboard.
              </p>
            </div>
          </div>
        </section>

        <section id="domains-addon" className="space-y-4 scroll-mt-28">
          <h2>4. Subdomains, Custom Domains &amp; Domain Add-On (€1.99/mo)</h2>
          <p>
            Open the <strong>Domains</strong> tab inside any OCD instance to configure HTTP/TLS routing to a container port. Quotas are calculated account-wide across your non-terminated OCD services:
          </p>

          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Plan / Tier</th>
                  <th><code>*.vaultscope.dev</code> Subdomains</th>
                  <th>Custom Domains</th>
                  <th>DNS &amp; Verification Behavior</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Included Base Quota</td>
                  <td className="font-mono text-[var(--fg)]">1 per active OCD instance</td>
                  <td className="font-mono text-[var(--fg-muted)]">0</td>
                  <td>Cloudflare <code className="font-mono">*.vaultscope.dev</code> A/CNAME records are created automatically and route to <code className="font-mono">fsn1.vaultscope.dev</code>.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Account Domain Add-On (€1.99/mo)</td>
                  <td className="font-mono text-[var(--fg)]">+5 additional slots</td>
                  <td className="font-mono text-[var(--fg)]">Unlimited</td>
                  <td>Each custom domain or subdomain generates a unique <code className="font-mono">TXT _vaultscope-challenge.&lt;domain&gt;</code> record plus <code className="font-mono">CNAME fsn1.vaultscope.dev</code> verification step before TLS issuance.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Partner Bundled Grant</td>
                  <td className="font-mono text-[var(--fg)]">+5 slots (grant window)</td>
                  <td className="font-mono text-[var(--fg)]">Unlimited (grant window)</td>
                  <td>Unlocks full Domain Add-On benefits when claiming an eligible partner campaign for 1–12 months. Ends at grant expiry or when the claimed OCD instance is deleted, whichever comes first.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <Callout type="info" title="What Happens When a Domain Add-On or Grant Ends">
            When the Account Domain Add-On is canceled/suspended or a partner grant ends, previously verified domains stay listed until removed, but you cannot verify custom domains or exceed your base per-instance <code className="font-mono">*.vaultscope.dev</code> slot limit without reactivating the add-on.
          </Callout>
        </section>

        <section id="groups-nodes-migration" className="space-y-4 scroll-mt-28">
          <h2>5. OCD Groups, BYO Nodes &amp; Stack Export</h2>
          <p>
            From{' '}
            <Link
              to={getPath('/dashboard/odp')}
              className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
            >
              Dashboard &rarr; OCD
            </Link>
            , you can organize deployments across nodes or move workloads cleanly:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>OCD Groups:</strong> Group related containers together (e.g. app + cache + worker) with an isolated bridge network so services communicate over internal service names without exposing extra public ports.
            </li>
            <li>
              <strong>BYO Target Nodes:</strong> Attach a VaultScope Cloud VPS or external Linux host via the <strong>My Nodes</strong> workflow using the generated one-time bootstrap &amp; verification script.
            </li>
            <li>
              <strong>Migration &amp; Export Wizard:</strong> Migrate a single app, an entire group, or your full stack to a VaultScope VPS, an external VPS, or download a portable <code className="font-mono">export_bundle</code> containing <code className="font-mono">docker-compose.yml</code>, sanitized <code className="font-mono">.env</code> values, and restore commands.
            </li>
          </ul>

          <CodeBlock
            language="bash"
            title="Typical Exported Stack Files"
            code={`# Exported bundle layout from Portable Docker Compose & Migration
docker-compose.yml   # Reproducible multi-service definition
.env.example         # Template for environment secrets you supply locally
restore.sh           # Helper steps to bring the stack up on any Docker host`}
          />
        </section>

        <section id="dns-and-security-guardrails" className="space-y-4 scroll-mt-28">
          <h2>6. Custom Domain DNS Records &amp; Env Guardrails</h2>
          <p>
            Unlike automatic <code className="font-mono">*.vaultscope.dev</code> subdomains, adding a custom domain requires explicit DNS verification in your own DNS provider before TLS ingress is enabled:
          </p>

          <CodeBlock
            language="text"
            title="Required DNS Records for Custom Domains"
            code={`Type: TXT
Name: _vaultscope-challenge.<your-domain>
Value: <token shown on Domains tab>

Type: CNAME
Name: <your-domain>   (or A record matching fsn1.vaultscope.dev at root apex)
Target: fsn1.vaultscope.dev`}
          />

          <p>
            When configuring container variables in the <strong>Env</strong> tab, VaultScope automatically rejects reserved runtime and panel keys (<code className="font-mono">DOCKER_HOST</code>, <code className="font-mono">DOCKER_TLS_VERIFY</code>, <code className="font-mono">DOCKER_CERT_PATH</code>, <code className="font-mono">LD_PRELOAD</code>, <code className="font-mono">LD_LIBRARY_PATH</code>, <code className="font-mono">PATH</code>, <code className="font-mono">HOME</code>, plus internal <code className="font-mono">P_*</code> and <code className="font-mono">OCD_*</code> variables) to keep containers isolated.
          </p>
        </section>

        <DocPagination
          prev={{ title: 'Ordering, Trials & Partner Campaigns', path: '/docs/customer/ordering' }}
          next={{ title: 'SFTP Storage Guide', path: '/docs/customer/sftp' }}
        />
      </div>
    </article>
  );
};
