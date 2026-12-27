import { useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PostingAs, ThreadList, Writing, secretsNote, useQuery } from '../components/Forum';
import { SeoHead } from '../components/SeoHead';
import { Back, Band, Btn, Field, Missing, Search, Section } from '../components/site';
import { useLanguage } from '../i18n';
import { t } from '../i18n/pair';
import { api } from '../lib/api';
import { FORUM, FORUM_PAGE, TITLE, categoryOf, threadHref } from '../lib/forum';
import { useForumUser } from '../lib/forumUser';
import { changed } from '../lib/live';
import { problem } from '../lib/problem';

export function ForumCategory() {
  const { category: slug } = useParams<{ category: string }>();
  const category = categoryOf(slug);
  const { signedIn, username, signIn } = useForumUser();
  const [query, setQuery] = useQuery();
  // `?new` is where the sign-in leads back to.
  const [params, setParams] = useSearchParams();
  const writing = signedIn && params.has('new');

  if (!category) {
    return (
      <Missing title={t('Category not found', 'Kategorie nicht gefunden')} text={t('The forum has no such category.', 'Diese Kategorie gibt es im Forum nicht.')}>
        <Btn href={FORUM_PAGE}>{t('Back to the forum', 'Zum Forum')}</Btn>
      </Missing>
    );
  }

  const write = (on: boolean) => {
    const next = new URLSearchParams(params);
    if (on) next.set('new', '');
    else next.delete('new');
    setParams(next, { replace: true });
  };
  const start = signedIn ? (
    <Btn onClick={() => write(true)}>{t('Start a discussion', 'Diskussion eröffnen')}</Btn>
  ) : (
    <Btn href={signIn('?new')}>{t('Sign in to start a discussion', 'Anmelden und Diskussion eröffnen')}</Btn>
  );

  return (
    <>
      <SeoHead title={`${category.name}, Forum`} description={category.text} path={`${FORUM_PAGE}/${category.slug}`} noIndex />

      <section className="s-plain !pt-7">
        <div className="vs-container">
          <Back href={FORUM_PAGE}>{t('All categories', 'Alle Kategorien')}</Back>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="s-h1">{category.name}</h1>
              <p className="s-lead">{category.text}</p>
            </div>
            {!writing && start}
          </div>
        </div>
      </section>

      {writing && (
        <Section>
          <NewThread category={category.slug} username={username} onCancel={() => write(false)} />
        </Section>
      )}

      <Section>
        <div className="mb-5">
          <Search id="thread-search" label={t('Search this category', 'Diese Kategorie durchsuchen')} value={query} onChange={setQuery} clear={t('Clear search', 'Suche zurücksetzen')} />
        </div>
        <ThreadList
          key={category.slug}
          category={category.slug}
          query={query}
          empty={<Band title={t('No discussions yet', 'Noch keine Diskussionen')} text={t('Ask the first question, or show how you do it.', 'Stellen Sie die erste Frage, oder zeigen Sie, wie Sie es machen.')} />}
        />
      </Section>
    </>
  );
}

function NewThread({ category, username, onCancel }: { category: string; username: string; onCancel: () => void }) {
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const made = await api.post<{ category: string; slug: string }>(`${FORUM}/threads`, { category, title, body });
      changed(FORUM);
      navigate(localePath(threadHref(made)));
    } catch (err) {
      setError(problem(err, t('Your discussion could not be published.', 'Ihre Diskussion konnte nicht veröffentlicht werden.')));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="s-panel grid gap-4">
      <h2 className="s-h2">{t('New discussion', 'Neue Diskussion')}</h2>
      <Field label={t('Title', 'Titel')}>
        <input type="text" required minLength={TITLE.min} maxLength={TITLE.max} autoFocus className="vs-input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Writing label={t('Your post', 'Ihr Beitrag')} value={body} onChange={setBody} rows={8} />
      <p className="s-note px-5 max-w-[90ch]">{secretsNote()}</p>
      {error && <p role="alert" className="s-wrong !mt-0">{error}</p>}
      <div className="flex flex-wrap items-center gap-2.5">
        <Btn type="submit" disabled={!username || busy}>{busy ? t('Publishing…', 'Wird veröffentlicht …') : t('Publish', 'Veröffentlichen')}</Btn>
        <Btn soft disabled={busy} onClick={onCancel}>{t('Cancel', 'Abbrechen')}</Btn>
        <div className="sm:ml-3"><PostingAs username={username} /></div>
      </div>
    </form>
  );
}
