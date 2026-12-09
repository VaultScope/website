/** Tax settings published by `GET /storefront/config` (configured in CAMOS → Settings → Tax). */
export interface TaxPolicy {
  /** Small-business rule (§ 19 UStG): no VAT is charged or shown. */
  exempt: boolean;
  /** VAT rate in percent; 0 when exempt. */
  ratePercent: number;
}

/** Until the config has loaded, assume the safe default the API also uses: no VAT. */
export const DEFAULT_TAX_POLICY: TaxPolicy = { exempt: true, ratePercent: 0 };

export function parseTaxPolicy(cfg: unknown): TaxPolicy {
  if (!cfg || typeof cfg !== 'object') return DEFAULT_TAX_POLICY;
  const c = cfg as { tax_mode?: unknown; tax_rate_percent?: unknown; small_business_exempt?: unknown };
  const rate = Number(c.tax_rate_percent ?? 0);
  const safeRate = Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : 0;
  const exempt =
    typeof c.small_business_exempt === 'boolean'
      ? c.small_business_exempt
      : c.tax_mode === 'small_business' || safeRate <= 0;
  return { exempt: exempt || safeRate <= 0, ratePercent: exempt ? 0 : safeRate };
}

/** Gross amount for a net price under `policy`, rounded to cents like invoices. */
export function grossOf(net: number, policy: TaxPolicy): number {
  const tax = policy.exempt ? 0 : Math.round(net * policy.ratePercent) / 100;
  return Math.round((net + tax) * 100) / 100;
}
