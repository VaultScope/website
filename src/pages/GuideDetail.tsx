import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { useLanguage } from '../i18n';
import { Back, Btn, Missing, To } from '../components/site';
import { SeoHead } from '../components/SeoHead';
import { findStaticGuide, SEO_GUIDES } from '../data/seoGuides';
import { api } from '../lib/api';
import type { BlogArticle } from './BlogDetail';

export function GuideDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const date = (iso: string) => new Date(iso).toLocaleDateString(isDe ? 'de-DE' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  const staticGuide = slug ? findStaticGuide(slug) : undefined;
  const [dynamicArticle, setDynamicArticle] = useState<BlogArticle | null>(null);
  const [loading, setLoading] = useState(!staticGuide);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (staticGuide || !slug) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(false);
    api
      .get<BlogArticle>(`/storefront/blog/${encodeURIComponent(slug)}`)
      .then((res) => setDynamicArticle(res))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [slug, staticGuide]);

  const dynamicHtml = useMemo(() => {
    if (!dynamicArticle?.content) return '';
    const rawHtml = marked.parse(dynamicArticle.content) as string;
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/(?![/\\]))/i,
      FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed', 'svg', 'math'],
      FORBID_ATTR: ['style', 'srcdoc', 'formaction'],
    });
  }, [dynamicArticle?.content]);

  if (staticGuide) {
    const content = isDe ? staticGuide.de : staticGuide.en;
    const guidePath = isDe ? `/de/guides/${staticGuide.slug}` : `/guides/${staticGuide.slug}`;
    const related = SEO_GUIDES.filter((g) => g.slug !== staticGuide.slug).slice(0, 2);

    return (
      <>
        <SeoHead
          title={content.title}
          description={content.description}
          path={guidePath}
          type="article"
          publishedTime={staticGuide.publishedAt}
          author="VaultScope Engineering"
          jsonLd={[
            {
              '@context': 'https://schema.org',
              '@type': 'TechArticle',
              headline: content.title,
              description: content.description,
              datePublished: staticGuide.publishedAt,
              author: {
                '@type': 'Organization',
                name: 'VaultScope',
                url: 'https://vaultscope.de',
              },
              publisher: {
                '@type': 'Organization',
                name: 'VaultScope',
                logo: {
                  '@type': 'ImageObject',
                  url: 'https://vaultscope.de/logos/vaultscope-mark.png',
                },
              },
              mainEntityOfPage: `https://vaultscope.de${guidePath}`,
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'VaultScope', item: 'https://vaultscope.de/' },
                { '@type': 'ListItem', position: 2, name: isDe ? 'Guides' : 'Guides', item: `https://vaultscope.de${isDe ? '/de/guides' : '/guides'}` },
                { '@type': 'ListItem', position: 3, name: content.title, item: `https://vaultscope.de${guidePath}` },
              ],
            },
          ]}
        />

        <section className="s-plain !pt-7">
          <div className="vs-container">
            <Back href="/guides">{isDe ? 'Alle technischen Guides' : 'All technical guides'}</Back>
            <div className="s-read">
              <article className="min-w-0">
                <header>
                  <h1 className="s-h1">{content.title}</h1>
                  <p className="s-lead wide">{content.excerpt}</p>
                  <p className="s-meta mt-4 mb-9">
                    <span>{content.category}</span>
                    <span>{content.readingTimeMin} min</span>
                    <span>{date(staticGuide.publishedAt)}</span>
                  </p>
                </header>
                <div className="s-prose">
                  {content.sections.map((sec) => (
                    <section key={sec.heading}>
                      <h2 className="s-h2">{sec.heading}</h2>
                      {sec.paragraphs.map((p, idx) => <p key={idx}>{p}</p>)}
                      {sec.bullets && sec.bullets.length > 0 && (
                        <ul>
                          {sec.bullets.map((b, idx) => <li key={idx}>{b}</li>)}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              </article>

              <aside>
                <div className="s-panel">
                  <h2 className="s-h3">{isDe ? 'Passend zum Thema' : 'The matching product'}</h2>
                  <p className="s-dim text-[16px] mt-1 mb-5">
                    {isDe ? 'Pläne, Preise und technische Daten finden Sie auf der Produktseite.' : 'Plans, prices and technical details are on the product page.'}
                  </p>
                  <Btn small href={content.ctaHref}>{content.ctaLabel}</Btn>
                </div>
                {related.length > 0 && (
                  <div className="s-panel">
                    <h2 className="s-h3 mb-3">{isDe ? 'Weitere Guides' : 'Related guides'}</h2>
                    <ul className="grid gap-3 text-[16px]">
                      {related.map((r) => (
                        <li key={r.slug}>
                          <To className="s-link" href={`/guides/${r.slug}`}>{(isDe ? r.de : r.en).title}</To>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          </div>
        </section>
      </>
    );
  }

  if (loading) return <Missing title={isDe ? 'Guide wird geladen …' : 'Loading guide…'} />;

  if (error || !dynamicArticle) {
    return (
      <Missing title={isDe ? 'Guide nicht gefunden.' : 'Guide not found.'}>
        <Btn href="/guides">{isDe ? 'Zur Guide-Übersicht' : 'Back to guides'}</Btn>
      </Missing>
    );
  }

  const dynPath = isDe ? `/de/guides/${dynamicArticle.slug}` : `/guides/${dynamicArticle.slug}`;
  return (
    <>
      <SeoHead
        title={dynamicArticle.title}
        description={
          dynamicArticle.excerpt ||
          dynamicArticle.content.substring(0, 160).replace(/[#*`\n]/g, ' ')
        }
        path={dynPath}
        type="article"
        publishedTime={dynamicArticle.published_at}
        author={dynamicArticle.author?.name || dynamicArticle.author_name || 'VaultScope Team'}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          headline: dynamicArticle.title,
          datePublished: dynamicArticle.published_at,
          mainEntityOfPage: `https://vaultscope.de${dynPath}`,
        }}
      />
      <section className="s-plain !pt-7">
        <div className="vs-container">
          <Back href="/guides">{isDe ? 'Alle technischen Guides' : 'All technical guides'}</Back>
          <article className="max-w-[760px]">
            <header>
              <h1 className="s-h1">{dynamicArticle.title}</h1>
              {dynamicArticle.excerpt && <p className="s-lead wide">{dynamicArticle.excerpt}</p>}
            </header>
            <div className="markdown-preview max-w-none mt-8 s-dim" dangerouslySetInnerHTML={{ __html: dynamicHtml }} />
          </article>
        </div>
      </section>
    </>
  );
}
