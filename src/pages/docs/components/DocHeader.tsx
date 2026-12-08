import { Link, useLocation } from 'react-router-dom';
import { useSearchHighlight } from '../hooks/useSearchHighlight';
import { SearchHighlightBanner } from './SearchHighlightBanner';
import { useDocsToc } from '../tocContext';
import { useDocsLocale } from '../useDocsLocale';
import { findNavGroup, normalizeDocsPath } from '../docsNav';

interface DocHeaderProps {
  title: string;
  description?: string;
  /** Short labels shown above the title, e.g. "Needs services:power". */
  meta?: string[];
}

/** Page header: breadcrumbs from the shared navigation, title, lead, inline outline on narrow screens. */
export const DocHeader = ({ title, description, meta }: DocHeaderProps) => {
  const location = useLocation();
  const { de, t, path: getPath } = useDocsLocale();
  const current = normalizeDocsPath(location.pathname);
  const group = findNavGroup(current);
  const toc = useDocsToc();
  const { query, clearHighlight } = useSearchHighlight();
  const sectionHome = group?.items[0];

  return (
    <header className="not-prose mb-10" data-toc-ignore>
      <nav aria-label={t('Breadcrumbs', 'Brotkrumen')} className="text-[13px] text-[var(--fg-secondary)]">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <li>
            <Link to={getPath('/docs')} className="hover:text-[var(--fg)] transition-colors duration-150">
              {t('Docs', 'Dokumentation')}
            </Link>
          </li>
          {group && sectionHome && sectionHome.path !== '/docs' && current !== sectionHome.path && (
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">/</span>
              <Link to={getPath(sectionHome.path)} className="hover:text-[var(--fg)] transition-colors duration-150">
                {de ? group.label.de : group.label.en}
              </Link>
            </li>
          )}
          {current !== '/docs' && (
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">/</span>
              <span aria-current="page">{title}</span>
            </li>
          )}
        </ol>
      </nav>

      <h1 className="mt-4 text-[2rem] sm:text-[2.5rem] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--fg)] text-balance">
        {title}
      </h1>
      {description && (
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-[var(--fg-secondary)] max-w-[52rem] text-pretty">
          {description}
        </p>
      )}
      {meta && meta.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label={t('Page facts', 'Eckdaten')}>
          {meta.map((m) => (
            <li
              key={m}
              className="px-2 py-0.5 rounded-[var(--radius-sm)] border border-[var(--line)] text-[12.5px] text-[var(--fg-secondary)]"
            >
              {m}
            </li>
          ))}
        </ul>
      )}

      {toc.length > 0 && (
        <details className="vs-docs-inline-toc xl:hidden mt-6 border-y border-[var(--line)]">
          <summary className="flex items-center justify-between min-h-[44px] text-[13.5px] font-medium text-[var(--fg)] cursor-pointer">
            {t('On this page', 'Auf dieser Seite')}
            <span aria-hidden="true" className="vs-docs-inline-toc-icon text-[var(--fg-muted)]">
              +
            </span>
          </summary>
          <ul className="pb-3 space-y-1 text-[13.5px]">
            {toc.map((item) => (
              <li key={item.id} className={item.level === 3 ? 'pl-4' : ''}>
                <a href={`#${item.id}`} className="block py-1 text-[var(--fg-secondary)] hover:text-[var(--fg)]">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}

      <SearchHighlightBanner query={query} onClear={clearHighlight} />
    </header>
  );
};
