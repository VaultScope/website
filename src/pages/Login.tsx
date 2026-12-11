import { useEffect, useRef, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Shared';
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
    localStorage.setItem('vs_token', token);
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
        if (!isPasskeyCancel(err)) setError(err instanceof Error ? err.message : 'Passkey sign-in failed.');
      });
    return () => cancelPasskeyRequest();
  }, [canUsePasskey]);

  const handlePasskey = async () => {
    setPasskeyBusy(true);
    setError('');
    try {
      const data = await signInWithPasskey();
      if (data) completeSignIn(data, '');
    } catch (err) {
      if (!isPasskeyCancel(err)) setError(err instanceof Error ? err.message : 'Passkey sign-in failed.');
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
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const registerHref = redirectParam
    ? `${localePath('/register')}?redirect=${encodeURIComponent(redirectParam)}`
    : localePath('/register');

  const inputCls = 'vs-input';
  const labelCls = 'block font-sans text-xs font-medium text-[var(--fg-secondary)] mb-1.5';

  return (
    <div className="flex-1 w-full min-h-[calc(100dvh-4rem)] grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg)] text-[var(--fg)]">
      {/* Left Architectural Column */}
      <div className="lg:col-span-5 relative flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[var(--line)] bg-[var(--bg-secondary)] px-6 py-10 sm:px-12 sm:py-14 lg:px-14 lg:py-16 xl:px-20 overflow-hidden">

        <div className="relative z-10 space-y-5">
          <h1 className="text-3xl sm:text-4xl xl:text-[2.75rem] font-semibold tracking-[-0.035em] leading-[1.06] text-[var(--fg)]">
            {mfaRequired
              ? isDe
                ? 'Zwei-Faktor-Authentifizierung'
                : 'Two-Factor Challenge'
              : isDe
                ? 'Bei VaultScope anmelden'
                : 'Sign in to VaultScope'}
          </h1>

          <p className="max-w-[40ch] text-sm sm:text-[15px] text-[var(--fg-muted)] leading-relaxed">
            {mfaRequired
              ? isDe
                ? 'Geben Sie den 6-stelligen Code aus Ihrer Authenticator-App ein, um die Sitzung zu autorisieren.'
                : 'Enter the 6-digit code from your authenticator app to authorize this session.'
              : isDe
                ? 'Verwalten Sie Cloud-VPS, dedizierte Hardware, SFTP-Speicher, OCD-Container, Rechnungen und Support-Tickets.'
                : 'Manage Cloud VPS, dedicated bare metal, SFTP storage, OCD containers, billing, and engineering support.'}
          </p>
        </div>

        <div className="relative z-10 mt-10 lg:mt-0 pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--fg-faint)]">
          <div className="flex items-center gap-4">
            <Link to={localePath('/legal/privacy')} className="hover:text-[var(--fg)] transition-colors">
              {isDe ? 'Datenschutz' : 'Privacy'}
            </Link>
            <Link to={localePath('/legal/terms')} className="hover:text-[var(--fg)] transition-colors">
              {isDe ? 'AGB' : 'Terms'}
            </Link>
            <Link to={localePath('/legal/imprint')} className="hover:text-[var(--fg)] transition-colors">
              {isDe ? 'Impressum' : 'Imprint'}
            </Link>
          </div>
          <span className="text-xs text-[var(--fg-secondary)]">
            {isDe ? 'Deutschland / EU (DSGVO)' : 'Germany / EU (GDPR)'}
          </span>
        </div>
      </div>

      {/* Right Workspace Column */}
      <div className="lg:col-span-7 flex flex-col justify-center bg-[var(--bg-secondary)] px-6 py-12 sm:px-12 lg:px-16 xl:px-24">
        <div className="w-full max-w-[440px] mx-auto space-y-7">
          <div className="pb-5 border-b border-[var(--line)] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--fg)]">
                {mfaRequired
                  ? isDe
                    ? 'Sicherheitscode bestätigen'
                    : 'Verify Authenticator Code'
                  : isDe
                    ? 'Konto-Anmeldedaten'
                    : 'Account Credentials'}
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-1">
                {mfaRequired
                  ? isDe
                    ? 'Zwei-Faktor-Schutz ist für dieses Konto aktiviert.'
                    : 'Two-factor protection is active on this account.'
                  : isDe
                    ? 'Geben Sie Ihre E-Mail-Adresse oder Ihren Benutzernamen ein.'
                    : 'Enter your email address or username to continue.'}
              </p>
            </div>
            <span className="font-mono text-xs text-[var(--fg-faint)] shrink-0">
              TLS 1.3
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              {!mfaRequired ? (
                <>
                  <div>
                    <label htmlFor="login-email" className={labelCls}>
                      {isDe ? 'E-Mail oder Benutzername' : 'Email or Username'}
                    </label>
                    <input
                      id="login-email"
                      type="text"
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                      placeholder={
                        isDe ? 'benutzername oder name@company.eu' : 'username or name@company.eu'
                      }
                      autoComplete="username webauthn"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <label htmlFor="login-password" className={labelCls}>
                        {isDe ? 'Passwort' : 'Password'}
                      </label>
                      <Link
                        to={localePath('/reset-password')}
                        className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] underline-offset-4 hover:underline"
                      >
                        {isDe ? 'Passwort vergessen?' : 'Forgot password?'}
                      </Link>
                    </div>
                    <input
                      id="login-password"
                      type="password"
                      value={form.password}
                      onChange={(e) => update('password', e.target.value)}
                      placeholder={isDe ? 'Ihr Passwort' : 'Your password'}
                      autoComplete="current-password"
                      className={inputCls}
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label htmlFor="login-totp" className={labelCls}>
                    {isDe
                      ? '6-stelliger Authenticator-Code oder Wiederherstellungscode'
                      : '6-Digit Authenticator Code or Recovery Code'}
                  </label>
                  <input
                    id="login-totp"
                    type="text"
                    maxLength={16}
                    value={totpCode}
                    onChange={(e) => {
                      setTotpCode(e.target.value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase());
                      if (error) setError('');
                    }}
                    placeholder="123456 or A1B2-C3D4"
                    autoFocus
                    className="w-full rounded-[var(--radius-sm)] vs-squircle border border-[var(--line)] bg-[var(--bg)] text-[var(--fg)] px-4 py-3 text-center text-xl font-mono tracking-widest focus:outline-none focus:border-[var(--fg)] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setMfaRequired(false);
                      setTotpCode('');
                    }}
                    className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] mt-3 block cursor-pointer"
                  >
                    ← {isDe ? 'Zurück zur Passworteingabe' : 'Back to credentials'}
                  </button>
                </div>
              )}

              {error && (
                <div
                  className="rounded-[var(--radius-sm)] vs-squircle border border-[var(--err-border)] bg-[var(--err-bg)] px-4 py-3 text-xs text-[var(--err)]"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <div className="pt-1">
                <Button type="submit" disabled={submitting} className="w-full justify-center h-11">
                  {submitting
                    ? isDe
                      ? 'Wird überprüft...'
                      : 'Verifying...'
                    : mfaRequired
                      ? isDe
                        ? 'Code bestätigen & anmelden'
                        : 'Verify & Sign In'
                      : isDe
                        ? 'Anmelden'
                        : 'Sign In'}
                </Button>
                {!mfaRequired && canUsePasskey && (
                  <button
                    type="button"
                    onClick={handlePasskey}
                    disabled={passkeyBusy || submitting}
                    className="mt-3 w-full h-11 inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] vs-squircle border border-[var(--line)] text-sm text-[var(--fg)] hover:border-[var(--fg)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Fingerprint className="w-4 h-4" aria-hidden="true" />
                    {passkeyBusy
                      ? isDe ? 'Warte auf Ihr Gerät…' : 'Waiting for your device…'
                      : isDe ? 'Mit Passkey anmelden' : 'Sign in with a passkey'}
                  </button>
                )}
              </div>
            </div>

            <div className="pt-5 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[var(--fg-muted)]">
                {isDe ? 'Noch kein Konto?' : "Don't have an account?"}
              </span>
              <Link
                to={registerHref}
                className="text-[var(--fg)] hover:text-[var(--accent-bright)] underline underline-offset-4 font-medium transition-colors"
              >
                {isDe ? 'Konto erstellen →' : 'Create one →'}
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
