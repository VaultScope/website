import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { VERIFIED_OPEN_SOURCE_PARTNERS } from '../components/PartnerEcosystemSection';
import { SeoHead } from '../components/SeoHead';
import { Band, Btn, Faq, Photo, Seg, Section, Settle, Swap, To, Px } from '../components/site';
import { fill, lowestPrice, money, plansOf, serverBuilds, useLive, type Live } from '../components/site/catalog';
import { Code } from '../components/site/Code';
import { ServerRows } from '../components/site/HardwarePlans';
import { Domains, Newsletter, Stage, Tile, type Kind } from '../components/site/products';
import { useLanguage } from '../i18n';
import { DOCS_URL, KB_URL } from '../lib/docsSite';

/** Captures of the real customer dashboard with a demo account: `dash-overview-<theme>-<size>.webp`. */
const SHOTS = import.meta.glob<string>('../assets/landing/dash-*.webp', { eager: true, query: '?url', import: 'default' });
const shot = (theme: string, size: string) => SHOTS[`../assets/landing/dash-overview-${theme}-${size}.webp`];

/** "from €2.49", or nothing while there is no price to show. */
function useFrom() {
  const { t, locale } = useLanguage();
  return (plans: Live['plans'][keyof Live['plans']]) => {
    const lowest = lowestPrice(plans);
    return lowest === null ? '' : fill(t.home.buy.from, { price: money(lowest, locale === 'de') });
  };
}

function Hero({ live }: { live: Live }) {
  const { hero } = useLanguage().t.home;
  const from = useFrom();
  return (
    <section className="s-top">
      <div className="vs-container">
        <Photo name="aisle" alt={hero.alt} corner="tr" width={640} height={560} position="30% 50%" eager>
          <h1 className="s-h1 s-rise">
            {hero.title[0]}
            <br />
            {hero.title[1]}
          </h1>
          <p className="s-lead s-rise" style={{ '--i': 1 } as React.CSSProperties}>{hero.text}</p>
          <div className="s-opts s-rise" style={{ '--i': 2, marginTop: 24 } as React.CSSProperties}>
            <a href="#ocd" className="s-opt big">
              <Px>{hero.ocd}</Px>{' '}
              <small><Px>{from([...live.plans.apps, ...live.plans.games])}</Px></small>
            </a>
            <a href="#dedicated" className="s-opt big">
              <Px>{hero.dedicated}</Px>{' '}
              <small><Px>{from(serverBuilds(live.plans.dedicated).map((s) => s.plan))}</Px></small>
            </a>
          </div>
        </Photo>
      </div>
    </section>
  );
}

function Dedicated({ live }: { live: Live }) {
  const { dedicated } = useLanguage().t.home;
  return (
    <section id="dedicated" className="s-sec" aria-labelledby="dedicated-title">
      <div className="vs-container">
        <Photo name="rack" alt={dedicated.alt} corner="bl" height={400}>
          <h2 id="dedicated-title" className="s-h2">{dedicated.title}</h2>
          <p className="s-lead">{dedicated.text}</p>
          <div className="s-btns">
            <Btn href="/infrastructure/dedicated/">{dedicated.all}</Btn>
            <Btn soft href="/company/contact/">{dedicated.ask}</Btn>
          </div>
        </Photo>
        <div className="mt-6">
          <ServerRows {...plansOf(live, 'dedicated')} limit={4} />
        </div>
      </div>
    </section>
  );
}

function More({ live }: { live: Live }) {
  const { more } = useLanguage().t.home;
  const from = useFrom();
  return (
    <Section title={more.title}>
      <div className="s-tiles">
        <Tile id="storage" photo="storage" {...more.storage} note={from(live.plans.storage) || '\u00a0'} href="/infrastructure/storage/" />
        <Tile id="vps" photo="inside" {...more.vps} note={more.vps.price} href="/infrastructure/cloud/" />
        <Tile id="managed" photo="drives" {...more.managed} note={more.managed.price} href="/infrastructure/managed/" />
      </div>
    </Section>
  );
}

const WAYS = ['dashboard', 'api', 'ai'] as const;
type Way = (typeof WAYS)[number];

function Developers() {
  const { developers } = useLanguage().t.home;
  const [way, setWay] = useState<Way>('dashboard');
  const link = {
    dashboard: { label: developers.dashboardLink, href: '/apps/' },
    api: { label: developers.apiLink, href: `${DOCS_URL}/api/quickstart` },
    ai: { label: developers.aiLink, href: `${DOCS_URL}/mcp/setup` },
  }[way];
  const panels = {
    dashboard: (['dark', 'light'] as const).map((theme) => (
      <picture key={theme} data-theme-only={theme}>
        <source media="(max-width: 639px)" srcSet={shot(theme, 'phone')} width={780} height={1120} />
        <img
          src={shot(theme, '1080')}
          srcSet={`${shot(theme, '1080')} 1080w, ${shot(theme, '1800')} 1800w`}
          sizes="(min-width: 860px) 620px, 94vw"
          width={1080}
          height={580}
          alt={developers.dashboardAlt}
          loading="lazy"
          decoding="async"
        />
      </picture>
    )),
    api: (
      <Code>{`API="https://api.vaultscope.de/api/storefront"

# ${developers.list}
curl "$API/services" \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY"

# ${developers.restart}
curl -X POST "$API/services/$SERVICE_ID/restart" \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY"

# ${developers.invoices}
curl "$API/invoices" \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY"`}</Code>
    ),
    ai: (
      <Code>{`# Claude Code
claude mcp add --scope user --transport http vaultscope \\
  https://mcp.vaultscope.dev/mcp \\
  --header "Authorization: Bearer $VAULTSCOPE_API_KEY"

# Codex
codex mcp add vaultscope \\
  --url https://mcp.vaultscope.dev/mcp \\
  --bearer-token-env-var VAULTSCOPE_API_KEY

# ${developers.ask}
# ${developers.question}`}</Code>
    ),
  };
  return (
    <div role="region" aria-labelledby="developers-title">
      <h2 id="developers-title" className="s-h2">{developers.title}</h2>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 mt-4 mb-4">
        <Seg label={developers.tabs} value={way} onChange={setWay} panel="ways" items={WAYS.map((id) => [id, developers[id]] as const)} />
        <To className="s-link" href={link.href}>{link.label}</To>
      </div>
      <div role="tabpanel" id="ways" aria-labelledby={`ways-tab-${way}`}>
        <Swap id={way}>{way === 'dashboard' ? <Settle className="s-shot">{panels.dashboard}</Settle> : panels[way]}</Swap>
      </div>
    </div>
  );
}

function Partners() {
  const { partners } = useLanguage().t.home;
  return (
    <section className="s-sec" aria-labelledby="partners-title">
      <div className="vs-container flex flex-wrap items-center gap-x-12 gap-y-4">
        <h2 id="partners-title" className="s-h3">{partners.title}</h2>
        <ul className="flex flex-wrap items-center gap-x-12 gap-y-4">
          {VERIFIED_OPEN_SOURCE_PARTNERS.map((partner) => (
            <li key={partner.id}>
              <a href={partner.url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-3 font-semibold">
                <img src={partner.logoSrc} alt={partner.logoAlt} className={partner.logoClassName} loading="lazy" />
                {partner.showWordmarkNextToLogo && <span aria-hidden="true">{partner.name}</span>}
              </a>
            </li>
          ))}
        </ul>
        <To className="s-link md:ml-auto" href="/company/partners/">{partners.all}</To>
      </div>
    </section>
  );
}

export const Home = () => {
  const { seo, faq, companies } = useLanguage().t.home;
  const live = useLive();
  const { hash, key } = useLocation();
  const [kind, setKind] = useState<Kind>('apps');

  // `/#games` opens the game servers; useSmoothScroll brings them into view.
  useEffect(() => {
    if (hash === '#games' || hash === '#apps') setKind(hash.slice(1) as Kind);
  }, [hash, key]);

  return (
    <>
      <SeoHead
        title={seo.title}
        description={seo.description}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'VaultScope',
            url: 'https://vaultscope.de',
            logo: 'https://vaultscope.de/logos/vaultscope-lockup-dark.png',
            email: 'administration@vaultscope.de',
            slogan: "Beyond Today. Built For What's Next.",
            address: { '@type': 'PostalAddress', addressCountry: 'DE' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faq.items.map(([question, answer]) => ({
              '@type': 'Question',
              name: question,
              acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
          },
        ]}
      />
      <Hero live={live} />
      <Stage live={live} kind={kind} setKind={setKind} />
      <Domains />
      <Dedicated live={live} />
      <More live={live} />
      <Section>
        <Band title={companies.title} text={companies.text}>
          <Btn href="/company/contact/">{companies.contact}</Btn>
          <Btn soft href="/legal/dpa">{companies.dpa}</Btn>
        </Band>
      </Section>
      <Section>
        <div className="s-half">
          <Developers />
          <div role="region" aria-labelledby="faq-title">
            <h2 id="faq-title" className="s-h2 mb-4">{faq.title}</h2>
            <Faq items={faq.items.map(([q, a]) => [q, a] as const)} />
            <p className="mt-4 px-6"><To className="s-link" href={KB_URL}>{faq.more}</To></p>
          </div>
        </div>
      </Section>
      <Section>
        <Newsletter wide />
      </Section>
      <Partners />
    </>
  );
};
