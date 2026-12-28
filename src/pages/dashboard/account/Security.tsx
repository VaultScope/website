import { useState, type CSSProperties, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Ask, passwordField } from '../../../components/dash/Ask';
import { CopyIcon, Def, Defs, Panel, Status, Wait } from '../../../components/dash';
import { LoadError } from '../../../components/LoadError';
import { ConfirmModal, Modal } from '../../../components/Modal';
import { Btn, To, useCopy } from '../../../components/site';
import { useToast } from '../../../components/Toast';
import { t } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { count, day } from '../../../lib/format';
import { changed, put, useData } from '../../../lib/live';
import { addPasskey, isPasskeyCancel, passkeysSupported, removePasskey, suggestPasskeyName, type PasskeyInfo } from '../../../lib/passkeys';
import { problem, Told } from '../../../lib/problem';
import { PROFILE, type Profile } from '../../../lib/profile';
import { describe, isOver, kindOf, type Service } from '../../../lib/services';
import { Frame } from './Frame';
import { Sessions } from './Sessions';

/** /dashboard/profile/mfa: everything about signing in, and the password for files. */
export function Security() {
  const { data, error, loading, reload } = useData<Profile>(PROFILE);
  return (
    <Frame
      page="security"
      title={t('Security', 'Sicherheit')}
      text={
        <>
          {t('Every sign-in and every change is listed under ', 'Jede Anmeldung und jede Änderung steht unter ')}<To href="/dashboard/profile/activity?area=security" className="s-link">{t('Activity', 'Aktivitäten')}</To>
          {t(', and apps with access to your account under ', ', Apps mit Zugriff auf Ihr Konto unter ')}<To href="/dashboard/api" className="s-link">{t('API keys', 'API-Schlüssel')}</To>.
        </>
      }
    >
      {loading ? (
        <Wait rows={3} height={120} what={t('Loading your account', 'Ihr Konto wird geladen')} />
      ) : !data ? (
        <LoadError one what={t('your account', 'Ihr Konto')} onRetry={error ? reload : undefined} />
      ) : (
        <>
          <ForStaff on={!!data.two_factor_enabled} />
          <div className="d-grid even" style={{ '--col': 'max(400px, 40%)' } as CSSProperties}>
            <Password />
            <TwoFactor profile={data} />
            <Passkeys />
            <Files />
          </div>
          <Sessions />
        </>
      )}
    </Frame>
  );
}

/** Staff need two-factor authentication for CAMOS, and are sent here to set it up. */
function ForStaff({ on }: { on: boolean }) {
  const [params] = useSearchParams();
  if (params.get('from') !== 'camos') return null;
  return (
    <div className="s-band mb-2" role="note">
      <div>
        <h2>{on ? t('You can sign in to CAMOS now', 'Sie können sich jetzt bei CAMOS anmelden') : t('CAMOS needs two-factor authentication', 'CAMOS verlangt die Zwei-Faktor-Authentifizierung')}</h2>
        <p>{on ? t('With your email address, your password and a code from your app.', 'Mit Ihrer E-Mail-Adresse, Ihrem Passwort und einem Code aus Ihrer App.') : t('Set it up here. Then sign in to CAMOS.', 'Richten Sie sie hier ein. Danach melden Sie sich bei CAMOS an.')}</p>
      </div>
      {on && <div className="s-btns"><Btn href="https://admin.vaultscope.de/login">{t('Go to CAMOS', 'Zu CAMOS')}</Btn></div>}
    </div>
  );
}

/* ── Password ──────────────────────────────────────────────────────────────── */

const othersOut = () => t('All other devices have been signed out.', 'Alle anderen Geräte sind abgemeldet.');

function Password() {
  const { success } = useToast();
  const [open, setOpen] = useState(false);
  return (
    <Panel
      title={t('Password', 'Passwort')}
      text={t('Changing it signs out all your other devices.', 'Wenn Sie es ändern, werden alle Ihre anderen Geräte abgemeldet.')}
      side={<Btn small soft onClick={() => setOpen(true)}>{t('Change', 'Ändern')}</Btn>}
    >
      {open && (
        <Ask
          title={t('Change your password', 'Passwort ändern')}
          act={t('Change', 'Ändern')}
          doing={t('Changing…', 'Wird geändert …')}
          failed={t('The password could not be changed.', 'Das Passwort konnte nicht geändert werden.')}
          fields={[
            passwordField(t('Current password', 'Aktuelles Passwort')),
            {
              key: 'next',
              label: t('New password', 'Neues Passwort'),
              type: 'password',
              fill: 'new-password',
              help: t('At least 8 characters', 'Mindestens 8 Zeichen'),
              empty: t('Enter a new password.', 'Bitte geben Sie ein neues Passwort ein.'),
              check: (v) => (v.length < 8 ? t('The new password must have at least 8 characters.', 'Das neue Passwort muss mindestens 8 Zeichen lang sein.') : undefined),
            },
            {
              key: 'again',
              label: t('Confirm new password', 'Neues Passwort wiederholen'),
              type: 'password',
              fill: 'new-password',
              empty: t('Enter the new password again.', 'Bitte wiederholen Sie das neue Passwort.'),
              check: (v, all) => (v !== all.next ? t('The passwords don’t match.', 'Die beiden Passwörter stimmen nicht überein.') : undefined),
            },
          ]}
          onClose={() => setOpen(false)}
          onSubmit={async ({ password, next }) => {
            await api.post('/storefront/profile/password', { current_password: password, new_password: next });
            setOpen(false);
            success(`${t('Your password has been changed.', 'Ihr Passwort ist geändert.')} ${othersOut()}`);
          }}
        />
      )}
    </Panel>
  );
}

/* ── Two-factor authentication ─────────────────────────────────────────────── */

interface Setup {
  secret: string;
  qr_url?: string;
}

function TwoFactor({ profile }: { profile: Profile }) {
  const { success, error: failed } = useToast();
  const on = !!profile.two_factor_enabled;
  const left = profile.recovery_codes_left;
  const [setup, setSetup] = useState<Setup | null>(null);
  const [ending, setEnding] = useState(false);
  const [busy, setBusy] = useState(false);

  const begin = async () => {
    setBusy(true);
    try {
      setSetup(await api.post<Setup>('/storefront/profile/mfa/setup'));
    } catch (e) {
      failed(problem(e, t('Setup could not be started.', 'Die Einrichtung konnte nicht gestartet werden.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title={t('Two-factor authentication', 'Zwei-Faktor-Authentifizierung')}
      text={on ? t('Signing in also requires a code from the app on your phone.', 'Zum Anmelden brauchen Sie zusätzlich einen Code aus der App auf Ihrem Handy.') : t('Signing in will also require a code from an app on your phone.', 'Zum Anmelden brauchen Sie dann zusätzlich einen Code aus einer App auf Ihrem Handy.')}
      side={
        on ? (
          <button type="button" className="vs-btn-secondary s-btn small" onClick={() => setEnding(true)}>{t('Turn off', 'Ausschalten')}</button>
        ) : (
          <Btn small onClick={begin} disabled={busy}>{busy ? t('One moment…', 'Einen Moment …') : t('Set up', 'Einrichten')}</Btn>
        )
      }
    >
      {on && (
        <>
          <Status tone="ok">{t('On', 'Eingeschaltet')}</Status>
          {left !== undefined && (
            <p className={left > 2 ? 's-dim' : undefined}>
              {left
                ? t(`${count(left, 'recovery code')} left, for when you don’t have your phone with you.`, `Noch ${count(left, 'Wiederherstellungscode', 'Wiederherstellungscodes')}, falls Sie Ihr Handy nicht dabei haben.`)
                : t('No recovery codes left.', 'Keine Wiederherstellungscodes mehr übrig.')}
              {left <= 2 && ` ${t('To get new codes, turn two-factor authentication off and set it up again.', 'Für neue Codes schalten Sie die Zwei-Faktor-Authentifizierung aus und richten sie neu ein.')}`}
            </p>
          )}
        </>
      )}
      {setup && <SetUp setup={setup} onClose={() => setSetup(null)} />}
      {ending && (
        <Ask
          title={t('Turn off two-factor authentication?', 'Zwei-Faktor-Authentifizierung ausschalten?')}
          text={t('After that, your password alone is enough to sign in.', 'Danach genügt zum Anmelden Ihr Passwort.')}
          danger
          act={t('Turn off', 'Ausschalten')}
          doing={t('Turning off…', 'Wird ausgeschaltet …')}
          failed={t('Two-factor authentication could not be turned off.', 'Die Zwei-Faktor-Authentifizierung konnte nicht ausgeschaltet werden.')}
          fields={[
            passwordField(),
            { key: 'code', label: t('Code from your app', 'Code aus Ihrer App'), type: 'code', help: t('Or one of your recovery codes', 'Oder einer Ihrer Wiederherstellungscodes'), max: 30, empty: t('Enter a code.', 'Bitte geben Sie einen Code ein.') },
          ]}
          onClose={() => setEnding(false)}
          onSubmit={async ({ password, code }) => {
            await api.post('/storefront/profile/mfa/disable', { password, code: code.trim() });
            put<Profile>(PROFILE, (p) => ({ ...p, two_factor_enabled: false, recovery_codes_left: 0 }));
            setEnding(false);
            success(`${t('Two-factor authentication is off.', 'Die Zwei-Faktor-Authentifizierung ist ausgeschaltet.')} ${othersOut()}`);
          }}
        />
      )}
    </Panel>
  );
}

/** Two steps: connect the app, then keep the recovery codes. */
function SetUp({ setup, onClose }: { setup: Setup; onClose: () => void }) {
  const { success } = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  // Only ever the picture that the API draws.
  const picture = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(setup.qr_url ?? '') ? setup.qr_url : undefined;

  const turnOn = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (code.length !== 6) return setError(t('Enter the 6 digits that the app shows.', 'Bitte geben Sie die 6 Ziffern ein, die die App anzeigt.'));
    setBusy(true);
    setError('');
    try {
      const answer = await api.post<{ recovery_codes?: string[] }>('/storefront/profile/mfa/enable', { code });
      setCodes(Array.isArray(answer?.recovery_codes) ? answer.recovery_codes : []);
    } catch (err) {
      setError(problem(err, t('Two-factor authentication could not be turned on.', 'Die Zwei-Faktor-Authentifizierung konnte nicht eingeschaltet werden.')));
    } finally {
      setBusy(false);
    }
  };

  // The codes are only shown here. So nothing is asked of the API until they are saved.
  const done = () => {
    put<Profile>(PROFILE, (p) => ({ ...p, two_factor_enabled: true, recovery_codes_left: codes?.length ?? 0 }));
    onClose();
    success(`${t('Two-factor authentication is on.', 'Die Zwei-Faktor-Authentifizierung ist eingeschaltet.')} ${othersOut()}`);
  };

  if (codes) {
    return (
      <Modal
        open
        busy
        size="sm"
        onClose={done}
        title={t('Save your recovery codes', 'Speichern Sie Ihre Wiederherstellungscodes')}
        description={t('Without your phone, one of these codes gets you in. Each works once. They are only shown this once.', 'Ohne Ihr Handy melden Sie sich mit einem dieser Codes an. Jeder gilt einmal. Sie werden nur jetzt angezeigt.')}
        footer={<><SaveCodes codes={codes} /><Btn onClick={done}>{t('I saved them', 'Ich habe sie gespeichert')}</Btn></>}
      >
        <ul className="d-codes">{codes.map((c) => <li key={c} className="d-code">{c}</li>)}</ul>
      </Modal>
    );
  }
  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      title={t('Set up two-factor authentication', 'Zwei-Faktor-Authentifizierung einrichten')}
      footer={
        <>
          <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn type="submit" form="mfa" disabled={busy}>{busy ? t('Checking…', 'Wird geprüft …') : t('Turn on', 'Einschalten')}</Btn>
        </>
      }
    >
      <form id="mfa" onSubmit={turnOn} noValidate className="d-mfa">
        {picture && <img src={picture} width={184} height={184} alt={t('QR code for your authenticator app', 'QR-Code für Ihre Authenticator-App')} />}
        <div>
          <p>{t('Scan this code with an authenticator app, such as Aegis, 2FAS or Google Authenticator.', 'Scannen Sie diesen Code mit einer Authenticator-App, zum Beispiel Aegis, 2FAS oder Google Authenticator.')}</p>
          <p className="s-dim">{t('If that doesn’t work, enter this key in the app:', 'Falls das nicht geht, geben Sie in der App diesen Schlüssel ein:')}</p>
          <p className="d-key"><span className="d-code">{setup.secret.replace(/(.{4})(?=.)/g, '$1 ')}</span><CopyIcon text={setup.secret} what={t('key', 'Schlüssel')} /></p>
          <div className="s-field">
            <label htmlFor="mfa-code">{t('Code from the app', 'Code aus der App')}</label>
            <input id="mfa-code" data-autofocus className="vs-input d-short" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} aria-invalid={!!error || undefined} aria-describedby={error ? 'mfa-wrong' : undefined} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }} />
            {error && <p id="mfa-wrong" role="alert" className="s-wrong">{error}</p>}
          </div>
        </div>
      </form>
    </Modal>
  );
}

function SaveCodes({ codes }: { codes: string[] }) {
  const { done, copy } = useCopy(codes.join('\n'));
  const file = () => {
    const url = URL.createObjectURL(new Blob([`${t('VaultScope recovery codes', 'VaultScope-Wiederherstellungscodes')}\r\n\r\n${codes.join('\r\n')}\r\n`], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vaultscope-recovery-codes.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <button type="button" className="vs-btn-secondary s-btn" onClick={copy}>{done ? t('Copied', 'Kopiert') : t('Copy', 'Kopieren')}</button>
      <button type="button" className="vs-btn-secondary s-btn" onClick={file}>{t('Save as a file', 'Als Datei speichern')}</button>
    </>
  );
}

/* ── Passkeys ──────────────────────────────────────────────────────────────── */

const PASSKEYS = '/storefront/profile/passkeys';

function Passkeys() {
  const { success, error: failed } = useToast();
  const { data, error, loading, reload } = useData<PasskeyInfo[]>(PASSKEYS);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<PasskeyInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const keys = Array.isArray(data) ? data : [];
  const possible = passkeysSupported();

  const remove = async (key: PasskeyInfo) => {
    setBusy(true);
    try {
      await removePasskey(key.id);
      put<PasskeyInfo[]>(PASSKEYS, (all) => all.filter((k) => k.id !== key.id));
      setRemoving(null);
      success(t('Removed. Delete the passkey from your device or password manager as well.', 'Entfernt. Löschen Sie den Passkey auch auf Ihrem Gerät oder in Ihrem Passwortmanager.'));
    } catch (e) {
      failed(problem(e, t('The passkey could not be removed.', 'Der Passkey konnte nicht entfernt werden.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="Passkeys"
      text={t('Sign in with your fingerprint, face or device PIN, without a password or code.', 'Melden Sie sich mit Fingerabdruck, Gesicht oder der PIN Ihres Geräts an, ohne Passwort und Code.')}
      side={possible && <Btn small soft onClick={() => setAdding(true)}>{t('Add', 'Hinzufügen')}</Btn>}
    >
      {loading ? (
        <Wait rows={1} height={54} what={t('Loading your passkeys', 'Ihre Passkeys werden geladen')} />
      ) : error && !data ? (
        <LoadError what={t('your passkeys', 'Ihre Passkeys')} onRetry={reload} />
      ) : (
        <>
          {!possible && <p className="s-dim">{t('This browser doesn’t support passkeys.', 'Dieser Browser unterstützt keine Passkeys.')}</p>}
          {keys.length > 0 && (
            <ul className="d-lines">
              {keys.map((k) => (
                <li key={k.id}>
                  <div>
                    <b>{k.name}</b>
                    <small>
                      {t(`Added on ${day(k.created_at)}`, `Hinzugefügt am ${day(k.created_at)}`)}
                      {k.last_used_at ? t(`, last used on ${day(k.last_used_at)}`, `, zuletzt verwendet am ${day(k.last_used_at)}`) : t(', not used yet', ', noch nicht verwendet')}
                    </small>
                  </div>
                  <button type="button" className="s-icon" onClick={() => setRemoving(k)} aria-label={t(`Remove ${k.name}`, `${k.name} entfernen`)} title={t('Remove', 'Entfernen')}><Trash2 aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {adding && (
        <Ask
          title={t('Add a passkey', 'Passkey hinzufügen')}
          text={t('Your browser will then ask you to confirm it on your device.', 'Danach fragt Ihr Browser nach der Bestätigung auf Ihrem Gerät.')}
          act={t('Continue', 'Weiter')}
          doing={t('Waiting for your device…', 'Warten auf Ihr Gerät …')}
          failed={t('The passkey could not be added.', 'Der Passkey konnte nicht hinzugefügt werden.')}
          fields={[
            { key: 'name', label: 'Name', start: suggestPasskeyName(), max: 64, help: t('So that you recognise it later', 'Damit Sie ihn später wiedererkennen'), empty: t('Enter a name.', 'Bitte geben Sie einen Namen ein.') },
            passwordField(),
          ]}
          onClose={() => setAdding(false)}
          onSubmit={async ({ name, password }) => {
            try {
              const added = await addPasskey(password, name.trim());
              put<PasskeyInfo[]>(PASSKEYS, (all) => [...all, added]);
            } catch (e) {
              throw isPasskeyCancel(e) ? new Told(t('The passkey was not created: it was cancelled or timed out.', 'Der Passkey wurde nicht erstellt: Der Vorgang wurde abgebrochen oder hat zu lange gedauert.')) : e;
            }
            setAdding(false);
            changed(PASSKEYS);
            success(t('You can now sign in with this passkey.', 'Sie können sich jetzt mit diesem Passkey anmelden.'));
          }}
        />
      )}
      <ConfirmModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && void remove(removing)}
        title={t(`Remove “${removing?.name}”?`, `„${removing?.name}“ entfernen?`)}
        confirmLabel={t('Remove', 'Entfernen')}
        busyLabel={t('Removing…', 'Wird entfernt …')}
        busy={busy}
        danger
      >
        {t('You will no longer be able to sign in with this passkey.', 'Mit diesem Passkey können Sie sich dann nicht mehr anmelden.')}
      </ConfirmModal>
    </Panel>
  );
}

/* ── Files of apps and game servers ────────────────────────────────────────── */

const HOST = 'fsn1.ocd.vaultscope.de';
const PORT = '2022';

const Line = ({ label, value, what }: { label: string; value: string; what: string }) => (
  <Def label={label} acts={<CopyIcon text={value} what={what} />}><span className="d-code">{value}</span></Def>
);

/** The password for uploading files. Only those with an app or a game server need one. */
function Files() {
  const { data } = useData<Service[]>('/storefront/services');
  const [asking, setAsking] = useState(false);
  const [access, setAccess] = useState<{ username: string; password: string } | null>(null);
  const servers = (Array.isArray(data) ? data : [])
    .filter((s) => !isOver(s) && ['ocd', 'game'].includes(kindOf(s)))
    .map((s) => ({ id: s.id, name: describe(s).name, server: /^pelican-\d+:(\w+)$/.exec(s.provider_resource_id ?? '')?.[1] }))
    .filter((s) => s.server);
  if (!servers.length) return null;
  return (
    <Panel
      title={t('SFTP password', 'SFTP-Passwort')}
      text={t('For uploading files to your apps and game servers, with FileZilla or WinSCP for example. It is not your VaultScope password.', 'Zum Hochladen von Dateien auf Ihre Apps und Gameserver, zum Beispiel mit FileZilla oder WinSCP. Es ist nicht Ihr VaultScope-Passwort.')}
      side={<Btn small soft onClick={() => setAsking(true)}>{t('Reset password', 'Passwort zurücksetzen')}</Btn>}
    >
      {asking && (
        <Ask
          title={t('Reset SFTP password', 'SFTP-Passwort zurücksetzen')}
          text={t('It replaces the old one, for all your apps and game servers.', 'Es ersetzt das alte, für alle Ihre Apps und Gameserver.')}
          act={t('Reset password', 'Passwort zurücksetzen')}
          doing={t('One moment…', 'Einen Moment …')}
          failed={t('The SFTP password could not be changed.', 'Das SFTP-Passwort konnte nicht geändert werden.')}
          fields={[passwordField(t('Your VaultScope password', 'Ihr VaultScope-Passwort'))]}
          onClose={() => setAsking(false)}
          onSubmit={async ({ password }) => {
            const answer = await api.post<{ username: string; password: string }>('/storefront/profile/sftp-password', { current_password: password });
            setAsking(false);
            setAccess(answer);
          }}
        />
      )}
      {access && (
        <Modal
          open
          busy
          onClose={() => setAccess(null)}
          title={t('Your new SFTP password', 'Ihr neues SFTP-Passwort')}
          description={t('Copy it now. It is only shown once.', 'Kopieren Sie es jetzt. Es wird nur einmal angezeigt.')}
          footer={<Btn onClick={() => setAccess(null)}>{t('Done', 'Fertig')}</Btn>}
        >
          <Defs>
            <Line label={t('Password', 'Passwort')} value={access.password} what={t('password', 'Passwort')} />
            <Line label="Server" value={HOST} what="Server" />
            <Line label="Port" value={PORT} what="Port" />
          </Defs>
          <h3 className="d-sub">{t('Username', 'Benutzername')}</h3>
          <Defs>{servers.map((s) => <Line key={s.id} label={s.name} value={`${access.username}.${s.server}`} what={t('username', 'Benutzername')} />)}</Defs>
        </Modal>
      )}
    </Panel>
  );
}
