import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { Helmet } from 'react-helmet-async';
import { Back, Band, Btn, Field, Missing, Notice, Rows, Search, Section, State, To } from '../components/site';
import { FORUM_CATEGORIES } from './ForumList';
import { useForumUser } from '../lib/forumUser';

export interface Thread {
  id: string;
  category: string;
  title: string;
  author: string;
  timestamp: string;
  replyCount: number;
  viewCount: number;
  lastActivity: string;
  lastActivityAuthor: string;
  status?: 'solved' | 'locked';
  content?: string;
}

export const CATEGORY_INFO: Record<string, { name: string; description: string; topics: string[] }> = {
  infrastructure: {
    name: 'Infrastructure',
    description: 'Cloud VPS, dedicated servers, hypervisors, KVM tuning, and deployment questions.',
    topics: ['Cloud VPS', 'Bare Metal', 'KVM', 'Kernel Tuning'],
  },
  storage: {
    name: 'Storage Protocols',
    description: 'Sovereign SFTP, ZFS storage pools, Borg/Restic, and backup workflows.',
    topics: ['SFTP', 'ZFS', 'BorgBackup', 'Restic', 'POSIX Quotas'],
  },
  networking: {
    name: 'Networking & Routing',
    description: 'IPv4/IPv6 allocation, WireGuard, DNS configuration, and latency tuning.',
    topics: ['IPv4', 'IPv6 /64', 'WireGuard', 'DNS'],
  },
  operations: {
    name: 'Operations & SRE',
    description: 'Monitoring, Uptime Kuma telemetry, backup retention, incident procedures, and automation.',
    topics: ['Uptime Kuma', 'Backup Retention', 'Monitoring'],
  },
  security: {
    name: 'Security & Compliance',
    description: 'Audit trails, GDPR data protection, EU infrastructure residency, and zero-trust access.',
    topics: ['GDPR', 'Audit Logging', 'SSH Keys'],
  },
  automation: {
    name: 'API & Automation',
    description: 'Storefront REST API, infrastructure automation scripts, and webhook events.',
    topics: ['REST API', 'Automation', 'Webhooks', 'CLI'],
  },
  feedback: {
    name: 'Community Feedback & RFCs',
    description: 'Feature requests, platform proposals, developer suggestions, and roadmap ideas.',
    topics: ['Feature Requests', 'Roadmap', 'RFCs'],
  },
};

function getStoredThreads(category: string): Thread[] {
  try {
    const raw = localStorage.getItem(`vs_forum_threads_${category}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

function saveStoredThreads(category: string, threads: Thread[]) {
  try {
    localStorage.setItem(`vs_forum_threads_${category}`, JSON.stringify(threads));
  } catch (e) {
    console.error(e);
  }
}

export function ForumCategory() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const { category } = useParams<{ category: string }>();
  const [searchQuery, setSearchQuery] = useState('');
  const [threads, setThreads] = useState<Thread[]>([]);
  const { signedIn, username, signIn } = useForumUser();
  // `?new` is where the sign-in leads back to.
  const [searchParams] = useSearchParams();
  const [showNewThreadModal, setShowNewThreadModal] = useState(signedIn && searchParams.has('new'));
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  useEffect(() => {
    if (category) {
      setThreads(getStoredThreads(category));
    }
  }, [category]);

  if (!category || !Object.prototype.hasOwnProperty.call(CATEGORY_INFO, category)) {
    return (
      <Missing
        title={isDe ? 'Kategorie nicht gefunden' : 'Category not found'}
        text={isDe ? 'Diese Forum-Kategorie gibt es nicht.' : 'This forum category does not exist.'}
      >
        <Btn href="/resources/forum">{isDe ? 'Zum Forum' : 'Back to the forum'}</Btn>
      </Missing>
    );
  }

  const categoryInfo = CATEGORY_INFO[category];
  const german = isDe ? FORUM_CATEGORIES.find((entry) => entry.slug === category) : undefined;
  const name = german?.nameDe ?? categoryInfo.name;

  const handleCreateThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !signedIn || !username || !newContent.trim()) return;

    const threadId =
      newTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Date.now().toString().slice(-4);

    const now = new Date().toISOString();
    const createdThread: Thread = {
      id: threadId,
      category,
      title: newTitle.trim(),
      author: username,
      timestamp: now,
      replyCount: 0,
      viewCount: 1,
      lastActivity: now,
      lastActivityAuthor: username,
      content: newContent.trim(),
    };

    const updated = [createdThread, ...threads];
    setThreads(updated);
    saveStoredThreads(category, updated);

    try {
      localStorage.setItem(
        `vs_thread_${threadId}`,
        JSON.stringify({
          id: threadId,
          title: createdThread.title,
          category,
          posts: [
            {
              id: '1',
              author: createdThread.author,
              timestamp: now,
              isOriginalPost: true,
              content: newContent.trim(),
            },
          ],
        })
      );
    } catch (err) {
      console.error(err);
    }

    setNewTitle('');
    setNewContent('');
    setShowNewThreadModal(false);
  };

  const filteredThreads = threads.filter((thread) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      thread.title.toLowerCase().includes(q) ||
      thread.author.toLowerCase().includes(q) ||
      (thread.content && thread.content.toLowerCase().includes(q))
    );
  });

  const start = signedIn ? (
    <Btn onClick={() => setShowNewThreadModal(true)}>{isDe ? 'Thema eröffnen' : 'Start a discussion'}</Btn>
  ) : (
    <Btn href={signIn('?new')}>{isDe ? 'Anmelden und Thema eröffnen' : 'Sign in to start a discussion'}</Btn>
  );

  return (
    <>
      <Helmet>
        <title>{categoryInfo.name} — Community Forum — VaultScope</title>
        <meta name="description" content={categoryInfo.description} />
      </Helmet>

      <section className="s-plain !pt-7">
        <div className="vs-container">
          <Back href="/resources/forum">{isDe ? 'Alle Kategorien' : 'All categories'}</Back>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="s-h1">{name}</h1>
              <p className="s-lead">{german?.descriptionDe ?? categoryInfo.description}</p>
            </div>
            {!showNewThreadModal && threads.length > 0 && start}
          </div>
        </div>
      </section>

      {showNewThreadModal && (
        <Section>
          <form onSubmit={handleCreateThread} className="s-panel grid gap-4">
            <h2 className="s-h2">{isDe ? 'Neues Thema' : 'New discussion'}</h2>
            <Field label={isDe ? 'Titel' : 'Title'}>
              <input type="text" required className="vs-input" placeholder={isDe ? 'z. B. BGP mit BIRD2 unter Debian' : 'e.g. Dual-stack BGP announce with BIRD2 on Debian'} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            </Field>
            <Field label={isDe ? 'Nachricht (technische Details, Logs, Konfiguration)' : 'Message (technical details, logs, configuration)'}>
              <textarea required rows={5} className="vs-input" value={newContent} onChange={(e) => setNewContent(e.target.value)} />
            </Field>
            <div className="flex flex-wrap items-center gap-2.5">
              <Btn type="submit" disabled={!username}>{isDe ? 'Thema veröffentlichen' : 'Publish discussion'}</Btn>
              <Btn soft onClick={() => setShowNewThreadModal(false)}>{isDe ? 'Abbrechen' : 'Cancel'}</Btn>
              <p className="s-note sm:ml-3">
                {username ? (
                  <>{isDe ? 'Sie schreiben als' : 'Posting as'} <b className="font-semibold text-[var(--fg)]">{username}</b></>
                ) : (
                  <>{isDe ? 'Ihr Konto hat noch keinen Benutzernamen.' : 'Your account has no username yet.'} <To href="/dashboard/profile" className="s-link">{isDe ? 'Im Profil festlegen' : 'Set one in your profile'}</To></>
                )}
              </p>
            </div>
          </form>
        </Section>
      )}

      <Section>
        {threads.length === 0 ? (
          !showNewThreadModal && (
            <Band
              title={isDe ? 'Hier gibt es noch keine Themen' : 'No discussions in this channel yet'}
              text={isDe ? 'Stellen Sie die erste Frage oder teilen Sie Ihr Setup.' : 'Ask the first question or share your setup.'}
            >
              {start}
              <Btn soft href="https://docs.vaultscope.de">{isDe ? 'Dokumentation' : 'Documentation'}</Btn>
            </Band>
          )
        ) : (
          <>
            <div className="mb-5">
              <Search
                id="thread-search"
                label={isDe ? 'Themen in dieser Kategorie suchen' : 'Search discussions in this category'}
                value={searchQuery}
                onChange={setSearchQuery}
                clear={isDe ? 'Suche leeren' : 'Clear search'}
              />
            </div>
            {filteredThreads.length === 0 ? (
              <Notice
                text={isDe ? `Kein Thema passt zu „${searchQuery}“.` : `No discussion matches “${searchQuery}”.`}
                retry={{ label: isDe ? 'Suche leeren' : 'Clear search', onClick: () => setSearchQuery('') }}
              />
            ) : (
              <Rows items={filteredThreads} cols="2.4fr 1fr auto auto" rowKey={(thread) => thread.id}>
                {(thread) => (
                  <>
                    <h3>
                      <To href={`/resources/forum/${category}/${thread.id}`}>{thread.title}</To>
                      <small>
                        {thread.author}, {new Date(thread.timestamp).toLocaleDateString(isDe ? 'de-DE' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </small>
                    </h3>
                    <span>{thread.status && <State ok={thread.status === 'solved'}>{thread.status === 'solved' ? (isDe ? 'Gelöst' : 'Solved') : isDe ? 'Geschlossen' : 'Locked'}</State>}</span>
                    <span className="tabular-nums">{isDe ? `${thread.replyCount} ${thread.replyCount === 1 ? 'Antwort' : 'Antworten'}` : `${thread.replyCount} ${thread.replyCount === 1 ? 'reply' : 'replies'}`}</span>
                    <Btn small soft href={`/resources/forum/${category}/${thread.id}`}>{isDe ? 'Lesen' : 'Read'}</Btn>
                  </>
                )}
              </Rows>
            )}
          </>
        )}
      </Section>
    </>
  );
}
