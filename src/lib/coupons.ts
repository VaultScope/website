import { t } from '../i18n/pair';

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

/** How long a discount lasts, in words after its amount. */
export function couponDurationText(p: Pick<CouponPreview, 'duration' | 'duration_cycles'>): string {
  if (p.duration === 'forever') return t('on every payment while the service runs', 'bei jeder Zahlung, solange der Dienst läuft');
  const times = p.duration_cycles ?? 2;
  if (p.duration === 'repeating' && times > 1) return t(`on the first ${times} payments`, `bei den ersten ${times} Zahlungen`);
  return t('on the first payment', 'bei der ersten Zahlung');
}
