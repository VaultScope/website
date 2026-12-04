import { PageHero, Button, RuledTable, CatalogErrorState } from '../components/Shared';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import {
  buildBreadcrumbList,
  buildInfrastructureServiceSchema,
  summarizeOfferRange,
} from '../lib/seoSchema';
import { SeoHead } from '../components/SeoHead';
import { useCatalogProducts } from '../lib/catalog';

const stripHighlight = (str: string) => str.replace(/\*/g, '');

export const InfrastructureDedicated = () => {
  const { t, locale } = useLanguage();
  const { products, taxConfig, status, error, refetch } = useCatalogProducts('dedicated');
  const isTaxExempt = taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0;

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={t.infrastructureDedicated.title.replace(' — VaultScope', '')}
        description={t.infrastructureDedicated.metaDescription}
        path="/infrastructure/dedicated"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: locale === 'de' ? 'VaultScope Dedizierte Server' : 'VaultScope Dedicated Servers',
              description: t.infrastructureDedicated.metaDescription,
              path: '/infrastructure/dedicated',
              serviceType: 'Dedicated Bare-Metal Server Hosting',
              offers: summarizeOfferRange(products),
            },
            locale === 'de',
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: locale === 'de' ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
              {
                name: locale === 'de' ? 'Dedizierte Server' : 'Dedicated Servers',
                path: '/infrastructure/dedicated',
              },
            ],
            locale === 'de',
          ),
        ]}
      />

      <PageHero
        breadcrumbs={[
          { label: t.nav.infrastructure, href: '/infrastructure/' },
          { label: t.infrastructureDedicated.breadcrumb },
        ]}
        eyebrow={t.infrastructureDedicated.eyebrow}
        title={<span>{t.infrastructureDedicated.heroTitle}</span>}
        description={t.infrastructureDedicated.heroDescription}
        primaryCta={locale === 'de' ? 'Server konfigurieren' : 'Configure & Order'}
        primaryLink="/dashboard/new?category=ds"
        secondaryCta={t.common.getInTouch}
        secondaryLink="/company/contact/"
        align="left"
      />

      {/* Pricing Tiers — Open Bare-Metal Ledger */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-2.5">
                <h2 className="text-display-m text-[var(--fg)]">
                  {locale === 'de' ? 'Dedizierte Bare-Metal-Server' : 'Dedicated Bare-Metal Servers'}
                </h2>
                <span className="vs-tag-beta">Beta</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--fg-secondary)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok)]" />
                  {locale === 'de' ? 'Jetzt verfügbar · Live-Bestand' : 'Available Now · Live Inventory'}
                </span>
              </div>
              <p className="text-body-m text-[var(--fg-muted)] max-w-3xl">
                {locale === 'de'
                  ? 'Physische Single-Tenant-Hardware ohne geteilte Ressourcen. Die Bereitstellung dauert nach erfolgreicher Zahlung regulär bis zu 7 Werktage.'
                  : 'Single-tenant physical hardware with unshared compute and storage. Provisioning regularly takes up to 7 business days after payment succeeds.'}
              </p>
            </div>
          </div>

          {status === 'loading' ? (
            <div className="py-8 border-t border-b border-[var(--line)] text-sm font-mono text-[var(--fg-muted)]">
              {locale === 'de'
                ? 'Dedizierte Server werden aus dem VAMOS-Katalog geladen...'
                : 'Loading dedicated servers from VAMOS catalog...'}
            </div>
          ) : status === 'error' ? (
            <CatalogErrorState
              locale={locale}
              productLabel={locale === 'de' ? 'Dedizierte Bare-Metal-Server' : 'Dedicated Bare-Metal Servers'}
              error={error}
              onRetry={refetch}
              fallbackHref="#waitlist"
              fallbackLabel={t.common.joinWaitlist}
            />
          ) : products.length === 0 ? (
            <div className="py-8 border-t border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[var(--fg)] mb-1">
                  {locale === 'de'
                    ? 'Dedizierte Server befinden sich in Vorbereitung'
                    : 'Dedicated Server configurations are currently in preparation'}
                </h3>
                <p className="text-sm text-[var(--fg-muted)]">
                  {locale === 'de'
                    ? 'Tragen Sie sich in die Warteliste ein, um beim Start benachrichtigt zu werden.'
                    : 'Join the waitlist below to be notified when bare-metal chassis tiers become available.'}
                </p>
              </div>
              <a href="#waitlist" className="shrink-0">
                <Button variant="outline" className="h-9 px-4 text-xs">
                  {t.common.joinWaitlist}
                </Button>
              </a>
            </div>
          ) : (
            <RuledTable>
              <table className="w-full min-w-[640px] sm:min-w-full text-left border-collapse border-t border-b border-[var(--line)]">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs font-sans text-[var(--fg-faint)]">
                    <th className="py-3.5 pr-5 font-medium">{locale === 'de' ? 'Serverprofil' : 'Chassis Profile'}</th>
                    <th className="py-3.5 px-4 font-medium">{locale === 'de' ? 'Hardware-Spezifikationen' : 'Hardware Specifications'}</th>
                    <th className="py-3.5 px-4 font-medium text-right">
                      {isTaxExempt
                        ? locale === 'de'
                          ? 'Monatspreis (gem. § 19 UStG)'
                          : 'Monthly Rate (§ 19 UStG)'
                        : locale === 'de'
                          ? `Monatspreis (inkl. ${taxConfig.taxRatePercent}% MwSt.)`
                          : `Monthly Rate (incl. ${taxConfig.taxRatePercent}% VAT)`}
                    </th>
                    <th className="py-3.5 pl-5 font-medium text-right">{locale === 'de' ? 'Aktion' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {products.map((plan) => (
                    <tr
                      key={plan.id}
                      className="hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <td className="py-6 pr-5 align-top">
                        <h3 className="text-base font-sans font-semibold text-[var(--fg)] mb-1">
                          {plan.name}
                        </h3>
                        {plan.target && (
                          <p className="text-xs font-mono text-[var(--fg-muted)]">
                            {plan.target}
                          </p>
                        )}
                      </td>
                      <td className="py-6 px-4 align-middle">
                        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
                          {Object.entries(plan.specs)
                            .filter(
                              ([key, value]) =>
                                key !== 'raw' &&
                                typeof value === 'string' &&
                                value !== '—' &&
                                value.trim() !== ''
                            )
                            .map(([key, value]) => (
                              <div
                                key={key}
                                className="flex items-center justify-between gap-3 text-xs border-b border-[var(--line)] pb-1.5"
                              >
                                <span className="font-sans text-[var(--fg-muted)] capitalize">
                                  {key.replace(/_/g, ' ')}
                                </span>
                                <span className="font-mono text-[var(--fg)]">
                                  {String(value)}
                                </span>
                              </div>
                            ))}
                        </div>
                      </td>
                      <td className="py-6 px-4 align-middle text-right whitespace-nowrap">
                        <div className="font-mono text-xl font-semibold text-[var(--fg)] tabular-nums">
                          {plan.priceGrossFormatted}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
                          {isTaxExempt
                            ? locale === 'de'
                              ? 'gem. § 19 UStG (keine USt.) / Monat'
                              : 'VAT-exempt (§ 19 UStG) / mo'
                            : `${plan.priceNetFormatted} ${locale === 'de' ? 'netto' : 'net'} / mo`}
                        </div>
                      </td>
                      <td className="py-6 pl-5 align-middle text-right whitespace-nowrap">
                        {plan.outOfStock ? (
                          <span className="font-mono text-xs text-[var(--fg-faint)]">
                            {locale === 'de' ? 'Ausverkauft' : 'Out of Stock'}
                          </span>
                        ) : (
                          <LocaleLink to={`/dashboard/new?product=${encodeURIComponent(plan.id)}`}>
                            <Button variant="primary" className="h-9 px-4 text-xs">
                              {locale === 'de' ? 'Bereitstellen' : 'Deploy Now'}
                            </Button>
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

      {/* Key Differentiators */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="mb-10 max-w-2xl">
            <p className="vs-eyebrow mb-2">
              {locale === 'de' ? 'Hardware-Architektur' : 'Hardware Architecture'}
            </p>
            <h2 className="text-display-m text-[var(--fg)]">
              {stripHighlight(t.infrastructureDedicated.differentiators.title)}
            </h2>
          </div>

          <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {t.infrastructureDedicated.differentiators.items.map((item, idx) => (
              <div
                key={item.title}
                className="py-7 grid md:grid-cols-12 gap-4 items-baseline"
              >
                <div className="md:col-span-4 flex items-baseline gap-3">
                  <span className="font-mono text-xs text-[var(--fg-faint)]">0{idx + 1}</span>
                  <h3 className="text-base font-sans font-semibold text-[var(--fg)]">
                    {item.title}
                  </h3>
                </div>
                <p className="md:col-span-8 text-sm font-sans text-[var(--fg-muted)] leading-relaxed max-w-3xl">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases — Flush 4-Column Structural Grid */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="mb-10 max-w-2xl">
            <p className="vs-eyebrow mb-2">
              {locale === 'de' ? 'Workloads' : 'Workloads'}
            </p>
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
                <h3 className="text-base font-sans font-semibold text-[var(--fg)] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm font-sans text-[var(--fg-muted)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-16 lg:py-24">
        <div className="vs-container flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="text-display-m text-[var(--fg)] mb-2.5">
              {locale === 'de' ? 'Individuelle Bare-Metal-Konfiguration benötigt?' : 'Need a custom Bare-Metal configuration?'}
            </h2>
            <p className="text-body-m text-[var(--fg-muted)]">
              {locale === 'de'
                ? 'Kontaktieren Sie unser Infrastruktur-Team für dedizierte Einzelanforderungen, BGP oder individuelle Hardware.'
                : 'Reach out to our infrastructure team for custom dedicated hardware, BGP routing, or private racks.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <LocaleLink to="/dashboard/new?category=dedicated" className="btn-primary h-10 px-5 text-xs">
              {locale === 'de' ? 'Server konfigurieren' : 'Configure Server'}
              <ArrowRight className="w-3.5 h-3.5" />
            </LocaleLink>
            <LocaleLink
              to="/company/contact/"
              className="btn-secondary h-10 px-5 text-xs"
            >
              {t.common.getInTouch}
            </LocaleLink>
          </div>
        </div>
      </section>
    </div>
  );
};
