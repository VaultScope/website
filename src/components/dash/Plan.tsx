import { useState, type ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { day, daysUntil, euro } from '../../lib/format';
import { useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { period, type Service } from '../../lib/services';
import { grossOf, parseTaxPolicy } from '../../lib/taxPolicy';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Cancel, keepService } from './Cancel';
import { Def, Defs, Panel } from './index';

/** What a service costs and when it is paid next, and the way to cancel it. */
export function Plan({ service: s, name, plan, onCancelled }: { service: Service; name: string; plan: ReactNode; onCancelled: () => void }) {
  const { success, error: failed } = useToast();
  const { data: config } = useData('/storefront/config');
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);
  const trial = s.is_trial ? daysUntil(s.trial_ends_at) : null;
  const trying = trial !== null && trial >= 0;
  const free = !(Number(s.price) > 0);

  const keep = async () => {
    setBusy(true);
    try {
      await keepService(s.id);
      success(t(`${name} stays.`, `${name} bleibt bestehen.`));
    } catch (e) {
      failed(problem(e, t('The cancellation could not be taken back.', 'Die Kündigung konnte nicht zurückgenommen werden.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title={t('Plan and price', 'Tarif und Preis')}
      side={
        s.cancel_at_period_end ? (
          <Btn small soft onClick={() => void keep()} disabled={busy}>{t('Take the cancellation back', 'Kündigung zurücknehmen')}</Btn>
        ) : (
          <button type="button" className="vs-btn-secondary s-btn small" data-danger onClick={() => setCancelling(true)}>{t('Cancel service', 'Dienst kündigen')}</button>
        )
      }
    >
      <Defs>
        <Def label={t('Plan', 'Tarif')}>{plan}</Def>
        <Def label={t('Price', 'Preis')}>{free ? t('Free', 'Kostenlos') : `${euro(grossOf(Number(s.price), parseTaxPolicy(config)))} ${period(s).text}`}</Def>
        <Def label={s.cancel_at_period_end ? t('Ends', 'Endet') : trying ? t('Free until', 'Kostenlos bis') : t('Next payment', 'Nächste Zahlung')}>{day(trying && !s.cancel_at_period_end ? s.trial_ends_at : s.next_due)}</Def>
      </Defs>
      {cancelling && <Cancel service={s} name={name} onClose={() => setCancelling(false)} onDone={(mode) => { setCancelling(false); if (mode === 'immediate') onCancelled(); }} />}
    </Panel>
  );
}
