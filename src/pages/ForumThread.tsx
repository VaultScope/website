import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { By, Pager, PostingAs, Writing, secretsNote } from '../components/Forum';
import { Prose } from '../components/Prose';
import { SeoHead } from '../components/SeoHead';
import { Back, Btn, Field, Missing, Notice, State } from '../components/site';
import { useLanguage } from '../i18n';
import { t } from '../i18n/pair';
import { api } from '../lib/api';
import { day, time } from '../lib/format';
import { FORUM, FORUM_PAGE, POSTS_PER_PAGE, TITLE, categoryOf, threadHref, type FullThread, type Post } from '../lib/forum';
import { useForumUser } from '../lib/forumUser';
import { errorStatus } from '../lib/httpError';
import { changed, useData } from '../lib/live';
import { problem } from '../lib/problem';
import { goTo } from '../lib/smoothScroll';

export function ForumThread() {
  const { category, threadId = '' } = useParams<{ category: string; threadId: string }>();
  const { localePath } = useLanguage();
  const [params] = useSearchParams();
  const post = params.get('post');
  const page = Number(params.get('page')) || 1;
  const where = post ? `?post=${encodeURIComponent(post)}` : page > 1 ? `?page=${page}` : '';
  const { data, error, reload } = useData<FullThread>(`${FORUM}/threads/${encodeURIComponent(threadId)}${where}`, { every: 30_000 });

  // The page stays while another part of the same discussion loads, and with it a reply that was begun.
  const [shown, setShown] = useState<FullThread>();
  if (data && data !== shown) setShown(data);
  const thread = data ?? (shown?.slug === threadId ? shown : undefined);

  // A link to one post leads to that post, once it is there.
  const reached = useRef('');
  useEffect(() => {
    if (data && post && reached.current !== post && goTo(`post-${post}`)) reached.current = post;
  }, [data, post]);

  const back = categoryOf(thread?.category ?? category);
  const up = back ? `${FORUM_PAGE}/${back.slug}` : FORUM_PAGE;

  // Removed while it was open: the old answer must not stay.
  if (error && errorStatus(error) === 404) {
    return (
      <Missing title={t('Discussion not found', 'Diskussion nicht gefunden')} text={t('It does not exist, or it was removed.', 'Es gibt sie nicht, oder sie wurde entfernt.')}>
        <Btn href={up}>{back ? t(`Back to ${back.name}`, `Zurück zu ${back.name}`) : t('Back to the forum', 'Zum Forum')}</Btn>
      </Missing>
    );
  }
  if (!thread) {
    return error ? (
      <Missing title={t('The discussion can’t be loaded', 'Die Diskussion lässt sich nicht laden')} text={problem(error)}>
        <Btn onClick={reload}>{t('Try again', 'Erneut versuchen')}</Btn>
      </Missing>
    ) : (
      <Missing title={t('Loading…', 'Wird geladen …')} />
    );
  }
  // Our team can move a discussion. Its old address leads to the new one.
  if (thread.category !== category) return <Navigate replace to={localePath(threadHref(thread)) + where} />;

  const first = (thread.page - 1) * POSTS_PER_PAGE;
  return (
    <>
      <SeoHead title={thread.title} description={t(`A discussion in the VaultScope forum: ${thread.title}`, `Eine Diskussion im VaultScope-Forum: ${thread.title}`)} path={threadHref(thread)} noIndex />

      <section className="s-plain !pt-7">
        <div className="vs-container">
          <Back href={up}>{back?.name ?? 'Forum'}</Back>
          <h1 className="s-h1 max-w-[26ch] break-words">{thread.title}</h1>
          {(thread.solution_post_id || thread.locked) && (
            <p className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              {thread.solution_post_id && (
                <>
                  <State ok>{t('Solved', 'Gelöst')}</State>
                  <Link className="s-link" to={`?post=${thread.solution_post_id}`} onClick={() => { reached.current = ''; goTo(`post-${thread.solution_post_id}`); }}>{t('Go to the solution', 'Zur Lösung')}</Link>
                </>
              )}
              {thread.locked && <State ok={false}>{t('Closed', 'Geschlossen')}</State>}
            </p>
          )}

          <div className="s-read mt-8 !grid-cols-1 lg:!grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 grid gap-3">
              {thread.posts.map((entry, i) => (
                <PostView key={entry.id} post={entry} number={first + i + 1} thread={thread} linked={entry.id === post} />
              ))}
              <Pager page={thread.page} pages={thread.pages} />
              <Answer thread={thread} />
            </div>

            <aside>
              <div className="s-panel">
                <dl className="s-defs">
                  <div><dt>{t('Started', 'Eröffnet')}</dt><dd>{day(thread.created_at)}</dd></div>
                  <div><dt>{t('Replies', 'Antworten')}</dt><dd>{thread.replies}</dd></div>
                  <div><dt>{t('People', 'Beteiligte')}</dt><dd>{thread.people}</dd></div>
                </dl>
                <p className="s-note mt-5">{secretsNote()}</p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}

function PostView({ post, number, thread, linked }: { post: Post; number: number; thread: FullThread; linked: boolean }) {
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const [mode, setMode] = useState<'read' | 'edit' | 'delete'>('read');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const act = async (what: () => Promise<unknown>, failed: string) => {
    setBusy(true);
    setError('');
    try {
      await what();
    } catch (err) {
      setError(problem(err, failed));
    }
    setBusy(false);
  };
  const remove = () =>
    act(async () => {
      const { thread_removed } = await api.delete<{ thread_removed: boolean }>(`${FORUM}/posts/${post.id}`);
      if (thread_removed) navigate(localePath(`${FORUM_PAGE}/${thread.category}`), { replace: true });
      changed(FORUM);
    }, t('Your post could not be deleted.', 'Ihr Beitrag konnte nicht gelöscht werden.'));
  const solve = () =>
    act(async () => {
      await api.put(`${FORUM}/threads/${thread.slug}/solution`, { post_id: post.solution ? null : post.id });
      changed(FORUM);
    }, t('The solution could not be saved.', 'Die Lösung konnte nicht gespeichert werden.'));

  const open = !thread.locked;
  const acts: ReactNode[] = [];
  if (open && thread.mine && !post.opening) acts.push(<Btn key="solve" small soft disabled={busy} onClick={solve}>{post.solution ? t('Unmark solution', 'Nicht mehr als Lösung markieren') : t('Mark as solution', 'Als Lösung markieren')}</Btn>);
  if (open && post.mine) {
    acts.push(<Btn key="edit" small soft onClick={() => setMode('edit')}>{t('Edit', 'Bearbeiten')}</Btn>);
    acts.push(<Btn key="delete" small soft onClick={() => setMode('delete')}>{t('Delete', 'Löschen')}</Btn>);
  }

  return (
    <article id={`post-${post.id}`} aria-label={t(`Post ${number}`, `Beitrag ${number}`)} className={`s-panel outline-none ${post.solution ? 'ring-2 ring-inset ring-[var(--ok)]' : linked ? 'ring-2 ring-inset ring-[var(--line-strong)]' : ''}`}>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-3">
        <By author={post.author} />
        {post.solution && <span className="text-[15px] font-semibold text-[var(--ok)]">{t('Solution', 'Lösung')}</span>}
        <span className="s-note ml-auto tabular-nums">
          {post.edited_at && <span title={time(post.edited_at)}>{t('edited, ', 'bearbeitet, ')}</span>}
          <Link to={`?post=${post.id}`} className="hover:underline underline-offset-[3px]" title={t('Link to this post', 'Link zu diesem Beitrag')}>
            <time dateTime={post.created_at}>{time(post.created_at)}</time>
          </Link>
        </span>
      </header>
      {mode === 'edit' ? <Edit post={post} thread={thread} onDone={() => setMode('read')} /> : <div className="max-w-[75ch]"><Prose text={post.body} /></div>}
      {mode === 'delete' && (
        <div className="mt-5 flex flex-wrap items-center gap-2.5" role="group" aria-label={t('Delete this post', 'Diesen Beitrag löschen')}>
          <p className="mr-2">{post.opening ? t('Delete the whole discussion?', 'Die ganze Diskussion löschen?') : t('Delete this post?', 'Diesen Beitrag löschen?')}</p>
          <Btn small danger disabled={busy} onClick={remove}>{busy ? t('Deleting…', 'Wird gelöscht …') : t('Delete', 'Löschen')}</Btn>
          <Btn small soft disabled={busy} onClick={() => { setMode('read'); setError(''); }}>{t('Keep', 'Behalten')}</Btn>
        </div>
      )}
      {mode === 'read' && acts.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{acts}</div>}
      {error && <p role="alert" className="s-wrong">{error}</p>}
    </article>
  );
}

function Edit({ post, thread, onDone }: { post: Post; thread: FullThread; onDone: () => void }) {
  const [title, setTitle] = useState(thread.title);
  const [body, setBody] = useState(post.body);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api.patch(`${FORUM}/posts/${post.id}`, post.opening ? { body, title } : { body });
      changed(FORUM);
      onDone();
    } catch (err) {
      setError(problem(err, t('Your changes could not be saved.', 'Ihre Änderungen konnten nicht gespeichert werden.')));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      {post.opening && (
        <Field label={t('Title', 'Titel')}>
          <input type="text" required minLength={TITLE.min} maxLength={TITLE.max} className="vs-input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
      )}
      <Writing label={t('Your post', 'Ihr Beitrag')} value={body} onChange={setBody} rows={Math.min(16, Math.max(5, body.split('\n').length + 1))} />
      {error && <p role="alert" className="s-wrong !mt-0">{error}</p>}
      <div className="flex flex-wrap gap-2.5">
        <Btn small type="submit" disabled={busy}>{busy ? t('Saving…', 'Wird gespeichert …') : t('Save', 'Speichern')}</Btn>
        <Btn small soft disabled={busy} onClick={onDone}>{t('Cancel', 'Abbrechen')}</Btn>
      </div>
    </form>
  );
}

function Answer({ thread }: { thread: FullThread }) {
  const { signedIn, username, signIn } = useForumUser();
  const [, setParams] = useSearchParams();
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (thread.locked) return <Notice text={t('This discussion is closed. Replies are no longer possible.', 'Diese Diskussion ist geschlossen. Antworten sind nicht mehr möglich.')} />;
  if (!signedIn) {
    return (
      <Notice text={t('To reply, you need a VaultScope account.', 'Zum Antworten brauchen Sie ein VaultScope-Konto.')}>
        <Btn small href={signIn()}>{t('Sign in', 'Anmelden')}</Btn>
      </Notice>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const made = await api.post<Post>(`${FORUM}/threads/${thread.slug}/posts`, { body });
      setBody('');
      changed(FORUM);
      // It can be on another page than the one being read.
      setParams({ post: made.id }, { replace: true });
    } catch (err) {
      setError(problem(err, t('Your reply could not be published.', 'Ihre Antwort konnte nicht veröffentlicht werden.')));
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="s-panel grid gap-4">
      <h2 className="s-h2">{t('Reply', 'Antworten')}</h2>
      <Writing label={t('Your post', 'Ihr Beitrag')} value={body} onChange={setBody} />
      {error && <p role="alert" className="s-wrong !mt-0">{error}</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
        <Btn type="submit" disabled={!username || busy}>{busy ? t('Publishing…', 'Wird veröffentlicht …') : t('Publish', 'Veröffentlichen')}</Btn>
        <PostingAs username={username} />
      </div>
    </form>
  );
}
