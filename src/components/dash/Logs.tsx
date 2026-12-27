import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { t } from '../../i18n/pair';
import { count } from '../../lib/format';
import { useData } from '../../lib/live';
import { LoadError } from '../LoadError';
import { Btn, Search, useCopy } from '../site';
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

/** What an app writes out, with the newest line at the bottom. `short` shows the end of it, without tools. */
export function Logs({ id, name, short, side }: { id: string; name: string; short?: boolean; side?: ReactNode }) {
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
      className={short ? 'd-log' : 'd-log full'}
      title="Log"
      text={!short && all.length > 0 && t(`${wanted ? `${lines.length} of ` : ''}${count(all.length, 'line')}, new ones come in on their own.`, `${wanted ? `${lines.length} von ` : ''}${count(all.length, 'Zeile', 'Zeilen')}, neue kommen von selbst dazu.`)}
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
            : t('Nothing has been written yet. After a start it takes a moment.', 'Es wurde noch nichts geschrieben. Nach einem Start dauert es einen Moment.')}
        </p>
      ) : !lines.length ? (
        <p className="s-dim">{t(`No line has “${words.trim()}” in it.`, `In keiner Zeile steht „${words.trim()}“.`)}</p>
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
      {data?.source === 'sample' && <p className="s-note mt-2">{t('This is an example. The real log shows up once the app runs on our platform.', 'Das ist ein Beispiel. Das echte Log erscheint, sobald die App auf unserer Plattform läuft.')}</p>}
    </Panel>
  );
}
