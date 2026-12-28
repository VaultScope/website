import { useState, type ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { day, daysUntil, euro } from '../../lib/format';
import { useData } from '../../lib/live';
import { period, type Service } from '../../lib/services';
import { grossOf, parseTaxPolicy } from '../../lib/taxPolicy';
import { Cancel } from './Cancel';
import { Def, Defs, Panel } from './index';
import { HandOver } from './Transfer';

/** What a service costs and when it is paid next, and the way to cancel it. */
export function Plan({ service: s, name, plan, onCancelled }: { service: Service; name: string; plan: ReactNode; onCancelled: () => void }) {
  const { data: config } = useData('/storefront/config');
  const [cancelling, setCancelling] = useState(false);
  const [giving, setGiving] = useState(false);
  const trial = s.is_trial ? daysUntil(s.trial_ends_at) : null;
  const trying = trial !== null && trial >= 0;
  const free = !(Number(s.price) > 0);

  return (
    <Panel
      title={t('Plan and price', 'Tarif und Preis')}
      side={
        // A cancellation is taken back at the top of the page.
        !s.cancel_at_period_end && (
          <>
          <button type="button" className="vs-btn-secondary s-btn small" onClick={() => setGiving(true)}>{t('Hand over', 'Übergeben')}</button>
          <button type="button" className="vs-btn-secondary s-btn small" data-danger onClick={() => setCancelling(true)}>{t('Cancel service', 'Dienst kündigen')}</button>
          </>
        )
      }
    >
      <Defs>
        <Def label={t('Plan', 'Tarif')}>{plan}</Def>
        <Def label={t('Price', 'Preis')}>{free ? t('Free', 'Kostenlos') : `${euro(grossOf(Number(s.price), parseTaxPolicy(config)))} ${period(s).text}`}</Def>
        <Def label={s.cancel_at_period_end ? t('Ends', 'Endet') : trying ? t('Free until', 'Kostenlos bis') : t('Next payment', 'Nächste Zahlung')}>{day(trying && !s.cancel_at_period_end ? s.trial_ends_at : s.next_due)}</Def>
      </Defs>
      {giving && <HandOver id={s.id} name={name} onClose={() => setGiving(false)} />}
      {cancelling && <Cancel service={s} name={name} onClose={() => setCancelling(false)} onDone={(mode) => { setCancelling(false); if (mode === 'immediate') onCancelled(); }} />}
    </Panel>
  );
}
