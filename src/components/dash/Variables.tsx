import { useState, type ClipboardEvent, type FormEvent } from 'react';
import { Eye, EyeOff, Plus, X } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { readEnv } from '../../lib/dotenv';
import { changed, put, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { LoadError } from '../LoadError';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Panel, Wait } from './index';

/** `GET /storefront/ocd/instances/{id}/variables` */
interface Own {
  variables: Record<string, string>;
  unavailable?: string | null;
}

interface Line {
  key: number;
  name: string;
  value: string;
}

const NAME = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
let last = 0;
const line = (name = '', value = ''): Line => ({ key: (last += 1), name, value });
const linesOf = (all: Record<string, string>) => Object.entries(all).map(([name, value]) => line(name, value));
const same = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

/** Environment variables of the customer's own, such as a bot's token, for apps that run their code. */
export function Variables(props: { id: string; running: boolean; onRestart: () => void }) {
  const { data, error, reload } = useData<Own>(`/storefront/ocd/instances/${props.id}/variables`);
  const title = t('Your own variables', 'Eigene Variablen');
  if (!data) return error ? <LoadError what={t('your variables', 'Ihre Variablen')} onRetry={reload} /> : <Panel title={title}><Wait rows={2} what={t('Loading variables', 'Die Variablen werden geladen')} /></Panel>;
  if (data.unavailable === 'changed_by_hand' || data.unavailable === 'unreachable') {
    return (
      <Panel title={title}>
        <p className="s-dim">
          {data.unavailable === 'unreachable'
            ? t('They can’t be loaded right now. Try again in a few minutes.', 'Sie können gerade nicht geladen werden. Bitte versuchen Sie es in ein paar Minuten noch einmal.')
            : t('The file .vs-variables was changed by hand and can’t be read here. Correct or delete it under Files.', 'Die Datei .vs-variables wurde von Hand geändert und lässt sich hier nicht lesen. Korrigieren oder löschen Sie sie unter „Dateien“.')}
        </p>
      </Panel>
    );
  }
  return data.unavailable ? null : <Lines key={props.id} {...props} title={title} saved={data.variables ?? {}} />;
}

function Lines({ id, running, onRestart, title, saved }: { id: string; running: boolean; onRestart: () => void; title: string; saved: Record<string, string> }) {
  const { error: failed } = useToast();
  const [lines, setLines] = useState(() => linesOf(saved));
  const [before, setBefore] = useState(saved);
  const [shown, setShown] = useState<number[]>([]);
  const [wrong, setWrong] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const used = lines.filter((l) => l.name.trim() || l.value);
  const now = Object.fromEntries(used.map((l) => [l.name.trim(), l.value]));
  const dirty = used.length !== Object.keys(now).length || !same(now, before);

  const change = (key: number, what: Partial<Line>) => {
    setLines((old) => old.map((l) => (l.key === key ? { ...l, ...what } : l)));
    setWrong(({ [key]: _, ...rest }) => rest);
    setReady(false);
  };

  /** A whole `.env` file pasted into a name becomes a line each. What is there already gets the new value. */
  const paste = (e: ClipboardEvent, at: Line) => {
    const { values } = readEnv(e.clipboardData.getData('text'));
    const found = Object.entries(values);
    if (!found.length) return;
    e.preventDefault();
    setLines((old) => {
      const kept = old.filter((l) => l.key !== at.key || l.value).map((l) => (l.name in values ? { ...l, value: values[l.name] } : l));
      return [...kept, ...found.filter(([name]) => !kept.some((l) => l.name === name)).map(([name, value]) => line(name, value))];
    });
    setReady(false);
  };

  /** A field of one line would drop the breaks of a key or certificate. */
  const pasteValue = (e: ClipboardEvent, l: Line) => {
    const text = e.clipboardData.getData('text').replace(/\r\n/g, '\n');
    if (l.value || !text.trim().includes('\n')) return;
    e.preventDefault();
    change(l.key, { value: text });
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<number, string> = {};
    for (const l of used) {
      const name = l.name.trim();
      if (!name) found[l.key] = t('Enter a name.', 'Bitte geben Sie einen Namen ein.');
      else if (!NAME.test(name)) found[l.key] = t('Use letters, digits and _, and don’t start with a digit.', 'Möglich sind Buchstaben, Ziffern und _, aber keine Ziffer am Anfang.');
      else if (used.some((x) => x.key < l.key && x.name.trim() === name)) found[l.key] = t('This name is there twice.', 'Diesen Namen gibt es doppelt.');
    }
    setWrong(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const path = `/storefront/ocd/instances/${id}/variables`;
      await api.put(path, { variables: now });
      put<Own>(path, (o) => ({ ...o, variables: now }));
      changed(`/storefront/ocd/instances/${id}/files`);
      setLines(used);
      setBefore(now);
      setShown([]);
      setReady(true);
    } catch (err) {
      failed(problem(err, t('The variables could not be saved.', 'Die Variablen konnten nicht gespeichert werden.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={title} text={t('Environment variables for your code, such as DISCORD_TOKEN. To add several, paste the contents of a .env file into a name field.', 'Umgebungsvariablen für Ihren Code, zum Beispiel DISCORD_TOKEN. Für mehrere auf einmal fügen Sie den Inhalt einer .env-Datei in ein Namensfeld ein.')}>
      <form onSubmit={save} noValidate>
        {lines.map((l, i) => {
          const called = l.name.trim() || t(`variable ${i + 1}`, `Variable ${i + 1}`);
          const open = shown.includes(l.key);
          const look = open ? t(`Hide the value of ${called}`, `Wert von ${called} verbergen`) : t(`Show the value of ${called}`, `Wert von ${called} anzeigen`);
          const value = { 'aria-label': t(`Value of ${called}`, `Wert von ${called}`), placeholder: t('Value', 'Wert'), value: l.value, spellCheck: false, autoComplete: 'off', onChange: (e: { target: { value: string } }) => change(l.key, { value: e.target.value }) };
          return (
            <div key={l.key}>
              <div className="d-var">
                <input className="vs-input d-code" aria-label={t(`Name of ${called}`, `Name von ${called}`)} aria-invalid={!!wrong[l.key]} aria-describedby={wrong[l.key] ? `var-${l.key}` : undefined} placeholder="NAME" value={l.name} maxLength={64} spellCheck={false} autoCapitalize="off" autoComplete="off" autoFocus={!l.name && i === lines.length - 1} onChange={(e) => change(l.key, { name: e.target.value })} onPaste={(e) => paste(e, l)} />
                {l.value.includes('\n') ? <textarea {...value} className="vs-input d-code" data-hidden={!open || undefined} rows={3} /> : <input {...value} className="vs-input d-code" type={open ? 'text' : 'password'} onPaste={(e) => pasteValue(e, l)} />}
                <span className="d-acts">
                  <button type="button" className="s-icon" onClick={() => setShown(open ? shown.filter((k) => k !== l.key) : [...shown, l.key])} aria-label={look} title={look}>{open ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
                  <button type="button" className="s-icon" onClick={() => { setLines(lines.filter((x) => x.key !== l.key)); setReady(false); }} aria-label={t(`Remove ${called}`, `${called} entfernen`)} title={t('Remove', 'Entfernen')}><X aria-hidden="true" /></button>
                </span>
              </div>
              {wrong[l.key] && <p id={`var-${l.key}`} className="s-wrong" role="alert">{wrong[l.key]}</p>}
            </div>
          );
        })}
        <div className="s-btns items-center">
          {(dirty || busy) && <Btn type="submit" disabled={busy}>{busy ? t('Saving…', 'Wird gespeichert …') : t('Save', 'Speichern')}</Btn>}
          {lines.length < 64 && <Btn soft onClick={() => setLines([...lines, line()])} disabled={busy}><Plus aria-hidden="true" />{t('Add variable', 'Variable hinzufügen')}</Btn>}
          {dirty && !busy && <Btn soft onClick={() => { setLines(linesOf(before)); setWrong({}); }}>{t('Discard changes', 'Änderungen verwerfen')}</Btn>}
          {ready && !dirty && (
            <span role="status" className="flex flex-wrap items-center gap-3">
              {running ? t('Saved. Changes take effect after a restart.', 'Gespeichert. Wirksam nach einem Neustart.') : t('Saved. Changes take effect on the next start.', 'Gespeichert. Wirksam ab dem nächsten Start.')}
              {running && <Btn small soft onClick={() => { setReady(false); onRestart(); }}>{t('Restart now', 'Jetzt neu starten')}</Btn>}
            </span>
          )}
        </div>
      </form>
    </Panel>
  );
}
