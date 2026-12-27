import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import {
  fetchStorefrontTaxConfig,
  isAddOnProduct,
  matchesProductCategory,
  normalizeCatalogProduct,
  SAFE_DEFAULT_TAX_CONFIG,
  type CatalogProduct,
  type RawCatalogProduct,
  type StorefrontTaxConfig,
} from '../../lib/catalog';
import type { GameType } from '../../lib/gameServers';
import type { Translations } from '../../i18n/locales/en';

/** The six products, sorted by how much the customer runs themselves. */
export const PRODUCTS = ['dedicated', 'vps', 'apps', 'games', 'storage', 'managed'] as const;
export type ProductId = (typeof PRODUCTS)[number];
/** The same products by category; `line.groups` has the names. */
export const GROUPS: ProductId[][] = [['dedicated', 'vps'], ['apps', 'games'], ['storage'], ['managed']];

/** How many of the six layers (data, app, address, system, server, data centre) the customer controls. */
export const LINE: Record<ProductId, number> = { dedicated: 5, vps: 4, apps: 2, games: 2, storage: 1, managed: 1 };

export interface LandingApp {
  id: string;
  slug: string;
  name: string;
  spdx_license?: string;
  source_code_url?: string | null;
  deployable?: boolean;
  compose_template?: unknown;
}

/** Products with plans to order. The Cloud VPS joins them once it is launched. */
export type Sellable = Exclude<ProductId, 'vps' | 'managed'>;
const CATEGORY = { dedicated: 'dedicated', apps: 'odp', games: 'game', storage: 'storage' } as const;

export interface Landing {
  loading: boolean;
  /** Products of which the plans, or the apps or games to choose from, couldn't be loaded. */
  failed: ProductId[];
  tax: StorefrontTaxConfig;
  /** Every published plan, cheapest first. */
  plans: Record<Sellable, CatalogProduct[]>;
  apps: LandingApp[];
  games: GameType[];
  retry: () => void;
}

const NOTHING_YET = {
  loading: true,
  failed: [] as ProductId[],
  raw: [] as RawCatalogProduct[],
  tax: SAFE_DEFAULT_TAX_CONFIG,
  apps: [] as LandingApp[],
  games: [] as GameType[],
};

/** A list from the API, or null if it can't be loaded. */
const fetchList = <T>(path: string): Promise<T[] | null> =>
  Promise.resolve(api.get<T[]>(path)).then(
    (rows) => (Array.isArray(rows) ? rows : []),
    () => null,
  );

/** Live catalogue for the landing page. Nothing on the page falls back to made-up plans or prices. */
export function useLanding(): Landing {
  const [{ raw, ...loaded }, setLoaded] = useState(NOTHING_YET);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let gone = false;
    Promise.all([
      fetchList<RawCatalogProduct>('/storefront/catalog'),
      fetchStorefrontTaxConfig(),
      fetchList<LandingApp>('/storefront/ocd/apps'),
      fetchList<GameType>('/storefront/ocd/games'),
    ]).then(([plans, tax, apps, games]) => {
      if (gone) return;
      setLoaded({
        loading: false,
        failed: PRODUCTS.filter((id) => !plans || (id === 'apps' && !apps) || (id === 'games' && !games)),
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

  const products = useMemo(() => {
    const rate = loaded.tax.smallBusinessExempt ? 0 : loaded.tax.taxRatePercent;
    return raw
      .filter((p) => !p.hidden && !isAddOnProduct(p))
      .map((p) => normalizeCatalogProduct(p, rate))
      .sort((a, b) => a.grossMonthly - b.grossMonthly);
  }, [raw, loaded.tax]);

  const plans = useMemo(() => {
    const pick = (id: Sellable) => products.filter((p) => matchesProductCategory(p, CATEGORY[id]));
    return { dedicated: pick('dedicated'), apps: pick('apps'), games: pick('games'), storage: pick('storage') };
  }, [products]);

  return { ...loaded, plans, retry };
}

/** Cheapest paid plan of a list that can be ordered right now. */
export function lowestPrice(plans: CatalogProduct[]): number | null {
  const prices = plans.filter((p) => p.inStock && p.grossMonthly > 0).map((p) => p.grossMonthly);
  return prices.length ? Math.min(...prices) : null;
}

export function money(amount: number, isDe: boolean): string {
  return new Intl.NumberFormat(isDe ? 'de-DE' : 'en-IE', { style: 'currency', currency: 'EUR' }).format(amount);
}

/** What stands under a product's name in the overview: its lowest price, or why there is none. */
export function priceLabel(landing: Landing, id: ProductId, buy: Translations['home']['buy'], isDe: boolean): string {
  if (id === 'managed') return buy.onRequest;
  if (id === 'vps') return buy.soon;
  const lowest = lowestPrice(landing.plans[id]);
  return lowest === null ? '\u00A0' : `${fill(buy.from, { price: money(lowest, isDe) })} ${buy.perMonth}`;
}

/** Fills `{name}` placeholders in a translation. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

const orderUrl = (params: Record<string, string>) => `/dashboard/new?${new URLSearchParams(params)}`;
export const orderLinks = {
  product: (id: string) => orderUrl({ product: id }),
  app: (planId: string, slug: string) => orderUrl({ category: 'odp', product: planId, app: slug }),
  game: (planId: string, slug: string) => orderUrl({ category: 'gameserver', product: planId, game: slug }),
};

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
    location: placeOf(plan),
  };
}

/** The location a plan states, without the data centre code: "Falkenstein, DE". Null if it states none. */
export function placeOf(plan: CatalogProduct): string | null {
  return present(plan.specs.raw.location)?.replace(/\s*\([^)]*\)/g, '') ?? null;
}

/* ── Apps ──────────────────────────────────────────────────────────────────────────────────── */

/** The picker's categories; `apps.shelves` has the names. The complete list is on the app hosting page. */
export const SHELVES = [
  ['forgejo', 'gitea', 'pocketbase'],
  ['postgres', 'mariadb', 'redis'],
  ['nodejs', 'python', 'docker-container'],
  ['uptime-kuma', 'ntfy', 'caddy'],
];

/** The catalogue names say what an app is as well ("Forgejo Git", "Redis Cache & Store"). */
const SHORT_NAMES: Record<string, string> = {
  forgejo: 'Forgejo',
  gitea: 'Gitea',
  mariadb: 'MariaDB',
  redis: 'Redis',
  nodejs: 'Node.js',
  python: 'Python',
  'docker-container': 'Container',
  ntfy: 'ntfy',
  caddy: 'Caddy',
};
export const appName = (app: LandingApp) => SHORT_NAMES[app.slug] ?? app.name;
