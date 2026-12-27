import { useState } from 'react';
import { useLanguage } from '../../i18n';
import { LocaleLink } from '../../i18n/LocaleLink';
import { DOCS_URL, KB_URL } from '../../lib/docsSite';
import { VERIFIED_OPEN_SOURCE_PARTNERS } from '../PartnerEcosystemSection';
import { WaitlistForm } from '../WaitlistForm';
import { Code, Photo, Tabs } from './parts';

/** Captures of the real customer dashboard with a demo account: `dash-overview-<theme>-<size>.webp`. */
const SHOTS = import.meta.glob<string>('../../assets/landing/dash-*.webp', { eager: true, query: '?url', import: 'default' });
const shot = (theme: string, size: string) => SHOTS[`../../assets/landing/dash-overview-${theme}-${size}.webp`];

const WAYS = ['dashboard', 'api', 'ai'] as const;
type Way = (typeof WAYS)[number];

function Developers() {
  const { developers } = useLanguage().t.home;
  const [way, setWay] = useState<Way>('dashboard');
  const links = {
    dashboard: <LocaleLink to="/apps/">{developers.dashboardLink}</LocaleLink>,
    api: <a href={`${DOCS_URL}/api/quickstart`}>{developers.apiLink}</a>,
    ai: <a href={`${DOCS_URL}/mcp/setup`}>{developers.aiLink}</a>,
  };
  const panels = {
    dashboard: (['dark', 'light'] as const).map((theme) => (
      <picture key={theme} data-theme-only={theme}>
        <source media="(max-width: 639px)" srcSet={shot(theme, 'phone')} width={780} height={1120} />
        <img
          src={shot(theme, '1080')}
          srcSet={`${shot(theme, '1080')} 1080w, ${shot(theme, '1800')} 1800w`}
          sizes="(min-width: 1024px) 58rem, 94vw"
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
    <section className="lp-dev" aria-labelledby="developers-title">
      <h2 id="developers-title">{developers.title}</h2>
      <p>{developers.text}</p>
      <div className="lp-ways">
        <Tabs base="ways" label={developers.tabs} value={way} onChange={(id) => setWay(id as Way)} tabs={WAYS.map((id) => ({ id, label: developers[id] }))} />
        {links[way]}
      </div>
      <div className="lp-window">
        {WAYS.map((id) => (
          <div key={id} role="tabpanel" id={`ways-${id}`} aria-labelledby={`ways-tab-${id}`} aria-hidden={id !== way} data-on={id === way ? '' : undefined}>
            {panels[id]}
          </div>
        ))}
      </div>
    </section>
  );
}

function Companies() {
  const { companies } = useLanguage().t.home;
  return (
    <section className="lp-companies" aria-labelledby="companies-title">
      <Photo />
      <h2 id="companies-title">{companies.title}</h2>
      <p>{companies.text}</p>
      <dl>
        {companies.items.map(([term, text]) => (
          <div key={term} className="lp-topic">
            <dt>{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <div className="lp-actions">
        <LocaleLink to="/company/contact/" className="lp-btn">
          {companies.contact}
        </LocaleLink>
        <LocaleLink to="/legal/dpa">{companies.dpa}</LocaleLink>
      </div>
    </section>
  );
}

function Questions() {
  const { faq } = useLanguage().t.home;
  return (
    <section className="lp-faq" aria-labelledby="faq-title">
      <h2 id="faq-title">{faq.title}</h2>
      {faq.topics.map((topic) => (
        <div key={topic.name} className="lp-topic">
          <h3>{topic.name}</h3>
          <div>
            {topic.items.map(([question, answer]) => (
              <details key={question} name="faq">
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      ))}
      <a href={KB_URL} className="vs-link">
        {faq.more}
      </a>
    </section>
  );
}

function Newsletter() {
  const { waitlist } = useLanguage().t.home;
  return (
    <section id="waitlist" className="lp-news" aria-labelledby="newsletter-title">
      <h2 id="newsletter-title">{waitlist.headline}</h2>
      <p>{waitlist.subtext}</p>
      <WaitlistForm />
    </section>
  );
}

function Partners() {
  const { partners } = useLanguage().t.home;
  return (
    <section className="lp-partners" aria-labelledby="partners-title">
      <h2 id="partners-title">{partners.title}</h2>
      <LocaleLink to="/company/partners/" className="vs-link">
        {partners.all}
      </LocaleLink>
      <ul>
        {VERIFIED_OPEN_SOURCE_PARTNERS.map((partner) => (
          <li key={partner.id}>
            <a href={partner.url} target="_blank" rel="noopener noreferrer" className="group">
              <img src={partner.logoSrc} alt={partner.logoAlt} className={partner.logoClassName} loading="lazy" />
              {partner.showWordmarkNextToLogo && <span aria-hidden="true">{partner.name}</span>}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * After the products: the two groups of visitors side by side, each with what they look for, then
 * questions by topic next to the newsletter and the partners.
 */
export function Rest() {
  return (
    <>
      <div className="lp-pair">
        <Developers />
        <Companies />
      </div>
      <div className="lp-pair lp-pair--more">
        <Questions />
        <div>
          <Newsletter />
          <Partners />
        </div>
      </div>
    </>
  );
}
