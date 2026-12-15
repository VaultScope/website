import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useToast } from './Toast';

interface DomainAddonSubscription {
  status?: string;
  price_eur?: string | number;
  cancel_at_period_end?: boolean;
  next_due?: string;
}

interface DomainAddonPartnerGrant {
  active?: boolean;
  expires_at?: string;
  paid_subscription_active?: boolean;
}

interface DomainAddonState {
  active?: boolean;
  price_eur?: string;
  subscription?: DomainAddonSubscription | null;
  partner_grant?: DomainAddonPartnerGrant | null;
}

function formatDate(raw?: string): string {
  if (!raw) return '—';
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

/**
 * The account-level Domain Add-On, shown as its own subscription so it can be cancelled
 * apart from any OCD app or game server. A free partner grant is listed too: it ends on
 * its own and has nothing to cancel.
 */
export function DomainAddonBillingRow() {
  const { toast } = useToast();
  const [addon, setAddon] = useState<DomainAddonState | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api
      .get<{ addon?: DomainAddonState }>('/storefront/ocd/domains')
      .then((res) => setAddon(res?.addon ?? null))
      .catch(() => setAddon(null));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!addon) return null;

  const sub = addon.subscription;
  const paid = Boolean(sub && (sub.status || '').toLowerCase() === 'active');
  const grant = addon.partner_grant?.active ? addon.partner_grant : null;
  if (!paid && !grant) return null;

  const cancelling = Boolean(paid && sub?.cancel_at_period_end);
  const price = Number(sub?.price_eur ?? addon.price_eur ?? 1.99);

  const toggle = async () => {
    setBusy(true);
    try {
      if (cancelling) {
        await api.post('/storefront/ocd/domains/addon', {});
        toast('Domain Add-On continues.', 'success');
      } else {
        await api.delete('/storefront/ocd/domains/addon');
        toast('Domain Add-On ends at the end of the billing period. Your apps keep running.', 'success');
      }
      load();
    } catch (e: any) {
      toast(e?.message || 'Could not change the Domain Add-On', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="domain-addon-billing-row" className="py-3.5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[var(--fg)]">Domain Add-On</span>
          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[var(--bg-hover)] text-[var(--fg-muted)]">
            Add-On
          </span>
          {cancelling && (
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-[var(--warn)]">
              Ends at period end
            </span>
          )}
        </div>
        <div className="text-xs font-mono text-[var(--fg-faint)]">
          {paid
            ? 'Account-wide: own domains + 5 subdomains · billed separately from your services'
            : `Free from a partner offer until ${formatDate(grant?.expires_at)} · ends on its own, nothing to cancel`}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-sm font-mono font-semibold text-[var(--fg)]">
            {paid ? `€${price.toFixed(2)} / mo` : '€0.00'}
          </div>
          <div className="text-[11px] font-mono text-[var(--fg-faint)]">
            {paid
              ? `${cancelling ? 'Ends' : 'Renews'} ${formatDate(sub?.next_due)}`
              : `Then €${price.toFixed(2)} / mo if you book it`}
          </div>
        </div>
        {paid && (
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            className="text-xs font-medium px-3 py-1.5 rounded-md ring-1 ring-[var(--line)] text-[var(--fg)] hover:bg-[var(--bg-hover)] disabled:opacity-50 cursor-pointer"
          >
            {busy ? '…' : cancelling ? 'Keep Add-On' : 'Cancel Add-On'}
          </button>
        )}
      </div>
    </div>
  );
}
