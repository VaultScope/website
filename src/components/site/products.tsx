import { useId, useState, type ReactNode } from 'react';
import { m } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../i18n';
import type { CatalogProduct } from '../../lib/catalog';
import { gameName } from '../../lib/gameServers';
import { WaitlistForm } from '../WaitlistForm';
import { fill, fitApp, fitGame, gb, money, orderLinks, type Fit, type Live, type Plans } from './catalog';
import { Btn, Faq, Notice, Options, Photo, Roll, Rows, Seg, Swap, To } from './index';
import { glide } from './smooth';
import type { PhotoName } from './photos';

/** Product sections that the landing page and the product pages share. */

const APPS = [
  ['nodejs', 'my-api'],
  ['forgejo', 'git'],
  ['uptime-kuma', 'status'],
  ['filebrowser', 'files'],
  ['pocketbase', 'backend'],
  ['ntfy', 'notify'],
] as const;
const GAMES = [
  ['minecraft', 'survival'],
  ['fivem', 'roleplay'],
  ['palworld', 'pals'],
  ['rust', 'wipeday'],
  ['satisfactory', 'factory'],
] as const;

export type Kind = 'apps' | 'games';

interface Choice {
  id: string;
  name: string;
  tag?: string;
  text: string;
  host: string;
  fit: Fit | null;
}

/** What the small print under a price says about tax. */
export function TaxNote({ tax }: { tax: Live['tax'] }) {
  const { buy } = useLanguage().t.home;
  return <p className="s-note">{tax.smallBusinessExempt || tax.taxRatePercent <= 0 ? buy.taxFree : fill(buy.taxIncluded, { rate: tax.taxRatePercent })}</p>;
}

interface StageProps {
  live: Live;
  kind: Kind;
  setKind: (kind: Kind) => void;
  /** Set where it opens a page: its heading is the page's then. */
  main?: boolean;
}

/** Pick an app or a game: the photo, the address and the price follow. */
export function Stage({ live, kind, setKind, main }: StageProps) {
  const { t, locale } = useLanguage();
  const { stage, buy } = t.home;
  const isDe = locale === 'de';
  const [picked, setPicked] = useState<Record<Kind, string>>({ apps: '', games: '' });

  // Names are there at once; what the catalogue doesn't offer goes away when it has answered.
  const waiting = live.loading || live.failed.includes(kind);
  const all: Choice[] =
    kind === 'apps'
      ? APPS.map(([id, host]) => {
          const app = live.apps.find((a) => a.slug === id);
          return { id, host, ...stage.app[id], fit: app ? fitApp(app, live.plans.apps) : null };
        })
      : GAMES.map(([id, host]) => {
          const fit = fitGame(id, live.games, live.plans.games);
          return { id, host, name: gameName(id).split(':')[0], text: stage.game[id], fit, tag: fit ? fill(buy.from, { price: money(fit.plan.grossMonthly, isDe) }) : undefined };
        });
  const choices = waiting ? all : all.filter((c) => c.fit);
  const at = Math.max(0, choices.findIndex((c) => c.id === picked[kind]));
  const it = choices[at];
  const H = main ? 'h1' : 'h2';

  return (
    <section id="ocd" className={main ? 's-top' : 's-sec'} aria-labelledby="ocd-title" aria-busy={live.loading || undefined}>
      {/* Links such as `/#games` or the older `/#catalog` lead here. */}
      <span id="catalog" /><span id="apps" /><span id="games" />
      <div className="vs-container s-stage">
        <div>
          <H id="ocd-title" className={main ? 's-h1' : 's-h2'}>{stage.title}</H>
          <p className="s-lead">{stage.text}</p>
          <div className="mt-5">
            <Seg label={stage.question} value={kind} onChange={setKind} items={[['apps', stage.apps], ['games', stage.games]]} />
          </div>
          <Swap id={`${kind}-${choices.length}`}>
            <Options
              label={kind === 'apps' ? stage.apps : stage.games}
              value={it?.id ?? ''}
              onChange={(id) => setPicked({ ...picked, [kind]: id })}
              items={choices.map((c) => ({ id: c.id, name: c.name, note: c.tag }))}
            />
          </Swap>
          <p className="mt-4 px-6">
            {main && kind === 'apps' ? <a className="s-link" href="#plans">{stage.allApps}</a> : <To className="s-link" href={kind === 'apps' ? '/deploy/' : '/infrastructure/gameservers/'}>{kind === 'apps' ? stage.allApps : stage.allGames}</To>}
          </p>
        </div>
        <Photo
          name={kind === 'apps' ? 'code' : 'fans'}
          alt={kind === 'apps' ? stage.appsAlt : stage.gamesAlt}
          corner="br"
          width={500}
          height={560}
          eager={main}
          shift={(at / Math.max(1, choices.length - 1) - 0.5) * -5}
          sizes="(min-width: 860px) 58vw, 96vw"
        >
          {!it ? (
            <p className="s-dim">{buy.empty}</p>
          ) : (
            <div aria-live="polite">
              <p className="s-addr"><Roll text={it.host} /><span>.vaultscope.dev</span></p>
              <h3 className="s-h3 mt-2">{it.fit ? fill(stage.price, { name: it.name, price: money(it.fit.plan.grossMonthly, isDe) }) : it.name}</h3>
              <p className="s-dim mt-1">
                {it.text} {it.fit && fill(buy.size, { cpu: it.fit.cpu, memory: gb(it.fit.ramMb), disk: `${it.fit.diskGb}\u00a0GB` })}
              </p>
              {live.loading && <p className="s-dim mt-1">{buy.loading}</p>}
              {live.failed.includes(kind) && (
                <div role="alert">
                  <p className="mt-1">{buy.failed}</p>
                  <div className="s-btns"><Btn soft onClick={live.retry}>{buy.retry}</Btn></div>
                </div>
              )}
              {it.fit && (
                <>
                  <div className="s-btns"><Btn href={it.fit.href}>{kind === 'apps' ? stage.deploy : stage.order}</Btn></div>
                  <div className="mt-3"><TaxNote tax={live.tax} /></div>
                </>
              )}
            </div>
          )}
        </Photo>
      </div>
    </section>
  );
}

const HOSTS = [
  ['git', 'git', 'Forgejo'],
  ['status', 'status', 'Uptime Kuma'],
  ['survival', 'play', 'Minecraft'],
] as const;

export function Domains() {
  const { domains } = useLanguage().t.home;
  const [mode, setMode] = useState<'free' | 'own'>('free');
  return (
    <section id="domains" className="s-sec" aria-labelledby="domains-title">
      <div className="vs-container s-domains">
        <Photo name="cables" alt={domains.alt} corner="tl" width={300} height={430} sizes="(min-width: 860px) 46vw, 96vw">
          <h2 id="domains-title" className="s-h2">{domains.title}</h2>
          <p className="s-lead !mt-1">{domains.text}</p>
        </Photo>
        <div>
          <Seg label={domains.question} value={mode} onChange={setMode} items={[['free', domains.free], ['own', domains.own]]} />
          <ul className="s-hosts">
            {HOSTS.map(([free, own, what]) => (
              <li key={what}>
                <b><Roll text={mode === 'free' ? free : own} /><span className="s-dim"><Roll text={mode === 'free' ? '.vaultscope.dev' : '.example.com'} /></span></b>
                <small>{what}</small>
              </li>
            ))}
          </ul>
          <Swap id={mode}>
            <dl className="s-facts">
              {domains.facts[mode].map(([term, text]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </Swap>
        </div>
      </div>
    </section>
  );
}

interface PlanListProps extends Plans {
  /** Widths of the columns before the price. */
  cols: string;
  /** What to say when nothing is published. */
  empty?: string;
  /** Stands in the list when no plan passes the filters. */
  none?: ReactNode;
  /** Another line below the list. */
  note?: ReactNode;
  /** Label of the order button. */
  action: string;
  href?: (plan: CatalogProduct) => string;
  /** Everything the catalogue says about a plan. Each row gets a button that opens it. */
  specs?: (plan: CatalogProduct) => ReactNode;
  /** The cells before the price. */
  children: (plan: CatalogProduct) => ReactNode;
}

/** Live plans, one per row, with price and order button. */
export function PlanList({ plans, loading, failed, tax, retry, cols, empty, none, note, action, href, specs, children }: PlanListProps) {
  const { t, locale } = useLanguage();
  const { dedicated, buy } = t.home;
  const id = useId();
  // Several can be open, to compare them.
  const [open, setOpen] = useState<string[]>([]);
  if (loading) return <Notice text={buy.loading} />;
  if (failed) return <Notice text={buy.failed} retry={{ label: buy.retry, onClick: retry }}><Btn small soft href="/company/contact/">{dedicated.ask}</Btn></Notice>;
  if (!plans.length && !none) return <Notice text={empty ?? buy.empty}><Btn small soft href="/company/contact/">{dedicated.ask}</Btn></Notice>;
  return (
    <>
      <Rows items={plans} cols={`${cols} ${specs ? 176 : 170}px ${specs ? 276 : plans.every((p) => p.inStock) ? 150 : 200}px`} rowKey={(p) => p.id} smooth={!!specs} none={none}>
        {(plan) => {
          const order = plan.inStock ? <Btn small href={href?.(plan) ?? orderLinks.product(plan.id)}>{action}</Btn> : <Btn small soft href="#waitlist">{dedicated.notify}</Btn>;
          const isOpen = open.includes(plan.id);
          return (
            <>
              {children(plan)}
              <b className="s-price">{money(plan.grossMonthly, locale === 'de')} <small>{plan.inStock ? buy.perMonth : buy.soldOut}</small></b>
              {!specs ? order : (
                <>
                  <div className="end s-acts">
                    <button
                      type="button"
                      className="vs-btn-secondary s-btn small"
                      aria-expanded={isOpen}
                      aria-controls={`${id}-${plan.id}`}
                      aria-label={fill(t.hardware.showOf, { name: plan.name.trim() })}
                      onClick={() => setOpen(isOpen ? open.filter((other) => other !== plan.id) : [...open, plan.id])}
                    >
                      {t.hardware.show}
                      <ChevronDown aria-hidden="true" />
                    </button>
                    {order}
                  </div>
                  <div id={`${id}-${plan.id}`} className="s-a s-specs" data-open={isOpen ? '' : undefined}><div>{specs(plan)}</div></div>
                </>
              )}
            </>
          );
        }}
      </Rows>
      <m.div className="mt-3 px-8" {...(specs && glide(plans.map((p) => p.id).join()))}><TaxNote tax={tax} />{note}</m.div>
    </>
  );
}

/** A photo with a name and a price in its corner, and what it is below. */
export function Tile({ id, photo, alt, name, text, note, href }: { id?: string; photo: PhotoName; alt: string; name: string; text: string; note: string; href: string }) {
  return (
    <To href={href} className="s-tile">
      <Photo name={photo} alt={alt} corner="br" className="small" sizes="(min-width: 860px) 30vw, 96vw">
        <span className="s-price">{note}</span>
      </Photo>
      <h3 id={id} className="s-h3 mt-3">{name}</h3>
      <p className="s-dim">{text}</p>
    </To>
  );
}

/** Questions beside the newsletter, at the end of a product page. */
export function Questions({ title, items, more }: { title: string; items: readonly (readonly [string, string])[]; more?: { label: string; href: string } }) {
  return (
    <section className="s-sec" aria-labelledby="faq-title">
      <div className="vs-container s-half">
        <div>
          <h2 id="faq-title" className="s-h2 mb-4">{title}</h2>
          <Faq items={items.map(([q, a]) => [q, a] as const)} />
          {more && <p className="mt-4 px-6"><To className="s-link" href={more.href}>{more.label}</To></p>}
        </div>
        <Newsletter />
      </div>
    </section>
  );
}

/** `wide`: a panel of its own, with the form beside the heading. */
export function Newsletter({ wide, title, text }: { wide?: boolean; title?: string; text?: string }) {
  const { waitlist } = useLanguage().t.home;
  return (
    <div id="waitlist" role="region" aria-labelledby="newsletter-title" className={wide ? 's-panel s-two' : undefined}>
      <div>
        <h2 id="newsletter-title" className="s-h2">{title ?? waitlist.headline}</h2>
        <p className={`s-dim mt-1 ${wide ? '' : 'mb-4'}`}>{text ?? waitlist.subtext}</p>
      </div>
      <WaitlistForm />
    </div>
  );
}
