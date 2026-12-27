import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { useLanguage } from '../i18n';
import { Back, Btn, Missing } from '../components/site';
import { SeoHead } from '../components/SeoHead';
import { marked } from 'marked';
import { api } from '../lib/api';
import { sanitizeSafeUrl } from '../lib/auth';

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  image_url?: string;
  content: string;
  tags?: string[];
  published_at: string;
  category?: string;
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

export function BlogDetail() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<BlogArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;

    setLoading(true);
    setError(false);

    api
      .get<BlogArticle>(`/storefront/blog/${encodeURIComponent(slug)}`)
      .then((res) => {
        setArticle(res);
      })
      .catch((err) => {
        console.error(err);
        setError(true);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const contentHtml = useMemo(() => {
    if (!article?.content) return '';
    // Drop a leading "# Title" that just repeats the page heading.
    let source = article.content.replace(/\r\n/g, '\n');
    const lead = source.match(/^\s*#\s+(.+?)\s*\n/);
    if (lead && lead[1].trim().toLowerCase() === article.title.trim().toLowerCase()) {
      source = source.slice(lead[0].length);
    }
    const rawHtml = marked.parse(source, { gfm: true, breaks: false }) as string;
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/(?![/\\]))/i,
      FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed', 'svg', 'math'],
      FORBID_ATTR: ['style', 'srcdoc', 'formaction'],
    });
  }, [article?.content]);

  if (loading) return <Missing title={isDe ? 'Artikel wird geladen …' : 'Loading article…'} />;

  if (error || !article) {
    return (
      <Missing
        title={isDe ? 'Artikel nicht gefunden.' : 'Article not found.'}
        text={isDe ? 'Der Artikel wurde möglicherweise verschoben oder zurückgezogen.' : 'It may have been unpublished or moved.'}
      >
        <Btn href="/resources/blog">{isDe ? 'Zum Blog' : 'Back to blog'}</Btn>
      </Missing>
    );
  }

  const readingTime = calculateReadingTime(article.content);
  const authorDisplay =
    article.author?.name ||
    article.author_name ||
    (article.author_username ? `@${article.author_username}` : 'VaultScope Team');
  const publishedDateFormatted = new Date(article.published_at).toLocaleDateString(isDe ? 'de-DE' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const safeImageUrl = sanitizeSafeUrl(article.image_url, true);

  return (
    <>
      <SeoHead
        title={article.title}
        description={
          article.excerpt ||
          (article.content ? article.content.substring(0, 160).replace(/[#*`\n]/g, ' ') : undefined)
        }
        path={`/resources/blog/${article.slug}`}
        type="article"
        singleLocale
        publishedTime={article.published_at}
        author={article.author?.name || article.author_name}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: article.title,
          description:
            article.excerpt ||
            (article.content ? article.content.substring(0, 160).replace(/[#*`\n]/g, ' ') : undefined),
          datePublished: article.published_at,
          author: {
            '@type': 'Person',
            name: authorDisplay,
          },
          publisher: {
            '@type': 'Organization',
            name: 'VaultScope',
            logo: {
              '@type': 'ImageObject',
              url: 'https://vaultscope.de/logos/vaultscope-mark.png',
            },
          },
          mainEntityOfPage: `https://vaultscope.de/resources/blog/${article.slug}`,
        }}
      />

      <section className="s-plain !pt-7">
        <div className="vs-container">
          <Back href="/resources/blog">{isDe ? 'Zurück zum Blog' : 'Back to blog'}</Back>
          <div className="s-read">
            <article className="min-w-0">
              <header>
                <h1 className="s-h1">{article.title}</h1>
                {article.excerpt && <p className="s-lead wide">{article.excerpt}</p>}
                <p className="s-meta mt-4">
                  <span>{authorDisplay}</span>
                  <span>{publishedDateFormatted}</span>
                  <span>{isDe ? `${readingTime} Min. Lesezeit` : `${readingTime} min read`}</span>
                </p>
                {safeImageUrl && <img src={safeImageUrl} alt={article.title} onError={(e) => { e.currentTarget.hidden = true; }} className="mt-7 w-full h-auto max-h-[460px] object-contain rounded-[28px] bg-[var(--panel)]" />}
              </header>
              <div className="markdown-preview max-w-none mt-8 s-dim" dangerouslySetInnerHTML={{ __html: contentHtml }} />
            </article>

            <aside>
              {(article.category || !!article.tags?.length) && (
                <div className="s-panel">
                  <h2 className="s-h3 mb-3">{isDe ? 'Themen' : 'Topics'}</h2>
                  <p className="flex flex-wrap gap-x-4 gap-y-1 s-dim">
                    {article.category && <span>{article.category}</span>}
                    {article.tags?.map((tag) => <span key={tag}>#{tag}</span>)}
                  </p>
                </div>
              )}
              <div className="s-panel">
                <h2 className="s-h3">{isDe ? 'Fragen zum Artikel?' : 'Questions about this article?'}</h2>
                <p className="s-dim text-[16px] mt-1 mb-5">
                  {isDe ? 'Öffnen Sie ein Support-Ticket oder sehen Sie in der Dokumentation nach.' : 'Open a support ticket or look it up in the documentation.'}
                </p>
                <div className="grid gap-2">
                  <Btn small href="/dashboard/support">{isDe ? 'Support-Ticket' : 'Support ticket'}</Btn>
                  <Btn small soft href="https://docs.vaultscope.de">{isDe ? 'Dokumentation' : 'Documentation'}</Btn>
                  <Btn small soft onClick={copyLink}>{copied ? (isDe ? 'Link kopiert' : 'Link copied') : isDe ? 'Link kopieren' : 'Copy link'}</Btn>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
