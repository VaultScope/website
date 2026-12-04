export type JsonLdNode = Record<string, unknown>;

const SITE_ORIGIN = 'https://vaultscope.de';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface OfferSummary {
  lowPrice: string;
  highPrice?: string;
  offerCount?: number;
}

export interface InfrastructureServiceSchemaInput {
  name: string;
  description: string;
  path: string;
  serviceType: string;
  areaServed?: string[];
  offers?: OfferSummary;
}

/** Extract low/high/count monthly EUR offer bounds from loaded catalog rows. */
export function summarizeOfferRange(
  plans: Array<{ grossMonthly: number }>,
): OfferSummary | undefined {
  const prices = plans
    .map((plan) => Number(plan.grossMonthly))
    .filter((price) => Number.isFinite(price) && price > 0);
  if (prices.length === 0) return undefined;

  return {
    lowPrice: Math.min(...prices).toFixed(2),
    highPrice: Math.max(...prices).toFixed(2),
    offerCount: prices.length,
  };
}

/** Normalize a route path with the optional `/de` locale prefix. */
export function localizedSiteUrl(path: string, isDe: boolean): string {
  const clean = path === '/' ? '/' : path.startsWith('/') ? path : `/${path}`;
  if (!isDe) {
    return `${SITE_ORIGIN}${clean}`;
  }
  const withoutDe = clean === '/de' ? '' : clean.replace(/^\/de(?=\/|$)/, '');
  return `${SITE_ORIGIN}/de${withoutDe === '/' ? '' : withoutDe}`;
}

/** Build a Schema.org BreadcrumbList node anchored to https://vaultscope.de. */
export function buildBreadcrumbList(items: BreadcrumbItem[], isDe = false): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: localizedSiteUrl(item.path, isDe),
    })),
  };
}

/** Build a Schema.org Service node for VaultScope infrastructure offerings. */
export function buildInfrastructureServiceSchema(
  input: InfrastructureServiceSchemaInput,
  isDe = false,
): JsonLdNode {
  const node: JsonLdNode = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: input.name,
    description: input.description,
    serviceType: input.serviceType,
    url: localizedSiteUrl(input.path, isDe),
    provider: {
      '@type': 'Organization',
      name: 'VaultScope',
      url: SITE_ORIGIN,
    },
    areaServed: input.areaServed ?? ['DE', 'AT', 'CH', 'EU'],
  };

  if (input.offers) {
    node.offers = {
      '@type': 'AggregateOffer',
      priceCurrency: 'EUR',
      lowPrice: input.offers.lowPrice,
      ...(input.offers.highPrice ? { highPrice: input.offers.highPrice } : {}),
      ...(input.offers.offerCount ? { offerCount: input.offers.offerCount } : {}),
    };
  }

  return node;
}
