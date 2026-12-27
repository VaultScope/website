import { useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { count } from '../../lib/format';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { LoadError } from '../LoadError';
import { Btn, Search, useCopy } from '../site';
import { useToast } from '../Toast';
import { Panel, Wait } from './index';

interface Answer {
  logs?: string;
  source?: 'pelican_wings' | 'sample' | 'unavailable';
}

/** Colours and cursor movements of a terminal. */
// eslint-disable-next-line no-control-regex
const CODES = /\u001b\[[0-9;?]*[A-Za-z]/g;
const linesOf = (text?: string) => (text ?? '').replace(CODES, '').split(/\r?\n/).filter((line, i, all) => line || i < all.length - 1);

/** The API sends the last 100 lines each time. What is new of them goes behind what was seen before. */
export function joinLines(seen: string[], now: string[]): string[] {
  for (let same = Math.min(seen.length, now.length); same > 0; same--) {
    const from = seen.length - same;
    if (now.slice(0, same).every((line, i) => line === seen[from + i])) return same === now.length ? seen : [...seen, ...now.slice(same)].slice(-2000);
  }
  return [...seen, ...now].slice(-2000);
}

const levelOf = (line: string) => (/\b(error|fatal|panic|exception)\b/i.test(line) ? 'error' : /\bwarn(ing)?\b/i.test(line) ? 'warn' : undefined);

/** A line for the console of a game server. What it answers comes in with the log. */
function Command({ id, on }: { id: string; on: boolean }) {
  const { error: failed } = useToast();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  /** What was sent before, newest last, and which of it is shown. */
  const sent = useRef<string[]>([]);
  const at = useRef(0);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    const command = text.trim();
    if (!command || busy) return;
    setBusy(true);
    try {
      await api.post(`/storefront/ocd/instances/${id}/command`, { command });
      if (sent.current.at(-1) !== command) sent.current.push(command);
      at.current = sent.current.length;
      setText('');
      window.setTimeout(() => void load(`/storefront/ocd/instances/${id}/logs`).catch(() => {}), 700);
    } catch (err) {
      failed(problem(err, t('The command was not sent.', 'Der Befehl wurde nicht gesendet.')));
    } finally {
      setBusy(false);
    }
  };
  const browse = (e: KeyboardEvent) => {
    const to = at.current + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : NaN);
    if (!(to >= 0 && to <= sent.current.length)) return;
    e.preventDefault();
    at.current = to;
    setText(sent.current[to] ?? '');
  };
  return (
    <form className="d-command" onSubmit={send}>
      <input
        className="vs-input"
        value={text}
        maxLength={1000}
        disabled={!on}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={browse}
        aria-label={t('Command for the console', 'Befehl für die Konsole')}
        placeholder={on ? t('Type a command', 'Befehl eingeben') : t('Start the server to send commands', 'Starten Sie den Server, um Befehle zu senden')}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="send"
      />
      <Btn type="submit" disabled={!on || busy || !text.trim()}>{t('Send', 'Senden')}</Btn>
    </form>
  );
}

/** What an app writes out, with the newest line at the bottom. `short` shows the end of it, without tools. `console` adds a line to send commands. */
export function Logs({ id, name, short, side, console }: { id: string; name: string; short?: boolean; side?: ReactNode; console?: 'on' | 'off' }) {
  const { data, error, loading, reload } = useData<Answer>(`/storefront/ocd/instances/${id}/logs`, { every: short ? 15_000 : 5000 });
  const seen = useRef<string[]>([]);
  const all = useMemo(() => (seen.current = joinLines(seen.current, linesOf(data?.logs))), [data]);
  const [words, setWords] = useState('');
  const wanted = words.trim().toLowerCase();
  const lines = wanted ? all.filter((line) => line.toLowerCase().includes(wanted)) : all;
  const box = useRef<HTMLPreElement>(null);
  /** Whoever scrolled up reads something, so the text must not move away. */
  const atEnd = useRef(true);
  const last = useRef(0);
  const { done, copy } = useCopy(lines.join('\n'));

  useLayoutEffect(() => {
    const pre = box.current;
    if (!pre) return;
    const follow = () => {
      if (atEnd.current) pre.scrollTop = pre.scrollHeight;
    };
    follow();
    // Lines break anew once the font has loaded and when the window changes.
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(follow);
    watch?.observe(pre.firstElementChild!);
    return () => watch?.disconnect();
  }, [lines.length, all]);

  const save = () => {
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app'}.log`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Panel
      className={short ? 'd-log' : console ? 'd-log full typed' : 'd-log full'}
      title={console ? t('Console', 'Konsole') : 'Log'}
      text={!short && all.length > 0 && t(`${wanted ? `${lines.length} of ` : ''}${count(all.length, 'line')}, new ones appear automatically.`, `${wanted ? `${lines.length} von ` : ''}${count(all.length, 'Zeile', 'Zeilen')}, neue kommen von selbst dazu.`)}
      side={
        <>
          {!short && all.length > 0 && (
            <>
              <Search label={t('Search the log', 'Log durchsuchen')} value={words} onChange={setWords} clear={t('Clear the search', 'Suche löschen')} />
              <Btn small soft onClick={copy}>{done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{done ? t('Copied', 'Kopiert') : t('Copy', 'Kopieren')}</Btn>
              <Btn small soft onClick={save}><Download aria-hidden="true" />{t('Download', 'Herunterladen')}</Btn>
            </>
          )}
          {side}
        </>
      }
    >
      {loading ? (
        <Wait rows={4} height={24} what={t('Loading the log', 'Das Log wird geladen')} />
      ) : error && !data ? (
        <LoadError one what={t('the log', 'das Log')} onRetry={reload} />
      ) : !all.length ? (
        <p className="s-dim">
          {data?.source === 'unavailable'
            ? t('The log can’t be read right now. Try again in a moment.', 'Das Log lässt sich gerade nicht lesen. Bitte versuchen Sie es gleich noch einmal.')
            : t('Nothing has been written yet. It takes a moment after starting.', 'Es wurde noch nichts geschrieben. Nach einem Start dauert es einen Moment.')}
        </p>
      ) : !lines.length ? (
        <p className="s-dim">{t(`No line contains “${words.trim()}”.`, `In keiner Zeile steht „${words.trim()}“.`)}</p>
      ) : (
        <pre
          ref={box}
          tabIndex={0}
          aria-label="Log"
          onScroll={(e) => {
            const pre = e.currentTarget;
            if (pre.scrollHeight - pre.scrollTop - pre.clientHeight < 40) atEnd.current = true;
            else if (pre.scrollTop < last.current) atEnd.current = false;
            last.current = pre.scrollTop;
          }}
        >
          <code>{lines.map((line, i) => <span key={i} data-level={levelOf(line)}>{line}{'\n'}</span>)}</code>
        </pre>
      )}
      {console && <Command id={id} on={console === 'on'} />}
      {data?.source === 'sample' && <p className="s-note mt-2">{t('This is an example. The real log will appear once the app is running on our platform.', 'Das ist ein Beispiel. Das echte Log erscheint, sobald die App auf unserer Plattform läuft.')}</p>}
    </Panel>
  );
}
