import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DashboardShowcase } from '../components/DashboardShowcase';
import { SeoHead } from '../components/SeoHead';
import { Band, Btn, Facts, Notice, Rows, Section } from '../components/site';
import { fill, fitApp, gb, money, orderLinks, plansOf, useLive, type OcdApp } from '../components/site/catalog';
import { Domains, PlanList, Questions, Stage, type Kind } from '../components/site/products';
import { OCD_SHOWCASE } from '../data/dashboardShowcases';
import { useLanguage } from '../i18n';
import { sanitizeSafeUrl } from '../lib/auth';
import { getAppTierCompatibility, parseOcdPlanSpecs, type OcdTierKey } from '../lib/ocdTiers';
import { buildBreadcrumbList, localizedSiteUrl } from '../lib/seoSchema';

const TIERS: OcdTierKey[] = ['starter', 'standard', 'pro'];
const SUGGEST = 'mailto:opensource@vaultscope.de?subject=Add%20App%20to%20VaultScope%20OCD';

export function Odp() {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const { oneClick, home } = t;
  const live = useLive();
  const plans = live.plans.apps;
  const [kind, setKind] = useState<Kind>('apps');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [tier, setTier] = useState<OcdTierKey | ''>('');

  const categories = useMemo(() => [...new Set(live.apps.map((app) => app.category ?? ''))].filter(Boolean).sort(), [live.apps]);
  const describe = (app: OcdApp) => (isDe && app.description_de) || app.description || '';
  const wanted = search.trim().toLowerCase();
  const apps = live.apps
    .filter(
      (app) =>
        (!category || app.category === category) &&
        (!tier || getAppTierCompatibility(app).verifiedMinTier === tier) &&
        (!wanted || [app.name, app.category, app.image_repo, app.spdx_license, describe(app)].join(' ').toLowerCase().includes(wanted)),
    )
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || a.name.localeCompare(b.name));

  /** The line below an app's name: what it is, and what you get. */
  const about = (app: OcdApp) => {
    const version = app.latest_version;
    return [app.category, version && (/^(latest|stable)$/i.test(version) ? oneClick.newest : fill(oneClick.version, { version })), app.spdx_license].filter(Boolean).join(', ');
  };

  const jsonLd = useMemo(() => {
    const url = localizedSiteUrl('/deploy', isDe);
    const prices = plans.map((plan) => plan.grossMonthly);
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'VaultScope One-Click Deploy (OCD)',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Linux, OCI Containers',
        url,
        description: oneClick.metaDescription,
        provider: { '@type': 'Organization', name: 'VaultScope', url: 'https://vaultscope.de' },
        ...(prices.length && {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'EUR',
            lowPrice: Math.min(...prices).toFixed(2),
            highPrice: Math.max(...prices).toFixed(2),
            offerCount: prices.length,
            offers: plans.map((plan) => ({
              '@type': 'Offer',
              name: plan.name,
              price: plan.grossMonthly.toFixed(2),
              priceCurrency: 'EUR',
              availability: `https://schema.org/${plan.inStock ? 'InStock' : 'OutOfStock'}`,
              url,
              priceSpecification: {
                '@type': 'UnitPriceSpecification',
                price: plan.grossMonthly.toFixed(2),
                priceCurrency: 'EUR',
                unitCode: 'MON',
                valueAddedTaxIncluded: !live.tax.smallBusinessExempt,
              },
            })),
          },
        }),
      },
      buildBreadcrumbList(
        [
          { name: 'VaultScope', path: '/' },
          { name: home.stage.title, path: '/deploy' },
        ],
        isDe,
      ),
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: oneClick.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
      },
    ];
  }, [plans, live.tax, isDe, oneClick, home]);

  return (
    <>
      <SeoHead title={oneClick.title} description={oneClick.metaDescription} path="/deploy" jsonLd={jsonLd} />

      <Stage live={live} kind={kind} setKind={setKind} main />

      <Section id="plans" title={oneClick.plans} text={oneClick.plansText} aside={<Btn soft small href="/infrastructure/gameservers/#plans">{oneClick.gamePlans}</Btn>}>
        <div id="ocd-tiers">
          <PlanList {...plansOf(live, 'apps')} cols="1.3fr 1fr 1.7fr" empty={oneClick.empty} action={oneClick.deploy}>
            {(plan) => {
              const specs = parseOcdPlanSpecs(plan.raw);
              return (
                <>
                  <h3>{plan.name.trim()}</h3>
                  <span>
                    {specs.cpuCores} vCPU, {gb(specs.ramMb)} RAM, {fill(oneClick.storage, { disk: specs.diskGb })}
                  </span>
                  <span className="full">{specs.tierKey ? oneClick.tiers[specs.tierKey] : plan.description}</span>
                </>
              );
            }}
          </PlanList>
        </div>
      </Section>

      <Section id="app-store" title={oneClick.apps} text={oneClick.appsText}>
        <div className="s-filters">
          <div className="relative">
            <Search className="w-[18px] h-[18px] text-[var(--fg-muted)] absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={oneClick.search} aria-label={oneClick.search} className="vs-input w-full !pl-12" />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={oneClick.category} className="vs-input">
            <option value="">{oneClick.allCategories}</option>
            {categories.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <select value={tier} onChange={(e) => setTier(e.target.value as OcdTierKey | '')} aria-label={oneClick.tier} className="vs-input">
            <option value="">{oneClick.allTiers}</option>
            {TIERS.map((key) => (
              <option key={key} value={key}>{fill(oneClick.fromTier, { tier: key === 'pro' ? 'Pro Stack' : key[0].toUpperCase() + key.slice(1) })}</option>
            ))}
          </select>
        </div>

        {live.loading ? (
          <Notice text={oneClick.loading} />
        ) : !live.apps.length && live.failed.includes('apps') ? (
          <Notice text={oneClick.failed} retry={{ label: home.buy.retry, onClick: live.retry }} />
        ) : !apps.length ? (
          <Notice text={oneClick.none}>
            <Btn small soft onClick={() => { setSearch(''); setCategory(''); setTier(''); }}>{oneClick.reset}</Btn>
          </Notice>
        ) : (
          <Rows items={apps} cols="1.25fr 2fr 130px 150px" rowKey={(app) => app.slug}>
            {(app) => {
              const fit = fitApp(app, plans);
              const source = sanitizeSafeUrl(app.source_code_url, false);
              return (
                <>
                  <h3>
                    {app.name}
                    <small>{about(app)}</small>
                  </h3>
                  <span className="full">
                    {describe(app)}{' '}
                    {source && <a className="s-link" href={source} target="_blank" rel="noopener noreferrer">{oneClick.source}</a>}
                  </span>
                  <b className="s-price">{fit && fill(home.buy.from, { price: money(fit.plan.grossMonthly, isDe) })}</b>
                  <Btn small soft href={fit?.href ?? orderLinks.anyApp(app.slug)}>{oneClick.deploy}</Btn>
                </>
              );
            }}
          </Rows>
        )}
        <p className="s-note mt-4 px-8 max-w-[90ch]">{oneClick.license}</p>
      </Section>

      <Domains />
      <Section title={oneClick.included}>
        <Facts items={oneClick.facts} />
      </Section>
      <DashboardShowcase showcase={OCD_SHOWCASE} />
      <Section>
        <Band title={oneClick.suggest} text={oneClick.suggestText}>
          <Btn soft href={SUGGEST}>opensource@vaultscope.de</Btn>
        </Band>
      </Section>
      <Questions title={home.faq.title} items={oneClick.faq.map(([q, a]) => [q, a] as const)} />
    </>
  );
}
export default Odp;
