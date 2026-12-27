import { useId, useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { t } from '../../i18n/pair';
import { num } from '../../lib/format';
import { Choice, cx, Fold, Switch } from './index';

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
}

/** Fields of a CAMOS form, which writes some things its own way. */
export function fromForm(fields: unknown): SettingField[] {
  if (!Array.isArray(fields)) return [];
  return fields
    .filter((f) => f && (f.variable || f.id))
    .map((f) => ({
      ...f,
      key: String(f.variable || f.id),
      secret: f.type === 'password',
      options: Array.isArray(f.options) ? f.options : String(f.options ?? '').split(',').map((o) => o.trim()).filter(Boolean),
    }));
}

export type Values = Record<string, string>;

/** What a setting is called, in the reader's language. */
export const labelOf = (f: SettingField) => t(f.label, f.label_de || f.label) || f.key;
const helpOf = (f: SettingField) => t(f.help, f.help_de || f.help);

const isOn = (f: SettingField, value: string | undefined) => (f.on ? value === f.on : value === 'true' || value === '1');

/** What the fields start with. */
export function startValues(fields: SettingField[]): Values {
  const values: Values = {};
  for (const f of fields) {
    if (f.type === 'checkbox') values[f.key] = isOn(f, f.default) ? (f.on ?? 'true') : (f.off ?? 'false');
    else values[f.key] = f.default || (f.type === 'select' ? (f.options?.[0] ?? '') : '');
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
const title = (option: string) => (/^[a-z]+$/.test(option) ? option[0].toUpperCase() + option.slice(1) : option);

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
  const help = wrong ?? (f.secret && known ? t('Currently set. Enter a new value to change it.', 'Ist gesetzt. Zum Ändern einen neuen Wert eingeben.') : helpOf(f) || undefined);
  const about = help ? `${id}-help` : undefined;
  const note = help && <p id={about} className={wrong ? 's-wrong' : 'd-help'} role={wrong ? 'alert' : undefined}>{help}</p>;

  if (f.type === 'checkbox') {
    const on = isOn(f, value);
    return (
      <div>
        <Switch checked={on} onChange={(next) => onChange(next ? (f.on ?? 'true') : (f.off ?? 'false'))} label={label} text={helpOf(f)} />
      </div>
    );
  }
  const name = (
    <>
      {label}
      {!f.required && !f.default && f.type !== 'select' && !label.endsWith(')') && <small> (optional)</small>}
    </>
  );
  if (f.options?.length && isShort(f.options)) {
    return (
      <fieldset className="s-field">
        <legend>{name}</legend>
        <Choice label={label} value={value} onChange={onChange} items={f.options.map((o) => [o, title(o)] as const)} />
        {note}
      </fieldset>
    );
  }

  const shared = { id, value, 'aria-invalid': wrong ? true : undefined, 'aria-describedby': about, required: f.required } as const;
  const list = f.type === 'timezone' ? timeZones() : f.options?.length ? f.options : null;
  return (
    <div className={cx('s-field', f.type === 'ssh_key_selector' && 'wide')}>
      <label htmlFor={id}>{name}</label>
      {list ? (
        <select {...shared} className="vs-input w-full" onChange={(e) => onChange(e.target.value)}>
          {value && !list.includes(value) && <option value={value}>{value}</option>}
          {!value && <option value="">{t('Choose', 'Bitte wählen')}</option>}
          {list.map((o) => <option key={o} value={o}>{f.type === 'timezone' ? o.replace(/_/g, ' ') : o}</option>)}
        </select>
      ) : f.type === 'ssh_key_selector' ? (
        <textarea {...shared} rows={3} className="vs-input w-full d-code" spellCheck={false} placeholder="ssh-ed25519 AAAAC3NzaC…" onChange={(e) => onChange(e.target.value)} />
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
