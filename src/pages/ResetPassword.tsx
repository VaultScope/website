import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { Button } from '../components/Shared';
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
  const { locale, localePath } = useLanguage();
  const isDe = locale === 'de';
  // Keep the token in memory only and drop it from the address bar and history.
  const [token] = useState(() => searchParams.get('token') ?? '');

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

  const labelCls = 'block text-xs font-medium text-[var(--fg-muted)] mb-1.5';

  return (
    <div className="flex-1 flex flex-col w-full min-h-[calc(100dvh-4rem)] justify-center items-center px-6 py-16 bg-[var(--bg)] text-[var(--fg)]">
      <div className="max-w-md w-full rounded-[var(--radius-lg)] vs-squircle border border-[var(--line)] p-8 bg-[var(--bg-elevated)] space-y-5">
        <div className="w-10 h-10 rounded-[var(--radius-sm)] vs-squircle border border-[var(--line)] flex items-center justify-center text-[var(--accent-bright)]">
          {done ? <CheckCircle2 className="w-5 h-5 text-[var(--ok)]" /> : token ? <KeyRound className="w-5 h-5" /> : <Mail className="w-5 h-5" />}
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] mb-2">
            {token ? (isDe ? 'Neues Passwort festlegen' : 'Choose a new password') : isDe ? 'Passwort vergessen?' : 'Forgot your password?'}
          </h1>
          {!done && (
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              {token
                ? isDe
                  ? 'Nach dem Speichern werden alle Geräte abgemeldet. Die Zwei-Faktor-Authentifizierung bleibt aktiv.'
                  : 'Saving signs out all your devices. Two-factor authentication stays on.'
                : isDe
                  ? 'Geben Sie die E-Mail-Adresse Ihres Kontos ein. Wir senden Ihnen einen Link zum Zurücksetzen.'
                  : 'Enter the email address of your account and we will send you a reset link.'}
            </p>
          )}
        </div>

        {done ? (
          <div className="space-y-4">
            <p role="status" className="text-sm text-[var(--fg)] leading-relaxed">{done}</p>
            <Link to={localePath('/login')}>
              <Button className="w-full py-2.5">{isDe ? 'Zur Anmeldung' : 'Back to sign in'}</Button>
            </Link>
          </div>
        ) : token ? (
          <form onSubmit={setNewPassword} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reset-password" className={labelCls}>{isDe ? 'Neues Passwort' : 'New password'}</label>
              <input id="reset-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="vs-input" />
            </div>
            <div>
              <label htmlFor="reset-confirm" className={labelCls}>{isDe ? 'Passwort wiederholen' : 'Repeat password'}</label>
              <input id="reset-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="vs-input" />
            </div>
            {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full py-2.5">
              {busy ? (isDe ? 'Speichern…' : 'Saving…') : isDe ? 'Passwort speichern' : 'Save password'}
            </Button>
            <Link to={localePath('/reset-password')} className="block text-center text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]">
              {isDe ? 'Neuen Link anfordern' : 'Request a new link'}
            </Link>
          </form>
        ) : (
          <form onSubmit={requestLink} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reset-email" className={labelCls}>{isDe ? 'E-Mail-Adresse' : 'Email address'}</label>
              <input id="reset-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="vs-input" />
            </div>
            {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full py-2.5">
              {busy ? (isDe ? 'Senden…' : 'Sending…') : isDe ? 'Link senden' : 'Send reset link'}
            </Button>
            <Link to={localePath('/login')} className="block text-center text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]">
              {isDe ? 'Zurück zur Anmeldung' : 'Back to sign in'}
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
