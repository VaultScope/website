import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { day, euro, num, time } from '../../lib/format';
import { changed, load, refresh, useData } from '../../lib/live';
import { useLocalePath } from '../../i18n';
import { problem } from '../../lib/problem';
import { classifyService, managePath } from '../../lib/serviceKind';
import { period } from '../../lib/services';
import { LoadError } from '../LoadError';
import { Modal } from '../Modal';
import { Btn, Field } from '../site';
import { useToast } from '../Toast';
import { CopyIcon, Def, Defs, Wait } from './index';
import { Consents, freeConsents, orderConsents } from './legal';

export interface TransferState {
  expires_at: string | null;
  blockers: string[];
  backup_password: boolean;
}

interface Offered {
  name: string;
  plan: string;
  category: string;
  owner: string;
  total: string;
  regular_total: string | null;
  discount_cycles: number | null;
  billing_cycle: string;
  next_due: string | null;
  blocked: boolean;
}

export const transferPath = (id: string) => `/storefront/services/${encodeURIComponent(id)}/transfer`;

/** What has to be settled before the service can go to somebody else. */
const blockerText = (what: string): string =>
  ({
    status: t('The service has to be running normally.', 'Der Dienst muss normal laufen.'),
    cancelled: t('The service is cancelled. Take the cancellation back.', 'Der Dienst ist gekündigt. Nehmen Sie die Kündigung zurück.'),
    trial: t('It is still in its trial period. This works after the first payment.', 'Er ist noch in der Testphase. Nach der ersten Zahlung geht es.'),
    invoice: t('Pay the open invoice for it.', 'Bezahlen Sie die offene Rechnung dafür.'),
    job: t('We are working on it right now. Try again in a few minutes.', 'Wir arbeiten gerade daran. Versuchen Sie es in ein paar Minuten noch einmal.'),
    guests: t('End shared access and withdraw invitations.', 'Entziehen Sie anderen den Zugriff und ziehen Sie Einladungen zurück.'),
    domains: t('Remove your own domains and all but one subdomain.', 'Entfernen Sie eigene Domains und alle Subdomains bis auf eine.'),
    backups: t('Disconnect it from your backup storage.', 'Trennen Sie ihn von Ihrem Backup-Speicher.'),
    forwarding: t('Other services save their backups here. Disconnect them.', 'Andere Dienste speichern hier ihre Backups. Trennen Sie die Verbindung.'),
    firewall: t('Take the firewall off. The new owner sets up their own.', 'Entfernen Sie die Firewall. Der neue Besitzer richtet eine eigene ein.'),
  })[what] ?? t('Something is still open. Contact support.', 'Es ist noch etwas offen. Schreiben Sie dem Support.');

/** The owner's side: a code for whoever takes the service over. */
export function HandOver({ id, name, onClose }: { id: string; name: string; onClose: () => void }) {
  const { success, error: failed } = useToast();
  const path = transferPath(id);
  const { data, error, reload } = useData<TransferState>(path);
  const [password, setPassword] = useState('');
  const [made, setMade] = useState<{ code: string; expires_at: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState('');
  const blockers = data?.blockers ?? [];

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setWrong('');
    try {
      setMade(await api.post<{ code: string; expires_at: string }>(path, { password }));
      setPassword('');
    } catch (reason) {
      setWrong(problem(reason));
    } finally {
      refresh(path);
      setBusy(false);
    }
  };
  const withdraw = async () => {
    setBusy(true);
    try {
      await api.delete(path);
      await load(path).catch(() => {});
      success(t('The code no longer works.', 'Der Code gilt nicht mehr.'));
      onClose();
    } catch (reason) {
      failed(problem(reason));
    } finally {
      setBusy(false);
    }
  };

  const title = t(`Hand over ${name}`, `${name} übergeben`);
  if (made) {
    return (
      <Modal open onClose={onClose} title={title} description={t('Give this code to the new owner. It is shown only once.', 'Geben Sie diesen Code an den neuen Besitzer weiter. Er wird nur einmal angezeigt.')} footer={<Btn onClick={onClose}>{t('Done', 'Fertig')}</Btn>}>
        <Defs>
          <Def label="Code" acts={<CopyIcon text={made.code} what={t('the code', 'Code')} />}><span className="d-code">{made.code}</span></Def>
          <Def label={t('Valid until', 'Gültig bis')}>{time(made.expires_at)}</Def>
        </Defs>
        <p className="s-dim mt-4">{t('They enter it under “New service” in their own account. Until then the service stays with you.', 'Er wird im anderen Konto unter „Neuer Dienst“ eingegeben. Bis dahin bleibt der Dienst bei Ihnen.')}</p>
      </Modal>
    );
  }
  return (
    <Modal open onClose={onClose} busy={busy} title={title}>
      {error && !data ? (
        <LoadError what={t('the transfer', 'die Übergabe')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={2} what={t('Loading', 'Wird geladen')} />
      ) : blockers.length > 0 ? (
        <>
          <p>{data.expires_at ? t('The code can’t be used until this is settled:', 'Der Code lässt sich erst verwenden, wenn das erledigt ist:') : t('This has to be settled first:', 'Das muss vorher erledigt sein:')}</p>
          <ul className="d-points mt-3">{blockers.map((b) => <li key={b}>{blockerText(b)}</li>)}</ul>
          <div className="mt-5 flex justify-end gap-2">
            {data.expires_at && <Btn soft onClick={() => void withdraw()} disabled={busy}>{t('Withdraw the code', 'Code zurückziehen')}</Btn>}
            <Btn onClick={onClose}>{t('Close', 'Schließen')}</Btn>
          </div>
        </>
      ) : (
        <form onSubmit={create} className="grid gap-4">
          <p>{t('The service moves to another VaultScope account with everything on it, and keeps running. You need a code for that, which the new owner enters in their account.', 'Der Dienst zieht mit allem, was darauf liegt, in ein anderes VaultScope-Konto um und läuft dabei weiter. Dafür erstellen Sie einen Code, den der neue Besitzer in seinem Konto eingibt.')}</p>
          <ul className="d-points">
            <li>{t('The new owner pays from the next invoice on. What you have already paid is not refunded.', 'Der neue Besitzer zahlt ab der nächsten Rechnung. Bereits Bezahltes wird nicht erstattet.')}</li>
            <li>{t('You lose access. Your invoices stay in your account.', 'Sie verlieren den Zugriff. Ihre Rechnungen bleiben in Ihrem Konto.')}</li>
            <li>{t('Files, databases and the passwords stored there go along. Remove what is private.', 'Dateien, Datenbanken und dort gespeicherte Passwörter gehen mit. Entfernen Sie, was privat ist.')}</li>
            {data.backup_password && <li>{t('Write down the password of the encrypted backups first. You won’t be able to view it afterwards.', 'Notieren Sie vorher das Passwort der verschlüsselten Backups. Danach können Sie es nicht mehr ansehen.')}</li>}
          </ul>
          {data.expires_at && <p className="s-note">{t(`There is a code already, valid until ${time(data.expires_at)}. A new one replaces it.`, `Es gibt schon einen Code, gültig bis ${time(data.expires_at)}. Ein neuer ersetzt ihn.`)}</p>}
          <Field label={t('Password of your account', 'Passwort Ihres Kontos')}>
            <input className="vs-input w-full" type="password" required maxLength={256} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {wrong && <p role="alert" className="s-wrong !mx-0">{wrong}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {data.expires_at && <Btn soft onClick={() => void withdraw()} disabled={busy}>{t('Withdraw the code', 'Code zurückziehen')}</Btn>}
            <Btn type="submit" disabled={busy || !password}>{busy ? t('One moment…', 'Einen Moment …') : t('Create code', 'Code erstellen')}</Btn>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** The other side: enter a code, see what it is and what it costs, and agree. */
export function TakeOver({ onClose }: { onClose: () => void }) {
  const { success } = useToast();
  const navigate = useNavigate();
  const localePath = useLocalePath();
  const [code, setCode] = useState('');
  const [offered, setOffered] = useState<Offered | null>(null);
  const [given, setGiven] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState('');

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setWrong('');
    try {
      await work();
    } catch (reason) {
      setWrong(problem(reason));
    } finally {
      setBusy(false);
    }
  };
  const look = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => setOffered(await api.post<Offered>('/storefront/transfers/look', { code: code.trim() })));
  };

  if (!offered) {
    return (
      <Modal open onClose={onClose} busy={busy} title={t('Take over a service', 'Dienst übernehmen')} description={t('You get the code from the current owner. Nothing happens until you agree to the price.', 'Den Code bekommen Sie vom bisherigen Besitzer. Es passiert nichts, bevor Sie dem Preis zustimmen.')}>
        <form onSubmit={look} className="grid gap-4">
          <Field label="Code">
            <input className="vs-input d-code w-full" required maxLength={60} placeholder="XXXX-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} data-autofocus />
          </Field>
          {wrong && <p role="alert" className="s-wrong !mx-0">{wrong}</p>}
          <div className="flex justify-end gap-2">
            <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
            <Btn type="submit" disabled={busy || !code.trim()}>{busy ? t('One moment…', 'Einen Moment …') : t('Continue', 'Weiter')}</Btn>
          </div>
        </form>
      </Modal>
    );
  }

  const free = !(Number(offered.total) > 0) && !offered.regular_total;
  const every = period({ billing_cycle: offered.billing_cycle }).text;
  const price = `${euro(offered.total)} ${every}`;
  const texts = free ? freeConsents() : orderConsents();
  const accept = () => run(async () => {
    const { id } = await api.post<{ id: string }>('/storefront/transfers/accept', { code: code.trim(), total: offered.total, agreed: true });
    await load('/storefront/services').catch(() => {});
    changed('/storefront/billing');
    success(t(`${offered.name} is now yours.`, `${offered.name} gehört jetzt Ihnen.`));
    onClose();
    navigate(localePath(managePath(classifyService({ product_category: offered.category }), id)));
  });
  return (
    <Modal open onClose={onClose} busy={busy} title={t(`Take over ${offered.name}`, `${offered.name} übernehmen`)} description={t(`From ${offered.owner}`, `Von ${offered.owner}`)}>
      <Defs>
        <Def label={t('Plan', 'Tarif')}>{offered.plan}</Def>
        <Def label={t('Price', 'Preis')}>
          {free ? t('Free', 'Kostenlos') : price}
          {offered.regular_total && (
            <small className="s-dim block">
              {offered.discount_cycles
                ? t(`With a discount for ${num(offered.discount_cycles)} more ${offered.discount_cycles === 1 ? 'payment' : 'payments'}, then ${euro(offered.regular_total)}`, `Mit Rabatt für ${offered.discount_cycles === 1 ? 'eine weitere Zahlung' : `${num(offered.discount_cycles)} weitere Zahlungen`}, danach ${euro(offered.regular_total)}`)
                : t(`Instead of ${euro(offered.regular_total)}`, `Statt ${euro(offered.regular_total)}`)}
            </small>
          )}
        </Def>
        {!free && <Def label={t('Your first payment', 'Ihre erste Zahlung')}>{day(offered.next_due)}</Def>}
      </Defs>
      {offered.blocked ? (
        <>
          <p className="mt-4">{t('The current owner still has to settle something before you can take this service over. They can see what it is in the settings of the service.', 'Der bisherige Besitzer muss noch etwas erledigen, bevor Sie den Dienst übernehmen können. Was es ist, steht bei ihm in den Einstellungen des Dienstes.')}</p>
          <div className="mt-5 flex justify-end"><Btn onClick={onClose}>{t('Close', 'Schließen')}</Btn></div>
        </>
      ) : (
        <>
          <p className="my-4">{t('The current owner knows the passwords used so far. Change them after the transfer, in the software that runs there too.', 'Der bisherige Besitzer kennt die bisherigen Passwörter. Ändern Sie sie nach der Übernahme, auch in der Software, die dort läuft.')}</p>
          <Consents texts={texts} given={given} onChange={setGiven} />
          {wrong && <p role="alert" className="s-wrong !mx-0 mt-4">{wrong}</p>}
          <div className="d-save">
            <Btn onClick={() => void accept()} disabled={busy || !texts.every((_, i) => given[i])}>
              {busy ? t('One moment…', 'Einen Moment …') : free ? t('Take over', 'Übernehmen') : `${t('Take over with obligation to pay', 'Zahlungspflichtig übernehmen')} (${price})`}
            </Btn>
          </div>
        </>
      )}
    </Modal>
  );
}
