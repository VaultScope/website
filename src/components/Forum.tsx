import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { t } from '../i18n/pair';
import { ago, count } from '../lib/format';
import { BODY_MAX, FORUM, categoryOf, threadHref, type Author, type Thread, type ThreadPage } from '../lib/forum';
import { useData } from '../lib/live';
import { problem } from '../lib/problem';
import { Btn, Field, Notice, Rows, State, To } from './site';

/** Parts of the forum's pages. */

export const nameOf = (author: Author) => author.username ?? t('Deleted account', 'Gelöschtes Konto');

/** Who wrote something: the username, and whether they belong to us. */
export function By({ author }: { author: Author }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className={author.username ? 'font-semibold' : 'text-[var(--fg-secondary)]'}>{nameOf(author)}</span>
      {author.team && <span className="px-2.5 py-0.5 rounded-full bg-[var(--soft)] text-[14px] font-medium">{t('VaultScope team', 'VaultScope-Team')}</span>}
    </span>
  );
}

export const replies = (n: number) => count(n, t('reply', 'Antwort'), t('replies', 'Antworten'));

/** Discussions, one per row. `mixed` says which category each belongs to. */
export function ThreadRows({ threads, mixed }: { threads: Thread[]; mixed?: boolean }) {
  return (
    <Rows items={threads} cols="minmax(0, 1fr) 110px 110px 150px" rowKey={(thread) => thread.slug}>
      {(thread) => (
        <>
          <h3>
            <To href={threadHref(thread)}>{thread.title}</To>
            <small>
              {nameOf(thread.author)}
              {thread.author.team && ` (${t('VaultScope team', 'VaultScope-Team')})`}
              {mixed && `, ${t('in', 'in')} ${categoryOf(thread.category)?.name ?? thread.category}`}
            </small>
          </h3>
          <span>{thread.solved ? <State ok>{t('Solved', 'Gelöst')}</State> : thread.locked && <State ok={false}>{t('Closed', 'Geschlossen')}</State>}</span>
          <span className="tabular-nums">{replies(thread.replies)}</span>
          <span className="end sm:pr-4">{ago(thread.last_activity_at)}</span>
        </>
      )}
    </Rows>
  );
}

/** The page numbers stand in the address, so that "back" returns to the same place. */
export function Pager({ page, pages }: { page: number; pages: number }) {
  const [params, setParams] = useSearchParams();
  if (pages < 2) return null;
  const go = (to: number) => {
    const next = new URLSearchParams(params);
    next.delete('post');
    if (to > 1) next.set('page', String(to));
    else next.delete('page');
    setParams(next);
    window.scrollTo({ top: 0 });
  };
  return (
    <nav aria-label={t('Pages', 'Seiten')} className="flex items-center justify-center gap-4 mt-6">
      <Btn small soft disabled={page <= 1} onClick={() => go(page - 1)}>{t('Previous', 'Zurück')}</Btn>
      <span className="s-note tabular-nums">{t(`Page ${page} of ${pages}`, `Seite ${page} von ${pages}`)}</span>
      <Btn small soft disabled={page >= pages} onClick={() => go(page + 1)}>{t('Next', 'Weiter')}</Btn>
    </nav>
  );
}

/** What is searched for stands in the address too. */
export function useQuery() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const setQuery = (value: string) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set('q', value);
    else next.delete('q');
    setParams(next, { replace: true });
  };
  return [query, setQuery] as const;
}

/** The value once it has stayed the same for a moment, so that not every letter asks the API. */
function useSettled(value: string, ms = 250) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** The discussions of a category, or those a search finds in the whole forum. */
export function ThreadList({ category, query, empty }: { category?: string; query: string; empty?: ReactNode }) {
  const [params] = useSearchParams();
  const q = useSettled(query.trim());
  const page = Number(params.get('page')) || 1;
  const asked = new URLSearchParams();
  if (category) asked.set('category', category);
  if (q) asked.set('q', q);
  if (page > 1) asked.set('page', String(page));
  const { data, error, reload } = useData<ThreadPage>(`${FORUM}/threads?${asked}`);
  // The last answer stays while the next one is on its way.
  const [shown, setShown] = useState<{ category?: string; data: ThreadPage }>();
  if (data && (shown?.data !== data || shown.category !== category)) setShown({ category, data });
  const list = data ?? (shown?.category === category ? shown?.data : undefined);

  if (error && !data) return <Notice text={problem(error, t('The discussions can’t be loaded right now.', 'Die Diskussionen lassen sich gerade nicht laden.'))} retry={{ label: t('Try again', 'Erneut versuchen'), onClick: reload }} />;
  if (!list) return <Notice text={t('Loading discussions…', 'Diskussionen werden geladen …')} />;
  if (!list.items.length) return q ? <Notice text={t(`Nothing found for “${q}”.`, `Nichts gefunden für „${q}“.`)} /> : empty;
  return (
    <>
      <ThreadRows threads={list.items} mixed={!category} />
      <Pager page={list.page} pages={list.pages} />
    </>
  );
}

/** The text field for a post, and how to format one. */
export function Writing({ label, value, onChange, rows = 6 }: { label: string; value: string; onChange: (value: string) => void; rows?: number }) {
  return (
    <div>
      <Field label={label}>
        <textarea required rows={rows} maxLength={BODY_MAX} className="vs-input" value={value} onChange={(e) => onChange(e.target.value)} />
      </Field>
      <p className="s-note mt-2 px-5">
        {t('Formatting:', 'Formatierung:')} <code>**{t('bold', 'fett')}**</code>, <code>`{t('code', 'Code')}`</code>, <code>```</code> {t('around longer code', 'um längeren Code')}, <code>&gt;</code> {t('for a quote', 'für ein Zitat')}
      </p>
    </div>
  );
}

/** Under which name a post will appear, or how to get one. */
export function PostingAs({ username }: { username: string }) {
  return (
    <p className="s-note">
      {username ? (
        <>{t('Posting as', 'Sie schreiben als')} <b className="font-semibold text-[var(--fg)]">{username}</b></>
      ) : (
        <>{t('Your account has no username yet.', 'Ihr Konto hat noch keinen Benutzernamen.')} <To href="/dashboard/profile" className="s-link">{t('Choose a username', 'Benutzernamen wählen')}</To></>
      )}
    </p>
  );
}

export const secretsNote = () =>
  t('Everyone can read the forum. Remove passwords, private keys and internal addresses from configurations and logs.', 'Das Forum ist öffentlich. Entfernen Sie Passwörter, private Schlüssel und interne Adressen aus Konfigurationen und Logs.');
