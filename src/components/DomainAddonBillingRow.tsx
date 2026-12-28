import { useState } from 'react';
import { t } from '../i18n/pair';
import { api } from '../lib/api';
import { day, euro } from '../lib/format';
import { load, useData } from '../lib/live';
import { problem } from '../lib/problem';
import { Btn } from './site';
import { useToast } from './Toast';

interface DomainAddonState {
  active?: boolean;
  price_eur?: string;
  subscription?: { status?: string; price_eur?: string | number; cancel_at_period_end?: boolean; next_due?: string } | null;
  partner_grant?: { active?: boolean; expires_at?: string } | null;
}

/**
 * The account's Domain Add-On in the list of what is paid for, so it can be cancelled apart from
 * any app or game server. A free partner grant is listed too: it ends on its own.
 */
export function DomainAddonBillingRow() {
  const { toast } = useToast();
  const { data } = useData<{ addon?: DomainAddonState }>('/storefront/ocd/domains');
  const [busy, setBusy] = useState(false);

  const addon = data?.addon;
  const sub = addon?.subscription;
  const paid = String(sub?.status ?? '').toLowerCase() === 'active';
  const grant = addon?.partner_grant?.active ? addon.partner_grant : null;
  if (!addon || (!paid && !grant)) return null;

  const ending = paid && !!sub?.cancel_at_period_end;
  const price = euro(sub?.price_eur ?? addon.price_eur ?? 1.99);

  const toggle = async () => {
    setBusy(true);
    try {
      if (ending) {
        await api.post('/storefront/ocd/domains/addon', {});
        toast(t('The Domain Add-On will continue.', 'Das Domain-Add-on läuft weiter.'), 'success');
      } else {
        await api.delete('/storefront/ocd/domains/addon');
        toast(t('The Domain Add-On ends after the current period. Your apps keep running.', 'Das Domain-Add-on endet mit dem laufenden Zeitraum. Ihre Apps laufen weiter.'), 'success');
      }
      await load('/storefront/ocd/domains').catch(() => {});
    } catch (e) {
      toast(problem(e, t('The Domain Add-On could not be changed. Try again.', 'Das Domain-Add-on konnte nicht geändert werden. Bitte versuchen Sie es noch einmal.')), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    <h3 className="d-sub">Add-ons</h3>
    <ul className="d-lines">
    <li data-testid="domain-addon-billing-row">
      <div>
        <b>{t('Domain Add-On', 'Domain-Add-on')}</b>
        <small>
          {paid
            ? t('Your own domains and 5 more subdomains for all apps and game servers', 'Eigene Domains und 5 weitere Subdomains für alle Apps und Gameserver')
            : t(`Free through a partner offer until ${day(grant?.expires_at)}. It ends automatically, no need to cancel.`, `Kostenlos aus einem Partnerangebot bis ${day(grant?.expires_at)}. Es endet von selbst, Sie müssen nichts kündigen.`)}
        </small>
        {paid && (
          <Btn small soft onClick={toggle} disabled={busy} className="mt-2">{busy ? t('One moment…', 'Einen Moment …') : ending ? t('Keep Add-On', 'Add-on behalten') : t('Cancel Add-On', 'Add-on kündigen')}</Btn>
        )}
      </div>
      <span className="d-cost">
        <b>{paid ? <>{price} <span>{t('a month', 'pro Monat')}</span></> : t('Free', 'Kostenlos')}</b>
        <small>{paid ? `${ending ? t('ends', 'endet') : t('next', 'nächste')} ${day(sub?.next_due)}` : t(`then ${price} a month if you subscribe`, `danach ${price} pro Monat, wenn Sie es buchen`)}</small>
      </span>
    </li>
    </ul>
    </>
  );
}
