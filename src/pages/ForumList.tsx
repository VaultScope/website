import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { ThreadList, ThreadRows, replies, secretsNote, useQuery } from '../components/Forum';
import { Btn, Notice, Rows, Search, Section, To } from '../components/site';
import { t } from '../i18n/pair';
import { count } from '../lib/format';
import { FORUM, FORUM_PAGE, categories, type Overview } from '../lib/forum';
import { useData } from '../lib/live';

export function ForumList() {
  const [query, setQuery] = useQuery();
  const { data, error, reload } = useData<Overview>(FORUM);
  const numbers = (slug: string) => data?.categories.find((c) => c.category === slug);

  return (
    <>
      <SeoHead
        title="Forum"
        description={t('Questions and experience from VaultScope customers about servers, apps, storage and networks.', 'Fragen und Erfahrungen von VaultScope-Kunden zu Servern, Apps, Speicher und Netzwerken.')}
        path={FORUM_PAGE}
        noIndex
      />

      <PageHero
        breadcrumbs={[{ label: t('Resources', 'Hilfreiche Links'), href: 'https://docs.vaultscope.de' }, { label: 'Forum' }]}
        title="Forum"
        description={t('Ask other customers and our team, and share how you run your servers and apps.', 'Fragen Sie andere Kunden und unser Team und zeigen Sie, wie Sie Ihre Server und Apps betreiben.')}
      />

      <Section
        title={query ? t('Search results', 'Suchergebnisse') : t('Latest discussions', 'Neueste Diskussionen')}
        aside={<Search id="forum-search" label={t('Search the forum', 'Forum durchsuchen')} value={query} onChange={setQuery} clear={t('Clear search', 'Suche zurücksetzen')} />}
      >
        {query ? (
          <ThreadList query={query} />
        ) : data ? (
          data.latest.length ? <ThreadRows threads={data.latest} mixed /> : <Notice text={t('Nobody has posted yet. Choose a category and start the first discussion.', 'Noch hat niemand geschrieben. Wählen Sie eine Kategorie und eröffnen Sie die erste Diskussion.')} />
        ) : error ? (
          <Notice text={t('The discussions can’t be loaded right now.', 'Die Diskussionen lassen sich gerade nicht laden.')} retry={{ label: t('Try again', 'Erneut versuchen'), onClick: reload }} />
        ) : (
          <Notice text={t('Loading discussions…', 'Diskussionen werden geladen …')} />
        )}
      </Section>

      {!query && (
        <Section title={t('Categories', 'Kategorien')}>
          <Rows items={categories()} cols="1fr 1.7fr 190px auto" rowKey={(category) => category.slug}>
            {(category) => {
              const n = numbers(category.slug);
              return (
                <>
                  <h3><To href={`${FORUM_PAGE}/${category.slug}`}>{category.name}</To></h3>
                  <span className="full">{category.text}</span>
                  <span className="tabular-nums">{n && `${count(n.threads, t('discussion', 'Diskussion'), t('discussions', 'Diskussionen'))}, ${replies(n.replies)}`}</span>
                  <Btn small soft href={`${FORUM_PAGE}/${category.slug}`}>{t('Open', 'Öffnen')}</Btn>
                </>
              );
            }}
          </Rows>
          <p className="s-note mt-5 px-8 max-w-[100ch]">{secretsNote()}</p>
        </Section>
      )}

      <Section title={t('Other places to look', 'Weitere Anlaufstellen')}>
        <div className="s-cols">
          {(
            [
              [t('Documentation', 'Dokumentation'), t('Guides for apps, servers, storage and the API.', 'Anleitungen zu Apps, Servern, Speicher und zur API.'), 'https://docs.vaultscope.de'],
              ['Support', t('For your services and invoices. Only you and our team can read it.', 'Für Ihre Dienste und Rechnungen. Nur Sie und unser Team lesen mit.'), '/dashboard/support'],
              [t('Service status', 'Service-Status'), t('Which services are available right now.', 'Welche Dienste gerade verfügbar sind.'), 'https://status.vaultscope.de/status/vs'],
              ['GitHub', t('The source code of our software.', 'Der Quellcode unserer Software.'), 'https://github.com/VaultScope'],
            ] as const
          ).map(([name, text, href]) => (
            <div key={href}>
              <To className="s-link" href={href}>{name}</To>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
