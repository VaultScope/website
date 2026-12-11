export interface CouponPreview {
  code: string;
  description?: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: string | number;
  subtotal_net: string | number;
  discount_net: string | number;
  total_net: string | number;
  tax_amount: string | number;
  total_gross: string | number;
  duration: 'once' | 'repeating' | 'forever';
  duration_cycles?: number | null;
}

/** Plain-language duration of a coupon discount. */
export function couponDurationText(p: Pick<CouponPreview, 'duration' | 'duration_cycles'>): string {
  if (p.duration === 'forever') return 'on every payment while the service runs';
  if (p.duration === 'repeating') return `on the first ${p.duration_cycles ?? 2} payments`;
  return 'on the first payment';
}
