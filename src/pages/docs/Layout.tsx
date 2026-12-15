import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Search, Menu, X, ChevronRight } from 'lucide-react';
import { DocsSearchModal } from './components/DocsSearchModal';
import { OPEN_DOCS_SEARCH_EVENT, openDocsSearch } from './search/searchEvents';
import { DOCS_NAV, type DocsNavGroup, findNavItem, normalizeDocsPath } from './docsNav';
import { DocsTocContext, type DocsTocEntry, MIN_TOC_ITEMS } from './tocContext';
import { useDocsLocale } from './useDocsLocale';

/** Distance from the viewport top at which a heading counts as "current". */
const ACTIVE_HEADING_OFFSET = 140;

export const DocsLayout = () => {
  const location = useLocation();
  const { de, t, path: getPath } = useDocsLocale();
  const normalizedPath = normalizeDocsPath(location.pathname);
  const activeGroups = DOCS_NAV;
  const activeItem = findNavItem(normalizedPath) ?? activeGroups[0].items[0];
  const label = (l: { en: string; de: string }) => (de ? l.de : l.en);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // Sections the reader opened or closed by hand; cleared on every page change, so only the
  // current page's section stays open.
  const [toggledGroups, setToggledGroups] = useState<Record<string, boolean>>({});
  // Section the pointer rests on (desktop sidebar only): open while it is there.
  const [hoveredGroup, setHoveredGroup] = useState<string | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const [tocItems, setTocItems] = useState<DocsTocEntry[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  const contentRef = useRef<HTMLDivElement>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const searchReturnFocusRef = useRef<HTMLElement | null>(null);

  const activeGroupId = activeGroups.find((g) => g.items.some((i) => i.path === normalizedPath))?.id;
  const isPinnedOpen = (id: string) => toggledGroups[id] ?? id === activeGroupId;
  const isExpanded = (id: string) => isPinnedOpen(id) || hoveredGroup === id;

  const toggleGroup = (id: string) => {
    const open = isPinnedOpen(id);
    setToggledGroups((prev) => ({ ...prev, [id]: !open }));
    if (open && hoveredGroup === id) setHoveredGroup(null);
  };

  // A short delay, so sweeping the pointer across the list doesn't open every section on the way.
  const hoverGroup = (id: string | null) => {
    window.clearTimeout(hoverTimer.current);
    if (id === null) setHoveredGroup(null);
    else hoverTimer.current = window.setTimeout(() => setHoveredGroup(id), 140);
  };
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // On a new page only its own section is open again.
  useEffect(() => {
    setToggledGroups({});
    setHoveredGroup(null);
  }, [normalizedPath]);

  // Derive the outline from the rendered article headings.
  const scanHeadings = useCallback(() => {
    const container = contentRef.current;
    if (!container) return;
    const derived: DocsTocEntry[] = [];
    const seen = new Set<string>();
    container.querySelectorAll('section[id], h2[id], h3[id]').forEach((el) => {
      const id = el.getAttribute('id');
      if (!id || seen.has(id) || el.closest('[data-toc-ignore]')) return;
      const heading = el.tagName === 'H2' || el.tagName === 'H3' ? el : el.querySelector(':scope > h2, :scope > h3');
      const text = (heading?.textContent || '').trim();
      if (!text) return;
      seen.add(id);
      derived.push({ id, label: text, level: heading?.tagName === 'H3' ? 3 : 2 });
    });
    setTocItems((prev) =>
      prev.length === derived.length && prev.every((p, i) => p.id === derived[i].id && p.label === derived[i].label)
        ? prev
        : derived,
    );
  }, []);

  useEffect(() => {
    scanHeadings();
    const container = contentRef.current;
    if (!container || typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => scanHeadings());
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [scanHeadings, location.pathname]);

  // Scroll to the hash target once the lazily loaded article has rendered (deep links, refresh).
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (!hash || typeof window === 'undefined') return;
    let cancelled = false;
    let attempts = 0;
    const tryScroll = () => {
      if (cancelled) return;
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView?.({ block: 'start' });
        return;
      }
      if (attempts++ < 40) window.setTimeout(tryScroll, 50);
    };
    tryScroll();
    return () => {
      cancelled = true;
    };
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (tocItems.length === 0 || typeof window === 'undefined') return;
    const handleScroll = () => {
      let current = tocItems[0]?.id || '';
      for (const item of tocItems) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= ACTIVE_HEADING_OFFSET) current = item.id;
      }
      setActiveHeadingId(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [tocItems]);

  const openSearch = useCallback(() => {
    searchReturnFocusRef.current = document.activeElement as HTMLElement | null;
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    const target = searchReturnFocusRef.current;
    if (target && document.contains(target)) window.setTimeout(() => target.focus(), 0);
  }, []);

  const closeDrawer = useCallback(() => {
    setMobileOpen(false);
    window.setTimeout(() => drawerTriggerRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing =
        el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.tagName === 'SELECT' || el?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        openSearch();
      }
    };
    const handleCustomOpen = () => openSearch();
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_DOCS_SEARCH_EVENT, handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_DOCS_SEARCH_EVENT, handleCustomOpen);
    };
  }, [openSearch]);

  // Drawer: lock page scroll, move focus in, close on Escape.
  useEffect(() => {
    if (!mobileOpen) return;
    document.body.style.overflow = 'hidden';
    drawerCloseRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen, closeDrawer]);

  const showOutline = tocItems.length >= MIN_TOC_ITEMS;

  /** `hover`: sections open while the pointer rests on them (the desktop sidebar, not the drawer). */
  const renderGroups = (groups: DocsNavGroup[], hover: boolean) => (
    <nav aria-label={t('Documentation navigation', 'Dokumentationsnavigation')} className="space-y-3">
      {groups.map((group) => {
        const isCollapsed = !isExpanded(group.id);
        const listId = `docs-nav-${group.id}${hover ? '' : '-drawer'}`;
        return (
          <div
            key={group.id}
            onMouseEnter={hover ? () => hoverGroup(group.id) : undefined}
            onMouseLeave={hover ? () => hoverGroup(null) : undefined}
          >
            <button
              type="button"
              onClick={() => toggleGroup(group.id)}
              aria-expanded={!isCollapsed}
              aria-controls={listId}
              className="w-full min-h-[28px] flex items-center justify-between text-left text-[13px] font-semibold text-[var(--fg)] cursor-pointer"
            >
              <span>{label(group.label)}</span>
              <ChevronRight
                aria-hidden="true"
                className={`w-3.5 h-3.5 text-[var(--fg-muted)] transition-transform duration-150 ${isCollapsed ? '' : 'rotate-90'}`}
              />
            </button>
            <div
              className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${
                isCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
              }`}
            >
              <ul
                id={listId}
                inert={isCollapsed}
                aria-hidden={isCollapsed || undefined}
                className="min-h-0 overflow-hidden mt-1 border-l border-[var(--line)]"
              >
                {group.items.map((item) => {
                  const isActive = normalizedPath === item.path;
                  return (
                    <li key={item.path}>
                      <Link
                        to={getPath(item.path)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`block -ml-px border-l-2 pl-3.5 py-1.5 text-[13.5px] leading-snug transition-colors duration-150 ${
                          isActive
                            ? 'border-[var(--link)] text-[var(--fg)] font-medium'
                            : 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:border-[var(--line-strong)]'
                        }`}
                      >
                        {label(item.label)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="w-full min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <DocsSearchModal isOpen={searchOpen} onClose={closeSearch} />

      {/* Narrow screens: page title + navigation and search controls. */}
      <div className="lg:hidden sticky top-[68px] sm:top-[72px] z-20 bg-[var(--bg)] border-b border-[var(--line)]">
        <div className="vs-docs-shell h-12 flex items-center justify-between gap-3">
          <button
            ref={drawerTriggerRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-2 min-h-[44px] min-w-0 pr-3 text-[13.5px] font-medium text-[var(--fg)] cursor-pointer"
            aria-label={t('Open documentation navigation', 'Dokumentationsnavigation öffnen')}
            aria-expanded={mobileOpen}
            aria-haspopup="dialog"
          >
            <Menu aria-hidden="true" className="w-4 h-4 text-[var(--fg-secondary)] shrink-0" />
            <span className="truncate">{label(activeItem.label)}</span>
          </button>
          <button
            type="button"
            onClick={openDocsSearch}
            className="inline-flex items-center gap-2 h-9 px-3 rounded-[var(--radius-sm)] border border-[var(--line-control)] text-[13px] text-[var(--fg-secondary)] hover:text-[var(--fg)] cursor-pointer shrink-0"
            aria-label={t('Search documentation', 'Dokumentation durchsuchen')}
          >
            <Search aria-hidden="true" className="w-4 h-4" />
            <span>{t('Search', 'Suchen')}</span>
          </button>
        </div>
      </div>

      <div className="vs-docs-shell flex items-start gap-10 xl:gap-14 2xl:gap-16 pt-8 lg:pt-12">
        {/* Left: search, section switch, navigation */}
        {/* The search button stays put; only the navigation under it scrolls. */}
        <aside className="hidden lg:flex flex-col w-64 2xl:w-72 shrink-0 sticky top-24 self-start max-h-[calc(100vh-7rem)]">
          <button
            type="button"
            onClick={openDocsSearch}
            className="shrink-0 w-full flex items-center justify-between h-9 px-3 mb-6 rounded-[var(--radius-sm)] border border-[var(--line-control)] bg-[var(--bg-input)] hover:border-[var(--fg-secondary)] text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors duration-150 text-[13px] cursor-pointer"
            aria-label={t('Search documentation', 'Dokumentation durchsuchen')}
          >
            <span className="flex items-center gap-2">
              <Search aria-hidden="true" className="w-3.5 h-3.5" />
              <span>{t('Search docs', 'Doku durchsuchen')}</span>
            </span>
            <kbd className="text-xs font-sans text-[var(--fg-muted)]">Ctrl K</kbd>
          </button>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pb-8 pr-1">{renderGroups(activeGroups, true)}</div>
        </aside>

        {/* Center: article */}
        <DocsTocContext.Provider value={showOutline ? tocItems : []}>
          {/* The bottom spacing belongs to the article, so the row (the sticky sidebar's limit) reaches
              down to the footer and the sidebar keeps its place until the footer comes into view. */}
          <div ref={contentRef} id="docs-content" className="flex-1 min-w-0 pb-24 vs-docs-article">
            <Outlet />
          </div>
        </DocsTocContext.Provider>

        {/* Right: outline, only when the page has enough sections and the viewport has room. */}
        {showOutline && (
          <aside
            aria-label={t('On this page', 'Auf dieser Seite')}
            className="hidden xl:block w-56 2xl:w-64 shrink-0 sticky top-24 self-start max-h-[calc(100vh-7rem)] overflow-y-auto vs-scroll-quiet"
          >
            <p className="text-[13px] font-semibold text-[var(--fg)] mb-3">{t('On this page', 'Auf dieser Seite')}</p>
            <ul className="space-y-1 border-l border-[var(--line)] text-[13px]">
              {tocItems.map((section) => {
                const isActive = activeHeadingId === section.id;
                return (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      aria-current={isActive ? 'location' : undefined}
                      className={`block py-1 -ml-px border-l-2 leading-snug transition-colors duration-150 ${
                        section.level === 3 ? 'pl-6' : 'pl-3.5'
                      } ${
                        isActive
                          ? 'border-[var(--link)] text-[var(--fg)]'
                          : 'border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {section.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}
      </div>

      {mobileOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[60] lg:hidden">
            <div className="fixed inset-0 bg-[var(--bg-overlay)]" onClick={closeDrawer} aria-hidden="true" />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t('Documentation menu', 'Dokumentationsmenü')}
              className="vs-docs-drawer fixed inset-y-0 left-0 w-full max-w-xs bg-[var(--bg)] border-r border-[var(--line-control)] px-5 pb-8 overflow-y-auto vs-scroll-quiet z-10"
            >
              <div className="flex items-center justify-between h-14 mb-4 border-b border-[var(--line)]">
                <span className="text-sm font-semibold text-[var(--fg)]">{t('Documentation', 'Dokumentation')}</span>
                <button
                  ref={drawerCloseRef}
                  type="button"
                  onClick={closeDrawer}
                  className="w-10 h-10 -mr-2 inline-flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--fg-secondary)] hover:text-[var(--fg)] cursor-pointer"
                  aria-label={t('Close navigation', 'Navigation schließen')}
                >
                  <X aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
              {renderGroups(activeGroups, false)}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
