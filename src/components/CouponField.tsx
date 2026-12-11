import { useState } from 'react';
import { Tag, X } from 'lucide-react';
import { api } from '../lib/api';
import { couponDurationText, type CouponPreview } from '../lib/coupons';

export type { CouponPreview };

function errorText(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return 'The code could not be checked. Please try again.';
}

interface Props {
  productId: string;
  billingCycle?: string;
  configOptions?: Record<string, number>;
  applied: CouponPreview | null;
  onChange: (preview: CouponPreview | null) => void;
}

/** Code field for the order summary. The API checks the code and computes the price. */
export function CouponField({ productId, billingCycle, configOptions, applied, onChange }: Props) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.post<CouponPreview>('/storefront/orders/coupon-preview', {
        product_id: productId,
        promo_code: trimmed,
        ...(billingCycle ? { billing_cycle: billingCycle } : {}),
        ...(configOptions ? { config_options: configOptions } : {}),
      });
      onChange(res);
      setCode('');
    } catch (err) {
      onChange(null);
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (applied) {
    return (
      <div className="flex items-start justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-xs" role="status">
        <div className="space-y-0.5">
          <p className="text-[var(--fg)] font-medium inline-flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            {applied.code} applied
          </p>
          <p className="text-[var(--fg-muted)]">
            −€{Number(applied.discount_net).toFixed(2)} {couponDurationText(applied)}
            {applied.description ? ` · ${applied.description}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Remove code"
          className="text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={apply} className="space-y-1.5">
      <label htmlFor="coupon-code" className="block text-xs text-[var(--fg-muted)]">
        Discount code
      </label>
      <div className="flex gap-2">
        <input
          id="coupon-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={64}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 rounded-xl bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-xs font-mono uppercase text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)]"
        />
        <button type="submit" disabled={busy || !code.trim()} className="vs-btn-secondary disabled:opacity-50">
          {busy ? 'Checking…' : 'Apply'}
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-[var(--err)]">{error}</p>}
    </form>
  );
}
