import { Link, useLocation } from 'react-router-dom';
import { useSearchHighlight } from '../hooks/useSearchHighlight';
import { SearchHighlightBanner } from './SearchHighlightBanner';
import { useDocsToc } from '../tocContext';
import { useDocsLocale } from '../useDocsLocale';
import { isSystemsPath, normalizeDocsPath } from '../docsNav';

interface Breadcrumb {
  label: string;
  path?: string;
}

export interface TocItem {
  id: string;
  label: string;
}

interface DocHeaderProps {
  breadcrumbs: Breadcrumb[];
  title: string;
  /** Retained for API compatibility; badges are not rendered. */
  badge?: {
    label: string;
    variant?: 'neutral' | 'blue' | 'purple' | 'amber' | 'emerald';
  };
  description?: string;
  projectKey?: 'storefront' | 'vamos' | 'camos';
  /** Retained for API compatibility; the outline is derived from rendered headings. */
  tocItems?: TocItem[];
}

export const DocHeader = ({ breadcrumbs, title, description, projectKey }: DocHeaderProps) => {
  const location = useLocation();
  const { de, t, path: getPath } = useDocsLocale();
  const currentPath = normalizeDocsPath(location.pathname);
  const systems = isSystemsPath(currentPath);
  const toc = useDocsToc();
  const { query, clearHighlight } = useSearchHighlight();

  const projectTabs = projectKey
    ? [
        { label: 'Overview', path: `/docs/systems/${projectKey}` },
        { label: 'Install', path: `/docs/systems/${projectKey}/install` },
        { label: 'Configure', path: `/docs/systems/${projectKey}/config` },
        { label: 'Upgrade & maintain', path: `/docs/systems/${projectKey}/lifecycle` },
      ]
    : null;

  return (
    <header className="not-prose mb-10" data-toc-ignore>
      <nav aria-label={t('Breadcrumbs', 'Brotkrumen')} className="text-[13px] text-[var(--fg-secondary)]">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <li>
            <Link to={getPath(systems ? '/docs/systems' : '/docs')} className="hover:text-[var(--fg)] transition-colors duration-150">
              {systems ? t('Systems', 'Systeme') : t('Docs', 'Dokumentation')}
            </Link>
          </li>
          {breadcrumbs
            .filter((c) => c.path !== '/docs' && c.path !== '/docs/systems')
            .map((crumb, idx) => (
              <li key={idx} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true">/</span>
                {crumb.path ? (
                  <Link to={getPath(crumb.path)} className="hover:text-[var(--fg)] transition-colors duration-150">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page">{crumb.label}</span>
                )}
              </li>
            ))}
        </ol>
      </nav>

      <h1 className="mt-4 text-[2rem] sm:text-[2.375rem] font-semibold tracking-[-0.03em] leading-[1.12] text-[var(--fg)] text-balance">
        {title}
      </h1>
      {description && (
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-[var(--fg-secondary)] max-w-[36rem] text-pretty">
          {description}
        </p>
      )}

      {de && systems && (
        <p lang="de" className="mt-4 text-[13.5px] text-[var(--fg-secondary)] max-w-[36rem]">
          Diese technische Referenz ist nur auf Englisch verfügbar. Kundenanleitungen finden Sie unter{' '}
          <Link to={getPath('/docs')} className="vs-link">
            Anleitungen
          </Link>
          .
        </p>
      )}

      {projectTabs && (
        <nav aria-label="Section pages" className="mt-6 border-b border-[var(--line)]">
          <ul className="flex gap-6 overflow-x-auto text-[13.5px]">
            {projectTabs.map((tab) => {
              const isActive = currentPath === tab.path;
              return (
                <li key={tab.path} className="shrink-0">
                  <Link
                    to={getPath(tab.path)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-block pb-2.5 -mb-px border-b-2 transition-colors duration-150 ${
                      isActive
                        ? 'border-[var(--link)] text-[var(--fg)] font-medium'
                        : 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {tab.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {/* Inline outline where the right-hand column is hidden. */}
      {toc.length > 0 && (
        <details className="vs-docs-inline-toc xl:hidden mt-6 border-y border-[var(--line)]">
          <summary className="flex items-center justify-between min-h-[44px] text-[13.5px] font-medium text-[var(--fg)] cursor-pointer">
            {t('On this page', 'Auf dieser Seite')}
            <span aria-hidden="true" className="vs-docs-inline-toc-icon text-[var(--fg-muted)]">+</span>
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
