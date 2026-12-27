import { twMerge } from 'tailwind-merge';
import React, { useState, useEffect, useCallback, useMemo, useRef, Fragment } from 'react';
import {
  Gamepad2,
  Menu,
  X,
  GitBranch,
  Sun,
  Moon,
  ChevronDown,
  Check,
  Globe,
  Settings,
  LifeBuoy,
  LogOut,
  ArrowUpRight,
  Plus,
  Layers,
  Server,
  HardDrive,
  FolderLock,
  ShieldCheck,
  Cpu,
  FileText,
  Activity,
  Building2,
  Users,
  Mail,
  ShieldAlert,
  Handshake,
  Milestone,
  Palette,
  Smartphone,
  BookOpen,
  LayoutDashboard,
} from 'lucide-react';
import { DOCS_URL, KB_URL } from '../lib/docsSite';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { AnimatePresence, m as motion } from 'framer-motion';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { getStoredClaims, logout, sanitizeSafeUrl, wayBack } from '../lib/auth';
import { api } from '../lib/api';
import { openConsentPreferences } from '../lib/analytics';
import { Band, Btn, Photo, Section } from './site';
import { Logo } from './Logo';
import { NavDrop } from './site/NavDrop';
import { photo, type PhotoName } from './site/photos';

// ─── Highlight Parser ───────────────────────────────────────────────────────

export const parseHighlight = (text: React.ReactNode): React.ReactNode => {
  if (typeof text !== 'string') return text;
  const parts = text.split(/(\*[^*]+\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return <Fragment key={i}>{part.slice(1, -1)}</Fragment>;
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
};

export interface ReticleRailProps {
  mode?: 'brand' | 'commerce' | 'operational';
}

export const ReticleRail: React.FC<ReticleRailProps> = () => null;

// ─── Button (High-Contrast Black & White Editorial Discipline) ──────────────

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: any) => {
  const sizes: Record<string, string> = {
    sm: 'min-h-[36px] h-9 px-3.5 text-[13px]',
    md: 'min-h-[40px] h-10 px-4.5 text-sm',
    lg: 'min-h-[44px] h-11 px-6 text-[15px]',
  };
  const base =
    'font-sans font-medium tracking-[-0.01em] transition-colors duration-140 rounded-[var(--radius-sm)] vs-squircle inline-flex items-center justify-center gap-2 cursor-pointer select-none touch-manipulation disabled:opacity-45 disabled:pointer-events-none';
  const variants: Record<string, string> = {
    primary: 'vs-btn-primary',
    accent: 'vs-btn-accent',
    secondary: 'vs-btn-secondary',
    outline: 'vs-btn-secondary',
    ghost:
      'bg-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] border border-transparent',
    danger: 'bg-[var(--err)] text-white hover:opacity-90 border border-transparent',
    dynamic: 'vs-btn-secondary',
  };
  return (
    <button
      className={twMerge(
        base,
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
};

// ─── StatusChip (Strictly for genuine operational states) ───────────────────

export const StatusChip = ({
  status = 'ok',
  label,
  className = '',
}: {
  status?: 'ok' | 'warn' | 'err' | 'neutral';
  label: string;
  className?: string;
}) => {
  const dotColors = {
    ok: 'bg-[var(--ok)]',
    warn: 'bg-[var(--warn)]',
    err: 'bg-[var(--err)]',
    neutral: 'bg-[var(--fg-faint)]',
  };
  return (
    <span
      className={twMerge(
        'inline-flex items-center gap-2 px-2.5 py-1 rounded-[var(--radius-xs)] vs-squircle border border-[var(--line-strong)] bg-transparent text-xs text-[var(--fg)] leading-none',
        className,
      )}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[status]}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

// ─── RuledTable (Open Horizontal-Hairline Architectural Ledger) ─────────────

export const RuledTable = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  const childArray = React.Children.toArray(children);
  const hasWrapper =
    childArray.length === 1 &&
    React.isValidElement(childArray[0]) &&
    (childArray[0].type === 'table' || childArray[0].type === 'div');

  return (
    <div className={twMerge('w-full min-w-0 max-w-full bg-transparent overflow-x-auto', className)}>
      {hasWrapper ? (
        children
      ) : (
        <table className="vs-table w-full min-w-[540px] sm:min-w-full text-left border-collapse">
          {children}
        </table>
      )}
    </div>
  );
};

// ─── ThemeToggle ────────────────────────────────────────────────────────────

const ThemeToggle = ({ dark, toggle }: { dark: boolean; toggle: () => void }) => {
  const { t } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? t.common.switchToLight : t.common.switchToDark}
      title={dark ? t.common.switchToLight : t.common.switchToDark}
      className="s-icon shrink-0 touch-manipulation"
    >
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
};

// ─── LanguageSwitcher ───────────────────────────────────────────────────────

const LanguageSwitcher = ({
  open,
  onToggle,
  onClose,
  triggerRef,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}) => {
  const { locale, switchLocale, t } = useLanguage();

  const languages: { code: 'en' | 'de'; label: string; badge: string }[] = [
    { code: 'en', label: t.common.english, badge: 'EN' },
    { code: 'de', label: t.common.german, badge: 'DE' },
  ];

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggle}
        aria-label={t.common.selectLanguage}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`s-icon !w-auto px-3 gap-1.5 text-[15px] font-medium shrink-0 touch-manipulation ${open ? 'text-[var(--fg)] bg-[var(--soft)]' : ''}`}
        title={t.common.language}
      >
        <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{locale.toUpperCase()}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t.common.language}
          className="absolute right-0 top-full pt-2 z-50 w-44"
        >
          <div className="vs-dropdown-panel vs-menu-motion-right p-1.5">
            <div className="flex flex-col gap-0.5">
              {languages.map((lang) => {
                const active = locale === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      switchLocale(lang.code);
                      onClose();
                    }}
                    className={`w-full px-3 py-2 rounded-[var(--radius-xs)] flex items-center justify-between gap-2 text-[15px] font-sans transition-colors duration-140 cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-hover)] text-[var(--fg)] font-medium'
                        : 'text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-xs text-[var(--fg-subtle)] font-medium">
                        {lang.badge}
                      </span>
                      <span>{lang.label}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-[var(--link)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Breadcrumbs (Clean Sans-Serif, No Monospace Noise) ─────────────────────

export type BreadcrumbItem = string | { label: string; href?: string; path?: string };

export const Breadcrumbs = ({ items }: { items: BreadcrumbItem[] }) => {
  const { localePath } = useLanguage();
  return (
    <nav aria-label="Breadcrumb" className="s-crumbs">
      <ol className="flex flex-wrap items-center gap-2 text-[var(--fg-secondary)]">
        {items.map((raw, i) => {
          const item =
            typeof raw === 'string'
              ? { label: raw }
              : { label: raw.label, href: raw.href || raw.path };
          return (
            <li key={i} className="flex items-center gap-2">
              {i > 0 && (
                <span aria-hidden="true" className="opacity-50">
                  /
                </span>
              )}
              {item.href && i < items.length - 1 ? (
                <Link
                  to={localePath(item.href)}
                  className="hover:text-[var(--fg)] transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={i === items.length - 1 ? 'text-[var(--fg)] font-medium' : ''}
                  aria-current={i === items.length - 1 ? 'page' : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

// ─── CustomSelect (Preserves Native Hidden <select> for Browser Autofill) ───

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
  hint?: string;
}

export interface CustomSelectProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  autoComplete?: string;
  className?: string;
  disabled?: boolean;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  id,
  name,
  value,
  onChange,
  options,
  placeholder = 'Select…',
  autoComplete,
  className = '',
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : 0);
      } else if (activeIndex >= 0 && options[activeIndex]) {
        onChange(options[activeIndex].value);
        setOpen(false);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open) {
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    }
  };

  return (
    <div ref={containerRef} className={twMerge('relative w-full', className)}>
      <select
        id={id}
        name={name}
        value={value}
        autoComplete={autoComplete}
        disabled={disabled}
        tabIndex={-1}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <button
        id={id ? `${id}-trigger` : undefined}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`w-full min-h-[44px] rounded-[var(--radius-sm)] vs-squircle bg-[var(--bg-input)] border px-3.5 py-2.5 text-sm text-left flex items-center justify-between gap-2 transition-colors touch-manipulation ${
          open ? 'border-[var(--fg)]' : 'border-[var(--line-control)] hover:border-[var(--line-control-hover)]'
        } ${disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className={selectedOption ? 'text-[var(--fg)] truncate' : 'text-[var(--fg-faint)] truncate'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[var(--fg-faint)] transition-transform duration-140 ${
            open ? 'rotate-180 text-[var(--fg)]' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-64 overflow-y-auto vs-dropdown-panel vs-menu-motion p-1.5 space-y-0.5"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isFocused = idx === activeIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`px-3 py-2 rounded-[var(--radius-xs)] text-xs cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                  isSelected
                    ? 'bg-[var(--bg-hover)] text-[var(--fg)] font-medium'
                    : isFocused
                      ? 'bg-[var(--bg-hover)] text-[var(--fg)]'
                      : 'text-[var(--fg-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate">{opt.label}</div>
                  {opt.description && (
                    <div className="text-xs text-[var(--fg-secondary)] truncate mt-0.5">
                      {opt.description}
                    </div>
                  )}
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-[var(--fg)] shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

// ─── Triangular Pointer-Aim Safe Zone Geometry ──────────────────────────────

interface Point2D {
  x: number;
  y: number;
}

function crossSign(p1: Point2D, p2: Point2D, p3: Point2D): number {
  return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
}

export function isPointInSafeTriangle(pt: Point2D, v1: Point2D, v2: Point2D, v3: Point2D): boolean {
  const d1 = crossSign(pt, v1, v2);
  const d2 = crossSign(pt, v2, v3);
  const d3 = crossSign(pt, v3, v1);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

// ─── Mega Menu Types ────────────────────────────────────────────────────────

interface MegaMenuItem {
  label: string;
  desc: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  beta?: boolean;
  external?: boolean;
}

interface MegaMenuGroup {
  heading: string;
  /** Links side by side when the group is wide enough. */
  wide?: boolean;
  items: MegaMenuItem[];
}

interface MegaMenuSection {
  id: string;
  label: string;
  matchPrefixes: string[];
  /** The products we lead with, each with its photo. */
  tiles?: (MegaMenuItem & { photo: PhotoName })[];
  groups: MegaMenuGroup[];
}

// ─── Navbar links ───────────────────────────────────────────────────────────

/** A router link, or a plain anchor for other sites. */
const MenuLink = ({
  item,
  children,
  ...rest
}: {
  item: MegaMenuItem;
  children: React.ReactNode;
  className?: string;
  role?: string;
  onClick?: () => void;
}) => {
  const { localePath } = useLanguage();
  return item.external ? (
    <a href={item.href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  ) : (
    <Link to={localePath(item.href)} {...rest}>
      {children}
    </Link>
  );
};

// ─── Navbar (header, full-width menu sheet, mobile drawer) ──────────────────

/**
 * A mouse or pen reaches this name from outside it. For "over" events only: React loses the "enter"
 * when the closed menu has just been removed from under the pointer.
 */
const arrives = (e: React.PointerEvent) => e.pointerType !== 'touch' && !e.currentTarget.contains(e.relatedTarget as Node | null);

export const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>('nav-hosting');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const location = useLocation();
  // In front of the account, signing in from here also leads on to the page that was asked for.
  const back = /^(\/de)?\/dashboard(\/|$)/.test(location.pathname) ? wayBack(location) : '';
  const navigationType = useNavigationType();
  const navRef = useRef<HTMLElement>(null);
  const megaPanelRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Record<string, HTMLElement | null>>({});
  const langTriggerRef = useRef<HTMLButtonElement | null>(null);
  const userTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);
  const pointerHistoryRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const aimSwitchTimerRef = useRef<number | null>(null);

  const { isDark, toggleTheme } = useTheme();
  const { t, stripLocale } = useLanguage();
  const currentPath = stripLocale(location.pathname);

  const [user, setUser] = useState<{ name: string; email: string } | null>(() => {
    const claims = getStoredClaims();
    if (!claims) return null;
    const storedName = localStorage.getItem('vs_user_name');
    return {
      name: storedName || claims.email.split('@')[0],
      email: claims.email,
    };
  });

  const MEGA_MENUS: MegaMenuSection[] = useMemo(
    () => [
      {
        id: 'nav-hosting',
        label: t.nav.hosting,
        matchPrefixes: ['/infrastructure', '/deploy', '/apps'],
        tiles: [
          { label: t.nav.mega.ocdTitle, desc: t.nav.mega.ocdDesc, href: '/deploy/', icon: Cpu, photo: 'code' },
          { label: t.nav.dedicatedServers, desc: t.nav.mega.dedicatedDesc, href: '/infrastructure/dedicated/', icon: HardDrive, photo: 'rack' },
        ],
        groups: [
          {
            heading: t.nav.mega.serversGroup,
            items: [
              { label: t.nav.gameServers, desc: t.nav.mega.gameDesc, href: '/infrastructure/gameservers/', icon: Gamepad2 },
              { label: t.nav.cloudVps, desc: t.nav.mega.vpsDesc, href: '/infrastructure/cloud/', icon: Server },
              { label: t.nav.sftpStorage, desc: t.nav.mega.sftpDesc, href: '/infrastructure/storage/', icon: FolderLock },
            ],
          },
          {
            heading: t.nav.mega.servicesGroup,
            items: [
              { label: t.nav.managedInfrastructure, desc: t.nav.mega.managedDesc, href: '/infrastructure/managed/', icon: ShieldCheck },
              { label: t.nav.apps, desc: t.nav.mega.appsDesc, href: '/apps/', icon: Smartphone },
              { label: t.nav.overview, desc: t.nav.mega.overviewDesc, href: '/infrastructure/', icon: Layers },
            ],
          },
        ],
      },
      {
        id: 'nav-resources',
        label: t.nav.resources,
        matchPrefixes: ['/resources', '/report', '/guides'],
        groups: [
          {
            heading: t.nav.mega.resourcesGroup,
            wide: true,
            items: [
              { label: t.nav.knowledgebase, desc: t.nav.mega.knowledgebaseDesc, href: KB_URL, icon: BookOpen, external: true },
              { label: t.nav.blog, desc: t.nav.mega.blogDesc, href: '/resources/blog/', icon: FileText },
              { label: t.nav.forum, desc: t.nav.mega.forumDesc, href: '/resources/forum/', icon: Users },
            ],
          },
          {
            heading: t.nav.mega.helpGroup,
            items: [
              { label: t.nav.status, desc: t.nav.mega.statusDesc, href: 'https://status.vaultscope.de/status/vs', icon: Activity, external: true },
              { label: t.nav.report, desc: t.nav.mega.reportDesc, href: '/report/', icon: ShieldAlert },
            ],
          },
        ],
      },
      {
        id: 'nav-company',
        label: t.nav.company,
        matchPrefixes: ['/company', '/press-kit'],
        groups: [
          {
            heading: t.nav.mega.companyGroup,
            wide: true,
            items: [
              { label: t.nav.about, desc: t.nav.mega.aboutDesc, href: '/company/about/', icon: Building2 },
              { label: t.nav.team, desc: t.nav.mega.teamDesc, href: '/company/team/', icon: Users },
              { label: t.nav.openSource, desc: t.nav.mega.openSourceDesc, href: '/company/open-source/', icon: GitBranch },
              { label: t.nav.roadmap, desc: t.nav.mega.roadmapDesc, href: '/company/roadmap/', icon: Milestone },
              { label: t.nav.partners, desc: t.nav.mega.partnersDesc, href: '/company/partners/', icon: Handshake },
            ],
          },
          {
            heading: t.nav.mega.workGroup,
            items: [
              { label: t.nav.contact, desc: t.nav.mega.contactDesc, href: '/company/contact/', icon: Mail },
              { label: t.nav.pressKit, desc: t.nav.mega.pressKitDesc, href: '/company/press-kit/', icon: Palette },
              { label: t.nav.becomePartner, desc: t.nav.mega.becomePartnerDesc, href: '/company/partners/new/', icon: Plus },
            ],
          },
        ],
      },
    ],
    [t],
  );

  const clearAllTimers = useCallback(() => {
    for (const timer of [openTimerRef, closeTimerRef, aimSwitchTimerRef]) {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
    }
  }, []);

  useEffect(() => clearAllTimers, [clearAllTimers]);

  // The drop covers the name under the pointer, otherwise the open menu's, otherwise the current section's.
  const activeId =
    hoveredId ??
    openMenuId ??
    MEGA_MENUS.find((m) => m.matchPrefixes.some((p) => currentPath.startsWith(p)))?.id ??
    (currentPath.startsWith('/docs') ? 'nav-docs' : null);
  const navIds = [...MEGA_MENUS.map((m) => m.id), 'nav-docs'];

  const handleHeaderMouseMove = useCallback((e: React.MouseEvent) => {
    const now = performance.now();
    const list = pointerHistoryRef.current;
    list.push({ x: e.clientX, y: e.clientY, t: now });
    while (list.length > 5 || (list.length > 1 && now - list[0].t > 260)) {
      list.shift();
    }
  }, []);

  const isAimingAtOpenPanel = useCallback(
    (currX: number, currY: number): boolean => {
      if (!openMenuId || !megaPanelRef.current) return false;
      const history = pointerHistoryRef.current;
      if (history.length < 1) return false;
      const prev = history[0];
      if (currY < prev.y - 2) return false;
      const rect = megaPanelRef.current.getBoundingClientRect();
      const topLeft: Point2D = { x: rect.left - 18, y: rect.top + 4 };
      const topRight: Point2D = { x: rect.right + 18, y: rect.top + 4 };
      return isPointInSafeTriangle({ x: currX, y: currY }, prev, topLeft, topRight);
    },
    [openMenuId],
  );

  const showMenu = useCallback((id: string) => {
    setLangMenuOpen(false);
    setUserMenuOpen(false);
    setOpenMenuId(id);
    setHoveredId(null);
  }, []);

  const handleTriggerPointerOver = useCallback(
    (id: string, e: React.PointerEvent) => {
      if (!arrives(e)) return;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      // The name before this one may still be waiting to open its menu.
      for (const timer of [openTimerRef, aimSwitchTimerRef]) {
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = null;
      }
      if (openMenuId === id) {
        setHoveredId(null);
        return;
      }

      // Moving diagonally towards the open sheet must not switch menus on the way.
      if (openMenuId !== null && isAimingAtOpenPanel(e.clientX, e.clientY)) {
        if (aimSwitchTimerRef.current !== null) window.clearTimeout(aimSwitchTimerRef.current);
        aimSwitchTimerRef.current = window.setTimeout(() => {
          showMenu(id);
          aimSwitchTimerRef.current = null;
        }, 230);
        return;
      }

      setHoveredId(id);
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
      openTimerRef.current = window.setTimeout(
        () => {
          showMenu(id);
          openTimerRef.current = null;
        },
        openMenuId !== null ? 25 : 65,
      );
    },
    [openMenuId, isAimingAtOpenPanel, showMenu],
  );

  // Docs has no menu: an open one goes at once, unless the pointer is only passing on its way down to it.
  const handleDocsPointerOver = useCallback(
    (e: React.PointerEvent) => {
      if (!arrives(e)) return;
      const aiming = isAimingAtOpenPanel(e.clientX, e.clientY);
      clearAllTimers();
      const leave = () => {
        setOpenMenuId(null);
        setHoveredId('nav-docs');
        aimSwitchTimerRef.current = null;
      };
      if (aiming) aimSwitchTimerRef.current = window.setTimeout(leave, 230);
      else leave();
    },
    [clearAllTimers, isAimingAtOpenPanel],
  );

  const scheduleMenuClose = useCallback(() => {
    clearAllTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenuId(null);
      closeTimerRef.current = null;
    }, 160);
  }, [clearAllTimers]);

  const cancelMenuClose = useCallback(() => {
    for (const timer of [closeTimerRef, aimSwitchTimerRef]) {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
    }
  }, []);

  const handleTriggerClick = useCallback(
    (id: string) => {
      clearAllTimers();
      setLangMenuOpen(false);
      setUserMenuOpen(false);
      setOpenMenuId((prev) => (prev === id ? null : id));
    },
    [clearAllTimers],
  );

  const handleTriggerKeyDown = useCallback(
    (e: React.KeyboardEvent, idx: number, id: string) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        clearAllTimers();
        setOpenMenuId(id);
        window.setTimeout(() => {
          megaPanelRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
        }, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const step = e.key === 'ArrowRight' ? 1 : -1;
        const next = MEGA_MENUS[(idx + step + MEGA_MENUS.length) % MEGA_MENUS.length];
        triggerRefs.current[next.id]?.focus();
        if (openMenuId !== null) setOpenMenuId(next.id);
      }
    },
    [MEGA_MENUS, clearAllTimers, openMenuId],
  );

  const handlePanelKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = Array.from(megaPanelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    e.preventDefault();
    if (e.key === 'ArrowUp' && at === 0 && openMenuId) triggerRefs.current[openMenuId]?.focus();
    else items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  };

  useEffect(() => {
    const claims = getStoredClaims();
    if (claims) {
      const storedName = localStorage.getItem('vs_user_name');
      if (storedName) {
        setUser({ name: storedName, email: claims.email });
      } else {
        setUser({ name: claims.email.split('@')[0], email: claims.email });
        api
          .get<{ name?: string; email?: string }>('/storefront/profile')
          .then((profile) => {
            if (profile.name) {
              localStorage.setItem('vs_user_name', profile.name);
              setUser({ name: profile.name, email: profile.email || claims.email });
            }
          })
          .catch(() => {});
      }
    } else {
      setUser(null);
    }
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenuId(null);
    setLangMenuOpen(false);
    setUserMenuOpen(false);
    if (!location.hash && navigationType !== 'POP') {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }, [location.pathname, location.hash, navigationType]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
        setLangMenuOpen(false);
        setUserMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openMenuId) {
        const activeTrigger = triggerRefs.current[openMenuId];
        setOpenMenuId(null);
        activeTrigger?.focus();
      }
      if (langMenuOpen) {
        setLangMenuOpen(false);
        langTriggerRef.current?.focus();
      }
      if (userMenuOpen) {
        setUserMenuOpen(false);
        userTriggerRef.current?.focus();
      }
      if (mobileOpen) {
        setMobileOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [openMenuId, langMenuOpen, userMenuOpen, mobileOpen]);

  const activeMegaSection = MEGA_MENUS.find((m) => m.id === openMenuId) || null;

  const accountLink =
    'flex items-center gap-2.5 px-3 py-2 text-[15px] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] transition-colors';

  return (
    <header
      ref={navRef}
      onMouseMove={handleHeaderMouseMove}
      className="s-nav"
    >
      <div className="vs-container h-full flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 xl:gap-8 h-full min-w-0">
          <LocaleLink
            to="/"
            aria-label="VaultScope Home"
            className="inline-flex items-center h-full shrink-0 -ml-[5px] sm:-ml-[7px] focus-visible:rounded-[var(--radius-sm)]"
          >
            <Logo imgClassName="h-[30px] sm:h-[38px] lg:h-[34px] xl:h-[42px]" />
          </LocaleLink>

          <nav
            aria-label={t.nav.mainNavigation}
            className="relative hidden lg:flex items-center h-full"
            onPointerLeave={() => {
              setHoveredId(null);
              scheduleMenuClose();
            }}
            onPointerEnter={cancelMenuClose}
          >
            {MEGA_MENUS.map((menu, idx) => {
              const isOpen = openMenuId === menu.id;
              return (
                <button
                  key={menu.id}
                  ref={(el) => {
                    triggerRefs.current[menu.id] = el;
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  aria-controls={`mega-panel-${menu.id}`}
                  onPointerOver={(e) => handleTriggerPointerOver(menu.id, e)}
                  onClick={() => handleTriggerClick(menu.id)}
                  onKeyDown={(e) => handleTriggerKeyDown(e, idx, menu.id)}
                  className="s-nav-link"
                >
                  <span>{menu.label}</span>
                </button>
              );
            })}

            <span
              ref={(el) => {
                triggerRefs.current['nav-docs'] = el?.querySelector('a') ?? null;
              }}
              className="contents"
            >
              <LocaleLink
                to="/docs"
                onPointerOver={handleDocsPointerOver}
                className="s-nav-link"
              >
                {t.nav.docsShort}
              </LocaleLink>
            </span>

            <NavDrop labels={[...MEGA_MENUS.map((m) => m.label), t.nav.docsShort]} active={activeId ? navIds.indexOf(activeId) : -1} open={openMenuId} menu={megaPanelRef} />
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <LanguageSwitcher
            open={langMenuOpen}
            triggerRef={langTriggerRef}
            onToggle={() => {
              setOpenMenuId(null);
              setUserMenuOpen(false);
              setLangMenuOpen((prev) => !prev);
            }}
            onClose={() => setLangMenuOpen(false)}
          />

          <ThemeToggle dark={isDark} toggle={toggleTheme} />

          <div className="hidden lg:flex items-center gap-1 ml-1">
            {user ? (
              <div className="relative">
                <button
                  ref={userTriggerRef}
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    setLangMenuOpen(false);
                    setUserMenuOpen((prev) => !prev);
                  }}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                  className="h-[42px] pl-2 pr-4 rounded-full inline-flex items-center gap-2.5 text-[15px] font-medium bg-[var(--soft)] hover:bg-[var(--soft-hover)] text-[var(--fg)] cursor-pointer transition-colors touch-manipulation"
                >
                  <span className="w-6 h-6 rounded-full bg-[var(--brand)] text-[var(--brand-fg)] text-[11px] inline-flex items-center justify-center uppercase" aria-hidden="true">
                    {user.name.charAt(0)}
                  </span>
                  <span className="max-w-[110px] truncate">{user.name}</span>
                  <ChevronDown className="w-3 h-3 text-[var(--fg-subtle)]" aria-hidden="true" />
                </button>

                {userMenuOpen && (
                  <div role="menu" className="absolute right-0 top-full pt-2 z-50 w-56">
                    <div className="vs-dropdown-panel vs-menu-motion-right p-1.5 space-y-1">
                      <div className="px-3 pt-2 pb-1">
                        <p className="text-[15px] font-medium text-[var(--fg)] truncate">{user.name}</p>
                        <p className="text-sm text-[var(--fg-secondary)] truncate">{user.email}</p>
                      </div>
                      {[
                        { to: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
                        { to: '/dashboard/new', label: t.nav.deployService, icon: Plus },
                        { to: '/dashboard/profile', label: 'Profile & Security', icon: Settings },
                        { to: '/dashboard/support', label: 'Support', icon: LifeBuoy },
                      ].map(({ to, label, icon: Icon }) => (
                        <Link key={to} to={to} role="menuitem" onClick={() => setUserMenuOpen(false)} className={accountLink}>
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{label}</span>
                        </Link>
                      ))}
                      <div>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setUserMenuOpen(false);
                            logout();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-[15px] text-[var(--err)] hover:bg-[var(--err-bg)] transition-colors cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <LocaleLink
                  to={`/login${back}`}
                  className="s-nav-link hover:bg-[var(--soft)] transition-colors"
                >
                  {t.nav.signIn}
                </LocaleLink>
                <LocaleLink to={`/register${back}`} className="vs-btn-primary s-btn small">
                  {t.nav.getStarted}
                </LocaleLink>
              </>
            )}
          </div>

          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden w-11 h-11 rounded-full inline-flex items-center justify-center text-[var(--fg)] hover:bg-[var(--bg-hover)] cursor-pointer touch-manipulation"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Desktop menu. NavDrop uncovers it, starting at the drop. */}
      <AnimatePresence>
        {activeMegaSection && (
          <div key="menu" className="s-menu-place">
            <div className="vs-container">
              <motion.div
                initial={{ opacity: 1 }}
                animate={{ opacity: 1, transition: { duration: 0.1 } }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                id={`mega-panel-${activeMegaSection.id}`}
                ref={megaPanelRef}
                role="menu"
                aria-label={activeMegaSection.label}
                onPointerEnter={cancelMenuClose}
                onPointerLeave={scheduleMenuClose}
                onKeyDown={handlePanelKeyDown}
                className="s-menu pointer-events-auto"
              >
                <div key={activeMegaSection.id} className={`s-menu-in max-h-[calc(100dvh-92px)] overflow-y-auto grid gap-4 ${activeMegaSection.tiles ? 'grid-cols-4' : 'grid-cols-3'}`}>
                  {activeMegaSection.tiles && (
                    <div className="col-span-2 grid grid-cols-2 gap-3">
                      {activeMegaSection.tiles.map((item) => (
                        <MenuLink key={item.href} item={item} role="menuitem" onClick={() => setOpenMenuId(null)} className="s-menu-tile">
                          <img src={photo(item.photo).small} alt="" decoding="async" />
                          <span className="p-5">
                            <span className="block text-lg font-semibold leading-tight">{item.label}</span>
                            <span className="block mt-1 text-[15px] leading-snug text-[#dcd2f7]">{item.desc}</span>
                          </span>
                        </MenuLink>
                      ))}
                    </div>
                  )}

                  {activeMegaSection.groups.map((group) => (
                    <div key={group.heading} className={group.wide ? 'col-span-2' : ''}>
                      <div className="text-[15px] text-[var(--fg-secondary)] px-[18px] pt-2 pb-1">{group.heading}</div>
                      <div className={`grid gap-x-2 ${group.wide ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <MenuLink key={item.href} item={item} role="menuitem" onClick={() => setOpenMenuId(null)} className="s-menu-item">
                              <Icon className="w-5 h-5 shrink-0 text-[var(--link)]" />
                              <span className="min-w-0">
                                <span className="flex items-center gap-1.5 text-base font-semibold text-[var(--fg)]">
                                  {item.label}
                                  {item.external && <ArrowUpRight className="w-3.5 h-3.5 text-[var(--fg-subtle)]" aria-hidden="true" />}
                                </span>
                                <span className="block text-[15px] leading-snug text-[var(--fg-secondary)] line-clamp-2">{item.desc}</span>
                              </span>
                            </MenuLink>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile drawer: sections fold open, account actions stay in reach at the bottom. */}
      {mobileOpen && (
        <nav
          aria-label={t.nav.mobileNavigation}
          data-lenis-prevent
          className="lg:hidden fixed inset-x-0 top-[68px] sm:top-[76px] bottom-0 z-50 bg-[var(--bg)] flex flex-col"
        >
          <div className="flex-1 overflow-y-auto overscroll-contain">
            <div className="vs-container py-2 grid gap-2">
              {MEGA_MENUS.map((section) => {
                const expanded = mobileExpanded === section.id;
                const items: MegaMenuItem[] = [...(section.tiles ?? []), ...section.groups.flatMap((g) => g.items)];
                return (
                  <div key={section.id} className="rounded-[28px] bg-[var(--panel)]">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setMobileExpanded(expanded ? null : section.id)}
                      className="w-full min-h-[56px] px-6 flex items-center justify-between text-lg font-semibold text-[var(--fg)] cursor-pointer touch-manipulation"
                    >
                      <span>{section.label}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-5 h-5 text-[var(--fg-subtle)] transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {expanded && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 px-2.5 pb-3">
                        {items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <MenuLink
                              key={item.href}
                              item={item}
                              onClick={() => setMobileOpen(false)}
                              className="flex items-center gap-3 min-h-[46px] px-3.5 rounded-full text-base text-[var(--fg)] hover:bg-[var(--bg-hover)]"
                            >
                              <Icon className="w-4 h-4 shrink-0 text-[var(--link)]" />
                              <span>{item.label}</span>
                              {item.external && <ArrowUpRight className="w-3.5 h-3.5 text-[var(--fg-subtle)]" aria-hidden="true" />}
                            </MenuLink>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
              <LocaleLink
                to="/docs"
                onClick={() => setMobileOpen(false)}
                className="min-h-[56px] px-6 rounded-[28px] bg-[var(--panel)] flex items-center text-lg font-semibold text-[var(--fg)]"
              >
                {t.nav.documentation}
              </LocaleLink>
            </div>
          </div>

          <div className="py-4">
            <div className="vs-container flex gap-2.5">
              {user ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="vs-btn-primary s-btn flex-1">
                    <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                    <span>{t.nav.dashboard}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="vs-btn-secondary s-btn !text-[var(--err)]"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </>
              ) : (
                <>
                  <LocaleLink to={`/login${back}`} onClick={() => setMobileOpen(false)} className="vs-btn-secondary s-btn flex-1">
                    {t.nav.signIn}
                  </LocaleLink>
                  <LocaleLink to={`/register${back}`} onClick={() => setMobileOpen(false)} className="vs-btn-primary s-btn flex-1">
                    {t.nav.getStarted}
                  </LocaleLink>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};

// ─── Footer Social Media Icons ──────────────────────────────────────────────

const SOCIAL_LINKS = [
  {
    name: 'X',
    label: 'VaultScope on X (@vaultscope_dev)',
    href: 'https://x.com/vaultscope_dev',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    label: 'VaultScope on TikTok (@vaultscope.de)',
    href: 'https://www.tiktok.com/@vaultscope.de',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    label: 'VaultScope on Instagram (@vaultscope.official)',
    href: 'https://www.instagram.com/vaultscope.official',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
      </svg>
    ),
  },
  {
    name: 'Discord',
    label: 'VaultScope Discord',
    href: 'https://discord.gg/aP64jMRbeh',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    label: 'VaultScope on GitHub',
    href: 'https://github.com/VaultScope',
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
    ),
  },
];

// ─── Footer ─────────────────────────────────────────────────────────────────

type FooterLink = { label: string; href: string; beta?: boolean };

const footerLinkClass = 'inline-flex items-center gap-1.5';

export const Footer = () => {
  const { t, localePath, locale } = useLanguage();
  const isDe = locale === 'de';

  const anchor = ({ label, href, beta }: FooterLink) =>
    href.startsWith('http') ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className={footerLinkClass}>
        <span>{label}</span>
        <ArrowUpRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
      </a>
    ) : (
      <Link to={localePath(href)} className={footerLinkClass}>
        <span>{label}</span>
        {beta && <span className="text-[11px] text-[var(--fg-muted)]">Beta</span>}
      </Link>
    );

  const groups: { heading: string; links: FooterLink[] }[] = [
    {
      heading: t.nav.hosting,
      links: [
        { label: t.nav.mega.ocdTitle, href: '/deploy/' },
        { label: t.nav.gameServers, href: '/infrastructure/gameservers/' },
        { label: t.nav.dedicatedServers, href: '/infrastructure/dedicated/' },
        { label: t.nav.cloudVps, href: '/infrastructure/cloud/' },
        { label: t.nav.sftpStorage, href: '/infrastructure/storage/' },
        { label: t.nav.managedInfrastructure, href: '/infrastructure/managed/' },
        { label: t.nav.overview, href: '/infrastructure/' },
        { label: t.nav.pricing, href: '/#ocd' },
      ],
    },
    {
      heading: t.footer.support,
      links: [
        { label: t.nav.documentation, href: DOCS_URL },
        { label: t.nav.knowledgebase, href: KB_URL },
        { label: t.nav.technicalGuides, href: '/guides/' },
        { label: t.nav.status, href: 'https://status.vaultscope.de/status/vs' },
        { label: t.nav.apps, href: '/apps/' },
        { label: t.nav.contact, href: '/company/contact/' },
        { label: t.nav.report, href: '/report/' },
      ],
    },
    {
      heading: t.footer.community,
      links: [
        { label: t.nav.forum, href: '/resources/forum/' },
        { label: t.nav.blog, href: '/resources/blog/' },
        { label: t.nav.roadmap, href: '/company/roadmap/' },
        { label: t.nav.openSource, href: '/company/open-source/' },
        { label: 'Forgejo', href: 'https://git.vaultscope.de' },
      ],
    },
    {
      heading: t.nav.company,
      links: [
        { label: t.nav.about, href: '/company/about/' },
        { label: t.nav.team, href: '/company/team/' },
        { label: t.nav.partners, href: '/company/partners/' },
        { label: t.nav.pressKit, href: '/company/press-kit/' },
      ],
    },
    {
      heading: t.nav.legal,
      links: [
        { label: t.nav.imprint, href: '/legal/imprint' },
        { label: t.nav.privacyPolicy, href: '/legal/privacy' },
        { label: t.nav.termsOfService, href: '/legal/terms' },
        { label: t.nav.hostingTerms, href: '/legal/hosting-terms' },
        { label: t.nav.acceptableUse, href: '/legal/aup' },
        { label: t.nav.dataProcessing, href: '/legal/dpa' },
        { label: t.nav.cancellationPolicy, href: '/legal/cancellation' },
      ],
    },
  ];

  return (
    <footer className="s-foot">
      <div className="s-foot-rise" aria-hidden="true"><i /><i /></div>
      <div className="s-foot-slabs" aria-hidden="true" />
      <div className="vs-container">
        <div className="s-foot-groups">
          <div className="s-foot-brand">
            <LocaleLink to="/" aria-label="VaultScope Home" className="inline-flex -ml-[5px]">
              <Logo imgClassName="h-[36px]" />
            </LocaleLink>
            <p>Beyond Today. Built For What&apos;s Next.</p>
            <div className="flex flex-wrap -ml-3" role="group" aria-label={isDe ? 'Soziale Medien' : 'Social Media'}>
              {SOCIAL_LINKS.map((social) => (
                <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.label} title={social.name} className="s-icon">
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {groups.map(({ heading, links }) => (
            <div key={heading} className="min-w-0">
              <h3>{heading}</h3>
              <ul>
                {links.map((link) => (
                  <li key={link.href}>{anchor(link)}</li>
                ))}
                {heading === t.nav.legal && (
                  <li>
                    <button type="button" onClick={openConsentPreferences} className={`${footerLinkClass} cursor-pointer text-left`}>
                      {t.nav.cookieSettings}
                    </button>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>
        <p className="s-foot-end">
          {t.footer.copyright} {isDe ? 'Deutschland / EU (DSGVO).' : 'Germany / EU (GDPR).'}
        </p>
      </div>
    </footer>
  );
};

// ─── FeatureSection ─────────────────────────────────────────────────────────

/** Heading and text at the left, facts (or a picture) at the right. */
export const FeatureSection = ({
  title,
  description,
  features = [],
  reverse,
  ctaText,
  ctaLink,
  visual,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  features?: { title: string; desc: string }[];
  reverse?: boolean;
  index?: number;
  ctaText?: string;
  ctaLink?: string;
  visual?: React.ReactNode;
}) => {
  const list = features.length > 0 && (
    <div className="s-list">
      {features.map((f) => (
        <div key={f.title} className="grid sm:grid-cols-[210px_1fr] gap-x-5 gap-y-0.5">
          <h3 className="s-h3">{f.title}</h3>
          <p className="text-body-m text-[var(--fg-secondary)]">{f.desc}</p>
        </div>
      ))}
    </div>
  );
  return (
    <Section>
      <div className="s-two">
        <div className={reverse ? 'md:order-2' : ''}>
          <h2 className="s-h2">{parseHighlight(title)}</h2>
          {description && <p className="s-lead">{description}</p>}
          {ctaText && ctaLink && (
            <div className="s-btns">
              <Btn soft href={ctaLink}>{ctaText}</Btn>
            </div>
          )}
        </div>
        <div className="grid gap-3">
          {visual}
          {list}
        </div>
      </div>
    </Section>
  );
};

// ─── PageHero ───────────────────────────────────────────────────────────────

export type CtaConfig = string | { label: string; href: string };

/**
 * Top of a page: heading, one paragraph and up to two actions. With `photo` they stand in the
 * cut-out corner of that photo, otherwise on the page itself, with `children` beside them.
 */
export const PageHero = ({
  title,
  description,
  subtitle,
  primaryCta,
  primaryLink,
  secondaryCta,
  secondaryLink,
  breadcrumbs,
  children,
  photo: name,
  photoAlt = '',
  corner = 'bl',
  width,
  height,
  position,
  shift,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  subtitle?: React.ReactNode;
  primaryCta?: CtaConfig;
  primaryLink?: string;
  secondaryCta?: CtaConfig;
  secondaryLink?: string;
  breadcrumbs?: BreadcrumbItem[];
  children?: React.ReactNode;
  photo?: PhotoName;
  photoAlt?: string;
  corner?: 'tl' | 'tr' | 'bl' | 'br';
  width?: number;
  height?: number;
  position?: string;
  shift?: number;
}) => {
  const cta = (config?: CtaConfig, link?: string) =>
    typeof config === 'object' ? config : config && link ? { label: config, href: link } : null;
  const primary = cta(primaryCta, primaryLink);
  const secondary = cta(secondaryCta, secondaryLink);
  const text = description ?? subtitle;

  const copy = (
    <>
      {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      <h1 className="s-h1 s-rise">{parseHighlight(title)}</h1>
      {text && (
        <p className="s-lead s-rise" style={{ '--i': 1 } as React.CSSProperties}>
          {text}
        </p>
      )}
      {(primary || secondary) && (
        <div className="s-btns s-rise" style={{ '--i': 2 } as React.CSSProperties}>
          {primary && <Btn href={primary.href}>{primary.label}</Btn>}
          {secondary && <Btn soft href={secondary.href}>{secondary.label}</Btn>}
        </div>
      )}
    </>
  );

  if (name) {
    return (
      <section className="s-top">
        <div className="vs-container">
          <Photo name={name} alt={photoAlt} corner={corner} width={width ?? 600} height={height} position={position} shift={shift} eager>
            {copy}
          </Photo>
          {children && <div className="mt-6">{children}</div>}
        </div>
      </section>
    );
  }
  return (
    <section className="s-plain">
      <div className={`vs-container ${children ? 's-half' : ''}`}>
        <div className="max-w-3xl">{copy}</div>
        {children && <div>{children}</div>}
      </div>
    </section>
  );
};

// ─── SectionHeader ──────────────────────────────────────────────────────────

export const SectionHeader = ({
  title,
  subtitle,
  description,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  description?: React.ReactNode;
}) => {
  const copy = subtitle ?? description;
  return (
    <div className="s-head">
      <div>
        <h2 className="s-h2">{parseHighlight(title)}</h2>
        {copy && <p className="s-lead">{copy}</p>}
      </div>
    </div>
  );
};

// ─── CatalogErrorState ──────────────────────────────────────────────────────

export const CatalogErrorState = ({
  resourceLabel,
  resourceName,
  productLabel,
  errorDetail,
  error,
  onRetry,
  waitlistHref,
  fallbackHref,
  fallbackLabel,
  locale,
  isDe: isDeProp,
}: {
  resourceLabel?: string;
  resourceName?: string;
  productLabel?: string;
  errorDetail?: string | null;
  error?: string | null;
  onRetry: () => void;
  waitlistHref?: string;
  fallbackHref?: string;
  fallbackLabel?: string;
  locale?: string;
  isDe?: boolean;
}) => {
  const { locale: ctxLocale } = useLanguage();
  const isDe = isDeProp ?? (locale ?? ctxLocale) === 'de';
  const resolvedLabel =
    resourceLabel ??
    resourceName ??
    productLabel ??
    (isDe ? 'Infrastruktur-Ressourcen' : 'infrastructure catalog');
  const resolvedError = errorDetail ?? error;
  const resolvedFallbackHref = waitlistHref ?? fallbackHref ?? '#waitlist';
  const resolvedFallbackLabel = fallbackLabel ?? (isDe ? 'Zur Warteliste' : 'Join Waitlist');
  const target = resolvedFallbackHref.trim();
  const fallback = /^#[A-Za-z0-9_-]+$/.test(target) ? target : (sanitizeSafeUrl(target, true) ?? '#');

  return (
    <div role="alert" className="s-band">
      <div>
        <h3>
          {isDe
            ? `Live-Bestand und Preise für ${resolvedLabel} konnten nicht geladen werden`
            : `Unable to load live ${resolvedLabel} pricing and inventory`}
        </h3>
        <p>
          {isDe
            ? 'Der Katalog antwortet gerade nicht. Versuchen Sie es gleich noch einmal.'
            : 'The catalogue isn’t answering right now. Try again in a moment.'}
          {resolvedError ? ` (${resolvedError})` : ''}
        </p>
      </div>
      <div className="s-btns">
        <Btn small onClick={onRetry}>{isDe ? 'Erneut versuchen' : 'Try again'}</Btn>
        <Btn small soft href={fallback}>{resolvedFallbackLabel}</Btn>
      </div>
    </div>
  );
};

// ─── ComparisonTable ────────────────────────────────────────────────────────

export const ComparisonTable = ({
  headers,
  rows,
}: {
  headers: string[];
  rows: React.ReactNode[][];
}) => (
  <RuledTable>
    <table className="vs-table min-w-[560px] sm:min-w-full">
      <thead>
        <tr>
          {headers.map((h, i) => (
            <th key={i}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rIdx) => (
          <tr key={rIdx}>
            {row.map((cell, cIdx) => (
              <td key={cIdx} className={cIdx === 0 ? 'font-semibold' : 'text-[var(--fg-secondary)]'}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </RuledTable>
);

// ─── CTABlock: a line of text with its actions, at the end of a page ─────────


export const CTABlock = ({
  title,
  subtitle,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}) => (
  <Section>
    <Band title={parseHighlight(title)} text={subtitle}>
      <Btn href={primaryHref}>{primaryLabel}</Btn>
      {secondaryLabel && secondaryHref && <Btn soft href={secondaryHref}>{secondaryLabel}</Btn>}
    </Band>
  </Section>
);

// ─── LegalDocumentLayout: list of documents beside the text ────────────────────────────────────────────────────

const LEGAL_DOC_LINKS = [
  { href: '/legal/imprint', en: 'Imprint (Impressum)', de: 'Impressum' },
  { href: '/legal/privacy', en: 'Privacy Policy', de: 'Datenschutzerklärung' },
  { href: '/legal/terms', en: 'Terms of Service', de: 'Nutzungsbedingungen' },
  { href: '/legal/hosting-terms', en: 'Hosting Terms', de: 'Hosting-AGB' },
  { href: '/legal/aup', en: 'Acceptable Use Policy', de: 'Nutzungsrichtlinie' },
  { href: '/legal/dpa', en: 'Data Processing Agreement', de: 'Auftragsverarbeitung' },
  { href: '/legal/cancellation', en: 'Cancellation Policy', de: 'Widerrufsbelehrung' },
];

export const LegalDocumentLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const { locale, localePath, stripLocale } = useLanguage();
  const isDe = locale === 'de';
  const currentPath = stripLocale(location.pathname).replace(/\/$/, '');

  return (
    <section className="s-sec">
      <div className="vs-container grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-x-14 gap-y-8 items-start">
        <aside className="lg:sticky lg:top-[92px]">
          <nav aria-label={isDe ? 'Rechtliche Dokumente' : 'Legal documents'} className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
            {LEGAL_DOC_LINKS.map((doc) => (
              <Link
                key={doc.href}
                to={localePath(doc.href)}
                aria-current={currentPath === doc.href ? 'page' : undefined}
                className="s-chip !min-h-[46px] !px-5 flex items-center"
              >
                {isDe ? doc.de : doc.en}
              </Link>
            ))}
          </nav>
          <dl className="s-note mt-5 px-5 grid gap-2">
            {[
              [isDe ? 'Anbieter' : 'Provider', 'Anton Schmidt'],
              [isDe ? 'Rechtsraum' : 'Jurisdiction', isDe ? 'Deutschland (BGB / DSGVO)' : 'Germany (BGB / GDPR)'],
              [isDe ? 'Datenschutz' : 'Privacy', 'data@vaultscope.de'],
              [isDe ? 'Recht und DSA' : 'Legal and DSA', 'administration@vaultscope.de'],
            ].map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd className="text-[var(--fg)] break-words">{value.includes('@') ? <a href={`mailto:${value}`} className="hover:underline underline-offset-4">{value}</a> : value}</dd>
              </div>
            ))}
          </dl>
        </aside>
        <div className="s-legal min-w-0">{children}</div>
      </div>
    </section>
  );
};
