import { useEffect, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { LocaleLink, useLanguage } from '../i18n';
import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { SEO_GUIDES } from '../data/seoGuides';
import { api } from '../lib/api';
import type { BlogPost } from './BlogList';

export function GuidesIndex() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const [unlistedPosts, setUnlistedPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    api
      .get<BlogPost[]>('/storefront/blog')
      .then((data) => {
        if (!Array.isArray(data)) return;
        const guidesOnly = data.filter(
          (p) =>
            p.visibility === 'unlisted' ||
            p.visibility === 'guide' ||
            p.is_unlisted === true ||
            p.seo_only === true,
        );
        setUnlistedPosts(guidesOnly);
      })
      .catch(() => {});
  }, []);

  const title = isDe
    ? 'Technische Infrastruktur-Guides — VaultScope'
    : 'Technical Infrastructure Guides — VaultScope';

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={isDe ? 'Technische Infrastruktur-Guides' : 'Technical Infrastructure Guides'}
        description={
          isDe
            ? 'Praxisnahe Leitfäden zu EU Cloud VPS, DSGVO-konformem Hosting, verschlüsseltem SFTP-Storage und dedizierten Root-Servern.'
            : 'Practical guides on EU Cloud VPS, GDPR-compliant hosting, encrypted SFTP backup storage, and dedicated bare-metal servers.'
        }
        path={isDe ? '/de/guides' : '/guides'}
      />

      <PageHero
        breadcrumbs={[
          { label: isDe ? 'Ressourcen' : 'Resources', href: 'https://docs.vaultscope.de' },
          { label: isDe ? 'Technische Guides' : 'Technical Guides' },
        ]}
        title={isDe ? 'Technische Guides & Themen' : 'Technical Guides & Architecture'}
        description={
          isDe
            ? 'Ausführliche Fachartikel zu europäischem Cloud-Hosting, DSGVO-Anforderungen, ZFS-SFTP-Backups und Bare-Metal-Infrastruktur.'
            : 'In-depth technical guides covering European cloud hosting, GDPR compliance, ZFS SFTP backup architecture, and dedicated hardware.'
        }
        align="left"
      />

      <section className="py-20 lg:py-28">
        <div className="vs-container">
          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[var(--line)]">
            {SEO_GUIDES.map((guide, idx) => {
              const content = isDe ? guide.de : guide.en;
              return (
                <article
                  key={guide.slug}
                  className={`py-10 border-b border-[var(--line)] flex flex-col justify-between gap-6 ${
                    idx % 2 === 0 ? 'md:pr-12 md:border-r' : 'md:pl-12'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-4 text-[13px] text-[var(--fg-secondary)] tabular-nums">
                      <span className="font-medium text-[var(--link)]">{content.category}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {content.readingTimeMin} min
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        {guide.publishedAt}
                      </span>
                    </div>

                    <LocaleLink to={`/guides/${guide.slug}`} className="block group">
                      <h2 className="text-h3 text-[var(--fg)] group-hover:text-[var(--link)] transition-colors">
                        {content.title}
                      </h2>
                    </LocaleLink>

                    <p className="text-body-m text-[var(--fg-secondary)] max-w-[54ch]">
                      {content.excerpt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-2">
                    <div className="flex flex-wrap gap-2 text-xs text-[var(--fg-muted)]">
                      {guide.tags.slice(0, 3).map((tag) => (
                        <span key={tag}>#{tag}</span>
                      ))}
                    </div>
                    <LocaleLink
                      to={`/guides/${guide.slug}`}
                      className="vs-link text-sm font-medium shrink-0"
                    >
                      {isDe ? 'Lesen' : 'Read guide'}
                    </LocaleLink>
                  </div>
                </article>
              );
            })}

            {unlistedPosts.map((post, idx) => {
              const globalIdx = SEO_GUIDES.length + idx;
              return (
                <article
                  key={post.id}
                  className={`py-10 border-b border-[var(--line)] flex flex-col justify-between gap-6 ${
                    globalIdx % 2 === 0 ? 'md:pr-12 md:border-r' : 'md:pl-12'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-4 text-[13px] text-[var(--fg-secondary)] tabular-nums">
                      <span className="font-medium text-[var(--link)]">
                        {post.category || 'Guide'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        {new Date(post.published_at).toISOString().slice(0, 10)}
                      </span>
                    </div>

                    <LocaleLink
                      to={`/guides/${encodeURIComponent(post.slug)}`}
                      className="block group"
                    >
                      <h2 className="text-h3 text-[var(--fg)] group-hover:text-[var(--link)] transition-colors">
                        {post.title}
                      </h2>
                    </LocaleLink>

                    <p className="text-body-m text-[var(--fg-secondary)] line-clamp-3">
                      {post.excerpt || post.content.replace(/<[^>]+>/g, '').slice(0, 180)}
                    </p>
                  </div>

                  <div>
                    <LocaleLink
                      to={`/guides/${encodeURIComponent(post.slug)}`}
                      className="vs-link text-sm font-medium"
                    >
                      {isDe ? 'Lesen' : 'Read guide'}
                    </LocaleLink>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
