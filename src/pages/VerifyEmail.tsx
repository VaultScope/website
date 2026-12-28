import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Btn, Field } from '../components/site';
import { AuthPanel, FormError } from '../components/site/AuthPage';
import { fill } from '../components/site/catalog';
import { PixelMark, type Picture } from '../components/site/PixelMark';
import { useLanguage } from '../i18n';
import { clearAuthStorage, isAuthenticated } from '../lib/auth';
import { useDocumentMeta } from '../lib/useDocumentMeta';

const API_BASE =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'vaultscope.de' ||
    window.location.hostname.endsWith('.vaultscope.de'))
    ? '/api'
    : import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const TEXT = {
  en: {
    meta: { title: 'Verify Email — VaultScope', description: 'Confirm your email address for your VaultScope account.' },
    checking: ['Checking your link…', 'This only takes a moment.'],
    confirmed: ['Email address confirmed', 'You can now order servers, apps and storage.'],
    billing: ['Billing email confirmed', 'Invoices for this account are now also sent to this address.'],
    changed: ['Your email address was changed', 'Sign in with the new address from now on. Your password stays the same.'],
    expiredChange: ['This link no longer works', 'It is valid for 1 hour and works once. You can ask for a new one in your account. Your address has not changed.'],
    missing: ['Confirm your email address', 'Open the link in the email we sent you. If it didn’t arrive, we send you a new one.'],
    expired: ['This link no longer works', 'A link is valid for 24 hours and works once. If your address is already confirmed, just sign in.'],
    expiredBilling: ['This link no longer works', 'A link is valid for 24 hours and works once. Whoever manages the account can send a new one from its billing settings.'],
    offline: ['Your address is not confirmed yet', 'We couldn’t reach our server. Check your internet connection and try again.'],
    busy: ['Your address is not confirmed yet', 'Too many attempts. Wait a minute, then try again.'],
    sent: ['Check your inbox', 'If {email} has an account that isn’t confirmed yet, a new link is on its way. It is valid for 24 hours. Look in your spam folder too.'],
    email: 'Email address',
    example: 'you@example.com',
    invalid: 'Please enter a valid email address.',
    notSent: 'The email couldn’t be sent. Try again in a moment.',
    tooMany: 'Too many attempts. Wait a minute, then try again.',
    send: 'Send new link',
    sending: 'Sending…',
    signIn: 'Sign in',
    dashboard: 'Go to dashboard',
    home: 'To the home page',
    retry: 'Try again',
    contact: 'Contact support',
    other: 'Use another address',
  },
  de: {
    meta: { title: 'E-Mail bestätigen — VaultScope', description: 'Bestätigen Sie Ihre E-Mail-Adresse für Ihr VaultScope-Konto.' },
    checking: ['Ihr Link wird geprüft …', 'Das dauert nur einen Moment.'],
    confirmed: ['E-Mail-Adresse bestätigt', 'Sie können jetzt Server, Apps und Speicher bestellen.'],
    billing: ['E-Mail für Rechnungen bestätigt', 'Rechnungen für dieses Konto gehen jetzt auch an diese Adresse.'],
    changed: ['Ihre E-Mail-Adresse ist geändert', 'Melden Sie sich ab jetzt mit der neuen Adresse an. Ihr Passwort bleibt gleich.'],
    expiredChange: ['Dieser Link funktioniert nicht mehr', 'Er gilt 1 Stunde und funktioniert einmal. In Ihrem Konto können Sie einen neuen anfordern. Ihre Adresse ist unverändert.'],
    missing: ['E-Mail-Adresse bestätigen', 'Öffnen Sie den Link in unserer E-Mail. Falls sie nicht angekommen ist, senden wir Ihnen eine neue.'],
    expired: ['Dieser Link funktioniert nicht mehr', 'Ein Link gilt 24 Stunden und funktioniert einmal. Ist Ihre Adresse schon bestätigt, melden Sie sich einfach an.'],
    expiredBilling: ['Dieser Link funktioniert nicht mehr', 'Ein Link gilt 24 Stunden und funktioniert einmal. Wer das Konto verwaltet, kann in den Rechnungseinstellungen einen neuen senden.'],
    offline: ['Ihre Adresse ist noch nicht bestätigt', 'Wir konnten unseren Server nicht erreichen. Prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal.'],
    busy: ['Ihre Adresse ist noch nicht bestätigt', 'Zu viele Versuche. Warten Sie eine Minute und versuchen Sie es dann noch einmal.'],
    sent: ['Sehen Sie in Ihr Postfach', 'Falls es zu {email} ein unbestätigtes Konto gibt, ist ein neuer Link unterwegs. Er gilt 24 Stunden. Sehen Sie auch im Spam-Ordner nach.'],
    email: 'E-Mail-Adresse',
    example: 'name@firma.de',
    invalid: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
    notSent: 'Die E-Mail konnte nicht gesendet werden. Versuchen Sie es gleich noch einmal.',
    tooMany: 'Zu viele Versuche. Warten Sie eine Minute und versuchen Sie es dann noch einmal.',
    send: 'Neuen Link senden',
    sending: 'Wird gesendet…',
    signIn: 'Anmelden',
    dashboard: 'Zum Dashboard',
    home: 'Zur Startseite',
    retry: 'Noch einmal versuchen',
    contact: 'Support kontaktieren',
    other: 'Andere Adresse verwenden',
  },
};

const PICTURE = {
  checking: 'mail', missing: 'mail', sent: 'mail', confirmed: 'check', billing: 'check',
  expired: 'expired', expiredBilling: 'expired', changed: 'check', expiredChange: 'expired', offline: 'offline', busy: 'expired',
} satisfies Record<string, Picture>;
type Step = keyof typeof PICTURE;

const post = (path: string, body: unknown) =>
  fetch(`${API_BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** A link works only once, so it is sent only once: also if the page opens again, in the other language for example. */
const answers = new Map<string, Promise<Step>>();

type Kind = 'account' | 'billing' | 'change';

function check(token: string, kind: Kind): Promise<Step> {
  const answer = post('/auth/verify-email', { token }).then(
    async (res): Promise<Step> => {
      if (res.status === 429) return 'busy';
      if (res.status >= 500) return 'offline';
      if (!res.ok) return kind === 'billing' ? 'expiredBilling' : kind === 'change' ? 'expiredChange' : 'expired';
      const { message } = await res.json().catch(() => ({}));
      if (kind === 'change') {
        // Every device was signed out, this one too.
        clearAuthStorage();
        return 'changed';
      }
      return kind === 'billing' || /billing/i.test(message ?? '') ? 'billing' : 'confirmed';
    },
    (): Step => 'offline',
  );
  // At least this long, so that the page doesn't flicker.
  const calm = new Promise((done) => setTimeout(done, 700)).then(() => answer);
  answers.set(token, calm);
  return calm;
}

export function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const { locale } = useLanguage();
  const text = TEXT[locale];
  // The token stays in memory only: it is dropped from the address bar and the history.
  const [{ token, kind }] = useState(() => ({ token: searchParams.get('token'), kind: ((of) => (of === 'billing' || of === 'change' ? of : 'account'))(searchParams.get('type')) as Kind }));
  const [step, setStep] = useState<Step>(token ? 'checking' : 'missing');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useDocumentMeta(text.meta);

  const verify = useCallback((again?: boolean) => {
    if (!token) return;
    setStep('checking');
    void ((!again && answers.get(token)) || check(token, kind)).then(setStep);
  }, [token, kind]);

  useEffect(() => {
    if (!token) return;
    window.history.replaceState({}, '', window.location.pathname);
    verify();
  }, [token, verify]);

  const resend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+$/.test(email.trim())) return setError(text.invalid);
    setSending(true);
    try {
      const res = await post('/auth/resend-verification', { email: email.trim() });
      if (res.ok) setStep('sent');
      else setError(res.status === 429 ? text.tooMany : res.status === 400 ? text.invalid : text.notSent);
    } catch {
      setError(text.notSent);
    } finally {
      setSending(false);
    }
  };

  const [title, detail] = text[step];
  const actions = {
    checking: null,
    confirmed: isAuthenticated() ? <Btn href="/dashboard">{text.dashboard}</Btn> : <Btn href="/login">{text.signIn}</Btn>,
    billing: <Btn href="/">{text.home}</Btn>,
    expiredBilling: <Btn href="/">{text.home}</Btn>,
    changed: <Btn href="/login">{text.signIn}</Btn>,
    expiredChange: <Btn href="/dashboard/profile">{text.dashboard}</Btn>,
    offline: <><Btn onClick={() => verify(true)}>{text.retry}</Btn><Btn soft href="/company/contact/">{text.contact}</Btn></>,
    busy: <><Btn onClick={() => verify(true)}>{text.retry}</Btn><Btn soft href="/company/contact/">{text.contact}</Btn></>,
    sent: <><Btn href="/login">{text.signIn}</Btn><Btn soft onClick={() => setStep('missing')}>{text.other}</Btn></>,
    missing: null,
    expired: null,
  }[step];

  return (
    <AuthPanel step={step} mark={<PixelMark picture={PICTURE[step]} busy={step === 'checking'} />} title={title} text={fill(detail, { email: email.trim() })}>
      {step === 'missing' || step === 'expired' ? (
        <form onSubmit={resend} className="grid gap-4" noValidate>
          <Field label={text.email}>
            <input type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder={text.example} className="vs-input" />
          </Field>
          {error && <FormError>{error}</FormError>}
          <div className="grid gap-2.5 mt-1">
            <Btn type="submit" disabled={sending}>{sending ? text.sending : text.send}</Btn>
            <Btn soft href="/login">{text.signIn}</Btn>
          </div>
        </form>
      ) : actions && <div className="grid gap-2.5">{actions}</div>}
    </AuthPanel>
  );
}
