import { useId, useRef, useState } from 'react';
import { t } from '../../i18n/pair';
import { readEnv, writeEnv } from '../../lib/dotenv';
import { count } from '../../lib/format';
import { fileName, save } from '../../lib/save';
import { Modal } from '../Modal';
import { Btn } from '../site';
import type { SettingField, Values } from './Settings';

/** The settings of an app as a `.env` file. Secrets are never read out here, so they are only named. */
export function saveEnv(name: string, fields: SettingField[], values: Values, known: Set<string>) {
  const left = fields.filter((f) => f.secret && known.has(f.key) && !values[f.key]).map((f) => f.key);
  const text = writeEnv(Object.fromEntries(fields.filter((f) => values[f.key]).map((f) => [f.key, values[f.key]])));
  const note = left.length ? `# ${t('Secrets are not exported', 'Geheime Werte werden nicht exportiert')}: ${left.join(', ')}\n` : '';
  save(`${fileName(name)}.env`, note + text);
}

/** Fills the settings from a `.env` file. Nothing is saved yet: that still takes the form's own button. */
export function ImportEnv({ fields, own, onClose, onTake }: { fields: SettingField[]; /** The app takes other variables as well, in a list of their own. */ own?: boolean; onClose: () => void; onTake: (values: Values) => void }) {
  const id = useId();
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const { values, bad } = readEnv(text);
  const keys = Object.keys(values);
  const mine = new Map(fields.map((f) => [f.key, f]));
  const found = keys.filter((k) => mine.has(k));
  const other = keys.filter((k) => !mine.has(k));
  const list = (all: (string | number)[]) => all.slice(0, 6).join(', ') + (all.length > 6 ? ' …' : '');

  const take = () => {
    const taken: Values = {};
    for (const key of found) {
      const f = mine.get(key)!;
      // A switch knows two words, other files may write it differently.
      taken[key] = f.type === 'checkbox' ? (/^(true|1|yes|on)$/i.test(values[key]) || values[key] === f.on ? (f.on ?? 'true') : (f.off ?? 'false')) : values[key];
    }
    onTake(taken);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t('Import settings', 'Einstellungen importieren')}
      description={t('Paste the contents of a .env file, or choose the file. It is read in your browser only.', 'Fügen Sie den Inhalt einer .env-Datei ein, oder wählen Sie die Datei aus. Sie wird nur in Ihrem Browser gelesen.')}
      footer={
        <>
          <Btn soft onClick={onClose}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn onClick={take} disabled={!found.length}>{t('Fill in', 'Übernehmen')}</Btn>
        </>
      }
    >
      <div className="s-field">
        <label htmlFor={id}>.env</label>
        <textarea id={id} data-autofocus className="vs-input w-full d-code" rows={9} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} autoCapitalize="off" placeholder={'PORT=8080\nNAME="My app"'} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Btn small soft onClick={() => file.current?.click()}>{t('Choose file', 'Datei auswählen')}</Btn>
        <input ref={file} type="file" hidden onChange={(e) => void e.target.files?.[0]?.slice(0, 200_000).text().then(setText)} aria-label={t('Choose file', 'Datei auswählen')} />
        {text.trim() && <span role="status">{found.length ? t(`${count(found.length, 'setting')} found`, `${count(found.length, 'Einstellung', 'Einstellungen')} gefunden`) : t('No setting of this app found', 'Keine Einstellung dieser App gefunden')}</span>}
      </div>
      {other.length > 0 && <p className="s-note mt-2">{t(`Not a setting of this app: ${list(other)}`, `Keine Einstellung dieser App: ${list(other)}`)}{own && ` ${t('Add it under “Your own variables”.', 'Fügen Sie sie unter „Eigene Variablen“ hinzu.')}`}</p>}
      {bad.length > 0 && <p className="s-note mt-2">{t(`Can’t be read: line ${list(bad)}`, `Nicht lesbar: Zeile ${list(bad)}`)}</p>}
    </Modal>
  );
}
