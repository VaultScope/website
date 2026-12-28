import { useMemo, useState, type CSSProperties, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ask, passwordField } from '../../../components/dash/Ask';
import { Choice, CopyIcon, Def, Defs, Panel, Wait } from '../../../components/dash';
import { LoadError } from '../../../components/LoadError';
import { Btn, To } from '../../../components/site';
import { useToast } from '../../../components/Toast';
import { useTheme, type Mode } from '../../../hooks/useTheme';
import { useLanguage, type Locale } from '../../../i18n';
import { t } from '../../../i18n/pair';
import { cleanVatId, countries, postalCodeProblem, vatIdProblem } from '../../../lib/address';
import { api } from '../../../lib/api';
import { logout } from '../../../lib/auth';
import { count, day } from '../../../lib/format';
import { changed, forget, put, useData } from '../../../lib/live';
import { problem } from '../../../lib/problem';
import { customerNumber, PROFILE, type Profile } from '../../../lib/profile';
import { setStoredUsername } from '../../../lib/quickNav';
import { isOver, type Service } from '../../../lib/services';
import { DiscordPanel } from './Discord';
import { Frame } from './Frame';

/** /dashboard/profile: who the customer is, and what belongs to the account as a whole. */
export function Account() {
  const { success } = useToast();
  const { data, error, loading, reload } = useData<Profile>(PROFILE);
  const [moving, setMoving] = useState(false);
  return (
    <Frame page="account">
      {loading ? (
        <Wait rows={4} height={96} what={t('Loading your account', 'Ihr Konto wird geladen')} />
      ) : !data ? (
        <LoadError one what={t('your account', 'Ihr Konto')} onRetry={error ? reload : undefined} />
      ) : (
        <div className="d-two">
          <Details key={data.id} profile={data} />
          <div className="d-panels">
            <Panel title={t('Your account', 'Ihr Konto')}>
              <Defs>
                <Def label={t('Email', 'E-Mail')} acts={<Btn small soft onClick={() => setMoving(true)}>{t('Change', 'Ändern')}</Btn>}>{data.email.split('@')[0]}<wbr />@{data.email.split('@').slice(1).join('@')}</Def>
                <Def label={t('Customer number', 'Kundennummer')} acts={<CopyIcon text={customerNumber(data.id)} what={t('customer number', 'Kundennummer')} />}><span className="d-code">{customerNumber(data.id)}</span></Def>
                <Def label={t('Account ID', 'Konto-ID')} acts={<CopyIcon text={data.id} what={t('account ID', 'Konto-ID')} />}><span className="d-code d-cut block" title={data.id}>{data.id}</span></Def>
                {data.created_at && <Def label={t('Customer since', 'Kunde seit')}>{day(data.created_at)}</Def>}
              </Defs>
              {moving && (
                <Ask
                  title={t('Change your email address', 'E-Mail-Adresse ändern')}
                  text={t('We send a link to the new address. Once you open it, the new address takes effect and you have to sign in again on every device.', 'Wir senden einen Link an die neue Adresse. Sobald Sie ihn öffnen, gilt die neue Adresse, und Sie müssen sich auf jedem Gerät neu anmelden.')}
                  fields={[
                    { key: 'email', label: t('New email address', 'Neue E-Mail-Adresse'), type: 'email', max: 255, empty: t('Enter the new address.', 'Bitte geben Sie die neue Adresse ein.'), check: (v) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? undefined : t('Enter a valid email address.', 'Bitte geben Sie eine gültige E-Mail-Adresse ein.')) },
                    passwordField(),
                  ]}
                  act={t('Send link', 'Link senden')}
                  doing={t('Sending…', 'Wird gesendet …')}
                  failed={t('The link could not be sent.', 'Der Link konnte nicht gesendet werden.')}
                  onClose={() => setMoving(false)}
                  onSubmit={async ({ email, password }) => {
                    await api.post('/storefront/profile/email', { email: email.trim(), current_password: password });
                    setMoving(false);
                    success(t(`We sent a link to ${email.trim()}. It is valid for 1 hour.`, `Ein Link ist unterwegs an ${email.trim()}. Er ist 1 Stunde gültig.`));
                  }}
                />
              )}
            </Panel>
            <Display />
            <DiscordPanel />
            <YourData />
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ── Name and address ──────────────────────────────────────────────────────── */

const FIELDS = ['username', 'name', 'phone', 'company', 'vat_id', 'address', 'postal_code', 'city', 'country'] as const;
type Key = (typeof FIELDS)[number];
type Values = Record<Key, string>;

const valuesOf = (p: Profile) => Object.fromEntries(FIELDS.map((key) => [key, String(p[key] ?? '')])) as Values;

function Details({ profile }: { profile: Profile }) {
  const saved = useMemo(() => valuesOf(profile), [profile]);
  const [values, setValues] = useState(saved);
  const [before, setBefore] = useState(saved);
  const [wrong, setWrong] = useState<Partial<Values>>({});
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const lands = useMemo(countries, []);
  const dirty = FIELDS.some((key) => values[key].trim() !== before[key]);

  // Changed somewhere else, such as on another device: taken over, unless something is being typed.
  if (saved !== before && FIELDS.some((key) => saved[key] !== before[key]) && !busy) {
    setBefore(saved);
    if (!dirty) setValues(saved);
  }

  const change = (key: Key, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setWrong(({ [key]: _, ...rest }) => rest);
    setSaid(null);
  };

  /** Asks the EU's register. A VAT ID that it knows is marked as confirmed by the API. */
  const checkVat = async (id: string): Promise<{ text: string; bad?: boolean }> => {
    try {
      const answer = await api.post<{ valid?: boolean; unavailable?: boolean }>('/storefront/profile/verify-vat', { vat_id: id });
      if (answer?.valid) {
        put<Profile>(PROFILE, (p) => ({ ...p, vat_verified: true }));
        return { text: t('Your VAT ID is confirmed.', 'Ihre USt-IdNr. ist bestätigt.') };
      }
      if (answer?.unavailable) return { text: t('The EU register isn’t responding right now. Check your VAT ID again later.', 'Das Register der EU antwortet gerade nicht. Bitte prüfen Sie Ihre USt-IdNr. später noch einmal.'), bad: true };
      return { text: t('The EU register doesn’t recognise this VAT ID. Please check it.', 'Das Register der EU kennt diese USt-IdNr. nicht. Bitte prüfen Sie sie.'), bad: true };
    } catch (e) {
      return { text: problem(e, t('The VAT ID could not be checked.', 'Die USt-IdNr. konnte nicht geprüft werden.')), bad: true };
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const next = Object.fromEntries(FIELDS.map((key) => [key, key === 'vat_id' ? cleanVatId(values[key]) : values[key].trim()])) as Values;
    // What was never filled in is only asked for once the address is changed.
    const address = (['address', 'postal_code', 'city', 'country'] as const).some((key) => next[key] !== before[key]);
    const found: Partial<Values> = {
      ...(!next.username && { username: t('Enter a username.', 'Bitte geben Sie einen Benutzernamen ein.') }),
      ...(next.username.includes('@') && { username: t('A username can’t have an “@” in it.', 'Der Benutzername darf kein „@“ enthalten.') }),
      ...(!next.name && { name: t('Enter your name.', 'Bitte geben Sie Ihren Namen ein.') }),
      ...(address && {
        ...(!next.address && { address: t('Enter your street and house number.', 'Bitte geben Sie Straße und Hausnummer ein.') }),
        ...(!next.postal_code ? { postal_code: t('Enter your postal code.', 'Bitte geben Sie Ihre Postleitzahl ein.') } : postalCodeProblem(next.country, next.postal_code) && { postal_code: postalCodeProblem(next.country, next.postal_code) }),
        ...(!next.city && { city: t('Enter your city.', 'Bitte geben Sie Ihren Ort ein.') }),
        ...(!next.country && { country: t('Choose your country.', 'Bitte wählen Sie Ihr Land.') }),
      }),
      ...(next.vat_id !== before.vat_id && vatIdProblem(next.country, next.vat_id) && { vat_id: vatIdProblem(next.country, next.vat_id) }),
    };
    setWrong(found);
    setSaid(null);
    const first = FIELDS.find((key) => found[key]);
    if (first) return document.getElementById(`account-${first}`)?.focus();

    setBusy(true);
    try {
      const answer = await api.put<Profile>(PROFILE, next);
      const now = { ...profile, ...next, vat_verified: next.vat_id === before.vat_id && profile.vat_verified, ...answer };
      put<Profile>(PROFILE, () => now);
      setValues(valuesOf(now));
      setBefore(valuesOf(now));
      // The navigation shows it.
      localStorage.setItem('vs_user_name', next.name);
      setStoredUsername(next.username);
      changed('/storefront/billing');
      const saidSo = t('Saved.', 'Gespeichert.');
      if (next.vat_id && !now.vat_verified) {
        const vat = await checkVat(next.vat_id);
        setSaid({ text: `${saidSo} ${vat.text}`, bad: vat.bad });
      } else {
        setSaid({ text: saidSo });
      }
    } catch (err) {
      setSaid({ text: problem(err, t('Your details could not be saved.', 'Ihre Angaben konnten nicht gespeichert werden.')), bad: true });
    } finally {
      setBusy(false);
    }
  };

  const field = (key: Key, label: string, more: InputHTMLAttributes<HTMLInputElement> = {}, help?: ReactNode) => (
    <Field id={`account-${key}`} label={label} wrong={wrong[key]} help={help}>
      {(aria) => <input {...aria} name={key} className="vs-input w-full" value={values[key]} onChange={(e) => change(key, e.target.value)} {...more} />}
    </Field>
  );

  return (
    <Panel title={t('Your details', 'Ihre Angaben')}>
      <form onSubmit={save} noValidate>
        <div className="d-form">
          {field('username', t('Username', 'Benutzername'), { autoComplete: 'username', autoCapitalize: 'off', spellCheck: false, maxLength: 150 }, t('Shown with your posts in the forum, instead of your name.', 'Steht im Forum bei Ihren Beiträgen statt Ihres Namens.'))}
          {field('name', t('Full name', 'Vor- und Nachname'), { autoComplete: 'name', maxLength: 255 })}
          {field('phone', t('Phone', 'Telefon'), { type: 'tel', autoComplete: 'tel', maxLength: 50 })}
        </div>
        <h3 className="d-sub">{t('Billing address', 'Rechnungsadresse')}</h3>
        <div className="d-form">
          {field('company', t('Company', 'Unternehmen'), { autoComplete: 'organization', maxLength: 255 })}
          {field(
            'vat_id',
            t('VAT ID', 'USt-IdNr.'),
            { placeholder: 'DE123456789', autoCapitalize: 'characters', spellCheck: false, maxLength: 32 },
            profile.vat_id && values.vat_id === before.vat_id ? (
              profile.vat_verified ? (
                t('Confirmed by the EU register.', 'Vom Register der EU bestätigt.')
              ) : (
                <>
                  {t('Not confirmed yet.', 'Noch nicht bestätigt.')}{' '}
                  <button type="button" className="s-link" disabled={busy} onClick={async () => { setBusy(true); setSaid(await checkVat(before.vat_id)); setBusy(false); }}>{t('Check now', 'Jetzt prüfen')}</button>
                </>
              )
            ) : (
              t('For companies. It is checked when you save.', 'Für Unternehmen. Sie wird beim Speichern geprüft.')
            ),
          )}
          <div className="wide">{field('address', t('Street and number', 'Straße und Hausnummer'), { autoComplete: 'street-address', maxLength: 255 })}</div>
          <div className="d-place wide">
            {field('postal_code', t('Postal code', 'Postleitzahl'), { autoComplete: 'postal-code', maxLength: 20 })}
            {field('city', t('City', 'Ort'), { autoComplete: 'address-level2', maxLength: 100 })}
          <Field id="account-country" label={t('Country', 'Land')} wrong={wrong.country}>
            {(aria) => (
              <select {...aria} name="country" className="vs-input w-full" autoComplete="country" value={values.country} onChange={(e) => change('country', e.target.value)}>
                {!values.country && <option value="">{t('Select', 'Bitte wählen')}</option>}
                {values.country && !lands.some((c) => c.code === values.country) && <option value={values.country}>{values.country}</option>}
                {lands.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            )}
          </Field>
          </div>
        </div>
        <div className="d-save">
          <Btn type="submit" disabled={!dirty || busy}>{busy ? t('Saving…', 'Wird gespeichert …') : t('Save', 'Speichern')}</Btn>
          {dirty && !busy && <Btn soft onClick={() => { setValues(before); setWrong({}); setSaid(null); }}>{t('Discard changes', 'Änderungen verwerfen')}</Btn>}
          <p role="status" data-bad={said?.bad || undefined}>{said?.text}</p>
        </div>
      </form>
    </Panel>
  );
}

function Field({ id, label, help, wrong, children }: { id: string; label: string; help?: ReactNode; wrong?: string; children: (aria: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode }) {
  return (
    <div className="s-field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': !!wrong || undefined, 'aria-describedby': wrong || help ? `${id}-text` : undefined })}
      {wrong ? <p id={`${id}-text`} role="alert" className="s-wrong">{wrong}</p> : help && <p id={`${id}-text`} className="d-help">{help}</p>}
    </div>
  );
}

/* ── How the dashboard looks ───────────────────────────────────────────────── */

function Display() {
  const { locale, switchLocale } = useLanguage();
  const { mode, setTheme } = useTheme();
  return (
    <Panel title={t('Display', 'Darstellung')}>
      <div className="d-form" style={{ '--form': '200px' } as CSSProperties}>
        <div className="s-field">
          <span>{t('Language', 'Sprache')}</span>
          <Choice label={t('Language', 'Sprache')} value={locale} onChange={(to) => switchLocale(to as Locale)} items={[['en', 'English'], ['de', 'Deutsch']]} />
        </div>
        <div className="s-field">
          <span>Design</span>
          <Choice label="Design" value={mode} onChange={(to) => setTheme(to as Mode)} items={[['light', t('Light', 'Hell')], ['dark', t('Dark', 'Dunkel')], ['system', t('Automatic', 'Automatisch')]]} />
        </div>
      </div>
    </Panel>
  );
}

/* ── What is stored, and the end of the account ────────────────────────────── */

function YourData() {
  const { success, error: failed } = useToast();
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const { data: all } = useData<Service[]>('/storefront/services');
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const running = (Array.isArray(all) ? all : []).filter((s) => !isOver(s)).length;

  const send = async () => {
    setBusy(true);
    try {
      await api.post('/storefront/profile/data-export');
      success(t('Your data will arrive by email within a few minutes.', 'Ihre Daten kommen in wenigen Minuten per E-Mail.'));
    } catch (e) {
      failed(problem(e, t('The export could not be requested.', 'Der Export konnte nicht angefordert werden.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={t('Your data', 'Ihre Daten')}>
      <ul className="d-lines">
        <li>
          <div>
            <b>{t('Export', 'Export')}</b>
            <small>{t('Everything stored for your account, as a ZIP file by email. Passwords are not included.', 'Alles, was zu Ihrem Konto gespeichert ist, als ZIP-Datei per E-Mail. Passwörter sind nicht dabei.')}</small>
          </div>
          <Btn small soft onClick={send} disabled={busy}>{busy ? t('Requesting…', 'Wird angefordert …') : t('Request', 'Anfordern')}</Btn>
        </li>
        <li>
          <div>
            <b>{t('Delete account', 'Konto löschen')}</b>
            <small>{t('Possible once all your services have ended.', 'Möglich, sobald alle Ihre Dienste beendet sind.')}</small>
          </div>
          <button type="button" className="vs-btn-secondary s-btn small" data-danger="" onClick={() => setClosing(true)}>{t('Delete', 'Löschen')}</button>
        </li>
      </ul>
      {closing && (
        <Ask
          title={t('Delete your account?', 'Ihr Konto löschen?')}
          danger
          disabled={running > 0}
          act={t('Delete account', 'Konto löschen')}
          doing={t('Deleting…', 'Wird gelöscht …')}
          failed={t('Your account could not be deleted.', 'Ihr Konto konnte nicht gelöscht werden.')}
          fields={[passwordField()]}
          onClose={() => setClosing(false)}
          onSubmit={async ({ password }) => {
            await api.delete('/storefront/profile', { password });
            logout();
            forget();
            success(t('Your account has been deleted.', 'Ihr Konto ist gelöscht.'));
            navigate(localePath('/'));
          }}
        >
          {running > 0 ? (
            <p>
              {t(`You still have ${count(running, 'service')}. Cancel ${running === 1 ? 'it' : 'them'} first. Once ${running === 1 ? 'it has' : 'they have'} ended, you can delete your account.`, `Sie haben noch ${count(running, 'Dienst', 'Dienste')}. Kündigen Sie ${running === 1 ? 'ihn' : 'sie'} zuerst. Nach dem Ende der Laufzeit können Sie Ihr Konto löschen.`)}{' '}
              <To href="/dashboard" className="s-link">{t('Go to your services', 'Zu Ihren Diensten')}</To>
            </p>
          ) : (
            <ul className="d-points !mt-0">
              <li>{t('Your account and personal data will be deleted immediately. This can’t be undone.', 'Ihr Konto und Ihre persönlichen Daten werden sofort gelöscht. Das lässt sich nicht rückgängig machen.')}</li>
              <li>{t('Invoices are kept for as long as the law requires.', 'Rechnungen bewahren wir so lange auf, wie es das Gesetz verlangt.')}</li>
              <li>{t('Open invoices still have to be paid.', 'Offene Rechnungen müssen weiterhin bezahlt werden.')}</li>
              <li>{t('Your forum posts will remain, without your username.', 'Ihre Beiträge im Forum bleiben stehen, ohne Ihren Benutzernamen.')}</li>
            </ul>
          )}
        </Ask>
      )}
    </Panel>
  );
}
