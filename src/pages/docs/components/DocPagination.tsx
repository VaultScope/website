import { Link, useLocation } from 'react-router-dom';
import { neighbours, normalizeDocsPath } from '../docsNav';
import { useDocsLocale } from '../useDocsLocale';

interface PageLink {
  title: string;
  path: string;
  category?: string;
}

interface DocPaginationProps {
  /** Ignored: order comes from the shared navigation so it never drifts. */
  prev?: PageLink;
  /** Ignored: order comes from the shared navigation so it never drifts. */
  next?: PageLink;
}

export const DocPagination = (_props: DocPaginationProps) => {
  const location = useLocation();
  const { de, t, path: getPath } = useDocsLocale();
  const { prev, next } = neighbours(normalizeDocsPath(location.pathname));
  if (!prev && !next) return null;
  const label = (l: { en: string; de: string }) => (de ? l.de : l.en);

  return (
    <nav
      aria-label={t('Previous and next page', 'Vorherige und nächste Seite')}
      className="not-prose mt-16 pt-6 border-t border-[var(--line)] grid grid-cols-1 sm:grid-cols-2 gap-6"
    >
      {prev ? (
        <Link to={getPath(prev.path)} className="group flex flex-col gap-1 py-1">
          <span className="text-[13px] text-[var(--fg-secondary)]">{t('Previous', 'Zurück')}</span>
          <span className="text-[15px] font-medium text-[var(--fg)] group-hover:text-[var(--link)] transition-colors duration-150">
            {label(prev.label)}
          </span>
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
      {next && (
        <Link to={getPath(next.path)} className="group flex flex-col gap-1 py-1 sm:items-end sm:text-right">
          <span className="text-[13px] text-[var(--fg-secondary)]">{t('Next', 'Weiter')}</span>
          <span className="text-[15px] font-medium text-[var(--fg)] group-hover:text-[var(--link)] transition-colors duration-150">
            {label(next.label)}
          </span>
        </Link>
      )}
    </nav>
  );
};
