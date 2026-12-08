import { PageHero, Button } from '../components/Shared';
import { Settings2, Server, Activity, Wrench, Shield, Layers } from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { SeoHead } from '../components/SeoHead';

const stripHighlight = (str: string) => str.replace(/\*/g, '');

export const InfrastructureManaged = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';

  const capabilities = [
    { icon: Settings2, ...t.infrastructureManaged.capabilities.items[0] },
    { icon: Server, ...t.infrastructureManaged.capabilities.items[1] },
    { icon: Activity, ...t.infrastructureManaged.capabilities.items[2] },
    { icon: Wrench, ...t.infrastructureManaged.capabilities.items[3] },
    { icon: Layers, ...t.infrastructureManaged.capabilities.items[4] },
    { icon: Shield, ...t.infrastructureManaged.capabilities.items[5] },
  ];

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={t.infrastructureManaged.title.replace(' — VaultScope', '')}
        description={t.infrastructureManaged.metaDescription}
        path="/infrastructure/managed"
      />

      <PageHero
        breadcrumbs={[
          { label: t.nav.infrastructure, href: '/infrastructure/' },
          { label: t.infrastructureManaged.breadcrumb },
        ]}
        title={t.infrastructureManaged.heroTitle}
        description={t.infrastructureManaged.heroDescription}
        primaryCta={t.common.getInTouch}
        primaryLink="/company/contact/"
        secondaryCta={isDe ? 'Alle Plattformen' : 'All Platforms'}
        secondaryLink="/infrastructure/"
        align="left"
      />

      {/* Capabilities — Flush 3x2 Hairline Grid */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-display-m text-[var(--fg)]">
                  {stripHighlight(t.infrastructureManaged.capabilities.title)}
                </h2>
                <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--fg-secondary)]">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--ok)]" />
                  {isDe ? 'Auf Anfrage verfügbar' : 'Available on Request'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-[var(--line)]">
            {capabilities.map((item, idx) => {
              const Icon = item.icon;
              const col3 = idx % 3;
              const col2 = idx % 2;
              const edgePadClass = [
                'py-8 border-b border-[var(--line)] space-y-3',
                col2 === 0 ? 'md:pr-8 md:border-r' : 'md:pl-8',
                col3 === 0
                  ? 'lg:pl-0 lg:pr-9 lg:border-r'
                  : col3 === 1
                    ? 'lg:px-9 lg:border-r'
                    : 'lg:pl-9 lg:pr-0 lg:border-r-0',
              ].join(' ');
              return (
                <div key={item.title} className={edgePadClass}>
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-[var(--fg)] shrink-0" aria-hidden="true" />
                    <h3 className="text-h3 text-[var(--fg)]">{item.title}</h3>
                  </div>
                  <p className="text-body-m text-[var(--fg-secondary)]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Process (true sequence 1->4) & Who It's For (unnumbered list) */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container space-y-20">
          <div>
            <div className="mb-10 max-w-2xl">
              <h2 className="text-display-m text-[var(--fg)]">
                {stripHighlight(t.infrastructureManaged.process.title)}
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 md:grid-cols-4 border-t border-b border-[var(--line)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)]">
              {t.infrastructureManaged.process.steps.map((item, i) => (
                <div
                  key={item.step}
                  className={`py-8 ${
                    i === 0
                      ? 'md:pr-8'
                      : i === t.infrastructureManaged.process.steps.length - 1
                        ? 'md:pl-8'
                        : 'md:px-8'
                  } sm:px-5 first:sm:pl-0 last:sm:pr-0`}
                >
                  <div className="text-[13px] font-medium text-[var(--fg-secondary)] tabular-nums mb-2">
                    {isDe ? `Schritt ${i + 1}` : `Step ${i + 1}`}
                  </div>
                  <h3 className="text-h3 text-[var(--fg)] mb-2">{item.title}</h3>
                  <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <h2 className="text-display-m text-[var(--fg)]">
                {stripHighlight(t.infrastructureManaged.whoItsFor.title)}
              </h2>
            </div>
            <ul className="lg:col-span-7 border-t border-b border-[var(--line)] divide-y divide-[var(--line)]">
              {t.infrastructureManaged.whoItsFor.items.map((item) => (
                <li key={item} className="py-4 text-body-m text-[var(--fg)]">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Custom Pricing Band */}
      <section className="py-16 lg:py-24 bg-[var(--bg)]">
        <div className="vs-container flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-display-m text-[var(--fg)]">
              {t.infrastructureManaged.pricing.title}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {t.infrastructureManaged.pricing.description}
            </p>
          </div>
          <div className="shrink-0">
            <LocaleLink to="/company/contact/">
              <Button variant="primary" size="lg">{t.infrastructureManaged.pricing.cta}</Button>
            </LocaleLink>
          </div>
        </div>
      </section>
    </div>
  );
};
export default InfrastructureManaged;
