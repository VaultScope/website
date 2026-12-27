import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n';
import { LocaleLink } from '../../i18n/LocaleLink';
import type { CatalogProduct } from '../../lib/catalog';
import { checkGameOnPlan, gameIconUrl, groupGameTypes, planSpecs } from '../../lib/gameServers';
import { getAppTierCompatibility, parseOcdPlanSpecs } from '../../lib/ocdTiers';
import { WaitlistForm } from '../WaitlistForm';
import { appName, fill, GROUPS, LINE, money, orderLinks, placeOf, priceLabel, PRODUCTS, serverSpec, SHELVES, type Landing, type LandingApp, type ProductId, type Sellable } from './data';
import { Choice, Logo, Photo, Price } from './parts';

interface ProductsProps {
  landing: Landing;
  current: ProductId;
  /** Side the new product comes from: 1 right, -1 left, like its column in the stairs above. */
  side: 1 | -1;
  onSelect: (id: ProductId) => void;
}

/**
 * One product at a time: what it is, one thing to choose, its price. All six are in the page; the
 * stairs above pick the visible one. Small screens have no stairs, so there the names are listed
 * here, by category, and the chosen product opens under its name.
 */
export function Products({ landing, current, side, onSelect }: ProductsProps) {
  const { t, locale } = useLanguage();
  const { line, products, buy } = t.home;
  return (
    <section id="catalog" tabIndex={-1} className="lp-shop" aria-labelledby="catalog-title" style={{ '--side-in': side } as CSSProperties}>
      <h2 id="catalog-title" className="sr-only">
        {line.title}
      </h2>
      <div className="lp-shop-photo lg:hidden" aria-hidden="true">
        <Photo />
      </div>
      <ul className="lp-names lg:hidden">
        {PRODUCTS.map((id, i) => (
          <li key={id} style={{ order: i * 2, '--k': LINE[id] } as CSSProperties}>
            {GROUPS.map((ids, g) => ids[0] === id && <span key={g} className="lp-group">{line.groups[g]}</span>)}
            <button type="button" aria-expanded={id === current} aria-disabled={id === current} aria-controls={id} onClick={() => onSelect(id)}>
              <strong>{products[id].short}</strong>
              <span>{priceLabel(landing, id, buy, locale === 'de')}</span>
            </button>
          </li>
        ))}
      </ul>
      {PRODUCTS.map((id, i) => {
        const Picker = PICKERS[id];
        return (
          <article
            key={id}
            id={id}
            tabIndex={-1}
            className="lp-product"
            aria-labelledby={`${id}-name`}
            aria-busy={(landing.loading && id in landing.plans) || undefined}
            data-on={id === current ? '' : undefined}
            style={{ order: i * 2 + 1 }}
          >
            <Picker landing={landing} />
          </article>
        );
      })}
    </section>
  );
}

const PAGES: Record<ProductId, string> = {
  dedicated: '/infrastructure/dedicated/',
  vps: '/infrastructure/cloud/',
  apps: '/deploy/',
  games: '/infrastructure/gameservers/',
  storage: '/infrastructure/storage/',
  managed: '/infrastructure/managed/',
};

interface OfferProps {
  id: ProductId;
  /** Set for plans with a price: decides what the small print says about tax. */
  landing?: Landing;
  /** Monthly price, or what to say instead of one. */
  price?: number | string;
  detail?: string;
  /** The way to order. */
  action?: ReactNode;
  /** Names the link to the product page. */
  more?: string;
  /** The one thing to choose. */
  children?: ReactNode;
}

/** Same shape for every product: what it is, the choice, the price. Wide screens set the choice beside the rest. */
function Offer({ id, landing, price, detail, action, more, children }: OfferProps) {
  const { t, locale } = useLanguage();
  const { line, products, buy } = t.home;
  const tax = landing?.tax;
  return (
    <>
      <div className="lp-offer">
        <h3 id={`${id}-name`}>{products[id].name}</h3>
        <p>{products[id].lead}</p>
        <dl className="lp-share lg:hidden">
          <div>
            <dt>{line.yours}</dt>
            <dd>{products[id].yours}</dd>
          </div>
          <div>
            <dt>{line.ours}</dt>
            <dd>{products[id].ours}</dd>
          </div>
        </dl>
      </div>
      <div className="lp-board">{children}</div>
      <div className="lp-buy">
        {detail && (
          <div>
            {typeof price === 'number' ? (
              <p>
                <Price>{money(price, locale === 'de')}</Price> {buy.perMonth}
              </p>
            ) : (
              price && <strong className="lp-price">{price}</strong>
            )}
            <p>{detail}</p>
          </div>
        )}
        <div className="lp-actions">
          {action}
          <LocaleLink to={PAGES[id]} className="vs-link">
            {more ?? buy.more}
            <span className="sr-only">: {products[id].name}</span>
          </LocaleLink>
        </div>
        {tax && typeof price === 'number' && (
          <small>{tax.smallBusinessExempt || tax.taxRatePercent <= 0 ? buy.taxFree : fill(buy.taxIncluded, { rate: tax.taxRatePercent })}</small>
        )}
      </div>
    </>
  );
}

/** Takes the place of the choice when there is nothing to choose from. */
function Notice({ id, text, children }: { id: ProductId; text: string; children?: ReactNode }) {
  return (
    <Offer id={id}>
      <div className="lp-notice">
        <p>{text}</p>
        {children}
      </div>
    </Offer>
  );
}

/** Shows the offer once plans are there; until then, or if they can't be loaded, says so plainly. */
function Plans({ landing, id, children }: { landing: Landing; id: Sellable; children: (plans: CatalogProduct[]) => ReactNode }) {
  const { buy } = useLanguage().t.home;
  if (landing.loading) return <Offer id={id} detail={buy.loading} />;
  if (landing.failed.includes(id)) {
    return (
      <Notice id={id} text={buy.failed}>
        <button type="button" className="lp-btn" onClick={landing.retry}>
          {buy.retry}
        </button>
      </Notice>
    );
  }
  const plans = landing.plans[id].filter((p) => p.inStock);
  return plans.length ? children(plans) : <Notice id={id} text={buy.empty} />;
}

type PickerProps = Pick<ProductsProps, 'landing'>;
const gb = (mb: number) => `${Math.round((mb / 1024) * 10) / 10} GB`;

/* ── Dedicated servers ─────────────────────────────────────────────────────────────────────── */

function Dedicated({ landing }: PickerProps) {
  return (
    <Plans landing={landing} id="dedicated">
      {(plans) => <ServerPicker plans={plans} landing={landing} />}
    </Plans>
  );
}

function ServerPicker({ plans, landing }: { plans: CatalogProduct[]; landing: Landing }) {
  const { t, locale } = useLanguage();
  const { dedicated } = t.home;
  // The same configuration can be listed as ready stock and as a pre-order; show the one that ships first.
  const servers = useMemo(() => {
    const byBuild = new Map<string, { plan: CatalogProduct; spec: ReturnType<typeof serverSpec> }>();
    for (const plan of [...plans].sort((a, b) => Number(a.preorder) - Number(b.preorder))) {
      const spec = serverSpec(plan);
      const key = [spec.cpu, spec.memory, spec.disks, spec.gpu].join('|');
      if (!byBuild.has(key)) byBuild.set(key, { plan, spec });
    }
    return [...byBuild.values()].sort((a, b) => a.plan.grossMonthly - b.plan.grossMonthly).slice(0, 3);
  }, [plans]);
  const [picked, setPicked] = useState('');
  const { plan, spec } = servers.find((s) => s.plan.id === picked) ?? servers[0];

  return (
    <Offer
      id="dedicated"
      landing={landing}
      price={plan.grossMonthly}
      detail={[spec.location, plan.preorder ? dedicated.preorder : dedicated.ready].filter(Boolean).join(', ')}
      action={
        <Link to={orderLinks.product(plan.id)} className="lp-btn">
          {dedicated.order}
        </Link>
      }
    >
      <Choice
        look="text"
        label={dedicated.choose}
        value={plan.id}
        onChange={setPicked}
        options={servers.map((s) => ({
          id: s.plan.id,
          label: (
            <>
              <strong>{s.spec.cpu}</strong>
              <span>
                {[s.spec.memory, s.spec.disks, s.spec.gpu].filter(Boolean).map((part) => (
                  <span key={part}>{part}</span>
                ))}
              </span>
              <em>{money(s.plan.grossMonthly, locale === 'de')}</em>
            </>
          ),
        }))}
      />
    </Offer>
  );
}

/* ── Cloud VPS ─────────────────────────────────────────────────────────────────────────────── */

function Vps() {
  const { vps, buy } = useLanguage().t.home;
  return (
    <Offer id="vps" price={buy.soon} detail={vps.detail}>
      <div className="lp-soon">
        <h4>{vps.news}</h4>
        <WaitlistForm />
      </div>
    </Offer>
  );
}

/* ── Apps ──────────────────────────────────────────────────────────────────────────────────── */

function Apps({ landing }: PickerProps) {
  return (
    <Plans landing={landing} id="apps">
      {(plans) => <AppPicker plans={plans} landing={landing} />}
    </Plans>
  );
}

const TIERS = ['starter', 'standard', 'pro'];

function AppPicker({ plans, landing }: { plans: CatalogProduct[]; landing: Landing }) {
  const { apps: copy, buy } = useLanguage().t.home;
  const shelves = useMemo(
    () =>
      SHELVES.map((slugs, i) => ({
        name: copy.shelves[i],
        apps: slugs.map((slug) => landing.apps.find((a) => a.slug === slug)).filter((a): a is LandingApp => !!a),
      })).filter((shelf) => shelf.apps.length),
    [copy, landing.apps],
  );
  const tiers = useMemo(
    () =>
      plans
        .map((plan) => ({ plan, specs: parseOcdPlanSpecs(plan.raw) }))
        .filter((t) => t.specs.tierKey)
        .sort((a, b) => TIERS.indexOf(a.specs.tierKey!) - TIERS.indexOf(b.specs.tierKey!)),
    [plans],
  );
  const [slug, setSlug] = useState('');
  const app = shelves.flatMap((s) => s.apps).find((a) => a.slug === slug) ?? shelves[0]?.apps[0];
  if (!app || !tiers.length) return <Notice id="apps" text={buy.empty} />;
  // The smallest plan the app runs on; larger ones are offered when ordering.
  const least = TIERS.indexOf(getAppTierCompatibility(app).verifiedMinTier);
  const { plan, specs } = tiers.find((t) => TIERS.indexOf(t.specs.tierKey!) >= least) ?? tiers[tiers.length - 1];

  return (
    <Offer
      id="apps"
      landing={landing}
      price={plan.grossMonthly}
      detail={fill(buy.smallest, { cpu: specs.cpuCores, memory: gb(specs.ramMb), disk: `${specs.diskGb} GB` })}
      action={
        <Link to={orderLinks.app(plan.id, app.slug)} className="lp-btn">
          {fill(copy.order, { app: appName(app) })}
        </Link>
      }
      more={fill(copy.all, { count: landing.apps.length })}
    >
      <Choice
        look="shelves"
        label={copy.choose}
        value={app.slug}
        onChange={setSlug}
        shelves={shelves.map((shelf) => ({
          name: shelf.name,
          options: shelf.apps.map((a) => ({
            id: a.slug,
            label: (
              <>
                <Logo id={a.slug} />
                {appName(a)}
              </>
            ),
          })),
        }))}
      />
    </Offer>
  );
}

/* ── Game servers ──────────────────────────────────────────────────────────────────────────── */

function Games({ landing }: PickerProps) {
  return (
    <Plans landing={landing} id="games">
      {(plans) => <GamePicker plans={plans} landing={landing} />}
    </Plans>
  );
}

function GamePicker({ plans, landing }: { plans: CatalogProduct[]; landing: Landing }) {
  const { games: copy, buy } = useLanguage().t.home;
  // Each game stands for its lightest server type, so the price shown is the smallest size that runs it.
  const games = useMemo(
    () =>
      groupGameTypes(landing.games).map((g) => ({
        id: g.id,
        name: g.name.split(':')[0],
        type: [...g.types].sort((a, b) => a.min_ram_mb - b.min_ram_mb || Number(b.game.variant === 'paper') - Number(a.game.variant === 'paper'))[0],
      })),
    [landing.games],
  );
  const [picked, setPicked] = useState('');
  const game = games.find((g) => g.id === picked) ?? games[0];
  if (!game) return <Notice id="games" text={buy.empty} />;
  const plan = plans.find((p) => checkGameOnPlan(game.type, p.raw).ok) ?? plans[plans.length - 1];
  const specs = planSpecs(plan.raw);

  return (
    <Offer
      id="games"
      landing={landing}
      price={plan.grossMonthly}
      detail={fill(buy.smallest, { cpu: specs.cpuCores, memory: gb(specs.ramMb), disk: `${specs.diskGb} GB` })}
      action={
        <Link to={orderLinks.game(plan.id, game.type.slug)} className="lp-btn">
          {fill(copy.order, { game: game.name })}
        </Link>
      }
    >
      <Choice
        look="icons"
        label={copy.choose}
        value={game.id}
        onChange={setPicked}
        options={games.map((g) => ({
          id: g.id,
          label: (
            <>
              {gameIconUrl(g.id) && <img src={gameIconUrl(g.id)!} alt="" width={64} height={64} loading="lazy" />}
              {g.name}
            </>
          ),
        }))}
      />
    </Offer>
  );
}

/* ── Storage ───────────────────────────────────────────────────────────────────────────────── */

function Storage({ landing }: PickerProps) {
  return (
    <Plans landing={landing} id="storage">
      {(plans) => <StoragePicker plans={plans} landing={landing} />}
    </Plans>
  );
}

function StoragePicker({ plans, landing }: { plans: CatalogProduct[]; landing: Landing }) {
  const { t, locale } = useLanguage();
  const { storage } = t.home;
  const [picked, setPicked] = useState('');
  const sizeOf = (p: CatalogProduct) => Number(p.specs.raw.storage_gb) || parseFloat(p.storage) || 0;
  const plan = plans.find((p) => p.id === picked) ?? plans[Math.min(1, plans.length - 1)];
  const size = sizeOf(plan);

  return (
    <Offer
      id="storage"
      landing={landing}
      price={plan.grossMonthly}
      detail={[placeOf(plan), size > 0 && fill(storage.per100, { price: money((plan.grossMonthly / size) * 100, locale === 'de') })].filter(Boolean).join(', ')}
      action={
        <Link to={orderLinks.product(plan.id)} className="lp-btn">
          {fill(storage.order, { size: `${size} GB` })}
        </Link>
      }
    >
      <Choice
        look="text"
        label={storage.choose}
        value={plan.id}
        onChange={setPicked}
        options={plans.map((p) => ({
          id: p.id,
          level: sizeOf(p) / Math.max(...plans.map(sizeOf)),
          label: (
            <>
              <strong>{sizeOf(p)} GB</strong>
              <em>{money(p.grossMonthly, locale === 'de')}</em>
            </>
          ),
        }))}
      />
    </Offer>
  );
}

/* ── Managed infrastructure ────────────────────────────────────────────────────────────────── */

function Managed() {
  const { managed, buy } = useLanguage().t.home;
  return (
    <Offer
      id="managed"
      price={buy.onRequest}
      detail={managed.detail}
      more={managed.more}
      action={
        <LocaleLink to="/company/contact/" className="lp-btn">
          {managed.order}
        </LocaleLink>
      }
    >
      <ol className="lp-steps">
        {managed.steps.map(([name, text]) => (
          <li key={name}>
            <strong>{name}</strong>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </Offer>
  );
}

const PICKERS: Record<ProductId, (props: PickerProps) => ReactNode> = {
  dedicated: Dedicated,
  vps: Vps,
  apps: Apps,
  games: Games,
  storage: Storage,
  managed: Managed,
};
