import type { ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { day } from '../../lib/format';
import { isOver, type Service } from '../../lib/services';
import { Btn } from '../site';

export interface Band {
  id: string;
  /** Something is wrong, or stops working soon. */
  warn?: boolean;
  title: string;
  text?: ReactNode;
  act?: ReactNode;
}

/** What someone should know before anything else on the page. Entries that aren't true now are `false`. */
export function Bands({ items }: { items: (Band | false | null | undefined)[] }) {
  const bands = items.filter((b): b is Band => !!b);
  if (!bands.length) return null;
  return (
    <div className="d-grid mb-2.5" style={{ gap: 8 }}>
      {bands.map((b) => (
        <div key={b.id} className="s-band" data-tone={b.warn ? 'warn' : undefined} role={b.warn ? 'alert' : undefined}>
          <div>
            <h2>{b.title}</h2>
            {b.text && <p>{b.text}</p>}
          </div>
          {b.act && <div className="s-btns">{b.act}</div>}
        </div>
      ))}
    </div>
  );
}

/** What can happen to a service of any kind: it ended, is paused, or ends soon. `settings` says where a cancellation is taken back. */
export function lifeOf(s: Service, name: string, settings = t(' in the settings', ' in den Einstellungen')): Band[] {
  const bands: Band[] = [];
  if (isOver(s)) {
    bands.push({ id: 'over', title: t(`${name} has ended`, `${name} ist beendet`), text: t('Its data has been deleted.', 'Die Daten wurden gelöscht.'), act: <Btn small soft href="/dashboard">{t('All services', 'Alle Dienste')}</Btn> });
  } else if (s.status === 'suspended') {
    bands.push(
      s.waits_for_payment
        ? { id: 'paused', warn: true, title: t('Paused because of an unpaid invoice', 'Wegen einer offenen Rechnung pausiert'), text: t('It will start again once the invoice is paid. Your data is still there.', 'Sobald die Rechnung bezahlt ist, läuft der Dienst wieder. Ihre Daten sind noch da.'), act: <Btn small href="/dashboard/billing">{t('Pay now', 'Jetzt bezahlen')}</Btn> }
        : { id: 'paused', warn: true, title: t('Paused by our team', 'Von unserem Team pausiert'), text: t('Please write to support to find out why and how to proceed.', 'Bitte schreiben Sie dem Support, um den Grund und das weitere Vorgehen zu erfahren.'), act: <Btn small soft href={`/dashboard/support/new?service=${s.id}`}>{t('Contact support', 'Support kontaktieren')}</Btn> },
    );
  }
  if (s.cancel_at_period_end && !isOver(s)) {
    bands.push({ id: 'ends', title: s.next_due ? t(`Ends on ${day(s.next_due)}`, `Endet am ${day(s.next_due)}`) : t('Ends with the current period', 'Endet mit dem laufenden Zeitraum'), text: t(`After that, everything on it is deleted. You can undo this cancellation${settings} until then.`, `Danach wird alles darauf gelöscht. Bis dahin können Sie die Kündigung${settings} zurücknehmen.`) });
  }
  return bands;
}
