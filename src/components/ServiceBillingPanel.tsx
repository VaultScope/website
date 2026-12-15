import { Link } from 'react-router-dom';

interface BillingService {
  price?: string | number | null;
  billing_cycle?: string | null;
  created_at?: string | null;
  next_due?: string | null;
  cancel_at_period_end?: boolean | null;
  is_trial?: boolean | null;
  trial_ends_at?: string | null;
}

function date(iso?: string | null): string {
  return iso ? new Date(iso).toLocaleDateString() : '—';
}

/**
 * Billing column for a service detail page: plan, price, dates and whether it renews.
 * Sits as the third column of the detail grid on wide screens and wraps below on smaller ones.
 */
export function ServiceBillingPanel({ service, planName }: { service: BillingService; planName?: string | null }) {
  const price = Number(service.price ?? 0);
  const yearly = service.billing_cycle === 'yearly' || service.billing_cycle === 'annual';
  const renewal = service.cancel_at_period_end
    ? { label: `Ends ${date(service.next_due)}`, className: 'text-[var(--warn)]' }
    : service.is_trial
      ? { label: `Trial until ${date(service.trial_ends_at)}`, className: 'text-[var(--accent-bright)]' }
      : { label: 'Renews automatically', className: 'text-[var(--ok)]' };
  const rows: Array<[string, string, string?]> = [
    ['Plan', planName || '—'],
    ['Price', price > 0 ? `€${price.toFixed(2)} / ${yearly ? 'year' : 'month'}` : 'Free'],
    ['Ordered', date(service.created_at)],
    ['Next renewal', date(service.next_due)],
    ['Renewal', renewal.label, renewal.className],
  ];

  return (
    <div className="p-6 space-y-5 md:col-span-2 xl:col-span-1 md:border-t xl:border-t-0 border-[var(--line)]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">Billing</h2>
        <Link
          to="/dashboard/profile/billing"
          className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          Invoices →
        </Link>
      </div>
      <dl className="divide-y divide-[var(--line)]">
        {rows.map(([label, value, cls], i) => (
          <div
            key={label}
            className={`flex items-center justify-between gap-4 ${i === 0 ? 'pb-3' : i === rows.length - 1 ? 'pt-3' : 'py-3'}`}
          >
            <dt className="text-xs text-[var(--fg-muted)]">{label}</dt>
            <dd className={`text-xs font-mono text-right ${cls || 'text-[var(--fg)]'}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
