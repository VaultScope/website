import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { t } from '../i18n/pair';
import { api } from '../lib/api';
import { couponDurationText, type CouponPreview } from '../lib/coupons';
import { euro } from '../lib/format';
import { problem } from '../lib/problem';
import { Btn, Field } from './site';

export type { CouponPreview };

interface Props {
  productId: string;
  billingCycle?: string;
  configOptions?: Record<string, number>;
  /** Answers to the plan's form. Some cost extra. */
  config?: Record<string, string>;
  applied: CouponPreview | null;
  onChange: (preview: CouponPreview | null) => void;
}

/** Field for a discount code. The API checks the code and computes the price. */
export function CouponField({ productId, billingCycle, configOptions, config, applied, onChange }: Props) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const target = JSON.stringify([productId, billingCycle, configOptions, config]);
  const checked = useRef(target);

  const check = async (wanted: string) => {
    checked.current = target;
    setBusy(true);
    setError('');
    try {
      onChange(
        await api.post<CouponPreview>('/storefront/orders/coupon-preview', {
          product_id: productId,
          promo_code: wanted,
          ...(billingCycle ? { billing_cycle: billingCycle } : {}),
          ...(configOptions ? { config_options: configOptions } : {}),
          ...(config ? { config } : {}),
        }),
      );
      setCode('');
    } catch (e) {
      onChange(null);
      setCode(wanted);
      setError(problem(e, t('The code could not be checked. Please try again.', 'Der Code konnte nicht geprüft werden. Bitte versuchen Sie es noch einmal.')));
    } finally {
      setBusy(false);
    }
  };

  // Another plan has another price, and may not take the code at all.
  const used = applied?.code;
  useEffect(() => {
    if (!used || checked.current === target) return;
    const timer = window.setTimeout(() => void check(used), 400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [used, target]);

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3" role="status">
        <div className="min-w-0">
          <p className="font-semibold">{t(`${applied.code} applied`, `${applied.code} eingelöst`)}</p>
          <p className="s-note">
            −{euro(applied.discount_net)} {couponDurationText(applied)}
          </p>
          {applied.description && <p className="s-note">{applied.description}</p>}
        </div>
        <button type="button" className="s-icon" onClick={() => onChange(null)} aria-label={t('Remove code', 'Code entfernen')} title={t('Remove code', 'Code entfernen')}>
          <X aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (code.trim()) void check(code.trim());
      }}
    >
      <div className="flex items-end gap-2">
        <Field label={t('Discount code', 'Rabattcode')} className="flex-1 min-w-0">
          <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={64} autoComplete="off" spellCheck={false} className="vs-input w-full uppercase" />
        </Field>
        <Btn type="submit" soft disabled={busy || !code.trim()}>{busy ? t('Checking…', 'Wird geprüft …') : t('Apply', 'Einlösen')}</Btn>
      </div>
      {error && <p role="alert" className="s-wrong">{error}</p>}
    </form>
  );
}
