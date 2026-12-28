import { useState, type FormEvent } from 'react';
import { Pencil, UserMinus } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { ago } from '../../lib/format';
import { eventText, rights, rightsText, type Guest, type Right } from '../../lib/guests';
import { changed, load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { LoadError } from '../LoadError';
import { ConfirmModal, Modal } from '../Modal';
import { Btn, Field } from '../site';
import { useToast } from '../Toast';
import { Fold, Many, Panel, Wait } from './index';

/** Who else may work on this server, and what was done there. */
export function Guests({ id, name, game }: { id: string; name: string; game: boolean }) {
  const { success, error: failed } = useToast();
  const path = `/storefront/ocd/instances/${id}/guests`;
  const { data, error, reload } = useData<Guest[]>(path);
  const [form, setForm] = useState<{ guest?: Guest; email: string; rights: Right[] } | null>(null);
  const [ending, setEnding] = useState<Guest | null>(null);
  const [busy, setBusy] = useState(false);
  const all = Array.isArray(data) ? data : [];

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      const done = await work();
      await load(path).catch(() => {});
      changed(`/storefront/ocd/instances/${id}/panel-activity`);
      success(done);
      setForm(null);
      setEnding(null);
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy(false);
    }
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    void run(async () => {
      if (form.guest) {
        await api.put(`${path}/${form.guest.id}`, { rights: form.rights });
        return t(`Permissions for ${form.guest.email} saved.`, `Berechtigungen für ${form.guest.email} gespeichert.`);
      }
      const email = form.email.trim();
      await api.post(path, { email, rights: form.rights });
      return t(`Invitation sent to ${email}.`, `Einladung an ${email} gesendet.`);
    });
  };

  return (
    <Panel
      title={t('Shared access', 'Zugriff für andere')}
      text={t('Invited people work in the OCD panel with their own VaultScope account. Your account and your other services stay private.', 'Eingeladene arbeiten mit ihrem eigenen VaultScope-Konto im OCD-Panel. Ihr Konto und Ihre anderen Dienste bleiben privat.')}
      side={all.length < 10 && <Btn small soft onClick={() => setForm({ email: '', rights: ['console'] })}>{t('Invite', 'Einladen')}</Btn>}
    >
      {error && !data ? (
        <LoadError what={t('who has access', 'die Zugriffe')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={1} what={t('Loading who has access', 'Die Zugriffe werden geladen')} />
      ) : all.length > 0 ? (
        <ul className="d-lines">
          {all.map((g) => (
            <li key={g.id}>
              <div>
                <b className="d-cut block">{g.email}</b>
                <small>{!g.accepted_at && t('Invited. ', 'Eingeladen. ')}{rightsText(g.rights)}</small>
              </div>
              <span className="d-acts">
                <button type="button" className="s-icon" onClick={() => setForm({ guest: g, email: g.email, rights: g.rights })} aria-label={t(`Edit permissions for ${g.email}`, `Berechtigungen für ${g.email} bearbeiten`)} title={t('Edit permissions', 'Berechtigungen bearbeiten')}><Pencil aria-hidden="true" /></button>
                <button type="button" className="s-icon" onClick={() => setEnding(g)} aria-label={t(`Remove access for ${g.email}`, `Zugriff von ${g.email} entziehen`)} title={t('Remove access', 'Zugriff entziehen')}><UserMinus aria-hidden="true" /></button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <Fold label={t('Activity in the OCD panel', 'Aktivitäten im OCD-Panel')}><Log id={id} /></Fold>

      {form && (
        <Modal open onClose={() => setForm(null)} busy={busy} title={form.guest ? t('Edit permissions', 'Berechtigungen bearbeiten') : t(`Invite someone to ${name}`, `Zu ${name} einladen`)} description={form.guest?.email}>
          <form onSubmit={save} className="grid gap-5">
            {!form.guest && (
              <Field label={t('Email address', 'E-Mail-Adresse')}>
                <input className="vs-input w-full" type="email" required maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} data-autofocus autoComplete="off" />
                <small className="s-note mt-1.5 block">{t('The person accepts the invitation in the dashboard with a VaultScope account under this address. An account is free.', 'Die Person nimmt die Einladung im Dashboard an, mit einem VaultScope-Konto unter dieser Adresse. Ein Konto ist kostenlos.')}</small>
              </Field>
            )}
            <Many label={t('Permissions', 'Berechtigungen')} value={form.rights} onChange={(next) => setForm({ ...form, rights: next as Right[] })} items={rights(game)} />
            {form.rights.includes('files') && <p className="s-note">{t('Files can contain passwords and access keys.', 'Dateien können Passwörter und Zugangsschlüssel enthalten.')}</p>}
            <div className="flex justify-end gap-2">
              <Btn soft onClick={() => setForm(null)} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
              <Btn type="submit" disabled={busy || !form.rights.length || (!form.guest && !form.email.trim())}>{busy ? t('One moment…', 'Einen Moment …') : form.guest ? t('Save', 'Speichern') : t('Send invitation', 'Einladung senden')}</Btn>
            </div>
          </form>
        </Modal>
      )}
      {ending && (
        <ConfirmModal
          open
          onClose={() => setEnding(null)}
          onConfirm={() => void run(async () => { await api.delete(`${path}/${ending.id}`); return ending.accepted_at ? t(`${ending.email} no longer has access.`, `${ending.email} hat keinen Zugriff mehr.`) : t('Invitation withdrawn.', 'Einladung zurückgezogen.'); })}
          title={ending.accepted_at ? t('Remove access?', 'Zugriff entziehen?') : t('Withdraw the invitation?', 'Einladung zurückziehen?')}
          confirmLabel={ending.accepted_at ? t('Remove access', 'Zugriff entziehen') : t('Withdraw', 'Zurückziehen')}
          busyLabel={t('One moment…', 'Einen Moment …')}
          busy={busy}
        >
          {ending.accepted_at
            ? t(`${ending.email} loses access immediately. Passwords this person has seen in files stay valid until you change them.`, `${ending.email} verliert sofort den Zugriff. Passwörter, die diese Person in Dateien gesehen hat, gelten weiter, bis Sie sie ändern.`)
            : t(`${ending.email} can no longer accept it.`, `${ending.email} kann sie dann nicht mehr annehmen.`)}
        </ConfirmModal>
      )}
    </Panel>
  );
}

interface Entry {
  id: string;
  event: string;
  by?: string | null;
  at: string;
  what?: string | null;
}

function Log({ id }: { id: string }) {
  const { data, error, reload } = useData<Entry[]>(`/storefront/ocd/instances/${id}/panel-activity`);
  const [more, setMore] = useState(false);
  if (error && !data) return <LoadError what={t('the activity', 'die Aktivitäten')} onRetry={reload} />;
  if (!data) return <Wait rows={3} what={t('Loading activity', 'Die Aktivitäten werden geladen')} />;
  if (!data.length) return <p className="s-dim">{t('Nothing has happened there yet.', 'Dort ist noch nichts passiert.')}</p>;
  return (
    <>
      <ul className="d-lines">
        {data.slice(0, more ? undefined : 8).map((e) => (
          <li key={e.id}>
            <div>
              <b>{eventText(e.event)}</b>
              <small>{e.by ?? t('Dashboard or VaultScope', 'Dashboard oder VaultScope')}, {ago(e.at)}</small>
            </div>
            {e.what && <span className="d-code d-cut">{e.what}</span>}
          </li>
        ))}
      </ul>
      {!more && data.length > 8 && <Btn small soft className="mt-2" onClick={() => setMore(true)}>{t('Show more', 'Mehr anzeigen')}</Btn>}
    </>
  );
}
