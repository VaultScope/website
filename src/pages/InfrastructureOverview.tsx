import { Button, RuledTable } from '../components/Shared';
import { WaitlistForm } from '../components/WaitlistForm';
import { InteractiveShowcase } from '../components/InteractiveShowcase';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { SeoHead } from '../components/SeoHead';
import { buildBreadcrumbList, buildInfrastructureServiceSchema } from '../lib/seoSchema';

export const InfrastructureOverview = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';

  const secondaryPlatforms = [
    {
      title: 'One-Click Deploy (OCD)',
      desc: isDe
        ? 'Vorkonfigurierte Open-Source-Anwendungen auf isolierten Container-Instanzen mit automatischem Reverse-Proxy, TLS und portabler VPS-Migration.'
        : 'Pre-configured open-source applications deployed in isolated OCI containers with automated reverse proxy, TLS, and portable VPS migration.',
      cta: isDe ? 'OCD ansehen' : 'Explore OCD',
      href: '/deploy',
      status: isDe ? 'Jetzt verfügbar' : 'Available Now',
      availableNow: true,
      beta: true,
    },
    {
      title: t.infrastructureOverview.cloud.title,
      desc: t.infrastructureOverview.cloud.desc,
      cta: t.infrastructureOverview.cloud.cta,
      href: '/infrastructure/cloud/',
      status: isDe ? 'Warteliste offen' : 'Waitlist Open',
      availableNow: false,
      beta: false,
    },
    {
      title: t.infrastructureOverview.managed.title,
      desc: t.infrastructureOverview.managed.desc,
      cta: t.infrastructureOverview.managed.cta,
      href: '/infrastructure/managed/',
      status: isDe ? 'Auf Anfrage verfügbar' : 'Available on Request',
      availableNow: true,
      beta: false,
    },
  ];

  const comparisonRows = isDe
    ? [
        {
          name: 'Dedizierte Server',
          href: '/infrastructure/dedicated/',
          beta: true,
          isolation: 'Single-Tenant Physische Hardware',
          storage: 'Dediziertes RAID / ZFS',
          access: 'Root SSH · IPMI / KVM · Ungeteilter Port',
          status: 'Verfügbar (bis zu 7 Werktage)',
          available: true,
        },
        {
          name: 'SFTP- & Backup-Speicher',
          href: '/infrastructure/storage/',
          beta: false,
          isolation: 'OS-Chroot + ZFS-Dataset',
          storage: 'Redundante ZFS-Prüfsummen-Pools',
          access: 'SFTP · SCP · rsync · Borg · Restic',
          status: 'Jetzt verfügbar',
          available: true,
        },
        {
          name: 'One-Click Deploy (OCD)',
          href: '/deploy',
          beta: true,
          isolation: 'OCI-Container & Bridge-Netzwerk',
          storage: 'Persistente Enterprise-HDD-Volumes',
          access: 'Automatisches HTTPS · Compose-Export',
          status: 'Jetzt verfügbar',
          available: true,
        },
        {
          name: 'Cloud VPS',
          href: '/infrastructure/cloud/',
          beta: false,
          isolation: 'KVM-Hypervisor (Proxmox VE)',
          storage: 'Enterprise-Storage-Pool',
          access: 'Root SSH · IPv4 + /64 IPv6 · VNC',
          status: 'Warteliste offen',
          available: false,
        },
        {
          name: 'Managed Infrastructure',
          href: '/infrastructure/managed/',
          beta: false,
          isolation: 'Dedizierte & geclusterte Systeme',
          storage: 'Verwaltetes ZFS / RAID + Offsite-Backups',
          access: '24/7 Überwachung · Incident Response',
          status: 'Auf Anfrage verfügbar',
          available: true,
        },
      ]
    : [
        {
          name: 'Dedicated Servers',
          href: '/infrastructure/dedicated/',
          beta: true,
          isolation: 'Single-Tenant Physical Hardware',
          storage: 'Dedicated RAID / ZFS',
          access: 'Root SSH · IPMI / KVM · Unshared Port',
          status: 'Available Now (up to 7 business days)',
          available: true,
        },
        {
          name: 'SFTP & Backup Storage',
          href: '/infrastructure/storage/',
          beta: false,
          isolation: 'OS Chroot + ZFS Dataset',
          storage: 'Redundant ZFS Checksum Pools',
          access: 'SFTP · SCP · rsync · Borg · Restic',
          status: 'Available Now',
          available: true,
        },
        {
          name: 'One-Click Deploy (OCD)',
          href: '/deploy',
          beta: true,
          isolation: 'OCI Containers & Bridge Mesh',
          storage: 'Persistent Enterprise HDD Volumes',
          access: 'Automated HTTPS · Compose Export',
          status: 'Available Now',
          available: true,
        },
        {
          name: 'Cloud VPS',
          href: '/infrastructure/cloud/',
          beta: false,
          isolation: 'KVM Hypervisor (Proxmox VE)',
          storage: 'Enterprise Storage Pool',
          access: 'Root SSH · IPv4 + /64 IPv6 · VNC',
          status: 'Waitlist Open',
          available: false,
        },
        {
          name: 'Managed Infrastructure',
          href: '/infrastructure/managed/',
          beta: false,
          isolation: 'Dedicated & Clustered Systems',
          storage: 'Managed ZFS / RAID + Offsite Backups',
          access: '24/7 Monitoring · Incident Response',
          status: 'Available on Request',
          available: true,
        },
      ];

  const openStack = isDe
    ? [
        { name: 'Proxmox VE', role: 'KVM-Virtualisierung & Cluster-Steuerung' },
        { name: 'Debian GNU/Linux', role: 'Stabiles Host-Betriebssystem auf allen Knoten' },
        { name: 'OpenZFS', role: 'Prüfsummen-Storage, Snapshots & Replikation' },
        { name: 'Pelican & OCI', role: 'Container-Isolierung für One-Click Deploy' },
        { name: 'Uptime Kuma & Beszel', role: 'Selbstgehostete Telemetrie & Verfügbarkeitsprüfung' },
        { name: 'VAMOS & CAMOS', role: 'Quelloffenes Rust-API-Gateway & Control Plane' },
      ]
    : [
        { name: 'Proxmox VE', role: 'KVM virtualization & cluster management' },
        { name: 'Debian GNU/Linux', role: 'Production host operating system across nodes' },
        { name: 'OpenZFS', role: 'End-to-end checksummed storage & replication' },
        { name: 'Pelican & OCI', role: 'Container isolation for One-Click Deploy' },
        { name: 'Uptime Kuma & Beszel', role: 'Self-hosted telemetry & availability checks' },
        { name: 'VAMOS & CAMOS', role: 'First-party open-source Rust API & control plane' },
      ];

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={t.infrastructureOverview.title}
        description={t.infrastructureOverview.description}
        path="/infrastructure"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: isDe
                ? 'VaultScope Infrastruktur-Plattformen'
                : 'VaultScope Infrastructure Platforms',
              description: t.infrastructureOverview.description,
              path: '/infrastructure',
              serviceType: 'Cloud Infrastructure Hosting',
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
            ],
            isDe,
          ),
        ]}
      />

      {/* 1. Wide Minimal Infrastructure Hero */}
      <section className="border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container pt-16 pb-16 lg:pt-28 lg:pb-24">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[var(--fg-faint)]">
            <LocaleLink to="/" className="hover:text-[var(--fg)] transition-colors">
              VaultScope
            </LocaleLink>
            <span>/</span>
            <span className="text-[var(--fg-secondary)]">{t.nav.infrastructure}</span>
          </nav>

          <h1 className="text-display-xl text-[var(--fg)] max-w-[18ch] mb-6">
            {t.infrastructureOverview.title}
          </h1>

          <p className="text-body-l text-[var(--fg-secondary)] max-w-[60ch] mb-9">
            {t.infrastructureOverview.description}
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <a href="#platforms" className="vs-btn-primary h-11 px-6">
              <span>{isDe ? 'Plattformen ansehen' : 'Explore Platforms'}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <LocaleLink to="/company/contact/" className="vs-btn-secondary h-11 px-6">
              <span>{t.common.getInTouch}</span>
            </LocaleLink>
          </div>

          {/* Minimal 3-Column European Standards Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 pt-14 mt-14 border-t border-[var(--line)]">
            {t.hosting.facts.map((fact) => (
              <div key={fact.label} className="space-y-1">
                <p className="text-xs text-[var(--fg-faint)]">{fact.label}</p>
                <p className="text-base font-semibold tracking-tight text-[var(--fg)]">
                  {fact.value}
                </p>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{fact.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Interactive Flagship Infrastructure Showcases + Secondary Platforms */}
      <section id="platforms" className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container space-y-16">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Infrastruktur-Plattformen' : 'Infrastructure Platforms'}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Compute-, Speicher- und Container-Systeme in Deutschland und Österreich — ohne proprietären Lock-in.'
                : 'Compute, storage, and container systems operated in Germany and Austria — engineered without proprietary lock-in.'}
            </p>
          </div>

          {/* Primary Interactive Showcases */}
          <div className="grid grid-cols-1 lg:grid-cols-2 border border-[var(--line)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--line)]">
            <InteractiveShowcase
              variant="layer"
              title={t.infrastructureOverview.dedicated.title}
              beta
              description={t.infrastructureOverview.dedicated.desc}
              nodes={
                isDe
                  ? [
                      { label: 'Single-Tenant', detail: 'Exklusive Hardware' },
                      { label: 'ZFS / RAID', detail: 'Dedizierter Speicher' },
                      { label: 'Bis zu 7 Werktage', detail: 'Jetzt verfügbar' },
                    ]
                  : [
                      { label: 'Single-Tenant', detail: 'Unshared bare metal' },
                      { label: 'ZFS / RAID', detail: 'Dedicated drives' },
                      { label: 'Up to 7 business days', detail: 'Available Now' },
                    ]
              }
              cornerCode="DE / AT"
              href="/infrastructure/dedicated/"
              cta={t.infrastructureOverview.dedicated.cta}
            />

            <InteractiveShowcase
              variant="peel"
              title={isDe ? 'SFTP- & Backup-Speicher' : 'SFTP & Backup Storage'}
              description={
                isDe
                  ? 'Chroot-isolierter Netzwerkspeicher auf ZFS-Basis für automatisierte Offsite-Backups mit BorgBackup, Restic, rsync und rclone.'
                  : 'Chroot-isolated network storage backed by redundant ZFS pools for automated offsite backups via BorgBackup, Restic, rsync, and rclone.'
              }
              cornerCode="sftp.vaultscope.de"
              cornerDetail="Port :2022 · OpenZFS"
              specItems={
                isDe
                  ? ['Jetzt verfügbar', 'Chroot-Isolation', 'SSH Ed25519 / RSA']
                  : ['Available Now', 'Chroot Isolation', 'SSH Ed25519 / RSA']
              }
              href="/infrastructure/storage/"
              cta={isDe ? 'Speicher ansehen' : 'Explore Storage'}
            />
          </div>

          {/* Calm Open 3-Column Row for OCD, Cloud VPS & Managed */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-14 pt-2">
            {secondaryPlatforms.map((platform) => (
              <div key={platform.href} className="flex flex-col justify-between gap-5">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold tracking-tight text-[var(--fg)]">
                        <LocaleLink
                          to={platform.href}
                          className="hover:text-[var(--fg-secondary)] transition-colors"
                        >
                          {platform.title}
                        </LocaleLink>
                      </h3>
                      {platform.beta && <span className="vs-tag-beta">Beta</span>}
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-faint)]">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          platform.availableNow ? 'bg-[var(--ok)]' : 'bg-[var(--fg-faint)]'
                        }`}
                      />
                      {platform.status}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                    {platform.desc}
                  </p>
                </div>

                <div>
                  <LocaleLink
                    to={platform.href}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
                  >
                    <span>{platform.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </LocaleLink>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Side-by-Side Technical Comparison Matrix */}
      <section className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe
                ? 'Isolationsmodelle & Verfügbarkeit'
                : 'Isolation models & availability'}
            </h2>
          </div>

          <RuledTable>
            <table className="w-full min-w-[720px] text-left border-collapse border-t border-[var(--line)]">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs font-sans text-[var(--fg-faint)]">
                  <th className="py-3.5 pr-5 font-medium">{isDe ? 'Plattform' : 'Platform'}</th>
                  <th className="py-3.5 px-4 font-medium">{isDe ? 'Isolationsmodell' : 'Isolation Model'}</th>
                  <th className="py-3.5 px-4 font-medium">{isDe ? 'Speicher' : 'Storage'}</th>
                  <th className="py-3.5 px-4 font-medium">{isDe ? 'Zugriff & Protokolle' : 'Access & Protocols'}</th>
                  <th className="py-3.5 px-4 font-medium">{isDe ? 'Verfügbarkeit' : 'Availability'}</th>
                  <th className="py-3.5 pl-5 font-medium text-right">{isDe ? 'Seite' : 'Explore'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {comparisonRows.map((row) => (
                  <tr key={row.href} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-4 pr-5">
                      <div className="flex items-center gap-2">
                        <LocaleLink
                          to={row.href}
                          className="text-sm font-semibold text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
                        >
                          {row.name}
                        </LocaleLink>
                        {row.beta && <span className="vs-tag-beta">Beta</span>}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs text-[var(--fg-secondary)]">{row.isolation}</td>
                    <td className="py-4 px-4 text-xs text-[var(--fg-muted)]">{row.storage}</td>
                    <td className="py-4 px-4 font-mono text-xs text-[var(--fg-muted)]">{row.access}</td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-secondary)]">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            row.available ? 'bg-[var(--ok)]' : 'bg-[var(--fg-faint)]'
                          }`}
                        />
                        {row.status}
                      </span>
                    </td>
                    <td className="py-4 pl-5 text-right whitespace-nowrap">
                      <LocaleLink
                        to={row.href}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
                      >
                        <span>{t.common.learnMore}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </LocaleLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </RuledTable>
        </div>
      </section>

      {/* 4. Asymmetric Open-Source Stack Split */}
      <section className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="text-display-m text-[var(--fg)]">
              {t.infrastructureOverview.technology.title}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {t.infrastructureOverview.technology.description}
            </p>
            <div className="pt-2">
              <LocaleLink to="/company/open-source/">
                <Button variant="outline">{t.infrastructureOverview.technology.cta}</Button>
              </LocaleLink>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-[var(--line)] border-t border-[var(--line)]">
            {openStack.map((item) => (
              <div
                key={item.name}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="font-mono text-sm font-medium text-[var(--fg)]">{item.name}</span>
                <span className="text-sm text-[var(--fg-secondary)]">{item.role}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Waitlist & Direct Engineering Allocation */}
      <section id="waitlist" className="py-20 lg:py-28">
        <div className="vs-container grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-display-m text-[var(--fg)]">
              {t.infrastructureOverview.waitlist.title}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {t.infrastructureOverview.waitlist.description}
            </p>
            <div className="pt-2">
              <LocaleLink to="/company/contact/">
                <Button variant="outline">{t.common.getInTouch}</Button>
              </LocaleLink>
            </div>
          </div>
          <div className="lg:col-span-7">
            <WaitlistForm />
          </div>
        </div>
      </section>
    </div>
  );
};
export default InfrastructureOverview;
