import { useState, useRef, useEffect, type ComponentProps } from 'react';
import { getAttribution } from '../lib/attribution';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, MapPin } from 'lucide-react';
import { CustomSelect } from '../components/Shared';
import { Btn, Field, To } from '../components/site';
import { subscribe } from '../lib/newsletter';
import { AuthPanel, FormError } from '../components/site/AuthPage';
import { PixelMark } from '../components/site/PixelMark';
import { useLanguage } from '../i18n';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { setStoredUsername } from '../lib/quickNav';
import { sanitizeRedirectPath } from '../lib/auth';
import { scrollPage } from '../lib/smoothScroll';

const API_BASE =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'vaultscope.de' ||
    window.location.hostname.endsWith('.vaultscope.de'))
    ? '/api'
    : import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const EU_COUNTRIES = [
  { code: 'DE', name: 'Germany (Deutschland)' },
  { code: 'AT', name: 'Austria (Österreich)' },
  { code: 'BE', name: 'Belgium (Belgien)' },
  { code: 'BG', name: 'Bulgaria (Bulgarien)' },
  { code: 'HR', name: 'Croatia (Kroatien)' },
  { code: 'CY', name: 'Cyprus (Zypern)' },
  { code: 'CZ', name: 'Czechia (Tschechien)' },
  { code: 'DK', name: 'Denmark (Dänemark)' },
  { code: 'EE', name: 'Estonia (Estland)' },
  { code: 'FI', name: 'Finland (Finnland)' },
  { code: 'FR', name: 'France (Frankreich)' },
  { code: 'GR', name: 'Greece (Griechenland)' },
  { code: 'HU', name: 'Hungary (Ungarn)' },
  { code: 'IE', name: 'Ireland (Irland)' },
  { code: 'IT', name: 'Italy (Italien)' },
  { code: 'LV', name: 'Latvia (Lettland)' },
  { code: 'LT', name: 'Lithuania (Litauen)' },
  { code: 'LU', name: 'Luxembourg (Luxemburg)' },
  { code: 'MT', name: 'Malta (Malta)' },
  { code: 'NL', name: 'Netherlands (Niederlande)' },
  { code: 'PL', name: 'Poland (Polen)' },
  { code: 'PT', name: 'Portugal (Portugal)' },
  { code: 'RO', name: 'Romania (Rumänien)' },
  { code: 'SK', name: 'Slovakia (Slowakei)' },
  { code: 'SI', name: 'Slovenia (Slowenien)' },
  { code: 'ES', name: 'Spain (Spanien)' },
  { code: 'SE', name: 'Sweden (Schweden)' },
] as const;

const COUNTRIES = EU_COUNTRIES;
const EU_COUNTRY_CODES = new Set<string>(EU_COUNTRIES.map((c) => c.code));

const EMPTY = {
  username: '',
  email: '',
  password: '',
  password_confirm: '',
  name: '',
  company: '',
  address: '',
  postal_code: '',
  city: '',
  country: 'DE',
  phone: '',
  vat_id: '',
};
type Key = keyof typeof EMPTY;
/** What is wrong with a field. */
type Problem = [field: Key, text: string];

/** The fields of the first part; all others are in the second. */
const LOGIN: Key[] = ['username', 'name', 'email', 'password', 'password_confirm'];
const idOf = (key: Key) => `reg-${key.replace('_', '-')}`;

/** What the API answers in English, the field it is about, and the same in German. */
const REFUSALS: [answer: RegExp, field: Key, de: string][] = [
  [/already exists/i, 'email', 'Mit dieser E-Mail-Adresse oder diesem Benutzernamen gibt es schon ein Konto.'],
  [/disposable/i, 'email', 'Mit Wegwerf-Adressen ist keine Registrierung möglich.'],
  [/invalid email/i, 'email', 'Bitte geben Sie eine gültige E-Mail-Adresse ein.'],
  [/cannot contain '@'/i, 'username', 'Der Benutzername darf kein @ enthalten.'],
  [/at most 72/i, 'password', 'Das Passwort darf höchstens 72 Bytes lang sein.'],
];

interface AddressSuggestion {
  display: string;
  street: string;
  city: string;
  postal_code: string;
  country: string;
}

export function Register() {
  const navigate = useNavigate();
  const { locale, localePath } = useLanguage();
  const isDe = locale === 'de';

  useDocumentMeta({
    title: isDe ? 'Konto erstellen — VaultScope' : 'Create Account — VaultScope',
    description: isDe
      ? 'Erstellen Sie Ihr VaultScope-Infrastrukturkonto.'
      : 'Create your VaultScope infrastructure account.',
  });

  const [step, setStep] = useState<'form' | 'verify_notice'>('form');
  const [part, setPart] = useState<'login' | 'billing'>('login');
  const [newsletter, setNewsletter] = useState(false);
  const [newsletterFailed, setNewsletterFailed] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [goal, setGoal] = useState<{ key: Key } | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');
    if (redirect) {
      const safeRedirect = sanitizeRedirectPath(redirect, '');
      if (safeRedirect) {
        sessionStorage.setItem('vs_redirect', safeRedirect);
      } else {
        sessionStorage.removeItem('vs_redirect');
      }
    }
  }, []);

  // Once its part of the form is there. The field can be far above the button that was pressed.
  useEffect(() => {
    const field = goal && document.getElementById(idOf(goal.key));
    if (!field) return;
    field.focus({ preventScroll: true });
    const { top, bottom } = field.getBoundingClientRect();
    if (top < 110 || bottom > window.innerHeight - 60) scrollPage(top - window.innerHeight / 3);
  }, [goal]);

  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [isAddressVerified, setIsAddressVerified] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addressContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        addressContainerRef.current &&
        !addressContainerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const update = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
    setProblem(null);
    if (key === 'address') {
      setIsAddressVerified(false);
      handleAddressSearch(value, form.country);
    }
    if (key === 'country') {
      setIsAddressVerified(false);
      if (form.address) handleAddressSearch(form.address, value);
    }
  };

  const handleAddressSearch = (query: string, countryCode: string) => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (!query || query.trim().length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        setIsSearchingAddress(true);
        let parsedItems: AddressSuggestion[] = [];

        // Primary lookup via OpenStreetMap Nominatim with country filter
        try {
          const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            query.trim(),
          )}&format=json&addressdetails=1&limit=5&countrycodes=${countryCode.toLowerCase()}`;
          const res = await fetch(url, { headers: { 'Accept-Language': isDe ? 'de,en' : 'en,de' } });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) {
              parsedItems = data
                .map((item: any) => {
                  const addr = item.address || {};
                  const street =
                    [addr.road || addr.pedestrian || addr.footway, addr.house_number]
                      .filter(Boolean)
                      .join(' ') || item.name || '';
                  const city =
                    addr.city ||
                    addr.town ||
                    addr.village ||
                    addr.municipality ||
                    addr.suburb ||
                    '';
                  const postalCode = addr.postcode || '';
                  const country = (addr.country_code || countryCode).toUpperCase();
                  return {
                    display: item.display_name || street,
                    street,
                    city,
                    postal_code: postalCode,
                    country,
                  };
                })
                .filter((item: AddressSuggestion) => Boolean(item.street));
            }
          }
        } catch {
          // Fallback to Photon below if Nominatim fails
        }

        // Fallback to Komoot Photon geocoder if Nominatim returned no results
        if (parsedItems.length === 0) {
          const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
            query.trim(),
          )}&limit=5&lang=${isDe ? 'de' : 'en'}`;
          const photonRes = await fetch(photonUrl);
          if (photonRes.ok) {
            const photonData = await photonRes.json();
            if (Array.isArray(photonData?.features)) {
              parsedItems = photonData.features
                .map((f: any) => {
                  const p = f.properties || {};
                  const street = p.street
                    ? [p.street, p.housenumber].filter(Boolean).join(' ')
                    : p.name || '';
                  const city = p.city || p.town || p.locality || '';
                  const postalCode = p.postcode || '';
                  const country = (p.countrycode || countryCode).toUpperCase();
                  return {
                    display: [street, postalCode, city, country].filter(Boolean).join(', '),
                    street,
                    city,
                    postal_code: postalCode,
                    country,
                  };
                })
                .filter(
                  (item: AddressSuggestion) =>
                    Boolean(item.street) && EU_COUNTRY_CODES.has(item.country),
                );
            }
          }
        }

        setSuggestions(parsedItems);
        // The answer may come after the user has moved on to the next field.
        setShowSuggestions(parsedItems.length > 0 && Boolean(addressContainerRef.current?.contains(document.activeElement)));
      } catch {
        // Ignore network errors gracefully
      } finally {
        setIsSearchingAddress(false);
      }
    }, 300);
  };

  const selectSuggestion = (s: AddressSuggestion) => {
    setForm((prev) => ({
      ...prev,
      address: s.street,
      city: s.city || prev.city,
      postal_code: s.postal_code || prev.postal_code,
      country: EU_COUNTRY_CODES.has(s.country) ? s.country : prev.country,
    }));
    setSuggestions([]);
    setShowSuggestions(false);
    setIsAddressVerified(true);
  };

  /** What is still wrong with one part of the form, or null. */
  const loginProblem = (): Problem | null => {
    if (!form.username.trim()) return ['username', isDe ? 'Benutzername ist erforderlich.' : 'Username is required.'];
    if (!form.name.trim()) return ['name', isDe ? 'Vollständiger Name ist erforderlich.' : 'Full name is required.'];
    if (!form.email.trim() || !form.email.includes('@')) return ['email', isDe ? 'Gültige E-Mail-Adresse ist erforderlich.' : 'Valid email is required.'];
    if (form.password.length < 8) return ['password', isDe ? 'Das Passwort muss mindestens 8 Zeichen lang sein.' : 'Password must be at least 8 characters.'];
    if (form.password !== form.password_confirm) return ['password_confirm', isDe ? 'Die Passwörter stimmen nicht überein.' : 'Passwords do not match.'];
    return null;
  };
  const billingProblem = (): Problem | null => {
    if (!form.address.trim()) return ['address', isDe ? 'Straße und Hausnummer sind erforderlich.' : 'Street address is required.'];
    if (!form.postal_code.trim()) return ['postal_code', isDe ? 'Postleitzahl ist erforderlich.' : 'Postal code is required.'];
    if (!form.city.trim()) return ['city', isDe ? 'Stadt ist erforderlich.' : 'City is required.'];
    if (!EU_COUNTRY_CODES.has(form.country.trim().toUpperCase())) {
      return ['country', isDe
        ? 'Die Konto-Registrierung ist nur für Mitgliedstaaten der Europäischen Union (EU) verfügbar.'
        : 'Account registration is only available for European Union (EU) member states.'];
    }
    if (form.country === 'DE' && !/^[0-9]{5}$/.test(form.postal_code.trim())) {
      return ['postal_code', isDe ? 'Bitte geben Sie eine gültige 5-stellige Postleitzahl ein (z. B. 10115).' : 'Please enter a valid 5-digit German postal code (e.g. 10115).'];
    }
    if (form.country === 'AT' && !/^[0-9]{4}$/.test(form.postal_code.trim())) {
      return ['postal_code', isDe ? 'Bitte geben Sie eine gültige 4-stellige Postleitzahl ein (z. B. 1010).' : 'Please enter a valid 4-digit postal code (e.g. 1010).'];
    }
    const vatId = form.vat_id.replace(/\s+/g, '').toUpperCase();
    if (vatId && form.country === 'DE' && !/^DE[0-9]{9}$/.test(vatId)) {
      return ['vat_id', isDe ? 'Eine deutsche USt-IdNr. besteht aus DE und 9 Ziffern (z. B. DE123456789).' : 'A German VAT ID is DE followed by 9 digits (e.g. DE123456789).'];
    }
    if (vatId && !/^[A-Z]{2}[A-Z0-9]{2,12}$/.test(vatId)) {
      return ['vat_id', isDe ? 'Bitte geben Sie eine gültige EU-USt-IdNr. mit Ländercode ein (z. B. DE123456789).' : 'Please enter a valid EU VAT ID starting with a 2-letter country code (e.g. DE123456789).'];
    }
    return null;
  };

  /** Shows the part of the form with this field and leads to it. */
  const goTo = (key: Key) => {
    setPart(LOGIN.includes(key) ? 'login' : 'billing');
    setError('');
    setGoal({ key });
  };
  const point = (wrong: Problem) => {
    setProblem(wrong);
    goTo(wrong[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const wrong = loginProblem() ?? (part === 'billing' ? billingProblem() : null);
    if (wrong) return point(wrong);
    if (part === 'login') return goTo('address');

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
          name: form.name.trim(),
          company: form.company.trim() || undefined,
          address: form.address.trim(),
          postal_code: form.postal_code.trim() || undefined,
          city: form.city.trim(),
          country: form.country.trim(),
          phone: form.phone.trim() || undefined,
          vat_id: form.vat_id.trim().replace(/\s+/g, '').toUpperCase() || undefined,
          attribution: getAttribution(),
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Registration failed (${res.status})`);
      }

      setStoredUsername(form.username.trim());
      setStep('verify_notice');
      // The account exists either way.
      if (newsletter) subscribe(form.name, form.email).catch(() => setNewsletterFailed(true));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed.';
      const refusal = REFUSALS.find(([answer]) => answer.test(message));
      if (refusal) point([refusal[1], isDe ? refusal[2] : message]);
      else if (!(err instanceof TypeError)) setError(message);
      else setError(isDe ? 'Wir konnten unseren Server nicht erreichen. Prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal.' : 'We couldn’t reach our server. Check your internet connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendStatus(null);
    try {
      const res = await fetch(`${API_BASE}/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      setResendStatus(
        data.message ||
          (isDe
            ? 'Bestätigungs-E-Mail erneut gesendet! Bitte prüfen Sie Ihren Posteingang und Spam-Ordner.'
            : 'Verification email resent! Please check your inbox and spam folder.'),
      );
    } catch {
      setResendStatus(
        isDe
          ? 'E-Mail konnte nicht erneut gesendet werden. Bitte versuchen Sie es später erneut.'
          : 'Failed to resend email. Please try again later.',
      );
    } finally {
      setResending(false);
    }
  };

  const wrong = (key: Key) => problem?.[0] === key && <p id="reg-problem" className="s-wrong">{problem[1]}</p>;
  /** A field of the form. Only the optional ones are marked, the others are all needed. */
  const input = (key: Key, label: string, { wide, className = '', ...rest }: ComponentProps<'input'> & { wide?: boolean }) => (
    <div className={wide ? 'wide' : undefined}>
      <Field label={<>{label}{!rest.required && <small> optional</small>}</>}>
        <input
          id={idOf(key)}
          name={key}
          type="text"
          value={form[key]}
          onChange={(e) => update(key, key === 'vat_id' ? e.target.value.toUpperCase() : e.target.value)}
          className={`vs-input ${className}`}
          aria-invalid={problem?.[0] === key || undefined}
          aria-describedby={problem?.[0] === key ? 'reg-problem' : undefined}
          {...rest}
        />
      </Field>
      {wrong(key)}
    </div>
  );

  // Came here in the middle of an order: signing in from this tab leads back to it.
  const ordering = step === 'verify_notice' && /^(\/de)?\/dashboard\/(new|checkout)\b/.test(sessionStorage.getItem('vs_redirect') ?? '');

  return (
    <AuthPanel
      wide
      step={step}
      mark={step === 'verify_notice' && <PixelMark picture="mail" />}
      title={step === 'verify_notice' ? (isDe ? 'Bestätigen Sie Ihre E-Mail-Adresse' : 'Confirm your email address') : isDe ? 'Konto erstellen' : 'Create your account'}
      text={
        step === 'form'
          ? part === 'billing' ? undefined : isDe
            ? 'Ein Konto für One-Click Deploy, dedizierte Server, Gameserver, Speicher, Rechnungen und Support.'
            : 'One account for One-Click Deploy, dedicated servers, game servers, storage, invoices and support.'
          : isDe
            ? <>Ihr Konto ist angelegt. Öffnen Sie den Link, den wir an <b>{form.email}</b> gesendet haben, dann können Sie bestellen. Er gilt 24 Stunden.</>
            : <>Your account is ready. Open the link we sent to <b>{form.email}</b>, then you can order. It is valid for 24 hours.</>
      }
    >
      {step === 'form' && (
        <form onSubmit={handleSubmit} noValidate autoComplete="on">
          <ol className="s-stages" aria-label={isDe ? 'Schritte' : 'Steps'}>
            {[isDe ? 'Zugangsdaten' : 'Your login', isDe ? 'Rechnungsadresse' : 'Billing address'].map((name, i) => (
              <li key={name} aria-current={(part === 'login') === (i === 0) ? 'step' : undefined} data-done={part === 'billing' ? '' : undefined}>
                {name}
              </li>
            ))}
          </ol>

          {/* Both parts stay in the page, so nothing typed is lost on the way back. */}
          <div className="s-part" hidden={part !== 'login'}>
            {input('username', isDe ? 'Benutzername' : 'Username', { placeholder: 'johndoe', autoComplete: 'username', required: true })}
            {input('name', isDe ? 'Vollständiger Name' : 'Full name', { placeholder: 'Max Mustermann', autoComplete: 'name', required: true })}
            {input('email', isDe ? 'E-Mail-Adresse' : 'Email', { type: 'email', placeholder: 'john@example.com', autoComplete: 'email', required: true, wide: true })}
            {input('password', isDe ? 'Passwort' : 'Password', { type: 'password', placeholder: isDe ? 'Mindestens 8 Zeichen' : 'Minimum 8 characters', autoComplete: 'new-password', required: true })}
            {input('password_confirm', isDe ? 'Passwort bestätigen' : 'Confirm password', { type: 'password', placeholder: isDe ? 'Passwort wiederholen' : 'Repeat your password', autoComplete: 'new-password', required: true })}
          </div>

          <div className="s-part" hidden={part !== 'billing'}>
            <div
              className="relative wide"
              ref={addressContainerRef}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setShowSuggestions(false);
              }}
            >
              {input('address', isDe ? 'Straße und Hausnummer' : 'Street address', {
                placeholder: 'Musterstraße 1',
                autoComplete: 'street-address',
                required: true,
                onFocus: () => suggestions.length > 0 && setShowSuggestions(true),
                onKeyDown: (e) => {
                  if (e.key === 'Escape') setShowSuggestions(false);
                },
              })}
              <span className="s-note absolute top-0 right-5 inline-flex items-center gap-1.5">
                {isSearchingAddress ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-label={isDe ? 'Adresse wird gesucht' : 'Searching address'} />
                ) : isAddressVerified ? (
                  <><CheckCircle2 className="w-4 h-4 text-[var(--ok)]" aria-hidden="true" /> <span className="max-sm:hidden">{isDe ? 'Automatisch ausgefüllt' : 'Autofilled'}</span></>
                ) : (
                  <span className="max-sm:hidden">{isDe ? 'Mit Vorschlägen' : 'With suggestions'}</span>
                )}
              </span>
              {showSuggestions && suggestions.length > 0 && (
                <div
                  className="absolute left-0 right-0 top-full mt-1.5 vs-dropdown-panel animate-vs-dropdown z-30 overflow-hidden"
                  role="listbox"
                  aria-label={isDe ? 'Adressvorschläge' : 'Address suggestions'}
                >
                  {suggestions.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => selectSuggestion(s)}
                      className="w-full text-left px-4 py-2.5 rounded-[20px] hover:bg-[var(--bg-hover)] focus-visible:bg-[var(--bg-hover)] cursor-pointer text-[15px] flex items-center gap-3"
                    >
                      <MapPin className="w-4 h-4 shrink-0 text-[var(--link)]" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="font-semibold block truncate">{s.street}</span>
                        <span className="s-dim block truncate">
                          {[s.postal_code, s.city].filter(Boolean).join(' ')}
                          {s.country ? `, ${s.country}` : ''}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="s-place wide">
              {input('postal_code', isDe ? 'Postleitzahl' : 'Postal code', { placeholder: form.country === 'DE' ? '10115' : '1010', autoComplete: 'postal-code', required: true })}
              {input('city', isDe ? 'Stadt / Ort' : 'City', { placeholder: 'Berlin', autoComplete: 'address-level2', required: true })}
            </div>
            <div className="s-field">
              <label htmlFor="reg-country">{isDe ? 'Land' : 'Country'}</label>
              <CustomSelect
                id="reg-country"
                name="country"
                value={form.country}
                onChange={(val) => update('country', val)}
                autoComplete="country"
                options={COUNTRIES.map((c) => ({ value: c.code, label: c.name, hint: c.code }))}
              />
              {wrong('country')}
            </div>
            {input('phone', isDe ? 'Telefonnummer' : 'Phone', { type: 'tel', placeholder: '+49 170 1234567', autoComplete: 'tel' })}
            {input('company', isDe ? 'Unternehmen' : 'Company', { placeholder: 'Acme GmbH', autoComplete: 'organization' })}
            {input('vat_id', isDe ? 'EU-USt-IdNr.' : 'EU VAT ID', { placeholder: 'DE123456789', className: 'uppercase' })}
          </div>

          {part === 'billing' && (
            <label className="s-check mt-5">
              <input type="checkbox" name="newsletter" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
              <span>
                {isDe
                  ? 'Newsletter per E-Mail erhalten: neue Server, Apps und Angebote. Jederzeit abbestellbar.'
                  : 'Get the newsletter by email: new servers, apps and offers. Unsubscribe any time.'}
              </span>
            </label>
          )}

          {error && <div className="mt-4"><FormError>{error}</FormError></div>}

          <div className="flex flex-wrap gap-2.5 mt-6">
            {part === 'billing' && (
              <Btn soft onClick={() => { setProblem(null); goTo('username'); }}>{isDe ? 'Zurück' : 'Back'}</Btn>
            )}
            <Btn type="submit" disabled={submitting} className="flex-1">
              {part === 'login'
                ? isDe ? 'Weiter zur Adresse' : 'Continue to address'
                : submitting
                  ? isDe ? 'Konto wird erstellt…' : 'Creating account…'
                  : isDe ? 'Konto erstellen' : 'Create account'}
            </Btn>
          </div>
          {part === 'billing' && (
            <p className="s-note mt-4">
              {isDe ? 'Danach erhalten Sie einen Bestätigungslink per E-Mail.' : 'You will then get a verification link by email.'}
            </p>
          )}
        </form>
      )}

      {step === 'verify_notice' && (
        <div>
          <p className="s-dim">
            {isDe
              ? 'Nichts angekommen? Sehen Sie nach ein paar Minuten auch im Spam\u2011Ordner nach.'
              : 'Nothing there? After a few minutes, look in your spam folder too.'}
          </p>
          {ordering && (
            <p className="mt-3">
              {isDe
                ? 'Kommen Sie nach dem Bestätigen in diesen Tab zurück und melden Sie sich hier an. Dann geht es mit Ihrer Bestellung weiter.'
                : 'After confirming, come back to this tab and sign in here. Your order then continues.'}
            </p>
          )}
          {newsletterFailed && (
            <p role="status" className="s-dim mt-3">
              {isDe
                ? 'Die Anmeldung zum Newsletter hat nicht geklappt. Auf der Startseite können Sie es noch einmal versuchen.'
                : 'Signing up for the newsletter did not work. You can try again on the home page.'}
            </p>
          )}
          <div className="grid sm:flex gap-2.5 mt-6">
            <Btn onClick={() => navigate(localePath('/login'))}>{isDe ? 'Weiter zur Anmeldung' : 'Proceed to sign in'}</Btn>
            <Btn soft onClick={handleResend} disabled={resending}>
              {resending ? (isDe ? 'Wird gesendet…' : 'Sending…') : isDe ? 'E-Mail erneut senden' : 'Resend email'}
            </Btn>
          </div>
          {resendStatus && <p role="status" className="s-note mt-4">{resendStatus}</p>}
        </div>
      )}
      {step === 'form' && part === 'login' && (
        <p className="mt-6">
          <span className="s-dim">{isDe ? 'Sie haben bereits ein Konto?' : 'Already have an account?'}</span>{' '}
          <To href="/login" className="s-link">{isDe ? 'Anmelden' : 'Sign in'}</To>
        </p>
      )}
    </AuthPanel>
  );
}
