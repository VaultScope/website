import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { DocHeader } from './DocHeader';
import { DocPagination } from './DocPagination';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';
import { LEGACY_PREFIX_REDIRECTS, LEGACY_REDIRECTS, findNavGroup, normalizeDocsPath, type Bi } from '../docsNav';

interface DocPageProps {
  title: Bi;
  description?: Bi;
  meta?: string[];
  children: React.ReactNode;
}

/** Standard documentation page: document title, header, body, previous/next links. */
export const DocPage = ({ title, description, meta, children }: DocPageProps) => {
  const { de } = useDocsLocale();
  useDocsTitle(`${title.en} — VaultScope Docs`, `${title.de} — VaultScope-Dokumentation`);
  return (
    <article>
      <DocHeader title={de ? title.de : title.en} description={description && (de ? description.de : description.en)} meta={meta} />
      {children}
      <DocPagination />
    </article>
  );
};

/** A titled section; `id` is the deep-link anchor and appears in the outline. */
export const Section = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section id={id} className="mt-14 first-of-type:mt-0 scroll-mt-28">
    <h2>{title}</h2>
    {children}
  </section>
);

/** Numbered steps. */
export const Steps = ({ children }: { children: React.ReactNode }) => (
  <ol className="vs-doc-steps">{children}</ol>
);

/**
 * Two columns on wide screens: explanation left, code or reference right.
 * Stacks on narrow screens. Uses the full width the layout gives the article.
 */
export const Split = ({ children, aside }: { children: React.ReactNode; aside: React.ReactNode }) => (
  <div className="vs-doc-split">
    <div className="vs-doc-split-main">{children}</div>
    <div className="vs-doc-split-aside">{aside}</div>
  </div>
);

/** "Check it worked" line used at the end of tasks. */
export const Verify = ({ children }: { children: React.ReactNode }) => {
  const { t } = useDocsLocale();
  return (
    <p className="vs-doc-verify">
      <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong> {children}
    </p>
  );
};

export interface CardLink {
  to: string;
  title: string;
  text: string;
}

/** Grid of link cards; fills wide screens with up to four columns. */
export const LinkCards = ({ items, label }: { items: CardLink[]; label: string }) => {
  const { path } = useDocsLocale();
  return (
    <ul className="vs-doc-cards not-prose" aria-label={label}>
      {items.map((c) => (
        <li key={c.to}>
          <Link to={c.to.startsWith('http') ? c.to : path(c.to)} className="vs-doc-card">
            <span className="vs-doc-card-title">{c.title}</span>
            <span className="vs-doc-card-text">{c.text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
};

/** Cards for the other pages of the current section, built from the navigation. */
export const SectionCards = () => {
  const { pathname } = useLocation();
  const { de, t } = useDocsLocale();
  const current = normalizeDocsPath(pathname);
  const group = findNavGroup(current);
  if (!group) return null;
  const items = group.items
    .filter((i) => i.path !== current && i.path !== '/docs')
    .map((i) => ({
      to: i.path,
      title: de ? i.label.de : i.label.en,
      text: i.summary ? (de ? i.summary.de : i.summary.en) : '',
    }));
  return <LinkCards items={items} label={t('Pages in this section', 'Seiten in diesem Bereich')} />;
};

/** Resolves an old documentation URL (and its #hash) to the new page. */
export function resolveLegacyDocsPath(pathname: string, hash: string): string | null {
  const normalized = normalizeDocsPath(pathname);
  const entry = LEGACY_REDIRECTS[normalized];
  const anchor = hash.replace(/^#/, '');
  if (entry) {
    const mapped = anchor && entry.hashes?.[anchor];
    if (mapped) return mapped;
    return entry.to + (anchor ? `#${anchor}` : '');
  }
  const prefix = LEGACY_PREFIX_REDIRECTS.find((p) => normalized.startsWith(p.prefix));
  return prefix ? prefix.to : null;
}

/** Route element for removed or moved documentation URLs; keeps the locale. */
export const LegacyDocsRedirect = () => {
  const { pathname, hash } = useLocation();
  const { path } = useDocsLocale();
  const target = resolveLegacyDocsPath(pathname, hash) ?? '/docs';
  return <Navigate to={path(target)} replace />;
};
