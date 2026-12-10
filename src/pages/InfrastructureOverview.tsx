import { useMemo } from 'react';
import { Breadcrumbs, RuledTable } from '../components/Shared';
import { WaitlistForm } from '../components/WaitlistForm';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { SeoHead } from '../components/SeoHead';
import { buildBreadcrumbList, buildInfrastructureServiceSchema } from '../lib/seoSchema';
import { summarizeCategoryCatalog, useCatalogProducts } from '../lib/catalog';

function formatMonthlyFromPrice(amount: number, isDe: boolean): string {
  const formatted = `€${amount.toFixed(2)}`;
  return isDe ? `ab\u00A0${formatted}\u00A0/\u00A0Monat` : `from\u00A0${formatted}\u00A0/\u00A0mo`;
}

export const InfrastructureOverview = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const { allProducts, taxConfig, loading, error } = useCatalogProducts();

  const effectiveTaxRate = taxConfig.smallBusinessExempt ? 0 : taxConfig.taxRatePercent;
  const taxNoteShort =
    taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0
      ? isDe
        ? 'Gem. § 19 UStG (keine USt.)'
        : 'VAT\u2011exempt (§ 19 UStG)'
      : isDe
        ? `Inkl. ${taxConfig.taxRatePercent}\u00A0% MwSt.`
        : `Incl. ${taxConfig.taxRatePercent}% VAT`;

  const summaries = useMemo(() => {
    const raw = allProducts.map((p) => p.raw);
    return {
      dedicated: summarizeCategoryCatalog(raw, 'dedicated', effectiveTaxRate),
      storage: summarizeCategoryCatalog(raw, 'storage', effectiveTaxRate),
      odp: summarizeCategoryCatalog(raw, 'odp', effectiveTaxRate),
      game: summarizeCategoryCatalog(raw, 'game', effectiveTaxRate),
      vps: summarizeCategoryCatalog(raw, 'vps', effectiveTaxRate),
      managed: summarizeCategoryCatalog(raw, 'managed', effectiveTaxRate),
    };
  }, [allProducts, effectiveTaxRate]);

  // All VaultScope infrastructure products in one unified pattern
  const allPlatforms = [
    {
      id: 'dedicated',
      title: t.infrastructureOverview.dedicated.title,
      beta: true,
      href: '/infrastructure/dedicated/',
      cta: t.infrastructureOverview.dedicated.cta,
      desc: t.infrastructureOverview.dedicated.desc,
      specs: isDe
        ? [
            'Exklusive Single\u2011Tenant-Hardware (AMD EPYC & Ryzen)',
            'Dediziertes NVMe-RAID / ZFS & IPMI-/KVM-Konsole',
            'Standard bis zu 7 Werktage, Vorbestellung bis zu 2 Wochen',
          ]
        : [
            'Exclusive single\u2011tenant hardware (AMD EPYC & Ryzen)',
            'Dedicated NVMe RAID / ZFS & IPMI / KVM console',
            'Standard up to 7 business days, pre\u2011order up to 2 weeks',
          ],
      summary: summaries.dedicated,
      fallbackStatus: isDe ? 'Jetzt verfügbar' : 'Available Now',
      fallbackOk: true,
      dataDerivedStatus: true,
    },
    {
      id: 'storage',
      title: isDe ? 'SFTP- & Backup-Speicher' : 'SFTP & Backup Storage',
      beta: false,
      href: '/infrastructure/storage/',
      cta: isDe ? 'Speicher ansehen' : 'Explore Storage',
      desc: isDe
        ? 'Chroot-isolierter Netzwerkspeicher auf OpenZFS-Basis für automatisierte Offsite-Backups mit BorgBackup, Restic, rsync und rclone.'
        : 'Chroot\u2011isolated network storage backed by redundant OpenZFS pools for automated offsite backups via BorgBackup, Restic, rsync, and rclone.',
      specs: isDe
        ? [
            'Endpunkt sftp.vaultscope.de:2022',
            'Redundante OpenZFS-Pools mit Prüfsummen & täglichen Snapshots',
            'SFTP, SCP, FTPS & WebDAV mit SSH-Key-Authentifizierung',
          ]
        : [
            'Endpoint sftp.vaultscope.de:2022',
            'Redundant OpenZFS checksum pools & daily snapshots',
            'SFTP, SCP, FTPS & WebDAV with SSH key authentication',
          ],
      summary: summaries.storage,
      fallbackStatus: isDe ? 'Jetzt verfügbar' : 'Available Now',
      fallbackOk: true,
      dataDerivedStatus: true,
    },
    {
      id: 'odp',
      title: 'One-Click Deploy (OCD)',
      beta: true,
      href: '/deploy',
      cta: isDe ? 'OCD ansehen' : 'Explore OCD',
      desc: isDe
        ? 'Vorkonfigurierte Open\u2011Source-Anwendungen und Custom Docker Compose auf isolierten Container-Instanzen mit automatischem TLS und portabler VPS-Migration.'
        : 'Pre\u2011configured open\u2011source applications and custom Docker Compose in isolated OCI containers with automatic TLS and portable VPS migration.',
      specs: isDe
        ? [
            'Pelican- & OCI-Container-Isolierung',
            'Automatisches HTTPS unter *.vaultscope.dev',
            'Portabler Stack-Export zu jedem Linux-VPS',
          ]
        : [
            'Pelican & OCI container isolation',
            'Automatic HTTPS on *.vaultscope.dev',
            'Portable stack export to any Linux VPS',
          ],
      summary: summaries.odp,
      fallbackStatus: isDe ? 'Jetzt verfügbar' : 'Available Now',
      fallbackOk: true,
      dataDerivedStatus: false,
    },
    {
      id: 'game',
      title: isDe ? 'Gameserver' : 'Game Servers',
      beta: true,
      href: '/infrastructure/gameservers/',
      cta: isDe ? 'Gameserver ansehen' : 'Explore Game Servers',
      desc: isDe
        ? 'Minecraft, FiveM, Rust, Palworld und Satisfactory, automatisch installiert und mit eigenen Ports.'
        : 'Minecraft, FiveM, Rust, Palworld and Satisfactory, installed automatically with their own ports.',
      specs: isDe
        ? [
            'Minecraft Java: Paper, Fabric, Forge, NeoForge & Modpacks',
            'Eigene Spiel-, Query- und RCON-Ports',
            'Ein Tarif für jedes Spiel, ab €1,50 pro GB RAM',
          ]
        : [
            'Minecraft Java: Paper, Fabric, Forge, NeoForge & modpacks',
            'Dedicated game, query and RCON ports',
            'One plan for every game, from €1.50 per GB of RAM',
          ],
      summary: summaries.game,
      fallbackStatus: isDe ? 'Bald verfügbar' : 'Coming Soon',
      fallbackOk: false,
      dataDerivedStatus: true,
    },
    {
      id: 'vps',
      title: t.infrastructureOverview.cloud.title,
      beta: false,
      href: '/infrastructure/cloud/',
      cta: t.infrastructureOverview.cloud.cta,
      desc: t.infrastructureOverview.cloud.desc,
      specs: isDe
        ? [
            'KVM-Hypervisor auf Basis von Proxmox VE & Debian',
            'Enterprise-Storage-Pool & voller Root-SSH-Zugang',
            'IPv4 + /64 IPv6 & Out\u2011of\u2011Band-VNC-Konsole',
          ]
        : [
            'KVM hypervisor built on Proxmox VE & Debian',
            'Enterprise storage pool & full root SSH access',
            'IPv4 + /64 IPv6 & out\u2011of\u2011band VNC console',
          ],
      summary: summaries.vps,
      fallbackStatus: isDe ? 'Warteliste offen' : 'Waitlist Open',
      fallbackOk: false,
      dataDerivedStatus: false,
    },
    {
      id: 'managed',
      title: t.infrastructureOverview.managed.title,
      beta: false,
      href: '/infrastructure/managed/',
      cta: t.infrastructureOverview.managed.cta,
      desc: t.infrastructureOverview.managed.desc,
      specs: isDe
        ? [
            'Individuelle Single\u2011Tenant- oder geclusterte Architektur',
            'Verwaltetes ZFS / RAID & automatisierte Offsite-Backups',
            '24/7-Überwachung & direkte Störungsbehebung',
          ]
        : [
            'Custom single\u2011tenant or clustered architecture',
            'Managed ZFS / RAID & automated offsite backups',
            '24/7 monitoring & direct incident response',
          ],
      summary: summaries.managed,
      fallbackStatus: isDe ? 'Auf Anfrage verfügbar' : 'Available on Request',
      fallbackOk: true,
      dataDerivedStatus: false,
    },
  ];

  // Comparison table: setup time appears once (above in Dedicated row), no separator-leading wrapped lines
  const comparisonRows = isDe
    ? [
        {
          name: 'Dedizierte Server',
          href: '/infrastructure/dedicated/',
          beta: true,
          isolation: 'Single\u2011Tenant Physische Hardware',
          storage: 'Dediziertes RAID / ZFS',
          accessLines: ['Root SSH, IPMI / KVM', 'Ungeteilter Port'],
          status: 'Jetzt verfügbar',
          available: true,
        },
        {
          name: 'SFTP- & Backup-Speicher',
          href: '/infrastructure/storage/',
          beta: false,
          isolation: 'OS-Chroot + ZFS-Dataset',
          storage: 'Redundante ZFS-Prüfsummen-Pools',
          accessLines: ['SFTP, SCP, FTPS, WebDAV', 'rsync, Borg, Restic'],
          status: 'Jetzt verfügbar',
          available: true,
        },
        {
          name: 'One-Click Deploy (OCD)',
          href: '/deploy',
          beta: true,
          isolation: 'OCI-Container & Bridge-Netzwerk',
          storage: 'Persistente Volumes',
          accessLines: ['Automatisches HTTPS', 'Compose-Export'],
          status: 'Jetzt verfügbar',
          available: true,
        },
        {
          name: 'Cloud VPS',
          href: '/infrastructure/cloud/',
          beta: false,
          isolation: 'KVM-Hypervisor (Proxmox VE)',
          storage: 'Enterprise-Storage-Pool',
          accessLines: ['Root SSH, VNC', 'IPv4 + /64 IPv6'],
          status: 'Warteliste offen',
          available: false,
        },
        {
          name: 'Managed Infrastructure',
          href: '/infrastructure/managed/',
          beta: false,
          isolation: 'Dedizierte & geclusterte Systeme',
          storage: 'Verwaltetes ZFS / RAID + Offsite-Backups',
          accessLines: ['24/7-Überwachung', 'Direkter Incident-Support'],
          status: 'Auf Anfrage verfügbar',
          available: true,
        },
      ]
    : [
        {
          name: 'Dedicated Servers',
          href: '/infrastructure/dedicated/',
          beta: true,
          isolation: 'Single\u2011Tenant Physical Hardware',
          storage: 'Dedicated RAID / ZFS',
          accessLines: ['Root SSH, IPMI / KVM', 'Unshared Port'],
          status: 'Available Now',
          available: true,
        },
        {
          name: 'SFTP & Backup Storage',
          href: '/infrastructure/storage/',
          beta: false,
          isolation: 'OS Chroot + ZFS Dataset',
          storage: 'Redundant ZFS Checksum Pools',
          accessLines: ['SFTP, SCP, FTPS, WebDAV', 'rsync, Borg, Restic'],
          status: 'Available Now',
          available: true,
        },
        {
          name: 'One-Click Deploy (OCD)',
          href: '/deploy',
          beta: true,
          isolation: 'OCI Containers & Bridge Mesh',
          storage: 'Persistent Volumes',
          accessLines: ['Automated HTTPS', 'Compose Export'],
          status: 'Available Now',
          available: true,
        },
        {
          name: 'Cloud VPS',
          href: '/infrastructure/cloud/',
          beta: false,
          isolation: 'KVM Hypervisor (Proxmox VE)',
          storage: 'Enterprise Storage Pool',
          accessLines: ['Root SSH, VNC', 'IPv4 + /64 IPv6'],
          status: 'Waitlist Open',
          available: false,
        },
        {
          name: 'Managed Infrastructure',
          href: '/infrastructure/managed/',
          beta: false,
          isolation: 'Dedicated & Clustered Systems',
          storage: 'Managed ZFS / RAID + Offsite Backups',
          accessLines: ['24/7 Monitoring', 'Direct Incident Response'],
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
        { name: 'OpenZFS', role: 'End\u2011to\u2011end checksummed storage & replication' },
        { name: 'Pelican & OCI', role: 'Container isolation for One\u2011Click Deploy' },
        { name: 'Uptime Kuma & Beszel', role: 'Self\u2011hosted telemetry & availability checks' },
        { name: 'VAMOS & CAMOS', role: 'First\u2011party open\u2011source Rust API & control plane' },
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

      {/* 1. Full-Width Flat Brand Purple Page Header */}
      <section className="vs-band-brand py-16 md:py-24">
        <div className="vs-container">
          <Breadcrumbs
            items={[
              { label: 'VaultScope', href: '/' },
              { label: t.nav.infrastructure },
            ]}
          />

          <h1 className="text-display-l text-[#FAFAFA] max-w-[18ch] mb-6">
            {t.infrastructureOverview.title}
          </h1>

          <p className="text-body-l text-[#D9CCFF] max-w-[60ch] mb-9">
            {t.infrastructureOverview.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href="#platforms" className="vs-btn-primary px-6">
              {isDe ? 'Plattformen ansehen' : 'Explore Platforms'}
            </a>
            <LocaleLink
              to="/company/contact/"
              className="py-2 text-[15px] font-medium text-[#FAFAFA] underline decoration-white/45 underline-offset-4 hover:decoration-white transition-colors"
            >
              {t.common.getInTouch}
            </LocaleLink>
          </div>

          {/* European Standards Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 pt-12 mt-12 border-t border-white/25">
            {t.hosting.facts.map((fact) => (
              <div key={fact.label} className="space-y-1.5">
                <p className="text-[13px] font-medium text-[#D9CCFF]">{fact.label}</p>
                <p className="text-lg font-semibold tracking-tight text-[#FAFAFA]">
                  {fact.value}
                </p>
                <p className="text-sm text-[#D9CCFF] leading-relaxed">{fact.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. All Five Infrastructure Platforms in One Consistent Pattern */}
      <section id="platforms" className="py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container space-y-12">
          <div className="max-w-3xl space-y-3">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Infrastruktur-Plattformen' : 'Infrastructure Platforms'}
            </h2>
            <p className="text-body-l text-[var(--fg-secondary)] max-w-[60ch]">
              {isDe
                ? 'Compute-, Speicher- und Container-Systeme in europäischen Rechenzentren — ohne proprietären Lock\u2011in.'
                : 'Compute, storage, and container systems operated in European data centers — built without proprietary lock\u2011in.'}
            </p>
          </div>

          <div className="border-t border-b border-[var(--line)] divide-y divide-[var(--line)]">
            {allPlatforms.map((platform) => {
              const hasPlans = platform.summary.planCount > 0;
              const lowest = platform.summary.lowestMonthlyGross;
              const locations = platform.summary.locations.join(', ');
              const inStock = hasPlans ? platform.summary.inStockCount > 0 : platform.fallbackOk;
              const statusText =
                error && platform.dataDerivedStatus
                  ? null
                  : hasPlans && !error
                    ? inStock
                      ? isDe
                        ? 'Jetzt verfügbar'
                        : 'Available Now'
                      : isDe
                        ? 'Ausverkauft'
                        : 'Out of Stock'
                    : platform.fallbackStatus;

              return (
                <article
                  key={platform.id}
                  className="py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start"
                >
                  {/* Column 1: Status, Beta, Name, Live Price & Locations */}
                  <div className="lg:col-span-4 space-y-3">
                    <div className="flex items-center gap-2.5 flex-wrap min-h-[24px]">
                      {statusText && (
                        <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--fg-secondary)]">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              inStock ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                            }`}
                          />
                          <span>{statusText}</span>
                        </span>
                      )}
                      {platform.beta && <span className="vs-tag-beta">Beta</span>}
                    </div>

                    <h3 className="text-h3 text-[var(--fg)]">
                      <LocaleLink
                        to={platform.href}
                        className="hover:text-[var(--link)] transition-colors"
                      >
                        {platform.title}
                      </LocaleLink>
                    </h3>

                    {loading && platform.dataDerivedStatus ? (
                      <div
                        aria-hidden="true"
                        className="h-5 w-32 rounded bg-[var(--bg-hover)] animate-pulse"
                      />
                    ) : !error && lowest !== null ? (
                      <div className="space-y-0.5 pt-1">
                        <p className="text-base font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                          {formatMonthlyFromPrice(lowest, isDe)}
                        </p>
                        <p className="text-xs text-[var(--fg-secondary)]">
                          {locations ? `${locations} — ${taxNoteShort}` : taxNoteShort}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  {/* Column 2: One-sentence description + up to 3 single-column spec lines */}
                  <div className="lg:col-span-6 space-y-4">
                    <p className="text-body-m text-[var(--fg-secondary)] max-w-[62ch]">
                      {platform.desc}
                    </p>
                    <ul className="space-y-1.5 text-sm text-[var(--fg-secondary)]">
                      {platform.specs.map((spec) => (
                        <li key={spec} className="leading-snug">
                          {spec}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Column 3: Single consistent action link */}
                  <div className="lg:col-span-2 lg:text-right lg:pt-1">
                    <LocaleLink
                      to={platform.href}
                      className="vs-link text-sm font-medium inline-block py-1"
                    >
                      {platform.cta}
                    </LocaleLink>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Side-by-Side Technical Comparison Table (No Purple, Larger Product Names, No Leading Separators) */}
      <section className="py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe
                ? 'Isolationsmodelle & Verfügbarkeit'
                : 'Isolation models & availability'}
            </h2>
          </div>

          {/* Mobile stacked comparison rows */}
          <div className="md:hidden divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {comparisonRows.map((row) => (
              <div key={row.href} className="py-5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <LocaleLink
                      to={row.href}
                      className="text-base font-semibold text-[var(--fg)] hover:text-[var(--link)] transition-colors"
                    >
                      {row.name}
                    </LocaleLink>
                    {row.beta && <span className="vs-tag-beta">Beta</span>}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--fg)] font-medium shrink-0">
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        row.available ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                      }`}
                    />
                    {row.status}
                  </span>
                </div>
                <dl className="space-y-1 text-[13px]">
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-[var(--fg-secondary)]">
                      {isDe ? 'Isolationsmodell:' : 'Isolation:'}
                    </dt>
                    <dd className="text-[var(--fg)]">{row.isolation}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-[var(--fg-secondary)]">
                      {isDe ? 'Speicher:' : 'Storage:'}
                    </dt>
                    <dd className="text-[var(--fg)]">{row.storage}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-[var(--fg-secondary)]">
                      {isDe ? 'Zugriff:' : 'Access:'}
                    </dt>
                    <dd className="text-[var(--fg)]">{row.accessLines.join(', ')}</dd>
                  </div>
                </dl>
                <div>
                  <LocaleLink to={row.href} className="vs-link text-sm font-medium inline-block py-0.5">
                    {t.common.learnMore}
                  </LocaleLink>
                </div>
              </div>
            ))}
          </div>

          <RuledTable className="hidden md:block border-t border-[var(--line)]">
            <table className="vs-table min-w-[780px] lg:min-w-full w-full text-left border-collapse">
              <thead>
                <tr>
                  <th>{isDe ? 'Plattform' : 'Platform'}</th>
                  <th>{isDe ? 'Isolationsmodell' : 'Isolation Model'}</th>
                  <th>{isDe ? 'Speicher' : 'Storage'}</th>
                  <th>{isDe ? 'Zugriff & Protokolle' : 'Access & Protocols'}</th>
                  <th>{isDe ? 'Verfügbarkeit' : 'Availability'}</th>
                  <th className="text-right">{isDe ? 'Details' : 'Explore'}</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => (
                  <tr key={row.href} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="align-top whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <LocaleLink
                          to={row.href}
                          className="text-base font-semibold text-[var(--fg)] hover:text-[var(--link)] transition-colors"
                        >
                          {row.name}
                        </LocaleLink>
                        {row.beta && <span className="vs-tag-beta">Beta</span>}
                      </div>
                    </td>
                    <td className="align-top text-[13px] text-[var(--fg-secondary)]">
                      {row.isolation}
                    </td>
                    <td className="align-top text-[13px] text-[var(--fg-secondary)]">
                      {row.storage}
                    </td>
                    <td className="align-top text-[13px] text-[var(--fg-secondary)]">
                      <div className="space-y-0.5 leading-snug">
                        {row.accessLines.map((line) => (
                          <div key={line}>{line}</div>
                        ))}
                      </div>
                    </td>
                    <td className="align-top whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 text-[13px] text-[var(--fg)] font-medium">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            row.available ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                          }`}
                        />
                        {row.status}
                      </span>
                    </td>
                    <td className="align-top text-right whitespace-nowrap">
                      <LocaleLink
                        to={row.href}
                        className="vs-link text-sm font-medium"
                      >
                        {t.common.learnMore}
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
      <section className="py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="text-display-m text-[var(--fg)]">
              {t.infrastructureOverview.technology.title}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {t.infrastructureOverview.technology.description}
            </p>
            <div className="pt-2">
              <LocaleLink to="/company/open-source/" className="vs-link text-sm font-medium">
                {t.infrastructureOverview.technology.cta}
              </LocaleLink>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {openStack.map((item) => (
              <div
                key={item.name}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="text-base font-semibold text-[var(--fg)]">{item.name}</span>
                <span className="text-sm text-[var(--fg-secondary)]">{item.role}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Waitlist & Direct Engineering Contact */}
      <section id="waitlist" className="py-20 lg:py-28 bg-[var(--bg)]">
        <div className="vs-container">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-display-m text-[var(--fg)]">
                {t.infrastructureOverview.waitlist.title}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {t.infrastructureOverview.waitlist.description}
              </p>
            </div>
            <div className="lg:col-span-7">
              <WaitlistForm />
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Benötigen Sie eine individuelle Infrastruktur-Beratung?'
                : 'Need help planning a custom infrastructure deployment?'}
            </p>
            <LocaleLink to="/company/contact/" className="vs-link text-sm font-medium shrink-0">
              {t.common.getInTouch}
            </LocaleLink>
          </div>
        </div>
      </section>
    </div>
  );
};
export default InfrastructureOverview;
