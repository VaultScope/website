import { PageHero, Button, RuledTable } from '../components/Shared';
import { WaitlistForm } from '../components/WaitlistForm';
import { ArrowRight, Check } from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { SeoHead } from '../components/SeoHead';

export const Hosting = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';

  const comparisonRows = isDe
    ? [
        {
          product: 'Cloud VPS',
          href: '/infrastructure/cloud/',
          isolation: 'KVM-Hypervisor (Proxmox VE)',
          storage: 'Enterprise-Storage-Pool',
          network: 'DE / AT · IPv4 + /64 IPv6',
          status: 'In Vorbereitung (Warteliste)',
          availableNow: false,
          beta: false,
        },
        {
          product: 'Dedizierte Server',
          href: '/infrastructure/dedicated/',
          isolation: 'Single-Tenant Physische Hardware',
          storage: 'Dediziertes RAID / ZFS',
          network: 'DE / AT · Ungeteilter Port + IPMI',
          status: 'Verfügbar (Bereitstellung i. d. R. bis zu 7 Werktage)',
          availableNow: true,
          beta: true,
        },
        {
          product: 'SFTP-Backup-Speicher',
          href: '/infrastructure/storage/',
          isolation: 'Chroot-Verzeichnis + ZFS-Dataset',
          storage: 'Redundante ZFS-Prüfsummen-Pools',
          network: 'DE / AT · SSH / SFTP / rsync',
          status: 'Jetzt verfügbar',
          availableNow: true,
          beta: false,
        },
        {
          product: 'Managed Infrastructure',
          href: '/infrastructure/managed/',
          isolation: 'Dedizierte & geclusterte Systeme',
          storage: 'Verwaltetes ZFS / RAID + Offsite-Backups',
          network: 'DE / AT · 24/7 Überwachung & Betrieb',
          status: 'Auf Anfrage verfügbar',
          availableNow: true,
          beta: false,
        },
      ]
    : [
        {
          product: 'Cloud VPS',
          href: '/infrastructure/cloud/',
          isolation: 'KVM Hypervisor (Proxmox VE)',
          storage: 'Enterprise Storage Pool',
          network: 'DE / AT · IPv4 + /64 IPv6',
          status: 'In Preparation (Waitlist)',
          availableNow: false,
          beta: false,
        },
        {
          product: 'Dedicated Servers',
          href: '/infrastructure/dedicated/',
          isolation: 'Single-Tenant Physical Hardware',
          storage: 'Dedicated RAID / ZFS',
          network: 'DE / AT · Unshared Port + IPMI',
          status: 'Available Now (provisioning up to 7 business days)',
          availableNow: true,
          beta: true,
        },
        {
          product: 'SFTP Backup Storage',
          href: '/infrastructure/storage/',
          isolation: 'Chroot Directory + ZFS Dataset',
          storage: 'Redundant ZFS Checksum Pools',
          network: 'DE / AT · SSH / SFTP / rsync',
          status: 'Available Now',
          availableNow: true,
          beta: false,
        },
        {
          product: 'Managed Infrastructure',
          href: '/infrastructure/managed/',
          isolation: 'Dedicated & Clustered Systems',
          storage: 'Managed ZFS / RAID + Offsite Backups',
          network: 'DE / AT · 24/7 Monitoring & Operations',
          status: 'Available on Request',
          availableNow: true,
          beta: false,
        },
      ];

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={t.hosting.meta.title.replace(' — VaultScope', '')}
        description={t.hosting.meta.description}
        path="/hosting"
      />

      <PageHero
        breadcrumbs={[
          { label: t.nav.infrastructure, href: '/infrastructure/' },
          { label: 'Hosting' },
        ]}
        title={t.hosting.heroTitle}
        description={t.hosting.heroDescription}
        primaryCta={t.common.joinWaitlist}
        primaryLink="#waitlist"
        secondaryCta={t.common.getInTouch}
        secondaryLink="/company/contact/"
        align="left"
      />

      {/* Two Core Hosting Offerings — Divided Structural Split */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-b border-[var(--line)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--line)]">
            {/* Cloud VPS */}
            <div className="py-10 lg:pr-12 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="font-mono text-xs text-[var(--fg-faint)]">
                    KVM / Proxmox VE
                  </span>
                  <span className="font-mono text-xs text-[var(--fg-muted)]">
                    {isDe ? 'Warteliste offen' : 'Waitlist Open'}
                  </span>
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--fg)] mb-2.5">
                  {t.hosting.cloudVps.title}
                </h2>
                <p className="text-body-m text-[var(--fg-muted)] mb-6">
                  {t.hosting.cloudVps.description}
                </p>
                <ul className="space-y-2.5 mb-8 border-t border-[var(--line)] pt-5">
                  {t.hosting.cloudVps.features.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--fg)]">
                      <Check className="w-4 h-4 text-[var(--fg-secondary)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--fg-faint)]">DE / AT</span>
                <LocaleLink
                  to="/infrastructure/cloud/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
                >
                  <span>{t.common.learnMore}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </LocaleLink>
              </div>
            </div>

            {/* Dedicated Servers */}
            <div className="py-10 lg:pl-12 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="font-mono text-xs text-[var(--fg-faint)]">
                    Single-Tenant Bare Metal
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--fg-secondary)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok)]" />
                    {isDe ? 'Jetzt verfügbar' : 'Available Now'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 mb-2.5">
                  <h2 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
                    {t.hosting.dedicated.title}
                  </h2>
                  <span className="vs-tag-beta">Beta</span>
                </div>
                <p className="text-body-m text-[var(--fg-muted)] mb-6">
                  {t.hosting.dedicated.description}
                </p>
                <ul className="space-y-2.5 mb-8 border-t border-[var(--line)] pt-5">
                  {t.hosting.dedicated.features.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--fg)]">
                      <Check className="w-4 h-4 text-[var(--fg-secondary)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--fg-faint)]">DE / AT</span>
                <LocaleLink
                  to="/infrastructure/dedicated/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
                >
                  <span>{t.common.learnMore}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </LocaleLink>
              </div>
            </div>
          </div>

          <p className="mt-6 text-xs text-[var(--fg-faint)]">
            {t.hosting.pricingNote}
          </p>
        </div>
      </section>

      {/* Infrastructure Comparison Matrix & Availability */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="mb-10">
            <h2 className="text-display-m text-[var(--fg)] mb-2">
              {isDe ? 'Architektur- & Verfügbarkeitsübersicht' : 'Architecture & Availability Matrix'}
            </h2>
            <p className="text-body-m text-[var(--fg-muted)]">
              {isDe
                ? 'Direkter Vergleich unserer Infrastruktur-Plattformen, Isolationsmodelle und des aktuellen Bereitstellungsstatus.'
                : 'Direct comparison of our infrastructure platforms, isolation models, and current deployment availability.'}
            </p>
          </div>

          <RuledTable>
            <table className="w-full min-w-[680px] text-left border-collapse border-t border-b border-[var(--line)]">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs font-sans text-[var(--fg-faint)]">
                  <th className="py-3.5 pr-5 font-medium">{isDe ? 'Plattform' : 'Platform'}</th>
                  <th className="py-3.5 px-4 font-medium">{isDe ? 'Isolationsmodell' : 'Isolation Model'}</th>
                  <th className="py-3.5 px-4 font-medium">{isDe ? 'Speicher' : 'Storage'}</th>
                  <th className="py-3.5 px-4 font-medium">{isDe ? 'Netzwerk & Standort' : 'Network & Region'}</th>
                  <th className="py-3.5 px-4 font-medium">{isDe ? 'Status' : 'Availability'}</th>
                  <th className="py-3.5 pl-5 font-medium text-right">{isDe ? 'Details' : 'Details'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {comparisonRows.map((row) => (
                  <tr key={row.href} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-4 pr-5 font-semibold text-sm text-[var(--fg)]">
                      <div className="flex items-center gap-2">
                        <LocaleLink to={row.href} className="hover:text-[var(--fg-secondary)] transition-colors">
                          {row.product}
                        </LocaleLink>
                        {row.beta && <span className="vs-tag-beta">Beta</span>}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs text-[var(--fg-secondary)]">{row.isolation}</td>
                    <td className="py-4 px-4 text-xs text-[var(--fg-muted)]">{row.storage}</td>
                    <td className="py-4 px-4 text-xs text-[var(--fg-muted)] font-mono">{row.network}</td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-xs ${
                          row.availableNow ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg-muted)]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            row.availableNow ? 'bg-[var(--ok)]' : 'bg-[var(--fg-faint)]'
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

          {/* Key Facts Row */}
          <div className="mt-12 border-t border-b border-[var(--line)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
            {t.hosting.facts.map((fact, idx) => (
              <div
                key={fact.label}
                className={`py-7 ${
                  idx === 0
                    ? 'md:pr-8'
                    : idx === t.hosting.facts.length - 1
                      ? 'md:pl-8'
                      : 'md:px-8'
                }`}
              >
                <p className="text-xs text-[var(--fg-faint)] mb-1">
                  {fact.label}
                </p>
                <p className="text-base font-semibold text-[var(--fg)] mb-1">
                  {fact.value}
                </p>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                  {fact.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Launch Waitlist */}
      <section id="waitlist" className="py-16 lg:py-24">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-display-m text-[var(--fg)]">
                {t.hosting.waitlist.title}
              </h2>
              <p className="text-body-m text-[var(--fg-muted)]">
                {t.hosting.waitlist.description}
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
        </div>
      </section>
    </div>
  );
};
export default Hosting;
