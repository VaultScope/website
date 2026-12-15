import { PageHero, CTABlock, CatalogErrorState, RuledTable } from '../components/Shared';
import { HardDrive, Lock, Terminal, Shield } from 'lucide-react';
import { LocaleLink, useTranslation } from '../i18n/context';
import { useCatalogProducts } from '../lib/catalog';
import { BACKDROPS } from '../assets/backgrounds';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbList,
  buildInfrastructureServiceSchema,
  summarizeOfferRange,
} from '../lib/seoSchema';
import { DashboardShowcase } from '../components/DashboardShowcase';
import { SFTP_SHOWCASE } from '../data/dashboardShowcases';

export function InfrastructureStorage() {
  const { locale } = useTranslation();
  const isDe = locale === 'de';
  const { products: storagePlans, taxConfig, loading, error, reload } = useCatalogProducts('storage');
  const isTaxExempt = taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0;

  const sortedPlans = [...storagePlans].sort((a, b) => {
    if (a.grossMonthly !== b.grossMonthly) return a.grossMonthly - b.grossMonthly;
    return a.name.localeCompare(b.name);
  });

  const storageTitle = isDe
    ? 'SFTP-Speicher — Verschlüsselter Offsite-Backup-Speicher | VaultScope'
    : 'SFTP Storage — Encrypted Offsite Backup Storage | VaultScope';
  const storageDescription = isDe
    ? 'Chroot-isolierter, ZFS-gestützter SFTP-, SCP-, rsync-, BorgBackup- und Restic-Speicher in Europa.'
    : 'Chroot-isolated, ZFS-backed SFTP, SCP, rsync, BorgBackup, and Restic storage in Europe.';

  useDocumentMeta({
    title: storageTitle,
    description: storageDescription,
  });

  const features = isDe
    ? [
        {
          icon: <Terminal className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />,
          title: 'Volle Tool-Kompatibilität',
          desc: 'Funktioniert direkt mit rsync, BorgBackup, Restic, Duplicacy, rclone, FileZilla, WinSCP und jedem OpenSSH-kompatiblen Client.',
        },
        {
          icon: <Lock className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />,
          title: 'Isolierte Chroot-Umgebung',
          desc: 'Jedes Konto wird auf Systemebene strikt in einem eigenen Verzeichnisbaum isoliert. Keine geteilten Dateisystempfade zwischen Mandanten.',
        },
        {
          icon: <HardDrive className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />,
          title: 'Redundante ZFS-Speicherpools',
          desc: 'Daten werden auf Enterprise-Festplatten im ZFS-Verbund mit kontinuierlicher Prüfsummenvalidierung gegen Bit-Rot gespeichert.',
        },
        {
          icon: <Shield className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />,
          title: 'SSH-Key-Authentifizierung',
          desc: 'Hinterlegen Sie Ed25519- oder RSA-Schlüssel für passwortlose, automatisierte Cron-Backups und verschlüsselte Offsite-Archive.',
        },
      ]
    : [
        {
          icon: <Terminal className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />,
          title: 'Broad Tool Compatibility',
          desc: 'Works out of the box with rsync, BorgBackup, Restic, Duplicacy, rclone, FileZilla, WinSCP, and any OpenSSH-compatible client.',
        },
        {
          icon: <Lock className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />,
          title: 'Isolated Chroot Environment',
          desc: 'Each storage account is strictly isolated to its own directory tree at the OS level. Zero shared filesystem paths across tenants.',
        },
        {
          icon: <HardDrive className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />,
          title: 'Redundant ZFS Storage Pools',
          desc: 'Backed by enterprise drives in redundant ZFS pools with continuous end\u2011to\u2011end checksum verification against silent bit\u2011rot.',
        },
        {
          icon: <Shield className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />,
          title: 'SSH Key Authentication',
          desc: 'Deploy Ed25519 or RSA public keys for passwordless, automated cron backups and client\u2011side encrypted offsite archives.',
        },
      ];

  const useCases = isDe
    ? [
        {
          title: 'Automatisierte Server-Backups',
          desc: 'Sichern Sie Proxmox-VMs, Datenbank-Dumps und Konfigurationsverzeichnisse automatisiert per Cron-Job und BorgBackup oder Restic.',
        },
        {
          title: 'Verschlüsselte Offsite-Archive',
          desc: 'Nutzen Sie clientseitige Verschlüsselung vor dem Transfer, um geschäftskritische Daten DSGVO-konform außerhalb Ihrer Primärinfrastruktur vorzuhalten.',
        },
        {
          title: 'Medien- & Artefakt-Repository',
          desc: 'Zentraler Speicherort für Build-Artefakte, Container-Tarballs, große Datensätze und statische Assets mit direktem SFTP/rsync-Zugriff.',
        },
      ]
    : [
        {
          title: 'Automated Server Backups',
          desc: 'Stream Proxmox VM snapshots, database dumps, and configuration directories on scheduled cron jobs via BorgBackup or Restic.',
        },
        {
          title: 'Encrypted Offsite Archives',
          desc: 'Combine client\u2011side encryption with isolated European storage to maintain GDPR\u2011compliant offsite disaster recovery copies.',
        },
        {
          title: 'Artifact & Media Repository',
          desc: 'Centralized vault for build artifacts, release archives, large datasets, and static assets accessible via standard SFTP and rsync.',
        },
      ];

  return (
    <div className="bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={storageTitle.replace(' | VaultScope', '')}
        description={storageDescription}
        path="/infrastructure/storage"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: isDe ? 'VaultScope SFTP-Speicher' : 'VaultScope SFTP Storage',
              description: storageDescription,
              path: '/infrastructure/storage',
              serviceType: 'Encrypted Offsite ZFS SFTP Backup Storage',
              offers: summarizeOfferRange(storagePlans),
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
              { name: isDe ? 'SFTP-Speicher' : 'SFTP Storage', path: '/infrastructure/storage' },
            ],
            isDe,
          ),
        ]}
      />

      <PageHero
        breadcrumbs={[
          { label: isDe ? 'Infrastruktur' : 'Infrastructure', href: '/infrastructure/' },
          { label: isDe ? 'SFTP-Speicher' : 'SFTP Storage' },
        ]}
        title={
          isDe
            ? 'Verschlüsselter *SFTP-* & Backup-Speicher.'
            : 'Encrypted *SFTP* & Backup Storage.'
        }
        subtitle={
          isDe
            ? 'Dedizierter, chroot-isolierter Netzwerkspeicher auf ZFS-Basis. Entwickelt für automatisierte Offsite-Backups mit BorgBackup, Restic, rsync und rclone.'
            : 'Dedicated, chroot\u2011isolated network storage backed by redundant ZFS pools. Built for automated offsite backups with BorgBackup, Restic, rsync, and rclone.'
        }
        primaryCta={{
          label: isDe ? 'Speicher-Tarife ansehen' : 'View Storage Tiers',
          href: '#plans',
        }}
        secondaryCta={{
          label: isDe ? 'Anfrage stellen' : 'Contact Engineering',
          href: '/company/contact/',
        }}
        align="left"
        backdrop={BACKDROPS.sftp}
      />

      {/* Plans Section — Pure Page Background, Shared Hairline Table */}
      <section id="plans" className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-10 max-w-3xl space-y-3">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'SFTP-Speicherpakete' : 'SFTP Storage Plans'}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isTaxExempt
                ? isDe
                  ? 'Klare Monatspreise gem. § 19 UStG (keine USt.). Sofortige Zugangsdaten unter sftp.vaultscope.de:2022.'
                  : 'Predictable monthly pricing, VAT\u2011exempt (§ 19 UStG). Instant credentials on sftp.vaultscope.de:2022.'
                : isDe
                  ? `Klare Monatspreise inkl. ${taxConfig.taxRatePercent}\u00A0% MwSt. Sofortige Zugangsdaten unter sftp.vaultscope.de:2022.`
                  : `Predictable monthly pricing incl. ${taxConfig.taxRatePercent}% VAT. Instant credentials on sftp.vaultscope.de:2022.`}
            </p>
          </div>

          {loading ? (
            <div className="py-8 border-t border-b border-[var(--line)] text-sm text-[var(--fg-secondary)]">
              {isDe ? 'Speicher-Katalog wird geladen…' : 'Loading storage catalog…'}
            </div>
          ) : error ? (
            <CatalogErrorState
              locale={locale}
              productLabel={isDe ? 'SFTP-Speicherpakete' : 'SFTP Storage Plans'}
              error={error}
              onRetry={reload}
              fallbackHref="/company/contact/"
              fallbackLabel={isDe ? 'Anfrage stellen' : 'Contact Engineering'}
            />
          ) : sortedPlans.length > 0 ? (
            <>
              <div className="md:hidden divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                {sortedPlans.map((plan) => (
                  <article
                    key={plan.id}
                    className={`py-5 space-y-2.5 ${plan.outOfStock ? 'text-[var(--fg-secondary)]' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-[var(--fg)]">
                          {plan.name.trim()}
                        </h3>
                        {plan.hasTrial && (
                          <p className="text-xs text-[var(--fg-secondary)] mt-0.5">
                            {isDe
                              ? `${plan.trialDays} Tage Testzeitraum`
                              : `${plan.trialDays}-day trial available`}
                          </p>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg)] shrink-0">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            plan.outOfStock ? 'bg-[var(--fg-subtle)]' : 'bg-[var(--ok)]'
                          }`}
                        />
                        {plan.outOfStock
                          ? isDe
                            ? 'Ausverkauft'
                            : 'Out of Stock'
                          : isDe
                            ? 'Verfügbar'
                            : 'Available'}
                      </span>
                    </div>

                    <dl className="space-y-1 text-[13px]">
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="text-[var(--fg-secondary)]">
                          {isDe ? 'Kapazität:' : 'Capacity:'}
                        </dt>
                        <dd className="text-[var(--fg)] font-medium">
                          {plan.storage !== '—' ? plan.storage : 'OpenZFS Volume'}
                        </dd>
                      </div>
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="text-[var(--fg-secondary)]">
                          {isDe ? 'Standort:' : 'Location:'}
                        </dt>
                        <dd className="text-[var(--fg-secondary)]">{plan.location}</dd>
                      </div>
                    </dl>
                    <div className="font-mono text-xs text-[var(--fg-secondary)]">
                      {plan.protocols !== '—' ? plan.protocols : 'SFTP, SCP, FTPS, WebDAV'}
                    </div>

                    <div className="flex items-end justify-between gap-4 pt-1">
                      <div>
                        <div className="text-base font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                          {`€${plan.grossMonthly.toFixed(2)}\u00A0/\u00A0${isDe ? 'Monat' : 'mo'}`}
                        </div>
                        <div className="text-xs text-[var(--fg-secondary)]">
                          {isTaxExempt
                            ? isDe
                              ? 'gem. § 19 UStG'
                              : 'VAT\u2011exempt (§ 19 UStG)'
                            : `${plan.priceNetFormatted} ${isDe ? 'netto' : 'net'}`}
                        </div>
                      </div>
                      {plan.outOfStock ? (
                        <span className="text-sm text-[var(--fg-subtle)]">—</span>
                      ) : (
                        <LocaleLink
                          to={`/dashboard/new?product=${encodeURIComponent(plan.id)}`}
                          className="vs-link text-sm font-medium py-1"
                        >
                          {isDe ? 'Bereitstellen' : 'Deploy'}
                        </LocaleLink>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              <RuledTable className="hidden md:block border-t border-[var(--line)]">
                <table className="vs-table min-w-[700px] lg:min-w-full w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th>{isDe ? 'Tarif' : 'Plan'}</th>
                    <th>{isDe ? 'Kapazität & Protokolle' : 'Capacity & Protocols'}</th>
                    <th>{isDe ? 'Standort & Traffic' : 'Location & Traffic'}</th>
                    <th>{isDe ? 'Status' : 'Status'}</th>
                    <th className="text-right">{isDe ? 'Monatlich' : 'Monthly'}</th>
                    <th className="text-right">{isDe ? 'Aktion' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPlans.map((plan) => (
                    <tr
                      key={plan.id}
                      className={`hover:bg-[var(--bg-hover)] transition-colors ${
                        plan.outOfStock ? 'text-[var(--fg-secondary)]' : ''
                      }`}
                    >
                      <td className="align-top">
                        <div className="text-base font-semibold text-[var(--fg)]">
                          {plan.name.trim()}
                        </div>
                        {plan.hasTrial && (
                          <div className="text-xs text-[var(--fg-secondary)] mt-0.5">
                            {isDe
                              ? `${plan.trialDays} Tage Testzeitraum`
                              : `${plan.trialDays}-day trial available`}
                          </div>
                        )}
                      </td>
                      <td className="align-top">
                        <div className="text-sm font-medium text-[var(--fg)]">
                          {plan.storage !== '—' ? plan.storage : 'OpenZFS Volume'}
                        </div>
                        <div className="font-mono text-xs text-[var(--fg-secondary)] mt-0.5">
                          {plan.protocols !== '—' ? plan.protocols : 'SFTP, SCP, FTPS, WebDAV'}
                        </div>
                      </td>
                      <td className="align-top text-[13px]">
                        <div className="text-[var(--fg)]">{plan.location}</div>
                        {plan.bandwidth !== '—' && (
                          <div className="text-[var(--fg-secondary)] mt-0.5">{plan.bandwidth}</div>
                        )}
                      </td>
                      <td className="align-top whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--fg)]">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              plan.outOfStock ? 'bg-[var(--fg-subtle)]' : 'bg-[var(--ok)]'
                            }`}
                          />
                          {plan.outOfStock
                            ? isDe
                              ? 'Ausverkauft'
                              : 'Out of Stock'
                            : isDe
                              ? 'Verfügbar'
                              : 'Available'}
                        </span>
                      </td>
                      <td className="align-top text-right whitespace-nowrap">
                        <div className="text-base font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                          {`€${plan.grossMonthly.toFixed(2)}\u00A0/\u00A0${isDe ? 'Monat' : 'mo'}`}
                        </div>
                        <div className="text-xs text-[var(--fg-secondary)] mt-0.5">
                          {isTaxExempt
                            ? isDe
                              ? 'gem. § 19 UStG'
                              : 'VAT\u2011exempt (§ 19 UStG)'
                            : `${plan.priceNetFormatted} ${isDe ? 'netto' : 'net'}`}
                        </div>
                      </td>
                      <td className="align-top text-right whitespace-nowrap">
                        {plan.outOfStock ? (
                          <span className="text-sm text-[var(--fg-subtle)]">—</span>
                        ) : (
                          <LocaleLink
                            to={`/dashboard/new?product=${encodeURIComponent(plan.id)}`}
                            className="vs-link text-sm font-medium"
                          >
                            {isDe ? 'Bereitstellen' : 'Deploy'}
                          </LocaleLink>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </RuledTable>
            </>
          ) : (
            <div className="py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-b border-[var(--line)]">
              <div>
                <h3 className="text-base font-semibold text-[var(--fg)] tracking-tight mb-1">
                  {isDe
                    ? 'Aktuell sind keine SFTP-Speicher-Tarife verfügbar'
                    : 'No SFTP Storage plans are currently available'}
                </h3>
                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                  {isDe
                    ? 'Kontaktieren Sie unser Team für individuelle Speicher-Kontingente.'
                    : 'Contact our team for custom ZFS SFTP storage allocations.'}
                </p>
              </div>
              <LocaleLink to="/company/contact/" className="vs-link text-sm font-medium shrink-0">
                {isDe ? 'Kontakt aufnehmen' : 'Get in Touch'}
              </LocaleLink>
            </div>
          )}
        </div>
      </section>

      {/* What the dashboard looks like (real screenshots) */}
      <DashboardShowcase showcase={SFTP_SHOWCASE} />

      {/* Architecture & Protocol Compatibility — Flush 2x2 Hairline Grid */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-12 max-w-3xl space-y-3">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe
                ? 'Entwickelt für zuverlässige Offsite-Datensicherung'
                : 'Engineered for Dependable Offsite Data Protection'}
            </h2>
            <p className="text-body-l text-[var(--fg-secondary)] max-w-[60ch]">
              {isDe
                ? 'Keine proprietären Agenten erforderlich. Nutzen Sie bewährte Open\u2011Source-Backup-Werkzeuge über Standard-SSH-Protokolle.'
                : 'No proprietary agents required. Use proven open\u2011source backup tools over standard SSH protocols.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[var(--line)]">
            {features.map((f, idx) => (
              <div
                key={f.title}
                className={`py-8 border-b border-[var(--line)] space-y-3 ${
                  idx % 2 === 0 ? 'md:pr-10 md:border-r' : 'md:pl-10'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="shrink-0">{f.icon}</span>
                  <h3 className="text-h3 text-[var(--fg)]">{f.title}</h3>
                </div>
                <p className="text-body-m text-[var(--fg-secondary)]">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases — Pure Page Background */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Typische Einsatzszenarien' : 'Common Deployment Scenarios'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-[var(--line)] divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
            {useCases.map((u, idx) => (
              <div
                key={u.title}
                className={`py-8 ${
                  idx === 0
                    ? 'md:pr-8'
                    : idx === useCases.length - 1
                      ? 'md:pl-8'
                      : 'md:px-8'
                }`}
              >
                <h3 className="text-h3 text-[var(--fg)] mb-2">{u.title}</h3>
                <p className="text-body-m text-[var(--fg-secondary)]">{u.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CTABlock
        title={isDe ? 'Benötigen Sie größere Speicherkapazitäten?' : 'Need Larger Storage Allocations?'}
        subtitle={
          isDe
            ? 'Für dedizierte ZFS-Storage-Server oder individuelle Multi-Terabyte-Archive beraten wir Sie gerne direkt.'
            : 'For dedicated ZFS storage servers or custom multi-terabyte archive allocations, talk directly with our engineering team.'
        }
        primaryLabel={isDe ? 'Kontakt aufnehmen' : 'Contact Engineering'}
        primaryHref="/company/contact/"
        secondaryLabel={isDe ? 'Alle Infrastruktur-Produkte' : 'All Infrastructure Products'}
        secondaryHref="/infrastructure/"
      />
    </div>
  );
}
export default InfrastructureStorage;
