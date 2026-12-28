import { useId, useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { t } from '../../i18n/pair';
import { euro, num } from '../../lib/format';
import { Choice, Fold, Switch } from './index';
import { KeyLines } from './Keys';

/**
 * The settings of an app, a game or a plan. What is asked for comes from the forms that staff edit
 * in CAMOS, so nothing here knows a particular app.
 */
export interface SettingField {
  key: string;
  label?: string;
  /** The same in German. Without it the English one stands there. */
  label_de?: string;
  type?: string;
  default?: string;
  required?: boolean;
  /** Never shown in the clear. Left empty, one is made up when the service is set up. */
  secret?: boolean;
  options?: string[];
  help?: string;
  help_de?: string;
  /** Folded in: most people don't need it. */
  advanced?: boolean;
  min?: number;
  max?: number;
  /** What a switch stands for, "true" and "false" unless said otherwise. */
  on?: string;
  off?: string;
  /** What a select offers, if a choice has a name or a price of its own. Net prices, for one payment and once. */
  choices?: Offer[];
  /** What a switch costs while it is on, or one unit of a number. */
  recurring?: string | number;
  once?: string | number;
  /** Asked once the order is paid. */
  after?: boolean;
}

export interface Offer {
  id: string;
  label: string;
  label_de?: string;
  recurring?: string | number;
  once?: string | number;
}

/** Fields of a CAMOS form, which writes some things its own way. */
export function fromForm(fields: unknown): SettingField[] {
  if (!Array.isArray(fields)) return [];
  return fields
    .filter((f) => f && (f.key || f.variable || f.id))
    .map((f) => ({
      ...f,
      // `key` in the form of an order, `variable` in a form as staff wrote it.
      key: String(f.key || f.variable || f.id),
      secret: f.type === 'password',
      options: Array.isArray(f.choices) && f.choices.length ? f.choices.map((c: Offer) => c.id) : Array.isArray(f.options) ? f.options : String(f.options ?? '').split(',').map((o) => o.trim()).filter(Boolean),
    }));
}

export type Values = Record<string, string>;

/** What a setting is called, in the reader's language. */
export const labelOf = (f: SettingField) => t(f.label, f.label_de || f.label) || f.key;
const helpOf = (f: SettingField) => t(f.help, f.help_de || f.help);

const offerOf = (f: SettingField, id: string) => f.choices?.find((c) => c.id === id);

/** "+€6.00, €3.00 one-time". Empty for what costs nothing. */
export const extraPrice = (recurring: unknown, once: unknown) =>
  [Number(recurring) > 0 && `+${euro(Number(recurring))}`, Number(once) > 0 && t(`${euro(Number(once))} one-time`, `einmalig ${euro(Number(once))}`)].filter(Boolean).join(', ');

/** The answers that cost something, with what they add to the plan. */
export function costsOf(fields: SettingField[], values: Values): { name: string; recurring: number; once: number }[] {
  return fields.flatMap((f) => {
    const value = (values[f.key] ?? '').trim();
    const offer = offerOf(f, value);
    const times = f.type === 'number' ? Math.max(0, Math.floor(Number(value)) || 0) : f.type === 'checkbox' && isOn(f, value) ? 1 : 0;
    const from = offer ?? f;
    const [recurring, once] = [from.recurring, from.once].map((price) => (Number(price) || 0) * (offer ? 1 : times));
    if (recurring + once <= 0) return [];
    const shown = offer ? `: ${t(offer.label, offer.label_de || offer.label)}` : f.type === 'number' ? `: ${times}` : '';
    return [{ name: `${labelOf(f)}${shown}`, recurring, once }];
  });
}

const isOn = (f: SettingField, value: string | undefined) => (f.on ? value === f.on : value === 'true' || value === '1');

/** Nothing is chosen for the customer where it could cost something. */
const mayStayOpen = (f: SettingField) => !!f.choices?.some((c) => c.label !== c.id || Number(c.recurring) > 0 || Number(c.once) > 0);

/** What the fields start with. */
export function startValues(fields: SettingField[]): Values {
  const values: Values = {};
  for (const f of fields) {
    if (f.type === 'checkbox') values[f.key] = isOn(f, f.default) ? (f.on ?? 'true') : (f.off ?? 'false');
    else values[f.key] = f.default || (f.type === 'select' && !mayStayOpen(f) ? (f.options?.[0] ?? '') : '');
  }
  return values;
}

/** What still has to be put right, by field. `known` are secrets that are set already. */
export function problemsOf(fields: SettingField[], values: Values, known?: Set<string>): Record<string, string> {
  const wrong: Record<string, string> = {};
  for (const f of fields) {
    const value = (values[f.key] ?? '').trim();
    if (!value) {
      if (f.required && f.type !== 'checkbox' && !known?.has(f.key)) wrong[f.key] = t('This field is required.', 'Bitte ausfüllen.');
      continue;
    }
    if (f.type !== 'number') continue;
    const n = Number(value);
    if (!Number.isFinite(n)) wrong[f.key] = t('Enter a number.', 'Bitte geben Sie eine Zahl ein.');
    else if ((f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) {
      const [min, max] = [num(f.min ?? 0, 2), num(f.max ?? 0, 2)];
      wrong[f.key] =
        f.min !== undefined && f.max !== undefined
          ? t(`Enter a number from ${min} to ${max}.`, `Bitte geben Sie eine Zahl von ${min} bis ${max} ein.`)
          : f.min !== undefined
            ? t(`Enter at least ${min}.`, `Mindestens ${min}.`)
            : t(`Enter at most ${max}.`, `Höchstens ${max}.`);
    }
  }
  return wrong;
}

/** What is sent: a secret that was left empty is made up by the server, so it stays out. */
export const toSend = (fields: SettingField[], values: Values): Values =>
  Object.fromEntries(fields.filter((f) => !(f.secret && !(values[f.key] ?? '').trim())).map((f) => [f.key, values[f.key] ?? '']));

interface Props {
  fields: SettingField[];
  values: Values;
  onChange: (key: string, value: string) => void;
  wrong?: Record<string, string>;
  /** Secrets that are set. The field then says so, and stays empty. */
  known?: Set<string>;
  /** Stands before the first setting. */
  head?: ReactNode;
  /** Stands with the settings most people don't need. */
  more?: ReactNode;
}

export function Settings({ fields, values, onChange, wrong = {}, known, head, more }: Props) {
  const main = fields.filter((f) => !f.advanced);
  const rest = fields.filter((f) => f.advanced);
  const one = (f: SettingField) => <Setting key={f.key} field={f} value={values[f.key] ?? ''} onChange={(v) => onChange(f.key, v)} wrong={wrong[f.key]} known={known?.has(f.key)} />;
  const restWrong = rest.some((f) => wrong[f.key]);
  return (
    <>
      {(head || main.length > 0) && <div className="d-form">{head}{main.map(one)}</div>}
      {(rest.length > 0 || more) && (
        <Fold key={String(restWrong)} label={t('More settings', 'Weitere Einstellungen')} start={restWrong}>
          <div className="d-form">
            {rest.map(one)}
            {more}
          </div>
        </Fold>
      )}
    </>
  );
}

/** Up to four short choices stand next to each other, more of them in a list. */
const isShort = (options: string[]) => options.length <= 4 && options.join('').length <= 36;
const word = (option: string) => (/^[a-z]+$/.test(option) ? option[0].toUpperCase() + option.slice(1) : option);

let zones: string[] | undefined;
const timeZones = () => (zones ??= typeof Intl.supportedValuesOf === 'function' ? ['UTC', ...Intl.supportedValuesOf('timeZone').filter((z) => z !== 'UTC')] : ['UTC', 'Europe/Berlin']);

interface SettingProps {
  field: SettingField;
  value: string;
  onChange: (value: string) => void;
  wrong?: string;
  known?: boolean;
}

export function Setting({ field: f, value, onChange, wrong, known }: SettingProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const label = labelOf(f);
  // What happens when a secret stays empty differs from app to app, so its form has to say it.
  const help = wrong ?? (f.secret && known ? t('Currently set. Enter a new value to change it.', 'Bereits gesetzt. Zum Ändern geben Sie einen neuen Wert ein.') : helpOf(f) || undefined);
  const about = help ? `${id}-help` : undefined;
  const note = help && <p id={about} className={wrong ? 's-wrong' : 'd-help'} role={wrong ? 'alert' : undefined}>{help}</p>;

  const extra = extraPrice(f.recurring, f.once);
  const nameOf = (o: string) => {
    const offer = offerOf(f, o);
    if (!offer) return word(o);
    const price = extraPrice(offer.recurring, offer.once);
    return `${offer.label === o ? word(o) : t(offer.label, offer.label_de || offer.label)}${price && ` (${price})`}`;
  };

  if (f.type === 'checkbox') {
    const on = isOn(f, value);
    return (
      <div>
        <Switch checked={on} onChange={(next) => onChange(next ? (f.on ?? 'true') : (f.off ?? 'false'))} label={extra ? `${label} (${extra})` : label} text={helpOf(f)} />
      </div>
    );
  }
  const name = (
    <>
      {label}
      {extra && f.type === 'number' && <small> ({t(`${extra} each`, `${extra} pro Stück`)})</small>}
      {!f.required && !f.default && f.type !== 'select' && !label.endsWith(')') && <small> (optional)</small>}
    </>
  );
  const unset = mayStayOpen(f) && !f.default;
  if (f.options?.length && !unset && isShort(f.options.map(nameOf))) {
    return (
      <fieldset className="s-field">
        <legend>{name}</legend>
        <Choice label={label} value={value} onChange={onChange} items={f.options.map((o) => [o, nameOf(o)] as const)} />
        {note}
      </fieldset>
    );
  }

  if (f.type === 'ssh_key_selector') {
    return (
      <div className="wide">
        <KeyLines id={id} label={name} value={value} onChange={onChange} invalid={!!wrong} required={f.required} describedBy={about} />
        {note}
      </div>
    );
  }

  const shared = { id, value, 'aria-invalid': wrong ? true : undefined, 'aria-describedby': about, required: f.required } as const;
  const list = f.type === 'timezone' ? timeZones() : f.options?.length ? f.options : null;
  return (
    <div className="s-field">
      <label htmlFor={id}>{name}</label>
      {list ? (
        <select {...shared} className="vs-input w-full" onChange={(e) => onChange(e.target.value)}>
          {value && !list.includes(value) && <option value={value}>{value}</option>}
          {(!value || (unset && !f.required)) && <option value="">{unset && !f.required ? t('None', 'Keine Auswahl') : t('Please select', 'Bitte wählen')}</option>}
          {list.map((o) => <option key={o} value={o}>{f.type === 'timezone' ? o.replace(/_/g, ' ') : f.choices ? nameOf(o) : o}</option>)}
        </select>
      ) : f.secret ? (
        <div className="d-inset">
          <input {...shared} type={open ? 'text' : 'password'} className="vs-input w-full" autoComplete="new-password" spellCheck={false} maxLength={400} onChange={(e) => onChange(e.target.value)} />
          <button type="button" className="s-icon" onClick={() => setOpen(!open)} aria-label={open ? t(`Hide ${label}`, `${label} verbergen`) : t(`Show ${label}`, `${label} anzeigen`)} title={open ? t('Hide', 'Verbergen') : t('Show', 'Anzeigen')}>
            {open ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </div>
      ) : (
        <input
          {...shared}
          type={f.type === 'number' ? 'number' : 'text'}
          min={f.min}
          max={f.max}
          inputMode={f.type === 'number' ? 'numeric' : undefined}
          className="vs-input w-full"
          autoComplete="off"
          spellCheck={false}
          maxLength={400}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {note}
    </div>
  );
}
