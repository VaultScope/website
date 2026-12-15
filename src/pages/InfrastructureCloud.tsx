import { PageHero, RuledTable, CatalogErrorState } from '../components/Shared';
import { WaitlistForm } from '../components/WaitlistForm';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import {
  buildBreadcrumbList,
  buildInfrastructureServiceSchema,
  summarizeOfferRange,
} from '../lib/seoSchema';
import { SeoHead } from '../components/SeoHead';
import { useCatalogProducts } from '../lib/catalog';
import { BACKDROPS } from '../assets/backgrounds';
import { DashboardShowcase } from '../components/DashboardShowcase';
import { VPS_SHOWCASE } from '../data/dashboardShowcases';

const stripHighlight = (str: string) => str.replace(/\*/g, '');

export const InfrastructureCloud = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const { products, taxConfig, status, error, refetch } = useCatalogProducts('cloud');
  const isTaxExempt = taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0;

  const sortedProducts = [...products].sort((a, b) => {
    if (a.grossMonthly !== b.grossMonthly) return a.grossMonthly - b.grossMonthly;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={t.infrastructureCloud.title.replace(' — VaultScope', '')}
        description={t.infrastructureCloud.metaDescription}
        path="/infrastructure/cloud"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: 'VaultScope Cloud VPS',
              description: t.infrastructureCloud.metaDescription,
              path: '/infrastructure/cloud',
              serviceType: 'Cloud Virtual Private Server Hosting',
              offers: summarizeOfferRange(products),
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
              { name: 'Cloud VPS', path: '/infrastructure/cloud' },
            ],
            isDe,
          ),
        ]}
      />

      <PageHero
        breadcrumbs={[
          { label: t.nav.infrastructure, href: '/infrastructure/' },
          { label: t.infrastructureCloud.breadcrumb },
        ]}
        title={t.infrastructureCloud.heroTitle}
        description={t.infrastructureCloud.heroDescription}
        primaryCta={t.common.joinWaitlist}
        primaryLink="#waitlist"
        secondaryCta={t.common.getInTouch}
        secondaryLink="/company/contact/"
        align="left"
        backdrop={BACKDROPS.vps}
      />

      {/* Live Cloud VPS Catalog — Pure Page Surface */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2.5">
              <h2 className="text-display-m text-[var(--fg)]">
                {isDe ? 'Verfügbare Cloud-VPS-Instanzen' : 'Available Cloud VPS Instances'}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {isDe
                  ? 'Dedizierte KVM-Virtualisierung auf Proxmox VE und Enterprise-Storage.'
                  : 'KVM virtualization on Proxmox VE backed by Enterprise storage.'}
              </p>
            </div>
            <span className="text-[13px] text-[var(--fg-secondary)]">
              {isTaxExempt
                ? isDe
                  ? 'Europäische Rechenzentren — gem. § 19 UStG (keine USt.)'
                  : 'European data centers — VAT\u2011exempt (§ 19 UStG)'
                : isDe
                  ? `Europäische Rechenzentren — Preise inkl. ${taxConfig.taxRatePercent}\u00A0% MwSt.`
                  : `European data centers — Prices incl. ${taxConfig.taxRatePercent}% VAT`}
            </span>
          </div>

          {status === 'loading' ? (
            <div className="py-8 border-t border-b border-[var(--line)] text-sm text-[var(--fg-secondary)]">
              {isDe
                ? 'Cloud-VPS-Instanzen werden aus dem VAMOS-Katalog geladen…'
                : 'Loading Cloud VPS instances from VAMOS catalog…'}
            </div>
          ) : status === 'error' ? (
            <CatalogErrorState
              resourceName={
                isDe
                  ? 'Live-Cloud-VPS-Instanzkatalog (/api/storefront/catalog)'
                  : 'Live Cloud VPS instance catalog (/api/storefront/catalog)'
              }
              error={error}
              onRetry={refetch}
              isDe={isDe}
            />
          ) : sortedProducts.length === 0 ? (
            <div className="py-8 border-t border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--fg-secondary)]">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--fg-subtle)]" />
                  {isDe ? 'In Vorbereitung — Warteliste offen' : 'In Preparation — Waitlist Open'}
                </div>
                <h3 className="text-lg font-semibold text-[var(--fg)]">
                  {t.infrastructureCloud.pricing}
                </h3>
                <p className="text-sm text-[var(--fg-secondary)]">
                  {t.infrastructureCloud.waitlist.description}
                </p>
              </div>
              <a href="#waitlist" className="vs-link text-sm font-medium shrink-0">
                {t.common.joinWaitlist}
              </a>
            </div>
          ) : (
            <RuledTable className="border-t border-[var(--line)]">
              <table className="vs-table min-w-[600px] lg:min-w-full w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th>{isDe ? 'Instanz' : 'Instance'}</th>
                    <th>vCPU</th>
                    <th>RAM</th>
                    <th>{isDe ? 'Speicher' : 'Storage'}</th>
                    <th className="text-right">
                      {isTaxExempt
                        ? isDe
                          ? 'Monatlich (§ 19 UStG)'
                          : 'Monthly (§ 19 UStG)'
                        : isDe
                          ? `Monatlich (inkl. ${taxConfig.taxRatePercent}\u00A0% MwSt.)`
                          : `Monthly (incl. ${taxConfig.taxRatePercent}% VAT)`}
                    </th>
                    <th className="text-right">{isDe ? 'Aktion' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedProducts.map((plan) => (
                    <tr
                      key={plan.id}
                      className={`hover:bg-[var(--bg-hover)] transition-colors ${
                        plan.outOfStock ? 'text-[var(--fg-secondary)]' : ''
                      }`}
                    >
                      <td className="align-top">
                        <span className="text-base font-semibold text-[var(--fg)] block">
                          {plan.name.trim()}
                        </span>
                        <span className="text-[13px] text-[var(--fg-secondary)]">
                          {plan.location}
                        </span>
                      </td>
                      <td className="align-top text-sm text-[var(--fg)]">{plan.cpu}</td>
                      <td className="align-top text-sm text-[var(--fg)]">{plan.ram}</td>
                      <td className="align-top text-sm text-[var(--fg)]">{plan.storage}</td>
                      <td className="align-top text-right whitespace-nowrap">
                        <div className="text-base font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                          {`${plan.priceGrossFormatted}\u00A0/\u00A0${isDe ? 'Monat' : 'mo'}`}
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
                          <span className="text-sm text-[var(--fg-subtle)]">
                            {isDe ? 'Ausverkauft' : 'Out of Stock'}
                          </span>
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
          )}
        </div>
      </section>

      {/* What the dashboard looks like (real screenshots) */}
      <DashboardShowcase showcase={VPS_SHOWCASE} />

      {/* Architecture & Use Cases — Divided Two-Column Structural Split */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-[var(--line)] items-start">
          <div className="lg:col-span-7 lg:pr-12 pb-12 lg:pb-0">
            <h2 className="text-display-m text-[var(--fg)] mb-3">
              {stripHighlight(t.infrastructureCloud.architecture.title)}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)] mb-8">
              {t.infrastructureCloud.architecture.description}
            </p>
            <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {t.infrastructureCloud.architecture.items.map((item) => (
                <div key={item.title} className="py-5 grid sm:grid-cols-12 gap-4 items-baseline">
                  <h3 className="sm:col-span-4 text-base font-semibold text-[var(--fg)]">
                    {item.title}
                  </h3>
                  <p className="sm:col-span-8 text-sm text-[var(--fg-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 lg:pl-12 pt-12 lg:pt-0 border-t lg:border-t-0 border-[var(--line)]">
            <h2 className="text-display-m text-[var(--fg)] mb-3">
              {stripHighlight(t.infrastructureCloud.useCases.title)}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)] mb-8">
              {isDe
                ? 'Isolierte virtuelle Maschinen für produktive Dienste, Datenbanken und Entwicklung.'
                : 'Isolated virtual machines built for production services, databases, and staging.'}
            </p>
            <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {t.infrastructureCloud.useCases.items.map((uc) => (
                <div key={uc.title} className="py-5">
                  <h3 className="text-base font-semibold text-[var(--fg)] mb-1">
                    {uc.title}
                  </h3>
                  <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                    {uc.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Waitlist */}
      <section id="waitlist" className="py-16 lg:py-24 bg-[var(--bg)]">
        <div className="vs-container">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-display-m text-[var(--fg)]">
                {stripHighlight(t.infrastructureCloud.waitlist.title)}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {t.infrastructureCloud.waitlist.description}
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
export default InfrastructureCloud;
