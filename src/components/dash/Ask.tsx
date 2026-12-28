import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { getStoredClaims } from '../../lib/auth';
import { problem } from '../../lib/problem';
import { Modal } from '../Modal';
import { Btn } from '../site';

export interface AskField {
  key: string;
  label: string;
  help?: ReactNode;
  /** `code` is one from an authenticator app. */
  type?: 'text' | 'email' | 'password' | 'code';
  /** What a password manager may fill in. */
  fill?: 'current-password' | 'new-password';
  start?: string;
  max?: number;
  /** What is wrong with it, once it is filled in. */
  check?: (value: string, all: Record<string, string>) => string | undefined;
  /** What to say when it is empty. */
  empty: string;
  optional?: boolean;
}

interface Props {
  title: string;
  text?: ReactNode;
  fields: AskField[];
  /** On the button, and while it works. */
  act: string;
  doing: string;
  danger?: boolean;
  /** It can't be done now. The dialog says why. */
  disabled?: boolean;
  /** Does it. What it throws stands in the dialog, and what was typed stays. */
  onSubmit: (values: Record<string, string>) => Promise<unknown>;
  onClose: () => void;
  /** For errors that don't explain themselves. */
  failed: string;
  children?: ReactNode;
}

/** The account's own password, which every risky change asks for. */
export const passwordField = (label = t('Your password', 'Ihr Passwort')): AskField => ({
  key: 'password',
  label,
  type: 'password',
  fill: 'current-password',
  empty: t('Enter your password.', 'Bitte geben Sie Ihr Passwort ein.'),
});

/** A dialog that asks for a few things and then does one. */
export function Ask({ title, text, fields, act, doing, danger, disabled, onSubmit, onClose, failed, children }: Props) {
  const id = useId();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, f.start ?? ''])));
  const [wrong, setWrong] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    // React passes it on to a form around the dialog, which would be sent as well.
    e.stopPropagation();
    if (busy || disabled) return;
    const found = Object.fromEntries(fields.map((f) => [f.key, values[f.key]?.trim() ? f.check?.(values[f.key], values) : !f.optional && f.empty]).filter(([, why]) => why));
    setWrong(found);
    setError('');
    const first = fields.find((f) => found[f.key]);
    if (first) return document.getElementById(`${id}-${first.key}`)?.focus();
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(problem(err, failed));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      busy={busy}
      title={title}
      description={text}
      footer={
        <>
          <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn type="submit" form={id} danger={danger} disabled={busy || disabled}>{busy ? doing : act}</Btn>
        </>
      }
    >
      <form id={id} onSubmit={submit} noValidate className="grid gap-4">
        {children}
        {/* So that a password manager knows whose password it is. */}
        {fields.some((f) => f.type === 'password') && <input type="text" autoComplete="username" value={getStoredClaims()?.email ?? ''} readOnly hidden />}
        {!disabled && fields.map((f, i) => (
          <div key={f.key} className="s-field">
            <label htmlFor={`${id}-${f.key}`}>{f.label}{f.optional && <small> (optional)</small>}</label>
            <input
              id={`${id}-${f.key}`}
              className="vs-input w-full"
              type={!f.type || f.type === 'code' ? 'text' : f.type}
              value={values[f.key] ?? ''}
              maxLength={f.max}
              autoComplete={f.type === 'code' ? 'one-time-code' : f.fill ?? 'off'}
              autoCapitalize="off"
              spellCheck={false}
              aria-invalid={!!wrong[f.key] || undefined}
              aria-describedby={wrong[f.key] ? `${id}-${f.key}-wrong` : f.help ? `${id}-${f.key}-help` : undefined}
              data-autofocus={i === 0 || undefined}
              onChange={(e) => {
                const value = e.target.value;
                setValues((v) => ({ ...v, [f.key]: value }));
                setWrong(({ [f.key]: _, ...rest }) => rest);
                setError('');
              }}
            />
            {wrong[f.key] ? <p id={`${id}-${f.key}-wrong`} role="alert" className="s-wrong">{wrong[f.key]}</p> : f.help && <p id={`${id}-${f.key}-help`} className="d-help">{f.help}</p>}
          </div>
        ))}
        {error && <p role="alert" className="s-wrong !mt-0">{error}</p>}
      </form>
    </Modal>
  );
}
