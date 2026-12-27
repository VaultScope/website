import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { useData } from '../../lib/live';
import { iconOf, NOTICES, setHidden, useClosed, words, type Notice } from '../../lib/notices';
import { problem } from '../../lib/problem';
import { Btn, To } from '../site';
import { useToast } from '../Toast';

/** One notice in its colour, with what can be done about it at the end. */
export function NoticeBox({ notice, meta, children }: { notice: Notice; meta?: ReactNode; children?: ReactNode }) {
  const Icon = iconOf(notice);
  const { title, text, link } = words(notice);
  return (
    <section className="d-notice" data-color={notice.color} aria-label={title}>
      <Icon aria-hidden="true" />
      <div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {meta && <p className="meta">{meta}</p>}
      </div>
      <div className="d-acts">
        {link && <Btn small soft href={link.href}>{link.label}</Btn>}
        {children}
      </div>
    </section>
  );
}

const SHOWN = 2;

/** Above every page: what applies now and was not closed. `support`: our team is looking, and must not hide anything for the customer. */
export function Notices({ support }: { support: boolean }) {
  const { error: failed } = useToast();
  const { data } = useData<Notice[]>(NOTICES, { every: 5 * 60_000 });
  const [closed, close] = useClosed();
  const open = (Array.isArray(data) ? data : []).filter((n) => n.current && !n.hidden && !closed.includes(n.id));
  if (!open.length) return null;
  const never = (notice: Notice) => setHidden(notice, true).catch((e) => failed(problem(e, t('The notification could not be hidden.', 'Die Mitteilung konnte nicht ausgeblendet werden.'))));
  const later = t('Close until you sign in again', 'Bis zur nächsten Anmeldung schließen');
  return (
    <div className="d-notices">
      {open.slice(0, SHOWN).map((n) => (
        <NoticeBox key={n.id} notice={n}>
          {!support && <button type="button" className="d-never" onClick={() => never(n)}>{t('Don’t show again', 'Nicht mehr anzeigen')}</button>}
          <button type="button" className="s-icon" onClick={() => close(n.id)} aria-label={later} title={later}><X aria-hidden="true" /></button>
        </NoticeBox>
      ))}
      {open.length > SHOWN && (
        <To href="/dashboard/notifications" className="d-more">
          {t(`${open.length - SHOWN} more ${open.length - SHOWN === 1 ? 'notification' : 'notifications'}`, `${open.length - SHOWN} weitere ${open.length - SHOWN === 1 ? 'Mitteilung' : 'Mitteilungen'}`)}
        </To>
      )}
    </div>
  );
}
