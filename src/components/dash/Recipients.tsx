import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { put, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { PROFILE, type Profile } from '../../lib/profile';
import { Btn, To } from '../site';
import { useToast } from '../Toast';
import { Ask } from './Ask';
import { Panel } from './index';

interface Recipient {
  id: string;
  email: string;
  verified?: boolean;
}
const RECIPIENTS = '/storefront/profile/billing-emails';
/** As many as the API takes. */
const MOST = 5;

/** Who gets the invoices by email. Only companies can name others than themselves. */
export function Recipients() {
  const { success, error: failed } = useToast();
  const { data: me } = useData<Profile>(PROFILE);
  const company = !!me?.company;
  const { data } = useData<Recipient[]>(company ? RECIPIENTS : null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  if (!me) return null;
  const others = company && Array.isArray(data) ? data : [];
  const sent = (to: string) => success(t(`We sent a link to ${to}. Invoices will also be sent there once it has been opened.`, `Wir haben einen Link an ${to} geschickt. Sobald er geöffnet wurde, gehen die Rechnungen auch dorthin.`));

  const run = async (id: string, work: () => Promise<unknown>, wrong: string) => {
    setBusy(id);
    try {
      await work();
    } catch (e) {
      failed(problem(e, wrong));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel
      title={t('Invoices by email', 'Rechnungen per E-Mail')}
      side={company && others.length < MOST && <Btn small soft onClick={() => setAdding(true)}>{t('Add', 'Hinzufügen')}</Btn>}
    >
      {!company ? (
        <p className="s-dim">
          {t(`They go to ${me.email}. Companies can add more recipients: `, `Sie gehen an ${me.email}. Unternehmen können weitere Empfänger hinzufügen: `)}
          <To href="/dashboard/profile" className="s-link">{t('enter your company', 'Unternehmen eintragen')}</To>
        </p>
      ) : (
        <ul className="d-lines">
          <li>
            <div>
              <b>{me.email}</b>
              <small>{t('Your account address', 'Die Adresse Ihres Kontos')}</small>
            </div>
          </li>
          {others.map((r) => (
            <li key={r.id}>
              <div>
                <b>{r.email}</b>
                {!r.verified && <small>{t('Receives invoices once the link in our email has been opened.', 'Erhält Rechnungen, sobald der Link in unserer E-Mail geöffnet wurde.')}</small>}
              </div>
              <span className="d-acts">
                {!r.verified && (
                  <Btn
                    small
                    soft
                    disabled={busy === r.id}
                    onClick={() => run(r.id, async () => { await api.post(`${RECIPIENTS}/${r.id}/resend`); sent(r.email); }, t('The email could not be sent.', 'Die E-Mail konnte nicht gesendet werden.'))}
                  >
                    {t('Resend', 'Erneut senden')}
                  </Btn>
                )}
                <button
                  type="button"
                  className="s-icon"
                  disabled={busy === r.id}
                  aria-label={t(`Remove ${r.email}`, `${r.email} entfernen`)}
                  title={t('Remove', 'Entfernen')}
                  onClick={() => run(r.id, async () => { await api.delete(`${RECIPIENTS}/${r.id}`); put<Recipient[]>(RECIPIENTS, (all) => all.filter((o) => o.id !== r.id)); }, t('The address could not be removed.', 'Die Adresse konnte nicht entfernt werden.'))}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {adding && (
        <Ask
          title={t('Add a recipient', 'Empfänger hinzufügen')}
          text={t('Receives every invoice as a PDF in addition to you.', 'Erhält jede Rechnung als PDF, zusätzlich zu Ihnen.')}
          act={t('Add', 'Hinzufügen')}
          doing={t('Adding…', 'Wird hinzugefügt …')}
          failed={t('The address could not be added.', 'Die Adresse konnte nicht hinzugefügt werden.')}
          fields={[{
            key: 'email',
            label: t('Email address', 'E-Mail-Adresse'),
            type: 'email',
            empty: t('Enter an email address.', 'Bitte geben Sie eine E-Mail-Adresse ein.'),
            check: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? undefined : t('Enter a valid email address.', 'Bitte geben Sie eine gültige E-Mail-Adresse ein.')),
          }]}
          onClose={() => setAdding(false)}
          onSubmit={async ({ email }) => {
            const added = await api.post<Recipient>(RECIPIENTS, { email: email.trim() });
            put<Recipient[]>(RECIPIENTS, (all) => [...all.filter((r) => r.id !== added.id), added]);
            setAdding(false);
            sent(added.email);
          }}
        />
      )}
    </Panel>
  );
}
