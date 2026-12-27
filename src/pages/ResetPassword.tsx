import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Btn, Field } from '../components/site';
import { AuthPanel, FormError } from '../components/site/AuthPage';
import { PixelMark } from '../components/site/PixelMark';
import { useLanguage } from '../i18n';
import { useDocumentMeta } from '../lib/useDocumentMeta';

const API_BASE =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'vaultscope.de' || window.location.hostname.endsWith('.vaultscope.de'))
    ? '/api'
    : import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function postJson(path: string, body: unknown): Promise<{ ok: boolean; data: { message?: string; error?: string } }> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

/**
 * `/reset-password` without a token asks for the email address and sends a link;
 * with `?token=` (the emailed link) it sets a new password.
 */
export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  // Keep the token in memory only and drop it from the address bar and history.
  const [token, setToken] = useState(() => searchParams.get('token') ?? '');

  useDocumentMeta({
    title: isDe ? 'Passwort zurücksetzen — VaultScope' : 'Reset Password — VaultScope',
    description: isDe ? 'Setzen Sie das Passwort Ihres VaultScope-Kontos zurück.' : 'Reset the password of your VaultScope account.',
  });

  useEffect(() => {
    if (token && typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [token]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const requestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim().includes('@')) {
      setError(isDe ? 'Bitte geben Sie eine gültige E-Mail-Adresse ein.' : 'Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const { ok, data } = await postJson('/auth/forgot-password', { email: email.trim() });
      if (ok) {
        setDone(
          isDe
            ? 'Falls ein Konto mit dieser Adresse existiert, haben wir einen Link zum Zurücksetzen gesendet. Er ist 1 Stunde gültig. Bitte prüfen Sie auch den Spam-Ordner.'
            : data.message || 'If an account exists for this email address, we have sent a reset link.',
        );
      } else {
        setError(data.error || (isDe ? 'Anfrage fehlgeschlagen.' : 'Request failed.'));
      }
    } catch {
      setError(isDe ? 'Netzwerkfehler. Bitte erneut versuchen.' : 'Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const setNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(isDe ? 'Das Passwort muss mindestens 8 Zeichen lang sein.' : 'Password must be at least 8 characters.');
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError(isDe ? 'Das Passwort darf höchstens 72 Bytes lang sein.' : 'Password must be at most 72 bytes.');
      return;
    }
    if (password !== confirm) {
      setError(isDe ? 'Die Passwörter stimmen nicht überein.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const { ok, data } = await postJson('/auth/reset-password', { token, new_password: password });
      if (ok) {
        setDone(
          isDe
            ? 'Ihr Passwort wurde geändert und alle Geräte wurden abgemeldet. Sie können sich jetzt anmelden.'
            : data.message || 'Your password has been changed. You can now sign in.',
        );
      } else {
        setError(
          isDe
            ? 'Dieser Link ist ungültig oder abgelaufen. Bitte fordern Sie einen neuen an.'
            : data.error || 'This reset link is invalid or has expired.',
        );
      }
    } catch {
      setError(isDe ? 'Netzwerkfehler. Bitte erneut versuchen.' : 'Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthPanel
      step={done ? 'done' : token ? 'password' : 'email'}
      mark={<PixelMark picture={!token ? 'mail' : done ? 'check' : 'key'} busy={busy} />}
      title={
        done
          ? token
            ? isDe ? 'Passwort geändert' : 'Password changed'
            : isDe ? 'Sehen Sie in Ihr Postfach' : 'Check your inbox'
          : token
            ? isDe ? 'Neues Passwort festlegen' : 'Choose a new password'
            : isDe ? 'Passwort vergessen?' : 'Forgot your password?'
      }
      text={
        done
          ? done
          : token
                ? isDe
                  ? 'Nach dem Speichern werden alle Geräte abgemeldet. Die Zwei-Faktor-Authentifizierung bleibt aktiv.'
                  : 'Saving signs out all your devices. Two-factor authentication stays on.'
                : isDe
                  ? 'Geben Sie die E-Mail-Adresse Ihres Kontos ein. Wir senden Ihnen einen Link zum Zurücksetzen.'
                  : 'Enter the email address of your account and we will send you a reset link.'
      }
    >
      {done ? (
        <div className="grid gap-2.5"><Btn href="/login">{isDe ? 'Zur Anmeldung' : 'Back to sign in'}</Btn></div>
      ) : token ? (
        <form onSubmit={setNewPassword} className="grid gap-4" noValidate>
          <Field label={isDe ? 'Neues Passwort' : 'New password'}>
            <input id="reset-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="vs-input" />
          </Field>
          <Field label={isDe ? 'Passwort wiederholen' : 'Repeat password'}>
            <input id="reset-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="vs-input" />
          </Field>
          {error && <FormError>{error}</FormError>}
          <div className="grid gap-2.5 mt-1">
            <Btn type="submit" disabled={busy}>{busy ? (isDe ? 'Speichern…' : 'Saving…') : isDe ? 'Passwort speichern' : 'Save password'}</Btn>
            <Btn soft onClick={() => { setToken(''); setError(null); }}>{isDe ? 'Neuen Link anfordern' : 'Request a new link'}</Btn>
          </div>
        </form>
      ) : (
        <form onSubmit={requestLink} className="grid gap-4" noValidate>
          <Field label={isDe ? 'E-Mail-Adresse' : 'Email address'}>
            <input id="reset-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={isDe ? 'name@firma.de' : 'you@example.com'} className="vs-input" />
          </Field>
          {error && <FormError>{error}</FormError>}
          <div className="grid gap-2.5 mt-1">
            <Btn type="submit" disabled={busy}>{busy ? (isDe ? 'Senden…' : 'Sending…') : isDe ? 'Link senden' : 'Send reset link'}</Btn>
            <Btn soft href="/login">{isDe ? 'Zurück zur Anmeldung' : 'Back to sign in'}</Btn>
          </div>
        </form>
      )}
    </AuthPanel>
  );
}
