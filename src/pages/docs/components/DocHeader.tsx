import { Link, useLocation } from 'react-router-dom';
import { useSearchHighlight } from '../hooks/useSearchHighlight';
import { SearchHighlightBanner } from './SearchHighlightBanner';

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
  badge?: {
    label: string;
    variant?: 'neutral' | 'blue' | 'purple' | 'amber' | 'emerald';
  };
  description?: string;
  projectKey?: 'storefront' | 'vamos' | 'camos';
  tocItems?: TocItem[];
}

export const DocHeader = ({
  breadcrumbs,
  title,
  description,
  projectKey,
}: DocHeaderProps) => {
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (p: string) => (isGerman ? `/de${p}` : p);
  const currentPath = isGerman ? location.pathname.slice(3) || '/' : location.pathname;
  const { query, clearHighlight } = useSearchHighlight();

  const projectTabs = projectKey
    ? [
        { label: 'Overview', path: `/docs/systems/${projectKey}` },
        { label: 'Installation', path: `/docs/systems/${projectKey}/install` },
        { label: 'Configuration', path: `/docs/systems/${projectKey}/config` },
        { label: 'Lifecycle & Upgrades', path: `/docs/systems/${projectKey}/lifecycle` },
      ]
    : null;

  return (
    <header className="space-y-3 not-prose pb-7 mb-10 border-b border-[var(--line)]">
      {/* Clean Sans-Serif Breadcrumbs */}
      <nav
        aria-label="Breadcrumbs"
        className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--fg-secondary)]"
      >
        <Link
          to={getPath(projectKey ? '/docs/systems' : '/docs')}
          className="hover:text-[var(--fg)] transition-colors"
        >
          {projectKey ? 'Systems' : 'Docs'}
        </Link>
        {breadcrumbs.map((crumb, idx) => (
          <span key={idx} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true">/</span>
            {crumb.path ? (
              <Link to={getPath(crumb.path)} className="hover:text-[var(--fg)] transition-colors">
                {crumb.label}
              </Link>
            ) : (
              <span className="text-[var(--fg-secondary)]">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>

      {/* Editorial Heading & Description */}
      <div className="space-y-2.5 pt-1">
        <h1 className="text-3xl sm:text-[2.125rem] font-semibold tracking-[-0.035em] leading-[1.15] text-[var(--fg)]">
          {title}
        </h1>
        {description && (
          <p className="text-[15.5px] text-[var(--fg-secondary)] leading-relaxed max-w-[33rem]">
            {description}
          </p>
        )}
      </div>

      {/* Minimal Monochrome Sub-Tabs for System Subpages */}
      {projectTabs && (
        <div className="flex items-center gap-6 pt-3 overflow-x-auto text-xs">
          {projectTabs.map((tab) => {
            const isActive =
              currentPath === tab.path ||
              currentPath === tab.path.replace('/docs/systems/', '/docs/projects/');
            return (
              <Link
                key={tab.path}
                to={getPath(tab.path)}
                className={`pb-2.5 -mb-[29px] border-b transition-colors shrink-0 ${
                  isActive
                    ? 'border-[var(--link)] text-[var(--link)] font-medium'
                    : 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      )}

      <SearchHighlightBanner query={query} onClear={clearHighlight} />
    </header>
  );
};
