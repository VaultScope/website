import { PageHero, RuledTable } from '../components/Shared';
import { WaitlistForm } from '../components/WaitlistForm';
import { Check } from 'lucide-react';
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
          networkLines: ['Europäische Rechenzentren', 'IPv4 + /64 IPv6'],
          status: 'In Vorbereitung (Warteliste)',
          availableNow: false,
          beta: false,
        },
        {
          product: 'Dedizierte Server',
          href: '/infrastructure/dedicated/',
          isolation: 'Single\u2011Tenant Physische Hardware',
          storage: 'Dediziertes RAID / ZFS',
          networkLines: ['Amsterdam, NL', 'Ungeteilter Port, IPMI / KVM'],
          status: 'Verfügbar (Standard bis zu 7 Werktage, Vorbestellung bis zu 2 Wochen)',
          availableNow: true,
          beta: true,
        },
        {
          product: 'SFTP-Backup-Speicher',
          href: '/infrastructure/storage/',
          isolation: 'Chroot-Verzeichnis + ZFS-Dataset',
          storage: 'Redundante ZFS-Prüfsummen-Pools',
          networkLines: ['Frankfurt, DE & Helsinki, FI', 'SSH, SFTP, SCP, rsync'],
          status: 'Jetzt verfügbar',
          availableNow: true,
          beta: false,
        },
        {
          product: 'Managed Infrastructure',
          href: '/infrastructure/managed/',
          isolation: 'Dedizierte & geclusterte Systeme',
          storage: 'Verwaltetes ZFS / RAID + Offsite-Backups',
          networkLines: ['Europäische Rechenzentren', '24/7-Überwachung & Betrieb'],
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
          networkLines: ['European data centers', 'IPv4 + /64 IPv6'],
          status: 'In Preparation (Waitlist)',
          availableNow: false,
          beta: false,
        },
        {
          product: 'Dedicated Servers',
          href: '/infrastructure/dedicated/',
          isolation: 'Single\u2011Tenant Physical Hardware',
          storage: 'Dedicated RAID / ZFS',
          networkLines: ['Amsterdam, NL', 'Unshared port, IPMI / KVM'],
          status: 'Available Now (standard up to 7 business days, pre\u2011order up to 2 weeks)',
          availableNow: true,
          beta: true,
        },
        {
          product: 'SFTP Backup Storage',
          href: '/infrastructure/storage/',
          isolation: 'Chroot Directory + ZFS Dataset',
          storage: 'Redundant ZFS Checksum Pools',
          networkLines: ['Frankfurt, DE & Helsinki, FI', 'SSH, SFTP, SCP, rsync'],
          status: 'Available Now',
          availableNow: true,
          beta: false,
        },
        {
          product: 'Managed Infrastructure',
          href: '/infrastructure/managed/',
          isolation: 'Dedicated & Clustered Systems',
          storage: 'Managed ZFS / RAID + Offsite Backups',
          networkLines: ['European data centers', '24/7 monitoring & operations'],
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

      {/* Two Core Hosting Offerings — Flat Hairline Two-Column Split */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-b border-[var(--line)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--line)]">
            {/* Cloud VPS */}
            <div className="py-8 lg:py-10 lg:pr-12 flex flex-col justify-between gap-8">
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="text-[13px] font-medium text-[var(--fg-secondary)]">
                    KVM / Proxmox VE
                  </span>
                  <span className="text-[13px] font-medium text-[var(--fg-secondary)]">
                    {isDe ? 'Warteliste offen' : 'Waitlist Open'}
                  </span>
                </div>
                <h2 className="text-h3 text-[var(--fg)] mb-2.5">
                  {t.hosting.cloudVps.title}
                </h2>
                <p className="text-body-m text-[var(--fg-secondary)] mb-6">
                  {t.hosting.cloudVps.description}
                </p>
                <ul className="space-y-2.5 border-t border-[var(--line)] pt-5">
                  {t.hosting.cloudVps.features.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--fg)]">
                      <Check className="w-4 h-4 text-[var(--fg-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between">
                <span className="text-[13px] text-[var(--fg-secondary)]">
                  {isDe ? 'Europäische Rechenzentren' : 'European data centers'}
                </span>
                <LocaleLink to="/infrastructure/cloud/" className="vs-link text-sm font-medium">
                  {t.common.learnMore}
                </LocaleLink>
              </div>
            </div>

            {/* Dedicated Servers */}
            <div className="py-8 lg:py-10 lg:pl-12 flex flex-col justify-between gap-8">
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="text-[13px] font-medium text-[var(--fg-secondary)]">
                    Single\u2011Tenant Bare Metal
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--fg-secondary)]">
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--ok)]" />
                    {isDe ? 'Jetzt verfügbar' : 'Available Now'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 mb-2.5">
                  <h2 className="text-h3 text-[var(--fg)]">
                    {t.hosting.dedicated.title}
                  </h2>
                  <span className="vs-tag-beta">Beta</span>
                </div>
                <p className="text-body-m text-[var(--fg-secondary)] mb-6">
                  {t.hosting.dedicated.description}
                </p>
                <ul className="space-y-2.5 border-t border-[var(--line)] pt-5">
                  {t.hosting.dedicated.features.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--fg)]">
                      <Check className="w-4 h-4 text-[var(--fg-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between">
                <span className="text-[13px] text-[var(--fg-secondary)]">Amsterdam, NL</span>
                <LocaleLink to="/infrastructure/dedicated/" className="vs-link text-sm font-medium">
                  {t.common.learnMore}
                </LocaleLink>
              </div>
            </div>
          </div>

          <p className="mt-6 text-[13px] text-[var(--fg-secondary)]">
            {t.hosting.pricingNote}
          </p>
        </div>
      </section>

      {/* Infrastructure Comparison Matrix & Availability */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-10 max-w-3xl space-y-2.5">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Architektur- & Verfügbarkeitsübersicht' : 'Architecture & Availability Matrix'}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Direkter Vergleich unserer Infrastruktur-Plattformen, Isolationsmodelle und des aktuellen Bereitstellungsstatus.'
                : 'Direct comparison of our infrastructure platforms, isolation models, and current deployment availability.'}
            </p>
          </div>

          <RuledTable className="border-t border-[var(--line)]">
            <table className="vs-table min-w-[720px] lg:min-w-full w-full text-left border-collapse">
              <thead>
                <tr>
                  <th>{isDe ? 'Plattform' : 'Platform'}</th>
                  <th>{isDe ? 'Isolationsmodell' : 'Isolation Model'}</th>
                  <th>{isDe ? 'Speicher' : 'Storage'}</th>
                  <th>{isDe ? 'Netzwerk & Standort' : 'Network & Region'}</th>
                  <th>{isDe ? 'Status' : 'Availability'}</th>
                  <th className="text-right">{isDe ? 'Details' : 'Details'}</th>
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
                          {row.product}
                        </LocaleLink>
                        {row.beta && <span className="vs-tag-beta">Beta</span>}
                      </div>
                    </td>
                    <td className="align-top text-[13px] text-[var(--fg-secondary)]">{row.isolation}</td>
                    <td className="align-top text-[13px] text-[var(--fg-secondary)]">{row.storage}</td>
                    <td className="align-top text-[13px] text-[var(--fg-secondary)]">
                      <div className="space-y-0.5">
                        {row.networkLines.map((l) => (
                          <div key={l}>{l}</div>
                        ))}
                      </div>
                    </td>
                    <td className="align-top">
                      <span className="inline-flex items-center gap-2 text-[13px] text-[var(--fg)] font-medium">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            row.availableNow ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                          }`}
                        />
                        {row.status}
                      </span>
                    </td>
                    <td className="align-top text-right whitespace-nowrap">
                      <LocaleLink to={row.href} className="vs-link text-sm font-medium">
                        {t.common.learnMore}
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
                <p className="text-[13px] text-[var(--fg-secondary)] mb-1">{fact.label}</p>
                <p className="text-base font-semibold text-[var(--fg)] mb-1">{fact.value}</p>
                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">{fact.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Launch Waitlist */}
      <section id="waitlist" className="py-16 lg:py-24 bg-[var(--bg)]">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-display-m text-[var(--fg)]">
                {t.hosting.waitlist.title}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {t.hosting.waitlist.description}
              </p>
            </div>
            <div className="lg:col-span-7">
              <WaitlistForm />
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-body-m text-[var(--fg-secondary)]">{t.common.questions}</p>
            <LocaleLink to="/company/contact/" className="vs-link text-sm font-medium shrink-0">
              {t.common.getInTouch}
            </LocaleLink>
          </div>
        </div>
      </section>
    </div>
  );
};
export default Hosting;
