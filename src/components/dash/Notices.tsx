import { ChevronDown, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { STATUS_PAGE } from '../../lib/docsSite';
import { useData } from '../../lib/live';
import { time } from '../../lib/format';
import { iconOf, NOTICES, setHidden, useAffected, useClosed, words, type Notice } from '../../lib/notices';
import { problem } from '../../lib/problem';
import { Btn, To } from '../site';
import { useToast } from '../Toast';
import { Bands } from './Bands';

/**
 * One notice in its colour, with what can be done about it at the end. `folds`: on phones only its
 * title stands there until it is tapped, so that the page below isn't pushed away.
 */
export function NoticeBox({ notice, meta, folds, children }: { notice: Notice; meta?: ReactNode; folds?: boolean; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const Icon = iconOf(notice);
  const { title, text, link } = words(notice);
  return (
    <section className="d-notice" data-color={notice.color} data-folded={folds && !open ? '' : undefined} aria-label={title}>
      <Icon aria-hidden="true" />
      <div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {meta && <p className="meta">{meta}</p>}
      </div>
      {folds && (
        <button type="button" className="d-unfold" aria-expanded={open} aria-label={title} onClick={() => setOpen(!open)}><ChevronDown aria-hidden="true" /></button>
      )}
      <div className="d-acts">
        {link && <Btn small soft href={link.href}>{link.label}</Btn>}
        {children}
      </div>
    </section>
  );
}

const SHOWN = 2;

/** On the page of a service: maintenance and outages that concern it, even if they were closed above the pages. `rest`: without what stands there anyway. */
export function Affected({ service, rest }: { service: string; rest?: boolean }) {
  const { notices, down } = useAffected(service);
  const [closed] = useClosed();
  return (
    <Bands
      items={[
        !!down && {
          id: 'down',
          warn: true,
          title: t('Our server isn’t responding', 'Unser Server antwortet nicht'),
          text: t(`The machine this service runs on has not responded since ${time(down)}. This page updates by itself.`, `Die Maschine, auf der dieser Dienst läuft, antwortet seit ${time(down)} nicht. Diese Seite aktualisiert sich von selbst.`),
          act: <Btn small soft href={STATUS_PAGE}>{t('Service status', 'Service-Status')}</Btn>,
        },
        ...notices.filter((n) => !rest || n.hidden || closed.includes(n.id)).map((n) => {
          const { title, text, link } = words(n);
          return { id: n.id, warn: n.color === 'red', soon: n.color === 'amber', title, text, act: link ? <Btn small soft href={link.href}>{link.label}</Btn> : undefined };
        }),
      ]}
    />
  );
}

/** Above every page: what applies now and was not closed. `support`: our team is looking, and must not hide anything for the customer. `service`: its page is open, and shows its own notices itself. */
export function Notices({ support, service }: { support: boolean; service?: string }) {
  const { error: failed } = useToast();
  const { data } = useData<Notice[]>(NOTICES, { every: 5 * 60_000 });
  const [closed, close] = useClosed();
  const { notices: below } = useAffected(service);
  const open = (Array.isArray(data) ? data : []).filter((n) => n.current && !n.hidden && !closed.includes(n.id) && !below.some((b) => b.id === n.id));
  if (!open.length) return null;
  const never = (notice: Notice) => setHidden(notice, true).catch((e) => failed(problem(e, t('The notification could not be hidden.', 'Die Mitteilung konnte nicht ausgeblendet werden.'))));
  const later = t('Close until you sign in again', 'Bis zur nächsten Anmeldung schließen');
  return (
    <div className="d-notices">
      {open.slice(0, SHOWN).map((n) => (
        <NoticeBox key={n.id} notice={n} folds={n.color !== 'red' && !!(n.link || !support || words(n).text)}>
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
