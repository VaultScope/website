import { PageHero, Button, RuledTable, CatalogErrorState } from '../components/Shared';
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
import { DEDICATED_SHOWCASE } from '../data/dashboardShowcases';

const stripHighlight = (str: string) => str.replace(/\*/g, '');

export const InfrastructureDedicated = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const { products, taxConfig, status, error, refetch } = useCatalogProducts('dedicated');
  const isTaxExempt = taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0;

  // Sort dedicated servers ascending by price
  const sortedProducts = [...products].sort((a, b) => {
    if (a.grossMonthly !== b.grossMonthly) return a.grossMonthly - b.grossMonthly;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={t.infrastructureDedicated.title.replace(' — VaultScope', '')}
        description={t.infrastructureDedicated.metaDescription}
        path="/infrastructure/dedicated"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: isDe ? 'VaultScope Dedizierte Server' : 'VaultScope Dedicated Servers',
              description: t.infrastructureDedicated.metaDescription,
              path: '/infrastructure/dedicated',
              serviceType: 'Dedicated Bare-Metal Server Hosting',
              offers: summarizeOfferRange(products),
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
              {
                name: isDe ? 'Dedizierte Server' : 'Dedicated Servers',
                path: '/infrastructure/dedicated',
              },
            ],
            isDe,
          ),
        ]}
      />

      <PageHero
        breadcrumbs={[
          { label: t.nav.infrastructure, href: '/infrastructure/' },
          { label: t.infrastructureDedicated.breadcrumb },
        ]}
        title={t.infrastructureDedicated.heroTitle}
        description={t.infrastructureDedicated.heroDescription}
        primaryCta={isDe ? 'Server konfigurieren' : 'Configure & Order'}
        primaryLink="/dashboard/new?category=ds"
        secondaryCta={t.common.getInTouch}
        secondaryLink="/company/contact/"
        align="left"
        backdrop={BACKDROPS.dedicated}
      />

      {/* Dedicated Servers Live Catalog — Pure Page Surface, No Grey Bands */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-display-m text-[var(--fg)]">
                  {isDe ? 'Dedizierte Bare\u2011Metal-Server' : 'Dedicated Bare\u2011Metal Servers'}
                </h2>
              </div>
              <p className="text-body-m text-[var(--fg-secondary)] max-w-[66ch]">
                {isDe
                  ? 'Physische Single\u2011Tenant-Hardware ohne geteilte Ressourcen. Standardkonfigurationen werden regulär in bis zu 7 Werktagen bereitgestellt; Vorbestellungen bis zu 2 Wochen.'
                  : 'Single\u2011tenant physical hardware with unshared compute and storage. Standard builds provision in up to 7 business days after payment; pre\u2011order servers take up to 2 weeks.'}
              </p>
            </div>
          </div>

          {status === 'loading' ? (
            <div className="py-8 border-t border-b border-[var(--line)] text-sm text-[var(--fg-secondary)]">
              {isDe
                ? 'Dedizierte Server werden aus dem VAMOS-Katalog geladen…'
                : 'Loading dedicated servers from VAMOS catalog…'}
            </div>
          ) : status === 'error' ? (
            <CatalogErrorState
              locale={locale}
              productLabel={isDe ? 'Dedizierte Bare-Metal-Server' : 'Dedicated Bare-Metal Servers'}
              error={error}
              onRetry={refetch}
              fallbackHref="/company/contact/"
              fallbackLabel={t.common.getInTouch}
            />
          ) : sortedProducts.length === 0 ? (
            <div className="py-8 border-t border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[var(--fg)] mb-1">
                  {isDe
                    ? 'Dedizierte Server befinden sich in Vorbereitung'
                    : 'Dedicated Server configurations are currently in preparation'}
                </h3>
                <p className="text-sm text-[var(--fg-secondary)]">
                  {isDe
                    ? 'Kontaktieren Sie unser Team für individuelle Bare-Metal-Anfragen.'
                    : 'Reach out to our team for custom bare\u2011metal configurations.'}
                </p>
              </div>
              <LocaleLink to="/company/contact/" className="vs-link text-sm font-medium shrink-0">
                {t.common.getInTouch}
              </LocaleLink>
            </div>
          ) : (
            <>
              {/* Mobile stacked list (no horizontal clipping) */}
              <div className="md:hidden divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                {sortedProducts.map((plan) => {
                  const specEntries: Array<{ label: string; value: string }> = [
                    plan.cpu !== '—' ? { label: 'CPU', value: plan.cpu } : null,
                    plan.ram !== '—' ? { label: 'RAM', value: plan.ram } : null,
                    plan.storage !== '—'
                      ? { label: isDe ? 'Speicher' : 'Disk', value: plan.storage }
                      : null,
                    plan.gpu !== '—' ? { label: 'GPU', value: plan.gpu } : null,
                    plan.bandwidth !== '—'
                      ? { label: isDe ? 'Traffic' : 'Traffic', value: plan.bandwidth }
                      : null,
                  ].filter((x): x is { label: string; value: string } => Boolean(x));

                  return (
                    <article
                      key={plan.id}
                      className={`py-5 space-y-3 ${plan.outOfStock ? 'text-[var(--fg-secondary)]' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3
                            className={`text-base font-semibold leading-snug ${
                              plan.outOfStock ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg)]'
                            }`}
                          >
                            {plan.name.trim()}
                          </h3>
                          <p className="text-xs text-[var(--fg-secondary)] mt-0.5">
                            {plan.preorder
                              ? isDe
                                ? 'Vorbestellung — bis zu 2 Wochen Bereitstellung'
                                : 'Pre\u2011order — up to 2 weeks setup'
                              : isDe
                                ? 'Bereitstellung bis zu 7 Werktage'
                                : 'Up to 7 business days setup'}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${
                            plan.outOfStock ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg)]'
                          }`}
                        >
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

                      <dl className="grid grid-cols-1 gap-y-1 text-sm">
                        {specEntries.map((spec) => (
                          <div key={spec.label} className="flex flex-wrap gap-x-2">
                            <dt className="text-[13px] text-[var(--fg-secondary)]">
                              {spec.label}:
                            </dt>
                            <dd
                              className={
                                plan.outOfStock
                                  ? 'text-[var(--fg-secondary)]'
                                  : 'text-[var(--fg)]'
                              }
                            >
                              {spec.value}
                            </dd>
                          </div>
                        ))}
                        <div className="flex flex-wrap gap-x-2">
                          <dt className="text-[13px] text-[var(--fg-secondary)]">
                            {isDe ? 'Standort:' : 'Location:'}
                          </dt>
                          <dd className="text-[var(--fg-secondary)]">{plan.location}</dd>
                        </div>
                      </dl>

                      <div className="flex items-end justify-between gap-4 pt-1">
                        <div>
                          <div
                            className={`text-base font-semibold tabular-nums whitespace-nowrap ${
                              plan.outOfStock ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg)]'
                            }`}
                          >
                            {`${plan.priceGrossFormatted}\u00A0/\u00A0${isDe ? 'Monat' : 'mo'}`}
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
                  );
                })}
              </div>

              <RuledTable className="hidden md:block border-t border-[var(--line)]">
                <table className="vs-table min-w-[740px] lg:min-w-full w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th>{isDe ? 'Serverprofil' : 'Chassis Profile'}</th>
                    <th>{isDe ? 'Hardware & Speicher' : 'Hardware & Disk'}</th>
                    <th>{isDe ? 'Standort' : 'Location'}</th>
                    <th>{isDe ? 'Status' : 'Status'}</th>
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
                  {sortedProducts.map((plan) => {
                    const specEntries: Array<{ label: string; value: string }> = [
                      plan.cpu !== '—' ? { label: 'CPU', value: plan.cpu } : null,
                      plan.ram !== '—' ? { label: 'RAM', value: plan.ram } : null,
                      plan.storage !== '—'
                        ? { label: isDe ? 'Speicher' : 'Disk', value: plan.storage }
                        : null,
                      plan.gpu !== '—' ? { label: 'GPU', value: plan.gpu } : null,
                      plan.bandwidth !== '—'
                        ? { label: isDe ? 'Traffic' : 'Traffic', value: plan.bandwidth }
                        : null,
                    ].filter((x): x is { label: string; value: string } => Boolean(x));

                    return (
                      <tr
                        key={plan.id}
                        className={`hover:bg-[var(--bg-hover)] transition-colors ${
                          plan.outOfStock ? 'text-[var(--fg-secondary)]' : ''
                        }`}
                      >
                        <td className="align-top">
                          <h3
                            className={`text-base font-semibold leading-snug ${
                              plan.outOfStock ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg)]'
                            }`}
                          >
                            {plan.name.trim()}
                          </h3>
                          <p className="text-xs text-[var(--fg-secondary)] mt-1">
                            {plan.preorder
                              ? isDe
                                ? 'Vorbestellung — bis zu 2 Wochen Bereitstellung'
                                : 'Pre\u2011order — up to 2 weeks setup'
                              : isDe
                                ? 'Bereitstellung bis zu 7 Werktage'
                                : 'Up to 7 business days setup'}
                          </p>
                        </td>

                        <td className="align-top">
                          <dl className="space-y-1 text-sm">
                            {specEntries.map((spec) => (
                              <div key={spec.label} className="flex flex-wrap gap-x-2">
                                <dt className="text-[13px] text-[var(--fg-secondary)]">
                                  {spec.label}:
                                </dt>
                                <dd
                                  className={
                                    plan.outOfStock
                                      ? 'text-[var(--fg-secondary)]'
                                      : 'text-[var(--fg)]'
                                  }
                                >
                                  {spec.value}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </td>

                        <td className="align-top text-[13px] text-[var(--fg-secondary)] whitespace-nowrap">
                          {plan.location}
                        </td>

                        <td className="align-top whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-2 text-[13px] font-medium ${
                              plan.outOfStock ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg)]'
                            }`}
                          >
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
                          <div
                            className={`text-base font-semibold tabular-nums whitespace-nowrap ${
                              plan.outOfStock ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg)]'
                            }`}
                          >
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
                    );
                  })}
                </tbody>
              </table>
            </RuledTable>
            </>
          )}
        </div>
      </section>

      {/* What the dashboard looks like (real screenshots) */}
      <DashboardShowcase showcase={DEDICATED_SHOWCASE} />

      {/* Key Differentiators — Unnumbered Hairline Rows */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-display-m text-[var(--fg)]">
              {stripHighlight(t.infrastructureDedicated.differentiators.title)}
            </h2>
          </div>

          <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {t.infrastructureDedicated.differentiators.items.map((item) => (
              <div
                key={item.title}
                className="py-7 grid md:grid-cols-12 gap-4 items-baseline"
              >
                <h3 className="md:col-span-4 text-h3 text-[var(--fg)]">
                  {item.title}
                </h3>
                <p className="md:col-span-8 text-body-m text-[var(--fg-secondary)] max-w-3xl">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases — Flush 4-Column Structural Grid */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-display-m text-[var(--fg)]">
              {stripHighlight(t.infrastructureDedicated.useCases.title)}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[var(--line)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)]">
            {t.infrastructureDedicated.useCases.items.map((item, idx) => (
              <div
                key={item.title}
                className={`py-8 ${
                  idx === 0
                    ? 'lg:pr-8'
                    : idx === t.infrastructureDedicated.useCases.items.length - 1
                      ? 'lg:pl-8'
                      : 'lg:px-8'
                } sm:px-5 first:sm:pl-0 last:sm:pr-0`}
              >
                <h3 className="text-lg font-semibold text-[var(--fg)] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-16 lg:py-24 bg-[var(--bg)]">
        <div className="vs-container flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe
                ? 'Individuelle Bare\u2011Metal-Konfiguration benötigt?'
                : 'Need a custom bare\u2011metal configuration?'}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Kontaktieren Sie unser Infrastruktur-Team für dedizierte Einzelanforderungen, BGP oder individuelle Hardware.'
                : 'Reach out to our infrastructure team for custom dedicated hardware, BGP routing, or private racks.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <LocaleLink to="/dashboard/new?category=dedicated">
              <Button variant="primary" size="lg">
                {isDe ? 'Server konfigurieren' : 'Configure Server'}
              </Button>
            </LocaleLink>
            <LocaleLink to="/company/contact/" className="vs-link text-sm font-medium">
              {t.common.getInTouch}
            </LocaleLink>
          </div>
        </div>
      </section>
    </div>
  );
};
