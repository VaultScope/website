import { lazy, Suspense, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Choice, Kind, None, Page, Panel, Wait } from '../../components/dash';
import { Order, specLine, type Runnable } from '../../components/dash/Order';
import { plansFor, StartChoices, type Product } from '../../components/dash/Start';
import { TakeOver } from '../../components/dash/Transfer';
import { LoadError } from '../../components/LoadError';
import { Btn, Search, To } from '../../components/site';
import { useLanguage } from '../../i18n';
import { language, t } from '../../i18n/pair';
import { euro, num } from '../../lib/format';
import { checkGameOnPlan, GAMES, gameFromSlug, groupGameTypes, type GameType } from '../../lib/gameServers';
import { useData } from '../../lib/live';
import { checkAppOnPlan } from '../../lib/ocdTiers';
import { KINDS, orderAddress, orderType, type OrderType } from '../../lib/order';
import { placeOf } from '../../lib/server';

const Servers = lazy(() => import('../../components/dash/Servers'));

interface App extends Runnable {
  category: string;
  description?: string;
  description_de?: string | null;
  deployable?: boolean;
  min_ram_mb?: number;
  min_cpu_cores?: string | number;
}

const list = <T,>(answer: unknown): T[] => (Array.isArray(answer) ? answer : []);
const newService = () => t('New service', 'Neuer Dienst');
const start = (): [string, string] => ['/dashboard/new', newService()];

/** For whoever got a code from the owner of a service. */
function TakeOverLine() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className="s-note mt-5">
        {t('Is somebody handing a service over to you?', 'Übergibt Ihnen jemand einen Dienst?')}{' '}
        <button type="button" className="s-link" onClick={() => setOpen(true)}>{t('Enter the code', 'Code eingeben')}</button>
      </p>
      {open && <TakeOver onClose={() => setOpen(false)} />}
    </>
  );
}

/**
 * Ordering a service. Every step has its own address: what kind, which app, game or server, and
 * then everything about it on one page. The public pages link right into it.
 */
export function NewService() {
  const [query] = useSearchParams();
  const { data: catalog, error, reload } = useData<Product[]>('/storefront/catalog');
  const app = query.get('app')?.trim();
  const game = query.get('game')?.trim();
  const wanted = query.get('product') ?? query.get('plan');
  const category = query.get('category')?.trim();

  if (!category && !app && !game && !wanted) {
    return (
      <Page title={newService()} heading={<h1 className="s-h1">{t('What do you want to run?', 'Was möchten Sie betreiben?')}</h1>}>
        <StartChoices />
        <TakeOverLine />
      </Page>
    );
  }
  if (error && !catalog) {
    return (
      <Page title={newService()}>
        <LoadError what={t('the plans', 'die Tarife')} onRetry={reload} />
      </Page>
    );
  }
  if (!catalog) return <Page title={newService()} text=" "><Wait rows={4} /></Page>;

  const product = list<Product>(catalog).find((p) => p.id === wanted);
  const type: OrderType = category ? orderType(category) : app ? 'odp' : game ? 'game' : product ? orderType(product.category, product.provider) : 'vps';
  const plans = plansFor(list(catalog), KINDS.find((k) => k.id === type)!.filter);

  if (!plans.length || (wanted && !plans.some((p) => p.id === wanted) && (type === 'vps' || type === 'ds'))) return <Gone type={type} some={plans.length > 0} />;
  if (type === 'odp') return app ? <AppOrder key={app} slug={app} plans={plans} first={wanted} /> : <Apps product={wanted} />;
  if (type === 'game') return game ? <GameOrder key={gameFromSlug(game) ?? game} slug={game} plans={plans} first={wanted} /> : <Games plans={plans} product={wanted} />;
  if (type === 'storage') {
    const { one, text } = KINDS.find((k) => k.id === 'storage')!;
    return <Order type="storage" title={one} icon={<Kind kind="storage" big />} text={text} back={start()} plans={plans} first={wanted} />;
  }
  if (!product) {
    return (
      <Page title={KINDS.find((k) => k.id === type)!.name} back={start()}>
        <Suspense fallback={<Wait rows={5} height={92} />}>
          <Servers kind={type === 'ds' ? 'dedicated' : 'vps'} />
        </Suspense>
      </Page>
    );
  }
  const specs = product.specs ?? {};
  return (
    <Order
      key={product.id}
      type={type}
      title={type === 'ds' && typeof specs.cpu === 'string' ? specs.cpu : product.name.trim()}
      icon={<Kind kind={type === 'ds' ? 'dedicated' : 'vps'} big />}
      text={(asks) => [specLine(product, undefined, type === 'ds'), !asks('location') && placeOf(undefined, typeof specs.location === 'string' ? specs.location : null)].filter(Boolean).join(', ') + (type === 'ds' ? `. ${specs.preorder ? t('Pre-order: it will be set up once the hardware arrives', 'Vorbestellung: Er wird eingerichtet, sobald die Hardware da ist') : t('Ready within 7 business days', 'Bereit innerhalb von 7 Werktagen')}.` : '.')}
      back={[orderAddress({ category: type }), type === 'ds' ? t('All dedicated servers', 'Alle dedizierten Server') : t('All plans', 'Alle Tarife')]}
      plans={[product]}
    />
  );
}

/** There is nothing to order, or not this plan anymore. */
function Gone({ type, some }: { type: OrderType; some: boolean }) {
  const { name } = KINDS.find((k) => k.id === type)!;
  return (
    <Page title={newService()} back={start()}>
      <None title={some ? t('This plan is sold out', 'Dieser Tarif ist ausverkauft') : t(`${name} can’t be ordered right now`, `${name} ${type === 'odp' || type === 'game' || type === 'ds' ? 'sind' : 'ist'} zurzeit nicht bestellbar`)} act={some && <Btn href={orderAddress({ category: type })}>{t('See other options', 'Andere Optionen ansehen')}</Btn>}>
        {some ? t('It can no longer be ordered, but other options are available.', 'Er kann nicht mehr bestellt werden, aber es gibt andere Optionen.') : t('This is what you can run instead:', 'Das können Sie stattdessen betreiben:')}
      </None>
      {!some && <div className="mt-2.5"><StartChoices /></div>}
    </Page>
  );
}

/* ── Apps ──────────────────────────────────────────────────────────────────── */

/** Categories in the order most people look for them. Others follow. */
const CATEGORIES: [en: string, de: string][] = [
  ['Productivity & Content', 'Produktivität & Inhalte'],
  ['Developer runtimes', 'Laufzeitumgebungen'],
  ['Databases & Search', 'Datenbanken & Suche'],
  ['Developer tools', 'Entwicklerwerkzeuge'],
  ['Web & Networking', 'Web & Netzwerk'],
  ['Files & Media', 'Dateien & Medien'],
  ['Monitoring & Analytics', 'Monitoring & Analyse'],
];

/** What an app is good for, in a few words. An app that isn't here shows its description from CAMOS. */
const SHORT: Record<string, [en: string, de: string]> = {
  wordpress: ['Websites and blogs with a visual editor.', 'Websites und Blogs mit visuellem Editor.'],
  nodejs: ['JavaScript and TypeScript apps, with npm.', 'Apps in JavaScript und TypeScript, mit npm.'],
  bun: ['JavaScript and TypeScript, with its own package manager.', 'JavaScript und TypeScript, mit eigenem Paketmanager.'],
  deno: ['JavaScript and TypeScript, secure by default.', 'JavaScript und TypeScript, von Haus aus abgesichert.'],
  python: ['Python apps, with your requirements.txt.', 'Apps in Python, mit Ihrer requirements.txt.'],
  go: ['Programs and web services written in Go.', 'Programme und Webdienste in Go.'],
  rust: ['Programs written in Rust, built with Cargo.', 'Programme in Rust, gebaut mit Cargo.'],
  java: ['JAR files, such as Spring Boot services.', 'JAR-Dateien, zum Beispiel Dienste mit Spring Boot.'],
  dart: ['Servers and workers written in Dart.', 'Server und Hintergrunddienste in Dart.'],
  elixir: ['Elixir services and Phoenix apps.', 'Dienste in Elixir und Phoenix-Apps.'],
  luvit: ['Lua scripts on LuaJIT.', 'Lua-Skripte auf LuaJIT.'],
  mariadb: ['Relational database, works with MySQL clients.', 'Relationale Datenbank, kompatibel mit MySQL-Clients.'],
  postgres: ['Relational database.', 'Relationale Datenbank.'],
  redis: ['Cache and key-value store.', 'Cache und Key-Value-Speicher.'],
  forgejo: ['Git repositories, pull requests and CI.', 'Git-Repositorys, Pull Requests und CI.'],
  gitea: ['Git repositories, issues and CI.', 'Git-Repositorys, Issues und CI.'],
  pocketbase: ['Backend with database, logins and admin page.', 'Backend mit Datenbank, Anmeldung und Verwaltungsseite.'],
  caddy: ['Web server and reverse proxy.', 'Webserver und Reverse Proxy.'],
  filebrowser: ['Upload, view and share files in the browser.', 'Dateien im Browser hochladen, ansehen und teilen.'],
  'uptime-kuma': ['Checks if your sites are up, with a status page.', 'Prüft, ob Ihre Seiten erreichbar sind, mit Statusseite.'],
  ntfy: ['Push notifications to your phone or desktop.', 'Push-Nachrichten auf Handy oder Desktop.'],
};
const rank = (category: string) => CATEGORIES.findIndex(([en]) => en === category) + 1 || 99;
const categoryName = (category: string) => {
  const known = CATEGORIES.find(([en]) => en === category);
  return known ? t(...known) : category;
};
/** An app's own words, in German where CAMOS has them. */
const about = (app: { description?: string; description_de?: string | null }) => t(app.description, app.description_de || app.description);

function Apps({ product }: { product: string | null }) {
  const { data, error, reload } = useData<App[]>('/storefront/ocd/apps');
  const [words, setWords] = useState('');
  const wanted = words.trim().toLowerCase();
  const all = list<App>(data).filter((a) => a.deployable !== false);
  const shown = all.filter((a) => !wanted || [a.name, a.category, categoryName(a.category), about(a), ...(SHORT[a.slug] ?? []), a.slug].join(' ').toLowerCase().includes(wanted));
  const categories = [...new Set(shown.map((a) => a.category))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return (
    <Page title={t('Which app?', 'Welche App?')} back={start()} side={all.length > 0 && <Search label={t('Search apps', 'Apps suchen')} value={words} onChange={setWords} clear={t('Clear search', 'Suche zurücksetzen')} />}>
      {error && !data ? (
        <LoadError what={t('the apps', 'die Apps')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={5} height={74} />
      ) : !shown.length ? (
        <None title={t('Nothing found', 'Nichts gefunden')} act={<Btn soft onClick={() => setWords('')}>{t('Clear search', 'Suche zurücksetzen')}</Btn>}>
          {t(`No app matches “${words.trim()}”. With a runtime such as Node.js or Python, or your own container, you can run your own code.`, `Keine App passt zu „${words.trim()}“. Mit einer Laufzeitumgebung wie Node.js oder Python oder mit Ihrem eigenen Container läuft auch Ihr eigener Code.`)}
        </None>
      ) : (
        categories.map((category) => (
          <section key={category} aria-label={categoryName(category)}>
            <div className="d-group"><h2>{categoryName(category)}</h2></div>
            <Tiles col={300}>
              {shown.filter((a) => a.category === category).map((a) => (
                <Tile key={a.slug} href={orderAddress({ category: 'odp', app: a.slug, product: product ?? undefined })} icon={<Kind kind="ocd" slug={a.slug} category={a.category} />} title={a.name} text={SHORT[a.slug] ? t(...SHORT[a.slug]) : about(a)} />
              ))}
            </Tiles>
          </section>
        ))
      )}
    </Page>
  );
}

const gb = (mb?: number) => `${num((mb ?? 0) / 1024, 1)} GB`;

function AppOrder({ slug, plans, first }: { slug: string; plans: Product[]; first: string | null }) {
  const { data, error, reload } = useData<App[]>('/storefront/ocd/apps');
  const back: [string, string] = [orderAddress({ category: 'odp' }), t('All apps', 'Alle Apps')];
  const app = list<App>(data).find((a) => a.slug === slug);
  if (!app) return <Loading what={t('this app', 'diese App')} back={back} done={!!data} error={!!error && !data} reload={reload} />;
  const fitting = plans.filter((p) => checkAppOnPlan(app, p, language() === 'de').compatible);
  const small = plans.filter((p) => !fitting.includes(p));
  return (
    <Order
      type="odp"
      title={app.name}
      text={about(app)}
      icon={<Kind kind="ocd" slug={app.slug} category={app.category} big />}
      back={back}
      // Without a size that is known to fit, the API has the last word.
      plans={fitting.length ? fitting : plans}
      first={first}
      about={small.length > 0 && fitting.length > 0 && t(`${app.name} needs at least ${gb(app.min_ram_mb)} RAM and ${app.min_disk_gb ?? 5} GB of storage, so smaller sizes are not available.`, `${app.name} braucht mindestens ${gb(app.min_ram_mb)} RAM und ${app.min_disk_gb ?? 5} GB Speicher. Kleinere Größen stehen deshalb nicht zur Auswahl.`)}
      app={app}
    />
  );
}

/* ── Games ─────────────────────────────────────────────────────────────────── */

/** The cheapest size that a game runs on, counted by its lightest server type. */
const lightest = (types: GameType[], plans: Product[]) => plans.find((p) => types.some((type) => checkGameOnPlan(type, p).ok));

function Games({ plans, product }: { plans: Product[]; product: string | null }) {
  const { data, error, reload } = useData<GameType[]>('/storefront/ocd/games');
  const games = groupGameTypes(list<GameType>(data).filter((type) => type.deployable));
  return (
    <Page title={t('Which game?', 'Welches Spiel?')} back={start()}>
      {error && !data ? (
        <LoadError what={t('the games', 'die Spiele')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={3} height={96} />
      ) : (
        <Tiles col={340} big>
          {games.map((g) => {
            const plan = lightest(g.types, plans);
            const type = usual(g.types);
            return (
              <Tile
                key={g.id}
                href={orderAddress({ category: 'game', game: type.slug, product: product ?? undefined })}
                icon={<Kind kind="game" slug={g.id} big />}
                title={g.name}
                side={plan && `${t('from', 'ab')} ${euro(plan.price)}`}
                text={GAMES.find((known) => known.id === g.id)?.blurb[language()] ?? type.description}
              />
            );
          })}
        </Tiles>
      )}
    </Page>
  );
}

/** What most people want of a game: Paper for Minecraft. */
const usual = (types: GameType[]) => types.find((type) => type.game?.variant === 'paper') ?? types[0];
const TYPE_ORDER = ['paper', 'vanilla', 'purpur', 'fabric', 'forge', 'neoforge', 'modrinth', 'ftb', 'curseforge'];

function GameOrder({ slug, plans, first }: { slug: string; plans: Product[]; first: string | null }) {
  const { data, error, reload } = useData<GameType[]>('/storefront/ocd/games');
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const back: [string, string] = [orderAddress({ category: 'game' }), t('All games', 'Alle Spiele')];
  const all = list<GameType>(data).filter((one) => one.deployable);
  const id = gameFromSlug(slug) ?? gameFromSlug(`game-${slug}`);
  const group = groupGameTypes(all).find((g) => g.id === id || g.types.some((one) => one.slug === slug));
  const type = group?.types.find((one) => one.slug === slug) ?? (group && usual(group.types));
  if (!group || !type) return <Loading what={t('this game', 'dieses Spiel')} back={back} done={!!data} error={!!error && !data} reload={reload} />;

  const types = [...group.types].sort((a, b) => TYPE_ORDER.indexOf(a.game.variant) - TYPE_ORDER.indexOf(b.game.variant));
  const fitting = plans.filter((p) => checkGameOnPlan(type, p).ok);
  const short = type.name.replace(/^[^:]+:\s*/, '');
  return (
    <Order
      type="game"
      title={group.name}
      text={types.length > 1 ? undefined : type.description}
      icon={<Kind kind="game" slug={group.id} big />}
      back={back}
      plans={fitting.length ? fitting : plans.slice(-1)}
      first={first}
      about={fitting.length < plans.length && t(`${types.length > 1 ? short : group.name} needs at least ${gb(type.min_ram_mb)} RAM, so smaller sizes are not available.`, `${types.length > 1 ? short : group.name} braucht mindestens ${gb(type.min_ram_mb)} RAM. Kleinere Größen stehen deshalb nicht zur Auswahl.`)}
      app={{ ...type, env_schema: type.env_schema as Runnable['env_schema'] }}
    >
      {types.length > 1 && (
        <Panel title={t('Server type', 'Servertyp')}>
          <Choice
            label={t('Server type', 'Servertyp')}
            value={type.slug}
            onChange={(next) => navigate(localePath(orderAddress({ category: 'game', game: next, product: first ?? undefined })), { replace: true, preventScrollReset: true })}
            items={types.map((one) => [one.slug, one.name.replace(/^[^:]+:\s*/, '').replace(/ modpack$/, '')] as const)}
          />
          <p className="s-note mt-3">{type.description}</p>
        </Panel>
      )}
    </Order>
  );
}

/* ── Parts ─────────────────────────────────────────────────────────────────── */

function Tiles({ col, big, children }: { col: number; big?: boolean; children: ReactNode }) {
  return <div className={big ? 'd-picks d-start' : 'd-picks'} style={{ '--col': `${col}px` } as CSSProperties}>{children}</div>;
}

function Tile({ href, icon, title, side, text }: { href: string; icon: ReactNode; title: string; side?: ReactNode; text?: ReactNode }) {
  return (
    <article className="d-pick icon">
      {icon}
      <span>
        <h3 className="s-h3"><To href={href} className="d-over">{title}</To></h3>
        {side && <small className="whitespace-nowrap">{side}</small>}
      </span>
      {text && <small>{text}</small>}
    </article>
  );
}

/** What a link leads to is loading, or isn't there. */
function Loading({ what, back, done, error, reload }: { what: string; back: [string, string]; done: boolean; error: boolean; reload: () => void }) {
  return (
    <Page title={newService()} heading={<span aria-hidden="true" />} back={back}>
      {error ? <LoadError one what={what} onRetry={reload} /> : done ? <None title={t(`We don’t offer ${what} at the moment`, `${what[0].toUpperCase()}${what.slice(1)} bieten wir zurzeit nicht an`)} act={<Btn href={back[0]}>{back[1]}</Btn>} /> : <Wait rows={4} height={96} />}
    </Page>
  );
}

