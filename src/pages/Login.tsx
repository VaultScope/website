import { useEffect, useRef, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Btn, Field, To } from '../components/site';
import { AuthPanel, FormError } from '../components/site/AuthPage';
import { useLanguage } from '../i18n';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { setStoredUsername } from '../lib/quickNav';
import { sanitizeRedirectPath } from '../lib/auth';
import { cancelPasskeyRequest, isPasskeyCancel, passkeysSupported, signInWithPasskey } from '../lib/passkeys';

const API_BASE =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'vaultscope.de' ||
    window.location.hostname.endsWith('.vaultscope.de'))
    ? '/api'
    : import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/** Sentences the API writes for people, for the German page. */
const IN_GERMAN: [part: string, german: string][] = [
  ['verify your email', 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse.'],
  ['two-factor', 'Dieser Code ist nicht gültig.'],
  ['sign-in expired', 'Die Anmeldung ist abgelaufen. Bitte versuchen Sie es noch einmal.'],
  ['Too many wrong attempts', 'Zu viele falsche Versuche. Bitte warten Sie 15 Minuten.'],
  ['Too many requests', 'Zu viele Versuche. Bitte warten Sie einen Moment.'],
];

/**
 * What the page says when signing in fails. For a wrong name, password or passkey the API only answers
 * "unauthorized", also for a locked account, so the text must not say which of them it was.
 */
function explain(err: unknown, isDe: boolean, passkey = false): string {
  const said = err instanceof Error ? err.message : '';
  const refused = /^unauthorized$/i.test(said);
  if (passkey && (refused || err instanceof DOMException)) {
    return isDe
      ? 'Die Anmeldung mit diesem Passkey hat nicht geklappt. Bitte nutzen Sie Ihr Passwort.'
      : 'Signing in with this passkey didn’t work. Please use your password.';
  }
  if (refused) {
    return isDe
      ? 'Anmeldung fehlgeschlagen. Bitte prüfen Sie E-Mail oder Benutzername und Passwort.'
      : 'Sign-in failed. Please check your email or username and your password.';
  }
  // Not reachable, or a fault on the server.
  if (!said || err instanceof TypeError || /(server|database|provider) error|communication error|\(5\d\d\)/i.test(said)) {
    return isDe
      ? 'Die Anmeldung ist gerade nicht möglich. Bitte versuchen Sie es gleich noch einmal.'
      : 'Signing in isn’t possible right now. Please try again in a moment.';
  }
  return (isDe && IN_GERMAN.find(([part]) => said.includes(part))?.[1]) || said;
}

export function Login() {
  const navigate = useNavigate();
  const { locale, localePath } = useLanguage();
  const isDe = locale === 'de';
  const [searchParams] = useSearchParams();
  const rawRedirectParam = searchParams.get('redirect') || sessionStorage.getItem('vs_redirect') || '';
  const redirectParam = rawRedirectParam ? sanitizeRedirectPath(rawRedirectParam, '') : '';

  useDocumentMeta({
    title: isDe ? 'Anmelden — VaultScope' : 'Sign In — VaultScope',
    description: isDe
      ? 'Melden Sie sich bei Ihrem VaultScope-Konto an.'
      : 'Sign in to your VaultScope infrastructure account.',
  });

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const update = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  };

  // Stores the session from a password or passkey sign-in and continues to the target page.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const completeSignIn = (data: any, identifier: string) => {
    const { token, claims, name, username, email_verified } = data;
    localStorage.removeItem('vs_impersonating');
    localStorage.removeItem('vs_token');
    const resolvedUsername =
      username ||
      claims?.username ||
      (!identifier.includes('@') ? identifier : identifier.split('@')[0]);
    if (resolvedUsername) {
      setStoredUsername(resolvedUsername);
    }
    if (name) {
      localStorage.setItem('vs_user_name', name);
    } else if (resolvedUsername) {
      localStorage.setItem('vs_user_name', resolvedUsername);
    }
    if (claims) {
      localStorage.setItem('vs_claims', JSON.stringify({ ...claims, username: resolvedUsername }));
    } else {
      try {
        const tokenParts = token.split('.');
        const base64Url = tokenParts[1] || '';
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
        const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
        const decoded = JSON.parse(new TextDecoder().decode(bytes));
        localStorage.setItem(
          'vs_claims',
          JSON.stringify({ ...decoded, username: decoded.username || resolvedUsername }),
        );
      } catch {
        // ignore decode error
      }
    }

    const activeRedirect =
      searchParams.get('redirect') || sessionStorage.getItem('vs_redirect');
    sessionStorage.removeItem('vs_redirect');
    const defaultTarget =
      email_verified === false
        ? localePath('/dashboard/profile')
        : localePath('/dashboard');
    const safeTarget = activeRedirect
      ? sanitizeRedirectPath(activeRedirect, defaultTarget)
      : defaultTarget;
    navigate(safeTarget, { replace: true });
  };
  const completeSignInRef = useRef(completeSignIn);
  completeSignInRef.current = completeSignIn;

  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const canUsePasskey = passkeysSupported();

  // Offer saved passkeys in the username field's suggestions.
  useEffect(() => {
    if (!canUsePasskey) return;
    signInWithPasskey(true)
      .then((data) => {
        if (data) completeSignInRef.current(data, '');
      })
      .catch((err) => {
        if (!isPasskeyCancel(err)) setError(explain(err, isDe, true));
      });
    return () => cancelPasskeyRequest();
  }, [canUsePasskey, isDe]);

  const handlePasskey = async () => {
    setPasskeyBusy(true);
    setError('');
    try {
      const data = await signInWithPasskey();
      if (data) completeSignIn(data, '');
    } catch (err) {
      if (!isPasskeyCancel(err)) setError(explain(err, isDe, true));
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const identifier = form.email.trim();
    if (!identifier) {
      setError(
        isDe
          ? 'Bitte geben Sie Ihren Benutzernamen oder Ihre E-Mail-Adresse ein.'
          : 'Email or username is required.',
      );
      return;
    }
    if (!form.password) {
      setError(isDe ? 'Passwort ist erforderlich.' : 'Password is required.');
      return;
    }
    if (mfaRequired && (!totpCode || totpCode.trim().length < 6)) {
      setError(
        isDe
          ? 'Bitte geben Sie Ihren 6-stelligen Authentifizierungscode oder einen Wiederherstellungscode ein.'
          : 'Please enter your 6-digit authenticator code or a recovery code.',
      );
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload: Record<string, any> = {
        email: identifier,
        username: identifier,
        password: form.password,
        audience: 'storefront',
      };
      if (mfaRequired && totpCode) {
        payload.totp_code = totpCode.trim();
      }

      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || `Login failed (${res.status})`);
      }

      if (data.mfa_required) {
        setMfaRequired(true);
        setSubmitting(false);
        return;
      }

      completeSignIn(data, identifier);
    } catch (err) {
      setError(explain(err, isDe));
    } finally {
      setSubmitting(false);
    }
  };

  const registerHref = redirectParam
    ? `${localePath('/register')}?redirect=${encodeURIComponent(redirectParam)}`
    : localePath('/register');

  return (
    <AuthPanel
      step={mfaRequired ? 'code' : 'password'}
      title={mfaRequired ? (isDe ? 'Zwei-Faktor-Anmeldung' : 'Two-factor sign-in') : isDe ? 'Bei VaultScope anmelden' : 'Sign in to VaultScope'}
      text={
        mfaRequired
          ? isDe
            ? 'Geben Sie den 6-stelligen Code aus Ihrer Authenticator-App ein.'
            : 'Enter the 6-digit code from your authenticator app.'
          : isDe
            ? 'Hier verwalten Sie Server, Apps, Speicher, Rechnungen und Support-Tickets.'
            : 'Manage your servers, apps, storage, invoices and support tickets.'
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4">
        {!mfaRequired ? (
          <>
            <Field label={isDe ? 'E-Mail oder Benutzername' : 'Email or username'}>
              <input
                id="login-email"
                type="text"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder={isDe ? 'name@firma.de' : 'name@company.eu'}
                autoComplete="username webauthn"
                className="vs-input"
              />
            </Field>
            <div className="relative">
              <Field label={isDe ? 'Passwort' : 'Password'}>
                <input
                  id="login-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  autoComplete="current-password"
                  className="vs-input"
                />
              </Field>
              <p className="s-note absolute top-0 right-5">
                <To className="hover:underline underline-offset-4" href="/reset-password">{isDe ? 'Passwort vergessen?' : 'Forgot password?'}</To>
              </p>
            </div>
          </>
        ) : (
          <Field label={isDe ? '6-stelliger Code oder Wiederherstellungscode' : '6-digit code or recovery code'}>
            <input
              id="login-totp"
              type="text"
              maxLength={16}
              value={totpCode}
              onChange={(e) => {
                setTotpCode(e.target.value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase());
                if (error) setError('');
              }}
              placeholder="123456"
              autoComplete="one-time-code"
              autoFocus
              className="vs-input text-center font-mono tracking-widest !text-[20px]"
            />
          </Field>
        )}

        {error && <FormError>{error}</FormError>}

        <div className="grid gap-2.5 mt-1">
          <Btn type="submit" disabled={submitting}>
            {submitting
              ? isDe ? 'Wird überprüft…' : 'Checking…'
              : mfaRequired
                ? isDe ? 'Code bestätigen und anmelden' : 'Verify and sign in'
                : isDe ? 'Anmelden' : 'Sign in'}
          </Btn>
          {!mfaRequired && canUsePasskey && (
            <Btn soft onClick={handlePasskey} disabled={passkeyBusy || submitting} className="gap-2">
              <Fingerprint className="w-[18px] h-[18px]" aria-hidden="true" />
              {passkeyBusy ? (isDe ? 'Warte auf Ihr Gerät…' : 'Waiting for your device…') : isDe ? 'Mit Passkey anmelden' : 'Sign in with a passkey'}
            </Btn>
          )}
          {mfaRequired && (
            <Btn
              soft
              onClick={() => {
                setMfaRequired(false);
                setTotpCode('');
              }}
            >
              {isDe ? 'Zurück zur Passworteingabe' : 'Back to password'}
            </Btn>
          )}
        </div>
      </form>
      <p className="mt-6">
        <span className="s-dim">{isDe ? 'Noch kein Konto?' : 'No account yet?'}</span>{' '}
        <Link to={registerHref} className="s-link">{isDe ? 'Konto erstellen' : 'Create one'}</Link>
      </p>
    </AuthPanel>
  );
}
