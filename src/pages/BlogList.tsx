import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../i18n';
import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { Band, Btn, Notice, Search, Section, To } from '../components/site';

import { api } from '../lib/api';
import { sanitizeSafeUrl } from '../lib/auth';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  image_url?: string;
  content: string;
  tags?: string[];
  published_at: string;
  category?: string;
  visibility?: 'public' | 'unlisted' | 'guide' | string;
  is_unlisted?: boolean;
  seo_only?: boolean;
  author_name?: string;
  author_username?: string;
  author_avatar?: string;
  author?: {
    name: string;
    role?: string;
    avatar?: string;
    username?: string;
  };
}

function calculateReadingTime(content: string): number {
  const words = content.replace(/<[^>]+>/g, '').trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 180));
}

function summarizeMarkdownExcerpt(content: string, maxLen: number): string {
  const plain = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`~>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > maxLen ? `${plain.slice(0, maxLen).trimEnd()}...` : plain;
}

/** Title picture of an article, or its first tag where there is none. */
function Cover({ post }: { post: BlogPost }) {
  const image = sanitizeSafeUrl(post.image_url, true);
  const [failed, setFailed] = useState(false);
  return <div className="s-cover">{image && !failed ? <img src={image} alt="" loading="lazy" onError={() => setFailed(true)} /> : <span>#{post.tags?.[0]?.toLowerCase() || 'cloud'}</span>}</div>;
}

const author = (post: BlogPost) => post.author?.name || post.author_name || (post.author_username ? `@${post.author_username}` : 'VaultScope Team');

export function BlogList() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<BlogPost[]>('/storefront/blog').catch(() => [] as BlogPost[]),
      api.get<string[]>('/storefront/blog/tags').catch(() => [] as string[]),
    ])
      .then(([postData, tagData]) => {
        const fetchedPosts = (Array.isArray(postData) ? postData : []).filter(
          (p) =>
            p.visibility !== 'unlisted' &&
            p.visibility !== 'guide' &&
            p.is_unlisted !== true &&
            p.seo_only !== true,
        );
        setPosts(fetchedPosts);

        const validTagStrings = Array.isArray(tagData)
          ? tagData.filter((t): t is string => typeof t === 'string')
          : [];
        const tagSet = new Set<string>(validTagStrings);

        fetchedPosts.forEach((p) => {
          if (Array.isArray(p.tags)) {
            p.tags.forEach((t) => {
              if (typeof t === 'string' && t.trim()) tagSet.add(t.trim().toLowerCase());
            });
          }
        });
        setAvailableTags(Array.from(tagSet).sort());
      })
      .catch((err) => {
        console.error(err);
        setPosts([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        (post.excerpt && post.excerpt.toLowerCase().includes(q)) ||
        post.content.toLowerCase().includes(q) ||
        (Array.isArray(post.tags) && post.tags.some((t) => t.toLowerCase().includes(q)));

      const matchesTag = !selectedTag || (Array.isArray(post.tags) && post.tags.includes(selectedTag));

      return matchesSearch && matchesTag;
    });
  }, [posts, searchQuery, selectedTag]);

  const featuredPost = filteredPosts.length > 0 && !searchQuery && !selectedTag ? filteredPosts[0] : null;
  const gridPosts = featuredPost ? filteredPosts.slice(1) : filteredPosts;

  const href = (post: BlogPost) => `/resources/blog/${encodeURIComponent(post.slug)}`;
  const meta = (post: BlogPost) => (
    <p className="s-meta">
      <span>{new Date(post.published_at).toLocaleDateString(isDe ? 'de-DE' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
      <span>{isDe ? `${calculateReadingTime(post.content)} Min. Lesezeit` : `${calculateReadingTime(post.content)} min read`}</span>
      <span>{author(post)}</span>
    </p>
  );
  const tagsOf = (post: BlogPost) =>
    post.tags && post.tags.length > 0 && (
      <p className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        {post.tags.map((tag) => (
          <button key={tag} type="button" className="s-tag" onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}>#{tag}</button>
        ))}
      </p>
    );
  const reset = () => {
    setSearchQuery('');
    setSelectedTag(null);
  };

  return (
    <>
      <SeoHead
        title="Engineering Blog & Technical Insights"
        description="Deep dives into cloud architecture, Rust backend development, Linux storage systems, and infrastructure automation."
        path="/resources/blog"
      />

      <PageHero
        breadcrumbs={[{ label: isDe ? 'Ressourcen' : 'Resources', href: 'https://docs.vaultscope.de' }, { label: 'Blog' }]}
        title={isDe ? 'Neuigkeiten, Anleitungen & Updates' : 'News, Guides & Updates'}
        description={
          isDe
            ? 'Produkt-Updates, Anleitungen und Ankündigungen aus dem VaultScope-Team. Die Artikel sind auf Englisch.'
            : 'Product updates, tutorials and announcements from the VaultScope team.'
        }
      />

      <Section>
        {posts.length > 0 && (
          <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
            <div className="s-chips flex-1 min-w-[min(100%,420px)]" role="group" aria-label={isDe ? 'Themen' : 'Topics'}>
              <button type="button" className="s-chip" aria-pressed={selectedTag === null} onClick={() => setSelectedTag(null)}>
                {isDe ? 'Alle Artikel' : 'All articles'}
              </button>
              {availableTags.map((tag) => (
                <button key={tag} type="button" className="s-chip" aria-pressed={selectedTag === tag} onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}>
                  #{tag}
                </button>
              ))}
            </div>
            <Search
              id="blog-search"
              label={isDe ? 'Artikel und Themen suchen' : 'Search articles & topics'}
              value={searchQuery}
              onChange={setSearchQuery}
              clear={isDe ? 'Suche leeren' : 'Clear search'}
            />
          </div>
        )}

        {loading ? (
          <Notice text={isDe ? 'Artikel werden geladen …' : 'Loading articles…'} />
        ) : posts.length === 0 ? (
          <Notice text={isDe ? 'Noch keine Artikel veröffentlicht. Anleitungen finden Sie in der Dokumentation.' : 'No articles published yet. You can find how-tos in the documentation.'}>
            <Btn small soft href="https://docs.vaultscope.de">{isDe ? 'Dokumentation' : 'Documentation'}</Btn>
          </Notice>
        ) : filteredPosts.length === 0 ? (
          <Notice
            text={isDe ? 'Kein Artikel passt zu Suche und Thema.' : 'No article matches this search and topic.'}
            retry={{ label: isDe ? 'Filter zurücksetzen' : 'Reset filters', onClick: reset }}
          />
        ) : (
          <>
            {featuredPost && (
              <article className="s-first mb-12">
                <To href={href(featuredPost)}><Cover post={featuredPost} /></To>
                <div>
                  {meta(featuredPost)}
                  <h2 className="text-[clamp(26px,2.8vw,36px)] font-semibold leading-[1.12] tracking-[-0.03em] mt-2">
                    <To href={href(featuredPost)}>{featuredPost.title}</To>
                  </h2>
                  <p className="s-lead line-clamp-4">{featuredPost.excerpt || summarizeMarkdownExcerpt(featuredPost.content, 240)}</p>
                  {tagsOf(featuredPost)}
                  <div className="s-btns"><Btn href={href(featuredPost)}>{isDe ? 'Artikel lesen' : 'Read article'}</Btn></div>
                </div>
              </article>
            )}
            <div className="s-cols !gap-y-10" style={{ '--col': '320px' } as React.CSSProperties}>
              {gridPosts.map((post) => (
                <article key={post.id} className="max-w-[440px]">
                  <To href={href(post)}><Cover post={post} /></To>
                  <div className="mt-4">{meta(post)}</div>
                  <h3 className="mt-1"><To className="hover:underline underline-offset-4 decoration-2" href={href(post)}>{post.title}</To></h3>
                  <p className="line-clamp-3">{post.excerpt || summarizeMarkdownExcerpt(post.content, 160)}</p>
                  {tagsOf(post)}
                </article>
              ))}
            </div>
          </>
        )}
      </Section>

      <Section>
        <Band
          title={isDe ? 'Störungen und Wartungen' : 'Incidents and maintenance'}
          text={isDe ? 'Den aktuellen Zustand aller Dienste sehen Sie auf der Statusseite.' : 'The status page shows the current state of all services.'}
        >
          <Btn soft href="https://docs.vaultscope.de">{isDe ? 'Dokumentation' : 'Documentation'}</Btn>
          <Btn href="https://status.vaultscope.de/status/vs">{isDe ? 'Statusseite' : 'Status page'}</Btn>
        </Band>
      </Section>
    </>
  );
}
