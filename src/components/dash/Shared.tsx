import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { rightsText, SHARED, type SharedServer } from '../../lib/guests';
import { load, useData } from '../../lib/live';
import { ocdPanelLoginUrl } from '../../lib/ocdPanel';
import { problem } from '../../lib/problem';
import { ConfirmModal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Kind, Panel } from './index';

const isGame = (s: SharedServer) => !!s.slug?.startsWith('game-') || s.slug === 'factorio-server';

function useShared() {
  const { success, error: failed } = useToast();
  const { data } = useData<SharedServer[]>(SHARED);
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      await load(SHARED).catch(() => {});
      success(done);
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy(false);
    }
  };
  return { all: Array.isArray(data) ? data : [], busy, run };
}

/** Invitations to servers of others, until they are answered. */
export function Invitations() {
  const { all, busy, run } = useShared();
  return all.filter((s) => !s.accepted).map((s) => (
    <div key={s.id} className="s-band mb-2.5">
      <div>
        <h2>{t(`${s.owner} invites you to ${s.name}`, `${s.owner} lädt Sie zu ${s.name} ein`)}</h2>
        <p>{t('You may use:', 'Sie dürfen nutzen:')} {rightsText(s.rights)}</p>
      </div>
      <div className="s-btns">
        <Btn small disabled={busy} onClick={() => void run(() => api.post(`${SHARED}/${s.id}`), t(`You now have access to ${s.name}.`, `Sie haben jetzt Zugriff auf ${s.name}.`))}>{t('Accept', 'Annehmen')}</Btn>
        <Btn small soft disabled={busy} onClick={() => void run(() => api.delete(`${SHARED}/${s.id}`), t('Invitation declined.', 'Einladung abgelehnt.'))}>{t('Decline', 'Ablehnen')}</Btn>
      </div>
    </div>
  ));
}

/** Servers of others that this account may work on. */
export function Shared() {
  const { all, busy, run } = useShared();
  const [leaving, setLeaving] = useState<SharedServer | null>(null);
  const mine = all.filter((s) => s.accepted);
  if (!mine.length) return null;
  return (
    <Panel title={t('Shared with you', 'Für Sie freigegeben')} className="mt-2.5">
      <ul className="d-lines d-shared">
        {mine.map((s) => (
          <li key={s.id}>
            <div className="d-name">
              <Kind kind={isGame(s) ? 'game' : 'ocd'} slug={s.slug} />
              <div className="min-w-0">
                <b className="d-cut block">{s.name}</b>
                <small className="d-cut">{s.owner}, {rightsText(s.rights)}</small>
              </div>
            </div>
            <span className="d-acts">
              {s.panel_url && <Btn small soft href={ocdPanelLoginUrl(s.panel_url)}>{t('Open in OCD panel', 'Im OCD-Panel öffnen')}</Btn>}
              <button type="button" className="s-icon" onClick={() => setLeaving(s)} aria-label={t(`Give up access to ${s.name}`, `Zugriff auf ${s.name} aufgeben`)} title={t('Give up access', 'Zugriff aufgeben')}><LogOut aria-hidden="true" /></button>
            </span>
          </li>
        ))}
      </ul>
      {leaving && (
        <ConfirmModal
          open
          onClose={() => setLeaving(null)}
          onConfirm={() => void run(() => api.delete(`${SHARED}/${leaving.id}`), t('You no longer have access.', 'Sie haben keinen Zugriff mehr.')).then(() => setLeaving(null))}
          title={t(`Give up access to ${leaving.name}?`, `Zugriff auf ${leaving.name} aufgeben?`)}
          confirmLabel={t('Give up access', 'Zugriff aufgeben')}
          busyLabel={t('One moment…', 'Einen Moment …')}
          busy={busy}
        >
          {t(`${leaving.owner} would have to invite you again.`, `${leaving.owner} müsste Sie dafür erneut einladen.`)}
        </ConfirmModal>
      )}
    </Panel>
  );
}
