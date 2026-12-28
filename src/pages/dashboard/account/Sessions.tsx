import { useState } from 'react';
import { Panel, Wait } from '../../../components/dash';
import { LoadError } from '../../../components/LoadError';
import { ConfirmModal } from '../../../components/Modal';
import { Btn } from '../../../components/site';
import { useToast } from '../../../components/Toast';
import { language, t } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { ago, day } from '../../../lib/format';
import { put, useData } from '../../../lib/live';
import { problem } from '../../../lib/problem';
import { Frame } from './Frame';

const SESSIONS = '/storefront/sessions';

export interface Session {
  id: string;
  current: boolean;
  method: string | null;
  browser: string | null;
  system: string | null;
  ip: string | null;
  country: string | null;
  created_at: string;
  used_at: string | null;
}

const device = (s: Session) => {
  if (s.method === 'support') return t('VaultScope support', 'VaultScope-Support');
  if (s.browser && s.system) return t(`${s.browser} on ${s.system}`, `${s.browser} unter ${s.system}`);
  return s.browser ?? s.system ?? t('Unknown device', 'Unbekanntes Gerät');
};

function country(code: string): string {
  try {
    return new Intl.DisplayNames([language()], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

const place = (s: Session) => [s.ip, s.country && country(s.country)].filter(Boolean).join(', ');

function since(s: Session): string {
  const on = day(s.created_at);
  if (s.method === 'support') return t(`Our team accessed your account on ${on}.`, `Unser Team hat am ${on} auf Ihr Konto zugegriffen.`);
  if (s.method === 'passkey') return t(`Signed in with a passkey on ${on}`, `Mit einem Passkey angemeldet am ${on}`);
  if (s.method === 'password') return t(`Signed in with your password on ${on}`, `Mit dem Passwort angemeldet am ${on}`);
  return t(`Signed in on ${on}`, `Angemeldet am ${on}`);
}

/** /dashboard/profile/sessions: where the account is signed in, and signing out there. */
export function Sessions() {
  const { success, error: failed } = useToast();
  const { data, error, loading, reload } = useData<Session[]>(SESSIONS);
  const [ending, setEnding] = useState<Session | 'others' | null>(null);
  const [busy, setBusy] = useState(false);
  const all = Array.isArray(data) ? [...data].sort((a, b) => Number(b.current) - Number(a.current)) : [];
  const others = all.filter((s) => !s.current);

  const end = async () => {
    if (!ending || busy) return;
    setBusy(true);
    try {
      await api.delete(ending === 'others' ? SESSIONS : `${SESSIONS}/${ending.id}`);
      put<Session[]>(SESSIONS, (known) => known.filter((s) => (ending === 'others' ? s.current : s.id !== ending.id)));
      success(ending === 'others' ? t('All other devices have been signed out.', 'Alle anderen Geräte sind abgemeldet.') : t('That device has been signed out.', 'Das Gerät ist abgemeldet.'));
    } catch (e) {
      failed(problem(e, t('That device could not be signed out.', 'Das Abmelden hat nicht funktioniert.')));
      reload();
    } finally {
      setBusy(false);
      setEnding(null);
    }
  };

  return (
    <Frame page="sessions">
    <Panel
      title={t('Signed-in devices', 'Angemeldete Geräte')}
      text={t('If you don’t recognise one, sign it out and change your password.', 'Wenn Sie eines nicht kennen, melden Sie es ab und ändern Sie Ihr Passwort.')}
      side={others.length > 0 && <Btn small soft onClick={() => setEnding('others')}>{t('Sign out all others', 'Alle anderen abmelden')}</Btn>}
    >
      {loading ? (
        <Wait rows={2} height={72} what={t('Loading your devices', 'Ihre Geräte werden geladen')} />
      ) : error && !data ? (
        <LoadError what={t('your devices', 'Ihre Geräte')} onRetry={reload} />
      ) : (
        <ul className="d-lines d-devices">
          {all.map((s) => (
            <li key={s.id}>
              <div>
                <b>{device(s)}</b>
                <small>
                  {s.current ? t('This device', 'Dieses Gerät') : s.used_at ? t(`Last used ${ago(s.used_at)}`, `Zuletzt verwendet ${ago(s.used_at)}`) : t('Not used yet', 'Noch nicht verwendet')}
                  {place(s) && `, ${place(s)}`}
                </small>
                <small>{since(s)}</small>
              </div>
              {!s.current && (
                <button type="button" className="vs-btn-secondary s-btn small" onClick={() => setEnding(s)} aria-label={t(`Sign out ${device(s)}`, `${device(s)} abmelden`)}>{t('Sign out', 'Abmelden')}</button>
              )}
            </li>
          ))}
        </ul>
      )}
      <ConfirmModal
        open={!!ending}
        onClose={() => setEnding(null)}
        onConfirm={() => void end()}
        title={ending === 'others' ? t('Sign out all other devices?', 'Alle anderen Geräte abmelden?') : ending ? t(`Sign out ${device(ending)}?`, `${device(ending)} abmelden?`) : ''}
        confirmLabel={t('Sign out', 'Abmelden')}
        busyLabel={t('Signing out…', 'Wird abgemeldet …')}
        busy={busy}
        danger
      >
        {ending === 'others'
          ? t('You stay signed in here. API keys and connected apps keep their access.', 'Hier bleiben Sie angemeldet. API-Schlüssel und verbundene Apps behalten ihren Zugriff.')
          : t('Anyone using that device will have to sign in again.', 'Wer dieses Gerät benutzt, muss sich dort neu anmelden.')}
      </ConfirmModal>
    </Panel>
    </Frame>
  );
}
