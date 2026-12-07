import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';

export const TroubleshootingGuide = () => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (path: string) => (isGerman ? `/de${path}` : path);

  useEffect(() => {
    document.title = 'Troubleshooting, Recovery & Reports — VaultScope Customer Docs';
  }, []);

  return (
    <article>
      <DocHeader
        breadcrumbs={[
          { label: 'Customer Guides', path: '/docs' },
          { label: 'Troubleshooting & Reports' },
        ]}
        title="Troubleshooting, Recovery & Compliance Reports"
        description="Self-service diagnostics for account lockouts and 2FA recovery, SFTP connection errors on port 2022, OCD container crash loops and custom domain TXT/CNAME verification, VPS/Dedicated out-of-band consoles, and submitting Abuse or DMCA notices."
      />

      <div className="space-y-12">
        <section id="account-recovery" className="space-y-4 scroll-mt-28">
          <h2>1. Account Sign-In &amp; 2FA Recovery</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Lost Authenticator App / TOTP Device</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Enter one of your saved <strong>single-use recovery codes</strong> at login instead of the 6-digit TOTP code. After signing in, open{' '}
                <Link
                  to={getPath('/dashboard/profile/mfa')}
                  className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                >
                  Dashboard &rarr; Account &rarr; Security
                </Link>{' '}
                to disable and re-enroll 2FA cleanly.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] space-y-2">
              <div className="text-sm font-semibold text-[var(--fg)]">Verification Link Expired</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Email verification tokens are strictly time-limited. Open{' '}
                <Link
                  to={getPath('/dashboard/profile')}
                  className="text-[var(--fg)] underline underline-offset-4 hover:text-[var(--fg-secondary)]"
                >
                  Dashboard &rarr; Account
                </Link>{' '}
                to request a fresh verification link, or check spam filters for notifications from <code className="font-mono">vaultscope.de</code>.
              </p>
            </div>
          </div>
        </section>

        <section id="ocd-domain-troubleshooting" className="space-y-4 scroll-mt-28">
          <h2>2. OCD Container &amp; Domain Verification Checks</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Symptom</th>
                  <th>Likely Cause</th>
                  <th>Resolution</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Custom domain fails verification</td>
                  <td>Missing DNS propagation, proxy orange-cloud mismatch, or inactive Domain Add-On.</td>
                  <td>Confirm both your unique <code className="font-mono">TXT _vaultscope-challenge.&lt;domain&gt;</code> record and <code className="font-mono">CNAME fsn1.vaultscope.dev</code> record resolve publicly, and confirm your Account Domain Add-On (or partner grant) is active.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Env save returns rejected key error</td>
                  <td>Restricted runtime variable name supplied.</td>
                  <td>Keys such as <code className="font-mono">PATH</code>, <code className="font-mono">HOME</code>, <code className="font-mono">LD_PRELOAD</code>, <code className="font-mono">DOCKER_HOST</code>, <code className="font-mono">P_*</code>, or <code className="font-mono">OCD_*</code> are blocked server-side to protect container isolation.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Container stops shortly after start</td>
                  <td>Missing app environment variable or startup error inside container process.</td>
                  <td>Inspect startup output in the <strong>Logs</strong> tab of <code className="font-mono">/dashboard/odp/:id</code>, correct env settings, and click <strong>Restart</strong>.</td>
                </tr>
                <tr>
                  <td className="font-medium text-[var(--fg)]">Cannot add more <code className="font-mono">*.vaultscope.dev</code> subdomains</td>
                  <td>Reached base quota (1 per non-terminated OCD instance) without active Domain Add-On.</td>
                  <td>Remove unused subdomains under the <strong>Domains</strong> tab or activate the Account Domain Add-On (<code className="font-mono">€1.99/mo</code>) for +5 subdomains and unlimited custom domains.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <CodeBlock
            language="bash"
            title="Verify DNS Propagation Locally Before Clicking Verify"
            code={`# 1. Check challenge TXT record
dig +short TXT _vaultscope-challenge.app.example.com

# 2. Check CNAME routing target
dig +short CNAME app.example.com   # Expect: fsn1.vaultscope.dev.`}
          />
        </section>

        <section id="sftp-vps-ds-troubleshooting" className="space-y-4 scroll-mt-28">
          <h2>3. SFTP, Cloud VPS &amp; Dedicated Recovery</h2>
          <ul className="list-disc pl-5 space-y-2.5">
            <li>
              <strong>SFTP Connection Refused or Timeout:</strong> Always connect to <code className="font-mono">sftp.vaultscope.de</code> on port <strong>2022</strong> (not port <code className="font-mono">22</code>). Test login immediately inside the Web File Manager (<code className="font-mono">/web/client</code>) using the isolated credentials from <Link to={getPath('/dashboard/sftp')} className="text-[var(--fg)] underline underline-offset-4">Dashboard &rarr; SFTP</Link>.
            </li>
            <li>
              <strong>Cloud VPS Locked Out by Firewall (<code className="font-mono">ufw</code> / <code className="font-mono">nftables</code>):</strong> Open <Link to={getPath('/dashboard/vps')} className="text-[var(--fg)] underline underline-offset-4">Dashboard &rarr; VPS</Link>, select the server, and click <strong>Console</strong> to launch an out-of-band console tab and fix firewall rules without resetting disks.
            </li>
            <li>
              <strong>Dedicated Bare-Metal Unbootable Kernel:</strong> Open <Link to={getPath('/dashboard/ds')} className="text-[var(--fg)] underline underline-offset-4">Dashboard &rarr; Dedicated</Link>, request an <strong>IPMI / KVM</strong> session, and use the inline console URL and temporary credentials to access GRUB, BIOS, or rescue ISOs.
            </li>
          </ul>
        </section>

        <section id="abuse-dmca-reports" className="space-y-4 scroll-mt-28">
          <h2>4. Abuse, DMCA &amp; Compliance Reporting</h2>
          <p>
            Report network abuse, copyright complaints, or general compliance notices using VaultScope&apos;s dedicated public intake portal:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to={getPath('/report/abuse')}
              className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] hover:border-[var(--accent-bright)] transition-colors space-y-1.5"
            >
              <div className="text-sm font-semibold text-[var(--fg)]">Report Abuse (/report/abuse)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Report spam, phishing, malware, DDoS floods, or unauthorized scanning originating from VaultScope IPs.
              </p>
            </Link>
            <Link
              to={getPath('/report/dmca')}
              className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] hover:border-[var(--accent-bright)] transition-colors space-y-1.5"
            >
              <div className="text-sm font-semibold text-[var(--fg)]">DMCA Takedown (/report/dmca)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Submit structured copyright infringement notifications with affected URLs and rights holder details.
              </p>
            </Link>
            <Link
              to={getPath('/report/other')}
              className="p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-secondary)] hover:border-[var(--accent-bright)] transition-colors space-y-1.5"
            >
              <div className="text-sm font-semibold text-[var(--fg)]">Other Compliance (/report/other)</div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Submit security disclosures, law-enforcement inquiries, or privacy/data requests cleanly.
              </p>
            </Link>
          </div>

          <Callout type="info" title="Live Service Status">
            Before opening an outage ticket, check real-time datacenter and service health at <code className="font-mono">https://status.vaultscope.de/status/vs</code>.
          </Callout>
        </section>

        <DocPagination
          prev={{ title: 'AI & MCP Server (mcp.vaultscope.dev)', path: '/docs/customer/mcp' }}
          next={{ title: 'Documentation Overview', path: '/docs' }}
        />
      </div>
    </article>
  );
};
