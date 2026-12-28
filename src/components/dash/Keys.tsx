import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { put, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { LocaleLink } from '../../i18n/LocaleLink';
import { Modal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Ask, type AskField } from './Ask';
import { Many } from './index';

/** SSH keys and start scripts the customer keeps, to choose from wherever one is needed. */
export interface SshKey {
  id: string;
  name: string;
  public_key: string;
  fingerprint: string;
  created_at: string;
}
export interface Script {
  id: string;
  name: string;
  content: string;
  updated_at: string;
}

export const KEYS = '/storefront/ssh-keys';
export const SCRIPTS = '/storefront/scripts';
export const KEYS_PAGE = '/dashboard/profile/keys';

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
/** What makes a key the same, whatever stands behind it. */
const bodyOf = (line: string) => line.trim().split(/\s+/).slice(0, 2).join(' ');
export const sameKey = (a: string, b: string) => bodyOf(a) === bodyOf(b);

export const keyField = (): AskField => ({
  key: 'key',
  label: t('Public key', 'Öffentlicher Schlüssel'),
  max: 4000,
  help: t('It begins with ssh-ed25519 or ssh-rsa.', 'Er beginnt mit ssh-ed25519 oder ssh-rsa.'),
  check: (v) => (/PRIVATE KEY/.test(v) ? t('That is a private key, which should never leave your computer. Paste the public one.', 'Das ist ein privater Schlüssel, der Ihren Computer nie verlassen sollte. Fügen Sie den öffentlichen ein.') : undefined),
  empty: t('Paste the key.', 'Bitte fügen Sie den Schlüssel ein.'),
});

export const keyText = () => <>{t('Paste the public key: the one line in the file that ends in ', 'Fügen Sie den öffentlichen Schlüssel ein: die eine Zeile aus der Datei, die auf ')}<span className="d-code">.pub</span>{t('.', ' endet.')}</>;

/** Saves a key in the account. */
export function AddKey({ onClose, onAdded }: { onClose: () => void; onAdded?: (key: SshKey) => void }) {
  const { success } = useToast();
  return (
    <Ask
      title={t('Add an SSH key', 'SSH-Schlüssel hinzufügen')}
      text={keyText()}
      fields={[keyField(), { key: 'name', label: 'Name', max: 60, start: '', optional: true, help: t('If left empty, we use the comment at the end of the key.', 'Ohne Angabe nehmen wir den Kommentar am Ende des Schlüssels.'), empty: '' }]}
      act={t('Add', 'Hinzufügen')}
      doing={t('Saving…', 'Wird gespeichert …')}
      failed={t('The key could not be saved.', 'Der Schlüssel konnte nicht gespeichert werden.')}
      onClose={onClose}
      onSubmit={async (v) => {
        const key = await api.post<SshKey>(KEYS, { public_key: v.key.trim(), name: v.name.trim() || undefined });
        put<SshKey[]>(KEYS, (all) => [...(Array.isArray(all) ? all : []), key].sort(byName));
        success(t('The key has been added.', 'Der Schlüssel wurde hinzugefügt.'));
        onAdded?.(key);
        onClose();
      }}
    />
  );
}

interface KeyLinesProps {
  id: string;
  label: ReactNode;
  /** The keys, one per line, as they go to the API. */
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  required?: boolean;
  describedBy?: string;
}

/** The keys of a new server: saved ones to choose from. Without the list, a box to paste them into. */
export function KeyLines({ id, label, value, onChange, invalid, required, describedBy }: KeyLinesProps) {
  const { data, error } = useData<SshKey[]>(KEYS);
  const [adding, setAdding] = useState(false);
  const lines = value.split('\n').map((l) => l.trim()).filter(Boolean);
  if (error && !data) {
    return (
      <div className="s-field wide">
        <label htmlFor={id}>{label}</label>
        <textarea id={id} rows={3} className="vs-input w-full d-code" spellCheck={false} placeholder="ssh-ed25519 AAAAC3NzaC…" value={value} required={required} aria-invalid={invalid || undefined} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  const all = Array.isArray(data) ? data : [];
  const chosen = all.filter((k) => lines.some((l) => sameKey(l, k.public_key))).map((k) => k.id);
  const choose = (ids: string[], from = all) => onChange(from.filter((k) => ids.includes(k.id)).map((k) => k.public_key).join('\n'));
  return (
    <div className="s-field wide">
      {all.length > 0 ? <Many label={label} value={chosen} onChange={(ids) => choose(ids)} items={all.map((k) => [k.id, k.name] as const)} /> : <span id={`${id}-name`}>{label}</span>}
      <button type="button" className="vs-btn-secondary s-btn small mt-2" aria-invalid={invalid || undefined} aria-describedby={describedBy} onClick={() => setAdding(true)}>
        {t('Add an SSH key', 'SSH-Schlüssel hinzufügen')}
      </button>
      {adding && <AddKey onClose={() => setAdding(false)} onAdded={(key) => choose([...chosen, key.id], [...all.filter((k) => k.id !== key.id), key])} />}
    </div>
  );
}

const EXAMPLE = '#cloud-config\npackage_update: true\npackages:\n  - nginx\n';

/** Writes a start script, or changes one. */
export function WriteScript({ script, onClose, onSaved }: { script?: Script; onClose: () => void; onSaved?: (id: string) => void }) {
  const { success } = useToast();
  const id = useId();
  const [name, setName] = useState(script?.name ?? '');
  const [content, setContent] = useState(script?.content ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    if (!name.trim() || !content.trim()) return setError(t('Enter a name and the script.', 'Bitte geben Sie einen Namen und das Skript ein.'));
    setBusy(true);
    setError('');
    try {
      const body = { name: name.trim(), content };
      const saved = script ? { ...script, ...body } : await api.post<Script>(SCRIPTS, body);
      if (script) await api.put(`${SCRIPTS}/${script.id}`, body);
      put<Script[]>(SCRIPTS, (all) => [...(Array.isArray(all) ? all : []).filter((s) => s.id !== saved.id), saved].sort(byName));
      success(t('The start script has been saved.', 'Das Startskript wurde gespeichert.'));
      onSaved?.(saved.id);
      onClose();
    } catch (err) {
      setError(problem(err, t('The start script could not be saved.', 'Das Startskript konnte nicht gespeichert werden.')));
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      stays={!!content && content !== script?.content}
      busy={busy}
      onClose={onClose}
      title={script ? t('Edit start script', 'Startskript bearbeiten') : t('New start script', 'Neues Startskript')}
      description={t('A new VPS runs it once as root on its first boot. Both cloud-init and shell scripts work.', 'Ein neuer VPS führt es beim ersten Start einmal als root aus. Möglich sind cloud-init und Shell-Skripte.')}
      footer={
        <>
          <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn type="submit" form={id} disabled={busy}>{busy ? t('Saving…', 'Wird gespeichert …') : t('Save', 'Speichern')}</Btn>
        </>
      }
    >
      <form id={id} onSubmit={(e) => void save(e)} noValidate className="grid gap-4">
        <div className="s-field">
          <label htmlFor={`${id}-name`}>Name</label>
          <input id={`${id}-name`} className="vs-input w-full" value={name} maxLength={60} autoComplete="off" spellCheck={false} data-autofocus onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="s-field">
          <label htmlFor={`${id}-text`}>{t('Script', 'Skript')}</label>
          <textarea id={`${id}-text`} className="vs-input w-full d-code" rows={12} value={content} spellCheck={false} placeholder={EXAMPLE} aria-describedby={`${id}-help`} onChange={(e) => setContent(e.target.value)} />
          <p id={`${id}-help`} className="d-help">{t('The first line is #cloud-config or #!/bin/bash.', 'Die erste Zeile lautet #cloud-config oder #!/bin/bash.')}</p>
        </div>
        {error && <p role="alert" className="s-wrong !mt-0">{error}</p>}
      </form>
    </Modal>
  );
}

/** Which start script a new VPS runs. */
export function PickScript({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data } = useData<Script[]>(SCRIPTS);
  const [writing, setWriting] = useState(false);
  const all = Array.isArray(data) ? data : [];
  return (
    <div className="s-field">
      <label htmlFor="order-script">{t('Start script', 'Startskript')} <small>(optional)</small></label>
      {all.length > 0 && (
        <select id="order-script" className="vs-input w-full" value={value} aria-describedby="order-script-help" onChange={(e) => onChange(e.target.value)}>
          <option value="">{t('None', 'Keines')}</option>
          {all.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}
      <p id="order-script-help" className="d-help">
        {t('Runs once on the first boot, for example to install software.', 'Läuft einmal beim ersten Start, zum Beispiel um Software zu installieren.')}{' '}
        {all.length > 0 && <LocaleLink to={KEYS_PAGE} target="_blank" className="s-link">{t('Manage scripts', 'Skripte verwalten')}</LocaleLink>}
      </p>
      {all.length === 0 && <button id="order-script" type="button" className="vs-btn-secondary s-btn small mt-2" onClick={() => setWriting(true)}>{t('Write a script', 'Skript schreiben')}</button>}
      {writing && <WriteScript onClose={() => setWriting(false)} onSaved={onChange} />}
    </div>
  );
}
