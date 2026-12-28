import { CircleHelp } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { KEYS } from '../../lib/apiKeys';
import { put, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { Btn } from '../site';
import { useToast } from '../Toast';

/** What a key or an app wants to do, and may not without a yes. */
export interface Approval {
  id: string;
  key_name: string;
  action: string;
  service_id: string | null;
  service_name: string | null;
  subject: string;
  created_at: string;
  expires_at: string;
}

export const APPROVALS = `${KEYS}/approvals`;

function words({ key_name: who, action, service_name: service, subject: what }: Approval): string {
  const it = service ?? '';
  switch (action) {
    case 'delete': return t(`${who} wants to delete ${it}`, `${who} möchte ${it} löschen`);
    case 'cancel': return t(`${who} wants to cancel ${it}`, `${who} möchte ${it} kündigen`);
    case 'cancel_now': return t(`${who} wants to cancel and delete ${it} immediately`, `${who} möchte ${it} sofort kündigen und löschen`);
    case 'reinstall': return t(`${who} wants to reinstall ${it}`, `${who} möchte ${it} neu installieren`);
    case 'restore_snapshot': return t(`${who} wants to reset ${it} to a snapshot`, `${who} möchte ${it} auf einen Snapshot zurücksetzen`);
    case 'delete_snapshot': return t(`${who} wants to delete a snapshot of ${it}`, `${who} möchte einen Snapshot von ${it} löschen`);
    case 'restore_backup': return t(`${who} wants to restore a backup of ${it}`, `${who} möchte ein Backup von ${it} wiederherstellen`);
    case 'delete_backup': return t(`${who} wants to delete a backup of ${it}`, `${who} möchte ein Backup von ${it} löschen`);
    case 'delete_database': return t(`${who} wants to delete a database of ${it}`, `${who} möchte eine Datenbank von ${it} löschen`);
    case 'delete_files': return t(`${who} wants to delete files of ${it}: ${what}`, `${who} möchte Dateien von ${it} löschen: ${what}`);
    case 'delete_domain': return t(`${who} wants to remove the domain ${what}`, `${who} möchte die Domain ${what} entfernen`);
    case 'delete_group': return t(`${who} wants to delete the group ${what}`, `${who} möchte die Gruppe ${what} löschen`);
    case 'order': return t(`${who} wants to order ${what || 'a product'}`, `${who} möchte ${what || 'ein Produkt'} bestellen`);
    case 'order_domains': return t(`${who} wants to order the domain add-on`, `${who} möchte das Domain-Paket bestellen`);
    case 'pay': return t(`${who} wants to pay invoice ${what}`, `${who} möchte die Rechnung ${what} bezahlen`);
    case 'migrate': return t(`${who} wants to move apps`, `${who} möchte Apps umziehen`);
    default: return t(`${who} wants to delete something in your account`, `${who} möchte etwas in Ihrem Konto löschen`);
  }
}

/** What can't be taken back, or what it costs. */
function meaning(action: string): string {
  if (action === 'cancel') return t('It then ends with the paid period.', 'Der Dienst endet dann mit dem bezahlten Zeitraum.');
  if (action === 'order' || action === 'order_domains' || action === 'pay') return t('This can cost money.', 'Das kann etwas kosten.');
  if (action === 'migrate') return t('They are offline in the meantime.', 'Sie sind währenddessen nicht erreichbar.');
  return t('Data is lost for good.', 'Dabei gehen Daten endgültig verloren.');
}

/** Above every page, while something waits. The same request then goes through once. */
export function Approvals() {
  const { success, error: failed } = useToast();
  const { data } = useData<Approval[]>(APPROVALS, { every: 20_000 });
  const [busy, setBusy] = useState('');
  const open = Array.isArray(data) ? data : [];
  // The link that a program shows its user.
  const [query] = useSearchParams();
  const asked = query.get('approval');
  const [answered, setAnswered] = useState('');
  const gone = !!asked && Array.isArray(data) && asked !== answered && !open.some((it) => it.id === asked);
  if (!open.length && !gone) return null;

  const answer = async (it: Approval, yes: boolean) => {
    if (busy) return;
    setBusy(it.id);
    try {
      await api.post(`${APPROVALS}/${it.id}/${yes ? 'allow' : 'refuse'}`, {});
      if (yes) success(t(`Allowed once. ${it.key_name} now has to try again.`, `Einmal erlaubt. ${it.key_name} muss es jetzt noch einmal versuchen.`));
      setAnswered(it.id);
      put<Approval[]>(APPROVALS, (all) => all.filter((one) => one.id !== it.id));
    } catch (e) {
      failed(problem(e, t('That didn’t work.', 'Das hat nicht geklappt.')));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="d-notices">
      {gone && (
        <section className="d-notice" data-color="gray">
          <CircleHelp aria-hidden="true" />
          <div>
            <h2>{t('This request is no longer waiting', 'Diese Anfrage wartet nicht mehr')}</h2>
            <p>{t('It was answered, or it is older than 15 minutes. The app can ask again.', 'Sie wurde beantwortet oder ist älter als 15 Minuten. Die App kann noch einmal fragen.')}</p>
          </div>
        </section>
      )}
      {open.map((it) => (
        <section key={it.id} className="d-notice" data-color="amber" aria-label={words(it)} aria-live="polite">
          <CircleHelp aria-hidden="true" />
          <div>
            <h2>{words(it)}</h2>
            <p>{meaning(it.action)} {t('Only allow it if you asked for this.', 'Erlauben Sie es nur, wenn Sie das so wollten.')}</p>
          </div>
          <div className="d-acts">
            <button type="button" className="d-never" disabled={!!busy} onClick={() => void answer(it, false)}>{t('Refuse', 'Ablehnen')}</button>
            <Btn small soft disabled={!!busy} onClick={() => void answer(it, true)}>{t('Allow once', 'Einmal erlauben')}</Btn>
          </div>
        </section>
      ))}
    </div>
  );
}
