import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import {
  fetchStorefrontTaxConfig,
  isAddOnProduct,
  matchesProductCategory,
  normalizeCatalogProduct,
  SAFE_DEFAULT_TAX_CONFIG,
  useCatalogProducts,
  type CatalogProduct,
  type ProductCategoryFilter,
  type RawCatalogProduct,
  type StorefrontTaxConfig,
} from '../../lib/catalog';
import { checkGameOnPlan, groupGameTypes, planSpecs, type GameType } from '../../lib/gameServers';
import { getAppTierCompatibility, parseOcdPlanSpecs } from '../../lib/ocdTiers';

export interface OcdApp {
  id: string;
  slug: string;
  name: string;
  category?: string;
  description?: string;
  description_de?: string | null;
  deployable?: boolean;
  featured?: boolean;
  image_repo?: string;
  latest_version?: string | null;
  source_code_url?: string;
  spdx_license?: string;
  compose_template?: unknown;
}

const CATEGORY = { dedicated: 'dedicated', apps: 'odp', games: 'game', storage: 'storage' } as const;
/** Products with plans to order. The Cloud VPS joins them once it is launched. */
export type Sellable = keyof typeof CATEGORY;

export interface Live {
  loading: boolean;
  /** Products of which the plans, or the apps or games to choose from, couldn't be loaded. */
  failed: Sellable[];
  tax: StorefrontTaxConfig;
  /** Every published plan, cheapest first. */
  plans: Record<Sellable, CatalogProduct[]>;
  /** Only what can be deployed. */
  apps: OcdApp[];
  games: GameType[];
  retry: () => void;
}

const NOTHING_YET = {
  loading: true,
  failed: [] as Sellable[],
  raw: [] as RawCatalogProduct[],
  tax: SAFE_DEFAULT_TAX_CONFIG,
  apps: [] as OcdApp[],
  games: [] as GameType[],
};

/** A list from the API, or null if it can't be loaded. */
const fetchList = <T>(path: string): Promise<T[] | null> =>
  Promise.resolve(api.get<T[]>(path)).then(
    (rows) => (Array.isArray(rows) ? rows : []),
    () => null,
  );

/** Live catalogue for pages that show several products. Nothing on the page falls back to made-up plans or prices. */
export function useLive(): Live {
  const [{ raw, ...loaded }, setLoaded] = useState(NOTHING_YET);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let gone = false;
    Promise.all([
      fetchList<RawCatalogProduct>('/storefront/catalog'),
      fetchStorefrontTaxConfig(),
      fetchList<OcdApp>('/storefront/ocd/apps'),
      fetchList<GameType>('/storefront/ocd/games'),
    ]).then(([plans, tax, apps, games]) => {
      if (gone) return;
      setLoaded({
        loading: false,
        failed: (Object.keys(CATEGORY) as Sellable[]).filter((id) => !plans || (id === 'apps' && !apps) || (id === 'games' && !games)),
        raw: plans ?? [],
        tax,
        apps: (apps ?? []).filter((a) => a?.slug && a.name && a.deployable !== false),
        games: (games ?? []).filter((g) => g?.slug && g.deployable),
      });
    });
    return () => {
      gone = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setLoaded(NOTHING_YET);
    setAttempt((n) => n + 1);
  }, []);

  const plans = useMemo(() => {
    const rate = loaded.tax.smallBusinessExempt ? 0 : loaded.tax.taxRatePercent;
    const products = raw
      .filter((p) => !p.hidden && !isAddOnProduct(p))
      .map((p) => normalizeCatalogProduct(p, rate))
      .sort((a, b) => a.grossMonthly - b.grossMonthly);
    const pick = (id: Sellable) => products.filter((p) => matchesProductCategory(p, CATEGORY[id]));
    return { dedicated: pick('dedicated'), apps: pick('apps'), games: pick('games'), storage: pick('storage') };
  }, [raw, loaded.tax]);

  return { ...loaded, plans, retry };
}

/** The plans of one product, wherever they come from. */
export interface Plans {
  plans: CatalogProduct[];
  loading: boolean;
  failed: boolean;
  tax: StorefrontTaxConfig;
  retry: () => void;
}

/** One product of the landing page's catalogue. */
export const plansOf = (live: Live, id: Sellable): Plans => ({ ...live, plans: live.plans[id], failed: live.failed.includes(id) });

/** The catalogue as product pages load it. */
export function usePlans(category: ProductCategoryFilter): Plans {
  const { products, loading, error, taxConfig, reload } = useCatalogProducts(category);
  const plans = [...products].sort((a, b) => a.grossMonthly - b.grossMonthly || a.name.localeCompare(b.name));
  return { plans, loading, failed: !!error, tax: taxConfig, retry: reload };
}

/** Cheapest paid plan of a list that can be ordered right now. */
export function lowestPrice(plans: CatalogProduct[]): number | null {
  const prices = plans.filter((p) => p.inStock && p.grossMonthly > 0).map((p) => p.grossMonthly);
  return prices.length ? Math.min(...prices) : null;
}

export function money(amount: number, isDe: boolean): string {
  return new Intl.NumberFormat(isDe ? 'de-DE' : 'en-IE', { style: 'currency', currency: 'EUR' }).format(amount);
}

/** Fills `{name}` placeholders in a translation. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

export const gb = (mb: number) => `${Math.round((mb / 1024) * 10) / 10}\u00a0GB`;

const orderUrl = (params: Record<string, string>) => `/dashboard/new?${new URLSearchParams(params)}`;
export const orderLinks = {
  product: (id: string) => orderUrl({ product: id }),
  /** The order form then picks the plan. */
  anyApp: (slug: string) => orderUrl({ category: 'odp', app: slug }),
  app: (planId: string, slug: string) => orderUrl({ category: 'odp', product: planId, app: slug }),
  game: (planId: string, slug: string) => orderUrl({ category: 'gameserver', product: planId, game: slug }),
};

/* ── Apps and games ────────────────────────────────────────────────────────────────────────── */

/** The smallest plan something runs on, and where to order it. */
export interface Fit {
  plan: CatalogProduct;
  cpu: number;
  ramMb: number;
  diskGb: number;
  href: string;
}

const TIERS = ['starter', 'standard', 'pro'];

export function fitApp(app: OcdApp, plans: CatalogProduct[]): Fit | null {
  const least = TIERS.indexOf(getAppTierCompatibility(app).verifiedMinTier);
  const tiers = plans
    .filter((plan) => plan.inStock)
    .map((plan) => ({ plan, specs: parseOcdPlanSpecs(plan.raw) }))
    .filter((t) => t.specs.tierKey)
    .sort((a, b) => TIERS.indexOf(a.specs.tierKey!) - TIERS.indexOf(b.specs.tierKey!));
  const fit = tiers.find((t) => TIERS.indexOf(t.specs.tierKey!) >= least);
  if (!fit) return null;
  return { plan: fit.plan, cpu: fit.specs.cpuCores, ramMb: fit.specs.ramMb, diskGb: fit.specs.diskGb, href: orderLinks.app(fit.plan.id, app.slug) };
}

/** A game stands for its lightest server type, so the price is that of the smallest size that runs it. */
export function fitGame(id: string, types: GameType[], plans: CatalogProduct[]): Fit | null {
  const type = groupGameTypes(types)
    .find((g) => g.id === id)
    ?.types.slice()
    .sort((a, b) => a.min_ram_mb - b.min_ram_mb || Number(b.game.variant === 'paper') - Number(a.game.variant === 'paper'))[0];
  const plan = type && plans.find((p) => p.inStock && checkGameOnPlan(type, p.raw).ok);
  if (!plan) return null;
  const { cpuCores, ramMb, diskGb } = planSpecs(plan.raw);
  return { plan, cpu: cpuCores, ramMb, diskGb, href: orderLinks.game(plan.id, type.slug) };
}

/* ── Dedicated servers ─────────────────────────────────────────────────────────────────────── */

export interface ServerSpec {
  cpu: string;
  memory: string;
  disks: string;
  gpu: string | null;
  location: string | null;
}

/** What the catalogue states; null where it is blank or holds a placeholder such as "-" or "N/A". */
const present = (value: unknown) => (typeof value === 'string' && !/^\s*([-–—]|n\/a|none)?\s*$/i.test(value) ? value.trim() : null);

/** Catalogue specs in the short form used on the page ("128 GB DDR5", "2 × 4 TB NVMe"). */
export function serverSpec(plan: CatalogProduct): ServerSpec {
  const short = (value: string) =>
    value
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/(\d)\s*(GB|TB)/g, '$1 $2')
      .replace(/(\d)\s*x\s*(\d)/g, '$1 × $2')
      .replace(/\s*RAM$/i, '')
      .trim();
  return {
    cpu: plan.cpu.replace(/\bepyc\b/i, 'EPYC'),
    memory: short(plan.ram),
    disks: short(plan.storage),
    gpu: present(plan.gpu)?.replace(/\s*GPU$/, '') ?? null,
    location: present(plan.specs.raw.location)?.replace(/\s*\([^)]*\)/g, '') ?? null,
  };
}

export interface Server {
  plan: CatalogProduct;
  spec: ServerSpec;
}

/** Every build of a location once: listed as ready stock and as a pre-order, the one that ships first stays. Sold out ones go last. */
export function serverBuilds(plans: CatalogProduct[]): Server[] {
  const byBuild = new Map<string, Server>();
  const rank = (p: CatalogProduct) => (p.inStock ? (p.preorder ? 1 : 0) : 2);
  for (const plan of [...plans].sort((a, b) => rank(a) - rank(b))) {
    const spec = serverSpec(plan);
    const key = [spec.cpu, spec.memory, spec.disks, spec.gpu, spec.location, plan.specs.raw.uplink].join('|');
    if (!byBuild.has(key)) byBuild.set(key, { plan, spec });
  }
  return [...byBuild.values()].sort((a, b) => Number(b.plan.inStock) - Number(a.plan.inStock) || a.plan.grossMonthly - b.plan.grossMonthly);
}
