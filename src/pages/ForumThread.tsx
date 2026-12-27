import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { Helmet } from 'react-helmet-async';
import { Back, Btn, Field, Missing, Notice, State, To } from '../components/site';
import { FORUM_CATEGORIES } from './ForumList';
import { useForumUser } from '../lib/forumUser';

export interface ForumPost {
  id: string;
  author: string;
  timestamp: string;
  content: string;
  isOriginalPost?: boolean;
  isSolution?: boolean;
}

export interface ThreadDetail {
  id: string;
  title: string;
  category: string;
  status?: 'solved' | 'locked';
  posts: ForumPost[];
}

export function ForumThread() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const { category, threadId } = useParams<{ category: string; threadId: string }>();
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const { signedIn, username, signIn } = useForumUser();
  const [replyContent, setReplyContent] = useState('');

  useEffect(() => {
    if (!threadId) {
      setLoading(false);
      return;
    }

    try {
      const stored = localStorage.getItem(`vs_thread_${threadId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && (!category || parsed.category === category)) {
          setThread(parsed);
          setLoading(false);
          return;
        }
      }

      if (category) {
        const catThreadsRaw = localStorage.getItem(`vs_forum_threads_${category}`);
        if (catThreadsRaw) {
          const catThreads = JSON.parse(catThreadsRaw);
          if (Array.isArray(catThreads)) {
            const found = catThreads.find((t) => t.id === threadId);
            if (found) {
              const builtThread: ThreadDetail = {
                id: found.id,
                title: found.title,
                category: found.category,
                status: found.status,
                posts: [
                  {
                    id: '1',
                    author: found.author,
                    timestamp: found.timestamp,
                    isOriginalPost: true,
                    content: found.content || 'Discussion initiated.',
                  },
                ],
              };
              setThread(builtThread);
              setLoading(false);
              return;
            }
          }
        }
      }
    } catch (e) {
      console.error(e);
    }

    setThread(null);
    setLoading(false);
  }, [category, threadId]);

  const handleAddReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!thread || !signedIn || !username || !replyContent.trim()) return;

    const newPost: ForumPost = {
      id: Date.now().toString(),
      author: username,
      timestamp: new Date().toISOString(),
      content: replyContent.trim(),
    };

    const updated: ThreadDetail = {
      ...thread,
      posts: [...thread.posts, newPost],
    };

    setThread(updated);

    try {
      localStorage.setItem(`vs_thread_${thread.id}`, JSON.stringify(updated));

      if (category) {
        const catThreadsRaw = localStorage.getItem(`vs_forum_threads_${category}`);
        if (catThreadsRaw) {
          const catThreads = JSON.parse(catThreadsRaw);
          if (Array.isArray(catThreads)) {
            const idx = catThreads.findIndex((t) => t.id === thread.id);
            if (idx !== -1) {
              catThreads[idx].replyCount = updated.posts.length - 1;
              catThreads[idx].lastActivity = newPost.timestamp;
              catThreads[idx].lastActivityAuthor = newPost.author;
              localStorage.setItem(`vs_forum_threads_${category}`, JSON.stringify(catThreads));
            }
          }
        }
      }
    } catch (e) {
      console.error(e);
    }

    setReplyContent('');
  };

  if (loading) return <Missing title={isDe ? 'Thema wird geladen …' : 'Loading discussion…'} />;

  const entry = FORUM_CATEGORIES.find((item) => item.slug === category);
  const categoryName = (entry && (isDe ? entry.nameDe : entry.name)) || 'Forum';
  const back = entry ? `/resources/forum/${entry.slug}` : '/resources/forum';

  if (!thread) {
    return (
      <Missing
        title={isDe ? 'Thema nicht gefunden' : 'Discussion not found'}
        text={isDe ? 'Dieses Thema gibt es nicht oder es wurde archiviert.' : 'This discussion does not exist or has been archived.'}
      >
        <Btn href={back}>{isDe ? `Zurück zu ${categoryName}` : `Back to ${categoryName}`}</Btn>
      </Missing>
    );
  }

  const participants = Array.from(new Set(thread.posts.map((p) => p.author)));

  return (
    <>
      <Helmet>
        <title>{thread.title} — Community Forum — VaultScope</title>
        <meta name="description" content={`Community discussion: ${thread.title}`} />
      </Helmet>

      <section className="s-plain !pt-7">
        <div className="vs-container">
          <Back href={back}>{categoryName}</Back>
          <h1 className="s-h1 max-w-[26ch]">{thread.title}</h1>
          {thread.status && (
            <p className="mt-3">
              <State ok={thread.status === 'solved'}>{thread.status === 'solved' ? (isDe ? 'Gelöst' : 'Solved') : isDe ? 'Geschlossen' : 'Locked'}</State>
            </p>
          )}

          <div className="s-read mt-8 !grid-cols-1 lg:!grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 grid gap-3">
              {thread.posts.map((post, index) => (
                <article key={post.id} className={`s-panel ${post.isSolution ? 'ring-2 ring-inset ring-[var(--ok)]' : ''}`}>
                  <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-3">
                    <span className="font-semibold">{post.author}</span>
                    {post.isOriginalPost && <span className="s-note">{isDe ? 'eröffnete das Thema' : 'started this'}</span>}
                    {post.isSolution && <span className="text-[15px] font-semibold text-[var(--ok)]">{isDe ? 'Lösung' : 'Solution'}</span>}
                    <span className="s-note ml-auto tabular-nums">
                      #{index + 1}, {new Date(post.timestamp).toLocaleDateString(isDe ? 'de-DE' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </header>
                  <div className="s-dim whitespace-pre-wrap break-words max-w-[75ch]">{post.content}</div>
                </article>
              ))}

              {thread.status === 'locked' ? (
                <Notice text={isDe ? 'Dieses Thema ist für neue Antworten geschlossen.' : 'This discussion is locked to new replies.'} />
              ) : !signedIn ? (
                <Notice text={isDe ? 'Zum Antworten brauchen Sie ein Konto.' : 'You need an account to reply.'}>
                  <Btn small href={signIn()}>{isDe ? 'Anmelden' : 'Sign in'}</Btn>
                </Notice>
              ) : (
                <form onSubmit={handleAddReply} className="s-panel grid gap-4">
                  <h2 className="s-h2">{isDe ? 'Antworten' : 'Reply'}</h2>
                  <Field label={isDe ? 'Nachricht' : 'Message'}>
                    <textarea required rows={4} className="vs-input" value={replyContent} onChange={(e) => setReplyContent(e.target.value)} />
                  </Field>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
                    <Btn type="submit" disabled={!username}>{isDe ? 'Antwort senden' : 'Post reply'}</Btn>
                    <p className="s-note">
                      {username ? (
                        <>{isDe ? 'Sie schreiben als' : 'Posting as'} <b className="font-semibold text-[var(--fg)]">{username}</b></>
                      ) : (
                        <>{isDe ? 'Ihr Konto hat noch keinen Benutzernamen.' : 'Your account has no username yet.'} <To href="/dashboard/profile" className="s-link">{isDe ? 'Im Profil festlegen' : 'Set one in your profile'}</To></>
                      )}
                    </p>
                  </div>
                </form>
              )}
            </div>

            <aside>
              <div className="s-panel">
                <dl className="s-defs">
                  <div><dt>{isDe ? 'Beiträge' : 'Posts'}</dt><dd>{thread.posts.length}</dd></div>
                  <div><dt>{isDe ? 'Beteiligte' : 'People'}</dt><dd>{participants.length}</dd></div>
                </dl>
                <p className="s-note mt-5">
                  {isDe
                    ? 'Entfernen Sie private SSH-Schlüssel, Tokens und interne Adressen, bevor Sie Konfigurationen oder Logs veröffentlichen.'
                    : 'Remove private SSH keys, tokens and internal addresses before you post configurations or logs.'}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
