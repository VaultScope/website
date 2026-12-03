import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface PageLink {
  title: string;
  path: string;
  category?: string;
}

interface DocPaginationProps {
  prev?: PageLink;
  next?: PageLink;
}

export const DocPagination = ({ prev, next }: DocPaginationProps) => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (p: string) => (isGerman ? `/de${p}` : p);

  return (
    <nav
      aria-label="Pagination"
      className="mt-16 pt-8 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-6 not-prose"
    >
      {prev ? (
        <Link to={getPath(prev.path)} className="group flex flex-col items-start gap-1">
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-faint)] group-hover:text-[var(--fg)] transition-colors">
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span>{prev.category || 'Previous'}</span>
          </span>
          <span className="text-sm font-medium text-[var(--fg)]">{prev.title}</span>
        </Link>
      ) : (
        <div />
      )}

      {next ? (
        <Link
          to={getPath(next.path)}
          className="group flex flex-col sm:items-end gap-1 sm:text-right"
        >
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-faint)] group-hover:text-[var(--fg)] transition-colors">
            <span>{next.category || 'Next'}</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="text-sm font-medium text-[var(--fg)]">{next.title}</span>
        </Link>
      ) : (
        <div />
      )}
    </nav>
  );
};
