import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n';
import { Btn, Section, To } from '../components/site';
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

  const guides = [
    ...SEO_GUIDES.map((guide) => {
      const content = isDe ? guide.de : guide.en;
      return { slug: guide.slug, title: content.title, text: content.excerpt, category: content.category, minutes: content.readingTimeMin, date: guide.publishedAt, tags: guide.tags };
    }),
    ...unlistedPosts.map((post) => ({
      slug: post.slug,
      title: post.title,
      text: post.excerpt || post.content.replace(/<[^>]+>/g, '').slice(0, 180),
      category: post.category || 'Guide',
      minutes: 0,
      date: post.published_at,
      tags: post.tags ?? [],
    })),
  ];

  return (
    <>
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
      />

      <Section>
        <div className="s-pair">
          {guides.map((guide) => (
            <article key={guide.slug} className="s-panel flex flex-col">
              <p className="s-meta">
                <span>{guide.category}</span>
                {guide.minutes > 0 && <span>{guide.minutes} min</span>}
                <span>{new Date(guide.date).toLocaleDateString(isDe ? 'de-DE' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
              </p>
              <h2 className="s-h2 mt-2">
                <To className="hover:underline underline-offset-4 decoration-2" href={`/guides/${encodeURIComponent(guide.slug)}`}>{guide.title}</To>
              </h2>
              <p className="s-dim mt-2 mb-5 line-clamp-4">{guide.text}</p>
              <p className="mt-auto flex flex-wrap items-center justify-between gap-3">
                <Btn small soft href={`/guides/${encodeURIComponent(guide.slug)}`}>{isDe ? 'Lesen' : 'Read guide'}</Btn>
                <span className="s-note">{guide.tags.slice(0, 3).map((tag) => `#${tag}`).join(' ')}</span>
              </p>
            </article>
          ))}
        </div>
      </Section>
    </>
  );
}
