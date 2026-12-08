import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Search, Menu, X, ChevronRight } from 'lucide-react';
import { DocsSearchModal } from './components/DocsSearchModal';
import { OPEN_DOCS_SEARCH_EVENT, openDocsSearch } from './search/searchEvents';

interface NavItem {
  path: string;
  label: string;
}

interface NavCategory {
  category: string;
  items: NavItem[];
}

const CUSTOMER_DOC_CATEGORIES: NavCategory[] = [
  {
    category: 'Getting Started',
    items: [
      { path: '/docs', label: 'Overview' },
      { path: '/docs/customer/getting-started', label: 'User Login & Account' },
      { path: '/docs/customer/ordering', label: 'Ordering & Partner Trials' },
    ],
  },
  {
    category: 'Infrastructure & Storage',
    items: [
      { path: '/docs/customer/ocd', label: 'One-Click Deploy (OCD)' },
      { path: '/docs/customer/sftp', label: 'SFTP Storage' },
      { path: '/docs/customer/vps', label: 'Cloud VPS' },
      { path: '/docs/customer/dedicated', label: 'Dedicated Servers' },
    ],
  },
  {
    category: 'Billing & Support',
    items: [
      { path: '/docs/customer/billing', label: 'Billing & GoBD Invoices' },
      { path: '/docs/customer/support', label: 'Support Desk' },
      { path: '/docs/customer/troubleshooting', label: 'Troubleshooting & Reports' },
    ],
  },
  {
    category: 'AI & MCP Integration',
    items: [
      { path: '/docs/customer/mcp', label: 'MCP Server (mcp.vaultscope.dev)' },
    ],
  },
];

const SYSTEMS_DOC_CATEGORIES: NavCategory[] = [
  {
    category: 'Architecture & API',
    items: [
      { path: '/docs/systems', label: 'Systems Overview' },
      { path: '/docs/architecture', label: 'System Architecture' },
      { path: '/docs/api', label: 'REST API Reference' },
      { path: '/docs/authentik', label: 'Authentik OIDC' },
      { path: '/docs/runbooks', label: 'Production Runbooks' },
    ],
  },
  {
    category: 'VaultScope Storefront',
    items: [
      { path: '/docs/systems/storefront', label: 'Storefront Overview' },
      { path: '/docs/systems/storefront/install', label: 'Storefront Installation' },
      { path: '/docs/systems/storefront/config', label: 'Storefront Configuration' },
      { path: '/docs/systems/storefront/lifecycle', label: 'Storefront Lifecycle' },
    ],
  },
  {
    category: 'VAMOS (Backend API)',
    items: [
      { path: '/docs/systems/vamos', label: 'VAMOS Overview & Integrations' },
      { path: '/docs/systems/vamos/install', label: 'VAMOS Installation' },
      { path: '/docs/systems/vamos/config', label: 'Pelican, Cloudflare & Config' },
      { path: '/docs/systems/vamos/lifecycle', label: 'Migrations & Lifecycle' },
    ],
  },
  {
    category: 'CAMOS (Control Plane)',
    items: [
      { path: '/docs/systems/camos', label: 'CAMOS Overview & Products' },
      { path: '/docs/systems/camos/install', label: 'CAMOS Installation' },
      { path: '/docs/systems/camos/config', label: 'Product Creation & Settings' },
      { path: '/docs/systems/camos/lifecycle', label: 'CAMOS Lifecycle' },
    ],
  },
  {
    category: 'VaultScope MCP',
    items: [
      { path: '/docs/systems/mcp', label: 'MCP Server Architecture' },
    ],
  },
];

const FALLBACK_TOC: Record<string, { id: string; label: string }[]> = {
  '/docs': [
    { id: 'welcome', label: 'Introduction' },
    { id: 'user-login', label: 'User Login & Account' },
    { id: 'sftp-overview', label: 'SFTP Storage' },
    { id: 'connection-details', label: 'Connection Details' },
    { id: 'mcp-integration', label: 'AI & MCP Server' },
  ],
  '/docs/systems': [
    { id: 'systems-list', label: 'Core Systems' },
    { id: 'architecture-flow', label: 'System Data Flow' },
    { id: 'sdk-examples', label: 'API Examples' },
    { id: 'lifecycle-summary', label: 'Operations Summary' },
  ],
};

interface DerivedTocItem {
  id: string;
  label: string;
  level: 2 | 3;
}

export const DocsLayout = () => {
  const location = useLocation();
  const isGerman = location.pathname === '/de' || location.pathname.startsWith('/de/');
  const rawPath = isGerman ? location.pathname.slice(3) || '/' : location.pathname;
  const normalizedPath = (
    rawPath.endsWith('/') && rawPath.length > 1 ? rawPath.slice(0, -1) : rawPath
  ).replace(/^\/docs\/projects(?=\/|$)/, '/docs/systems');

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [tocItems, setTocItems] = useState<DerivedTocItem[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  const contentRef = useRef<HTMLDivElement>(null);

  const getPath = (p: string) => (isGerman ? `/de${p === '/' ? '' : p}` : p);

  const toggleCategory = (category: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Ensure active category is always expanded on route change
  useEffect(() => {
    const allGroups = [...CUSTOMER_DOC_CATEGORIES, ...SYSTEMS_DOC_CATEGORIES];
    const matching = allGroups.find((g) => g.items.some((i) => i.path === normalizedPath));
    if (matching) {
      setCollapsedGroups((prev) =>
        prev[matching.category] ? { ...prev, [matching.category]: false } : prev,
      );
    }
  }, [normalizedPath]);

  // Automatically derive Table of Contents from current document headings + track active section
  const scanHeadings = useCallback(() => {
    const container = contentRef.current;
    if (!container) return;

    const derived: DerivedTocItem[] = [];
    const seen = new Set<string>();

    const sections = container.querySelectorAll('section[id], h2[id], h3[id]');
    sections.forEach((el) => {
      const id = el.getAttribute('id');
      if (!id || seen.has(id)) return;

      if (el.tagName === 'H2' || el.tagName === 'H3') {
        const text = (el.textContent || '').trim();
        if (text) {
          seen.add(id);
          derived.push({ id, label: text, level: el.tagName === 'H3' ? 3 : 2 });
        }
      } else {
        const heading = el.querySelector('h2, h3');
        const text = (heading?.textContent || '').trim();
        if (text) {
          seen.add(id);
          derived.push({
            id,
            label: text,
            level: heading?.tagName === 'H3' ? 3 : 2,
          });
        }
      }
    });

    if (derived.length > 0) {
      setTocItems(derived);
      setActiveHeadingId((prev) =>
        derived.some((d) => d.id === prev) ? prev : derived[0].id,
      );
    } else {
      const fallback =
        FALLBACK_TOC[normalizedPath] ||
        (normalizedPath.startsWith('/docs/systems')
          ? FALLBACK_TOC['/docs/systems']
          : FALLBACK_TOC['/docs']);
      setTocItems(fallback.map((f) => ({ ...f, level: 2 })));
      setActiveHeadingId(fallback[0]?.id || '');
    }
  }, [normalizedPath]);

  useEffect(() => {
    scanHeadings();
    const container = contentRef.current;
    if (!container || typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => scanHeadings());
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [scanHeadings, location.pathname]);

  useEffect(() => {
    if (tocItems.length === 0 || typeof window === 'undefined') return;
    const handleScroll = () => {
      let current = tocItems[0]?.id || '';
      for (const item of tocItems) {
        const el = document.getElementById(item.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 136) {
            current = item.id;
          }
        }
      }
      if (current) setActiveHeadingId(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [tocItems]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setMobileOpen(false);
        setSearchOpen(false);
      }
    };

    const handleCustomOpen = () => setSearchOpen(true);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_DOCS_SEARCH_EVENT, handleCustomOpen);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_DOCS_SEARCH_EVENT, handleCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const isSystemsDocs =
    normalizedPath.startsWith('/docs/systems') ||
    normalizedPath.startsWith('/docs/architecture') ||
    normalizedPath.startsWith('/docs/authentik') ||
    normalizedPath.startsWith('/docs/api') ||
    normalizedPath.startsWith('/docs/runbooks');

  const activeCategories = isSystemsDocs ? SYSTEMS_DOC_CATEGORIES : CUSTOMER_DOC_CATEGORIES;
  const activeNavItems: NavItem[] = activeCategories.flatMap((c) => c.items);
  const activeItem =
    activeNavItems.find((i) => i.path === normalizedPath) || activeNavItems[0];

  const renderSidebarCategories = (categories: NavCategory[]) => (
    <nav aria-label="Documentation navigation" className="space-y-5">
      {categories.map((group) => {
        const isCollapsed = Boolean(collapsedGroups[group.category]);
        return (
          <div key={group.category}>
            <button
              type="button"
              onClick={() => toggleCategory(group.category)}
              aria-expanded={!isCollapsed}
              className="w-full flex items-center justify-between py-1 text-left text-xs font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors cursor-pointer"
            >
              <span>{group.category}</span>
              <ChevronRight
                className={`w-3.5 h-3.5 text-[var(--fg-faint)] transition-transform duration-150 ${
                  isCollapsed ? '' : 'rotate-90'
                }`}
              />
            </button>

            {!isCollapsed && (
              <ul className="mt-1.5 space-y-0.5 border-l border-[var(--line)] ml-1">
                {group.items.map(({ path, label }) => {
                  const targetPath = getPath(path);
                  const isActive = normalizedPath === path;
                  return (
                    <li key={path}>
                      <Link
                        to={targetPath}
                        aria-current={isActive ? 'page' : undefined}
                        className={`block pl-3.5 py-1.5 text-[13px] -ml-px border-l transition-colors ${
                          isActive
                            ? 'border-[var(--link)] text-[var(--link)] font-medium'
                            : 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                        }`}
                      >
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="w-full min-h-screen bg-[var(--bg)] text-[var(--fg)] pt-8 lg:pt-12 pb-24">
      <DocsSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Mobile Documentation Sub-Bar (< lg) — Solid Page Bg, No Duplicate Theme Toggle */}
      <div className="lg:hidden sticky top-[68px] sm:top-[72px] z-20 bg-[var(--bg)] border-b border-[var(--line)] mb-8 -mt-8">
        <div className="vs-container py-2.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-2 min-h-[36px] text-xs font-medium text-[var(--fg)] cursor-pointer min-w-0 pr-3"
            aria-label="Open documentation navigation"
            aria-expanded={mobileOpen}
          >
            <Menu className="w-4 h-4 text-[var(--fg-secondary)] shrink-0" />
            <span className="truncate">{activeItem.label}</span>
          </button>

          <button
            type="button"
            onClick={openDocsSearch}
            className="w-9 h-9 inline-flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
            aria-label="Search documentation"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3-Column Documentation Workspace — Shares 1360px Container Edges with Header & Footer */}
      <div className="vs-container flex items-start gap-8 lg:gap-12 xl:gap-14">
        {/* 1. LEFT SIDEBAR */}
        <aside className="hidden lg:block w-56 xl:w-60 shrink-0 sticky top-24 self-start max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
          {/* Search Trigger (3:1 control border, 12px floor, single Navbar theme toggle only) */}
          <div className="mb-6">
            <button
              type="button"
              onClick={openDocsSearch}
              className="w-full flex items-center justify-between h-9 px-3 rounded-[var(--radius-sm)] border border-[var(--line-control)] bg-[var(--bg-input)] hover:border-[var(--fg)] text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors text-xs cursor-pointer"
              aria-label="Search documentation"
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5" />
                <span>Search...</span>
              </span>
              <kbd className="text-xs font-mono text-[var(--fg-muted)]">Ctrl K</kbd>
            </button>
          </div>

          {/* Minimal Underline Section Switcher */}
          <div className="flex items-center gap-5 border-b border-[var(--line)] mb-6 text-xs">
            <Link
              to={getPath('/docs')}
              className={`pb-2.5 -mb-px border-b transition-colors ${
                !isSystemsDocs
                  ? 'border-[var(--link)] text-[var(--link)] font-medium'
                  : 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
              }`}
            >
              Guides
            </Link>
            <Link
              to={getPath('/docs/systems')}
              className={`pb-2.5 -mb-px border-b transition-colors ${
                isSystemsDocs
                  ? 'border-[var(--link)] text-[var(--link)] font-medium'
                  : 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
              }`}
            >
              Systems &amp; API
            </Link>
          </div>

          {renderSidebarCategories(activeCategories)}
        </aside>

        {/* 2. MAIN READING WORKSPACE */}
        <div
          ref={contentRef}
          className="flex-1 min-w-0 vs-docs-article"
        >
          <Outlet />
        </div>

        {/* 3. RIGHT-SIDE AUTOMATIC TABLE OF CONTENTS */}
        <aside
          aria-label="On this page"
          className="hidden xl:block w-48 2xl:w-56 shrink-0 sticky top-24 self-start"
        >
          {tocItems.length > 0 && (
            <>
              <div className="text-xs font-medium text-[var(--fg)] mb-3">On this page</div>
              <ul className="space-y-1.5 border-l border-[var(--line)] text-xs">
                {tocItems.map((section) => {
                  const isActive = activeHeadingId === section.id;
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        onClick={() => setActiveHeadingId(section.id)}
                        aria-current={isActive ? 'location' : undefined}
                        className={`block py-0.5 -ml-px border-l transition-colors leading-snug ${
                          section.level === 3 ? 'pl-5' : 'pl-3'
                        } ${
                          isActive
                            ? 'border-[var(--link)] text-[var(--link)] font-medium'
                            : 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                        }`}
                      >
                        {section.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </aside>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            className="fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Documentation menu"
            className="fixed inset-y-0 left-0 w-full max-w-xs bg-[var(--bg)] border-r border-[var(--line)] p-6 overflow-y-auto z-10"
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[var(--line)]">
              <span className="text-sm font-semibold text-[var(--fg)]">Documentation</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1 rounded text-[var(--fg-faint)] hover:text-[var(--fg)] cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-5 border-b border-[var(--line)] mb-5 text-xs">
              <Link
                to={getPath('/docs')}
                className={`pb-2.5 -mb-px border-b ${
                  !isSystemsDocs
                    ? 'border-[var(--fg)] text-[var(--fg)] font-medium'
                    : 'border-transparent text-[var(--fg-faint)]'
                }`}
              >
                Guides
              </Link>
              <Link
                to={getPath('/docs/systems')}
                className={`pb-2.5 -mb-px border-b ${
                  isSystemsDocs
                    ? 'border-[var(--fg)] text-[var(--fg)] font-medium'
                    : 'border-transparent text-[var(--fg-faint)]'
                }`}
              >
                Systems &amp; API
              </Link>
            </div>

            {renderSidebarCategories(activeCategories)}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
