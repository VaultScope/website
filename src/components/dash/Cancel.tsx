import { useState } from 'react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { day } from '../../lib/format';
import { changed, load } from '../../lib/live';
import { problem } from '../../lib/problem';
import { Modal, Retype, retyped } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Pick } from './index';

type Mode = 'end_of_period' | 'immediate';

const reasons = (): [string, string][] => [
  ['project_finished', t('I don’t need it any more', 'Ich brauche den Dienst nicht mehr')],
  ['switching_provider', t('I’m moving to another provider', 'Ich wechsle zu einem anderen Anbieter')],
  ['too_expensive', t('It is too expensive', 'Er ist mir zu teuer')],
  ['technical_issues', t('Technical problems or missing features', 'Technische Probleme oder fehlende Funktionen')],
  ['temporary_pause', t('I only need a break', 'Ich brauche nur eine Pause')],
  ['other', t('Something else', 'Etwas anderes')],
];

/**
 * Cancelling a service, in the two ways the Hosting Terms name: at the end of the period, or
 * immediately. Both delete everything on it, so that has to be confirmed.
 */
export function Cancel({ service, name, onClose, onDone }: { service: { id: string; next_due?: string | null; is_trial?: boolean }; name: string; onClose: () => void; onDone: (mode: Mode) => void }) {
  const { success } = useToast();
  const [mode, setMode] = useState<Mode>('end_of_period');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [typed, setTyped] = useState('');
  const sure = agreed && (mode !== 'immediate' || retyped(name, typed));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const until = service.next_due ? day(service.next_due) : '';

  const cancel = async () => {
    if (!sure || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.post(`/storefront/services/${encodeURIComponent(service.id)}/cancel`, { mode, reason: reason || undefined, feedback: feedback.trim() || undefined });
      await load(`/storefront/services/${service.id}`).catch(() => {});
      changed('/storefront/services');
      changed('/storefront/billing');
      success(
        mode === 'immediate'
          ? t(`${name} has ended. Its data is being deleted.`, `${name} ist beendet. Die Daten werden gelöscht.`)
          : until
            ? t(`${name} ends on ${until}.`, `${name} endet am ${until}.`)
            : t(`${name} ends with the current period.`, `${name} endet mit dem laufenden Zeitraum.`),
      );
      onDone(mode);
    } catch (e) {
      setError(problem(e, t('The cancellation did not go through. Please contact support.', 'Die Kündigung konnte nicht durchgeführt werden. Bitte wenden Sie sich an den Support.')));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      title={t(`Cancel ${name}`, `${name} kündigen`)}
      footer={
        <>
          <button type="button" className="vs-btn-secondary s-btn" onClick={onClose} disabled={busy}>{t('Keep the service', 'Dienst behalten')}</button>
          <button type="button" className="vs-btn-secondary s-btn" data-danger onClick={() => void cancel()} disabled={!sure || busy}>
            {busy ? t('One moment…', 'Einen Moment …') : mode === 'immediate' ? t('Cancel now', 'Jetzt kündigen') : t('Cancel at period end', 'Zum Laufzeitende kündigen')}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="d-picks" role="radiogroup" aria-label={t('When it ends', 'Wann der Dienst endet')}>
          <Pick
            name="cancel"
            value="end_of_period"
            checked={mode === 'end_of_period'}
            onChange={() => setMode('end_of_period')}
            title={t('At period end', 'Zum Laufzeitende')}
            text={until ? t(`It runs until ${until}. No more payments.`, `Läuft bis zum ${until}. Keine weiteren Zahlungen.`) : t('It runs until the end of the period. No more payments.', 'Läuft bis zum Ende der Laufzeit. Keine weiteren Zahlungen.')}
          />
          <Pick
            name="cancel"
            value="immediate"
            checked={mode === 'immediate'}
            onChange={() => setMode('immediate')}
            title={t('Immediately', 'Sofort')}
            text={t('It ends now, and its data is deleted right away.', 'Endet jetzt, und die Daten werden sofort gelöscht.')}
          />
        </div>
        <p className="s-dim">
          {mode === 'immediate'
            ? t('All files, credentials and settings of this service will be deleted now. Download any backups you still need first.', 'Alle Dateien, Zugangsdaten und Einstellungen dieses Dienstes werden jetzt gelöscht. Laden Sie vorher alle Backups herunter, die Sie noch brauchen.')
            : t('After that, all files, credentials and settings of this service will be deleted. Download any backups you still need before then.', 'Danach werden alle Dateien, Zugangsdaten und Einstellungen dieses Dienstes gelöscht. Laden Sie bis dahin alle Backups herunter, die Sie noch brauchen.')}
        </p>
        <div className="d-form">
          <div className="s-field">
            <label htmlFor="cancel-reason">{t('Reason', 'Grund')}<small> (optional)</small></label>
            <select id="cancel-reason" className="vs-input w-full" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">{t('Please select', 'Bitte wählen')}</option>
              {reasons().map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
          </div>
          <div className="s-field">
            <label htmlFor="cancel-feedback">{t('What could we do better?', 'Was können wir besser machen?')}<small> (optional)</small></label>
            <input id="cancel-feedback" className="vs-input w-full" value={feedback} maxLength={1000} onChange={(e) => setFeedback(e.target.value)} />
          </div>
        </div>
        <label className="s-check">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>{t('I understand that this permanently ends my service and deletes all data stored on it.', 'Mir ist klar, dass mein Dienst damit endgültig beendet wird und alle darauf gespeicherten Daten gelöscht werden.')}</span>
        </label>
        {mode === 'immediate' && <Retype name={name} value={typed} onChange={setTyped} />}
        {error && <p role="alert" className="s-wrong !mx-0">{error}</p>}
      </div>
    </Modal>
  );
}

/** Takes a cancellation back, as long as the service still runs. */
export function Keep({ id, name }: { id: string; name: string }) {
  const { success, error: failed } = useToast();
  const [busy, setBusy] = useState(false);
  const keep = async () => {
    setBusy(true);
    try {
      await api.post(`/storefront/services/${encodeURIComponent(id)}/uncancel`, {});
      await load(`/storefront/services/${id}`).catch(() => {});
      changed('/storefront/services');
      changed('/storefront/billing');
      success(t(`${name} will remain active.`, `${name} bleibt bestehen.`));
    } catch (e) {
      failed(problem(e, t('The cancellation could not be undone.', 'Die Kündigung konnte nicht zurückgenommen werden.')));
    } finally {
      setBusy(false);
    }
  };
  return <Btn small soft onClick={() => void keep()} disabled={busy}>{t('Undo cancellation', 'Kündigung zurücknehmen')}</Btn>;
}
