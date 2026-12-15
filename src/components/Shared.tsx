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
  MessageSquare,
  User,
  LayoutDashboard,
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
} from 'lucide-react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { getStoredClaims, logout, sanitizeSafeUrl } from '../lib/auth';
import { api } from '../lib/api';
import { openConsentPreferences } from '../lib/analytics';
import { BackdropHeroSection } from './ParallaxBackdrop';
import type { Backdrop } from '../assets/backgrounds';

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
      className="w-9 h-9 rounded-[var(--radius-sm)] vs-squircle inline-flex items-center justify-center text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] transition-colors duration-140 cursor-pointer shrink-0 touch-manipulation"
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
        className={`h-9 px-2.5 rounded-[var(--radius-sm)] vs-squircle inline-flex items-center justify-center transition-colors duration-140 cursor-pointer gap-1.5 text-xs font-medium shrink-0 touch-manipulation ${
          open
            ? 'text-[var(--fg)] bg-[var(--bg-hover)]'
            : 'text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)]'
        }`}
        title={t.common.language}
      >
        <Globe className="w-3.5 h-3.5 shrink-0" />
        <span>{locale.toUpperCase()}</span>
        <ChevronDown
          className={`w-3 h-3 shrink-0 transition-transform duration-140 ${
            open ? 'rotate-180 text-[var(--fg)]' : 'text-[var(--fg-faint)]'
          }`}
        />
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
                    className={`w-full px-3 py-2 rounded-[var(--radius-xs)] flex items-center justify-between gap-2 text-[13px] font-sans transition-colors duration-140 cursor-pointer ${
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

// ─── Logo (Official Transparent VaultScope Lockup — Dark & Light Variants) ──

export const Logo = ({
  className = '',
  imgClassName = '',
}: {
  className?: string;
  imgClassName?: string;
}) => (
  <span className={twMerge('inline-flex items-center select-none shrink-0', className)}>
    <img
      src="/logos/vaultscope-lockup-dark.png"
      alt="VaultScope"
      width={1705}
      height={370}
      className={twMerge('h-[24px] w-auto aspect-[1705/370] hidden dark:block object-contain shrink-0', imgClassName)}
    />
    <img
      src="/logos/vaultscope-lockup-light.png"
      alt="VaultScope"
      width={1705}
      height={370}
      className={twMerge('h-[24px] w-auto aspect-[1705/370] block dark:hidden object-contain shrink-0', imgClassName)}
    />
  </span>
);

// ─── Breadcrumbs (Clean Sans-Serif, No Monospace Noise) ─────────────────────

export type BreadcrumbItem = string | { label: string; href?: string; path?: string };

export const Breadcrumbs = ({ items }: { items: BreadcrumbItem[] }) => {
  const { localePath } = useLanguage();
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--fg-secondary)]">
        {items.map((raw, i) => {
          const item =
            typeof raw === 'string'
              ? { label: raw }
              : { label: raw.label, href: raw.href || raw.path };
          return (
            <li key={i} className="flex items-center gap-2">
              {i > 0 && (
                <span aria-hidden="true" className="text-[var(--line-strong)]">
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
  items: MegaMenuItem[];
}

interface MegaMenuSection {
  id: string;
  label: string;
  matchPrefixes: string[];
  groups: MegaMenuGroup[];
}

// ─── Navbar (True-Black Vercel-Grade Architectural Header & Mega Menus) ─────

export const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>('nav-infrastructure');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const location = useLocation();
  const navigationType = useNavigationType();
  const navRef = useRef<HTMLElement>(null);
  const megaPanelRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const langTriggerRef = useRef<HTMLButtonElement | null>(null);
  const userTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);
  const pointerHistoryRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const aimSwitchTimerRef = useRef<number | null>(null);

  const { isDark, toggleTheme } = useTheme();
  const { t, localePath, stripLocale } = useLanguage();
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
        id: 'nav-infrastructure',
        label: t.nav.infrastructure,
        matchPrefixes: ['/infrastructure', '/deploy'],
        groups: [
          {
            heading: t.nav.mega.computeGroup,
            items: [
              {
                label: t.nav.overview,
                desc: t.nav.mega.overviewDesc,
                href: '/infrastructure/',
                icon: Layers,
              },
              {
                label: t.nav.mega.ocdTitle,
                desc: t.nav.mega.ocdDesc,
                href: '/deploy/',
                icon: Cpu,
                beta: true,
              },
              {
                label: t.nav.dedicatedServers,
                desc: t.nav.mega.dedicatedDesc,
                href: '/infrastructure/dedicated/',
                icon: HardDrive,
                beta: true,
              },
              {
                label: t.nav.gameServers,
                desc: t.nav.mega.gameDesc,
                href: '/infrastructure/gameservers/',
                icon: Gamepad2,
                beta: true,
              },
              {
                label: t.nav.sftpStorage,
                desc: t.nav.mega.sftpDesc,
                href: '/infrastructure/storage/',
                icon: FolderLock,
              },
              {
                label: t.nav.cloudVps,
                desc: t.nav.mega.vpsDesc,
                href: '/infrastructure/cloud/',
                icon: Server,
              },
            ],
          },
          {
            heading: t.nav.mega.operationsGroup,
            items: [
              {
                label: t.nav.managedInfrastructure,
                desc: t.nav.mega.managedDesc,
                href: '/infrastructure/managed/',
                icon: ShieldCheck,
              },
            ],
          },
        ],
      },
      {
        id: 'nav-company',
        label: t.nav.company,
        matchPrefixes: [
          '/company/about',
          '/company/team',
          '/company/open-source',
          '/company/roadmap',
          '/company/partners',
          '/company/press-kit',
          '/press-kit',
          '/company/contact',
          '/resources',
          '/report',
        ],
        groups: [
          {
            heading: t.nav.mega.companyGroup,
            items: [
              {
                label: t.nav.about,
                desc: t.nav.mega.aboutDesc,
                href: '/company/about/',
                icon: Building2,
              },
              {
                label: t.nav.team,
                desc: t.nav.mega.teamDesc,
                href: '/company/team/',
                icon: Users,
              },
              {
                label: t.nav.openSource,
                desc: t.nav.mega.openSourceDesc,
                href: '/company/open-source/',
                icon: GitBranch,
              },
              {
                label: t.nav.roadmap,
                desc: t.nav.mega.roadmapDesc,
                href: '/company/roadmap/',
                icon: Milestone,
              },
              {
                label: t.nav.partners,
                desc: t.nav.mega.partnersDesc,
                href: '/company/partners/',
                icon: Handshake,
              },
              {
                label: t.nav.pressKit,
                desc: t.nav.mega.pressKitDesc,
                href: '/company/press-kit/',
                icon: Palette,
              },
              {
                label: t.nav.contact,
                desc: t.nav.mega.contactDesc,
                href: '/company/contact/',
                icon: Mail,
              },
            ],
          },
          {
            heading: t.nav.mega.resourcesGroup,
            items: [
              {
                label: t.nav.blog,
                desc: t.nav.mega.blogDesc,
                href: '/resources/blog/',
                icon: FileText,
              },
              {
                label: t.nav.forum,
                desc: t.nav.mega.forumDesc,
                href: '/resources/forum/',
                icon: MessageSquare,
              },
              {
                label: t.nav.report,
                desc: t.nav.mega.reportDesc,
                href: '/report/',
                icon: ShieldAlert,
              },
              {
                label: t.nav.status,
                desc: t.nav.mega.statusDesc,
                href: 'https://status.vaultscope.de/status/vs',
                icon: Activity,
                external: true,
              },
            ],
          },
        ],
      },
    ],
    [t],
  );

  const clearAllTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (aimSwitchTimerRef.current !== null) {
      window.clearTimeout(aimSwitchTimerRef.current);
      aimSwitchTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAllTimers, [clearAllTimers]);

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

  const handleTriggerPointerEnter = useCallback(
    (id: string, e: React.PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (openMenuId === id) return;

      if (openMenuId !== null && isAimingAtOpenPanel(e.clientX, e.clientY)) {
        if (aimSwitchTimerRef.current !== null) {
          window.clearTimeout(aimSwitchTimerRef.current);
        }
        aimSwitchTimerRef.current = window.setTimeout(() => {
          setLangMenuOpen(false);
          setUserMenuOpen(false);
          setOpenMenuId(id);
          aimSwitchTimerRef.current = null;
        }, 230);
        return;
      }

      const delay = openMenuId !== null ? 25 : 65;
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
      openTimerRef.current = window.setTimeout(() => {
        setLangMenuOpen(false);
        setUserMenuOpen(false);
        setOpenMenuId(id);
        openTimerRef.current = null;
      }, delay);
    },
    [openMenuId, isAimingAtOpenPanel],
  );

  const scheduleMenuClose = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (aimSwitchTimerRef.current !== null) {
      window.clearTimeout(aimSwitchTimerRef.current);
      aimSwitchTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenuId(null);
      closeTimerRef.current = null;
    }, 160);
  }, []);

  const cancelMenuClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (aimSwitchTimerRef.current !== null) {
      window.clearTimeout(aimSwitchTimerRef.current);
      aimSwitchTimerRef.current = null;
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
          const firstItem = megaPanelRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
          firstItem?.focus();
        }, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const nextSection = MEGA_MENUS[(idx + 1) % MEGA_MENUS.length];
        triggerRefs.current[nextSection.id]?.focus();
        if (openMenuId !== null) setOpenMenuId(nextSection.id);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prevSection = MEGA_MENUS[(idx - 1 + MEGA_MENUS.length) % MEGA_MENUS.length];
        triggerRefs.current[prevSection.id]?.focus();
        if (openMenuId !== null) setOpenMenuId(prevSection.id);
      }
    },
    [MEGA_MENUS, clearAllTimers, openMenuId],
  );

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
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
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
      if (e.key === 'Escape') {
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

  return (
    <header
      ref={navRef}
      onMouseMove={handleHeaderMouseMove}
      className="sticky top-0 left-0 right-0 h-[68px] sm:h-[72px] z-50 bg-[var(--bg)] border-b border-[var(--line)]"
    >
      <div className="vs-container h-full flex items-center justify-between gap-3 sm:gap-5">
        {/* Brand Lockup + Primary Desktop Navigation */}
        <div className="flex items-center gap-6 xl:gap-10 h-full min-w-0">
          <LocaleLink
            to="/"
            aria-label="VaultScope Home"
            className="inline-flex items-center h-full shrink-0 -ml-[5px] sm:-ml-[7px] xl:-ml-[8px] focus-visible:rounded-[var(--radius-sm)]"
          >
            <Logo imgClassName="h-[30px] sm:h-[40px] xl:h-[44px]" />
          </LocaleLink>

          <nav
            aria-label={t.nav.mainNavigation}
            className="hidden lg:flex items-center gap-1"
            onPointerLeave={scheduleMenuClose}
            onPointerEnter={cancelMenuClose}
          >
            {MEGA_MENUS.map((menu, idx) => {
              const isOpen = openMenuId === menu.id;
              const isRouteActive = menu.matchPrefixes.some((p) => currentPath.startsWith(p));
              return (
                <div key={menu.id} className="relative">
                  <button
                    ref={(el) => {
                      triggerRefs.current[menu.id] = el;
                    }}
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    aria-controls={`mega-panel-${menu.id}`}
                    onPointerEnter={(e) => handleTriggerPointerEnter(menu.id, e)}
                    onClick={() => handleTriggerClick(menu.id)}
                    onKeyDown={(e) => handleTriggerKeyDown(e, idx, menu.id)}
                    className={`h-9 px-3 rounded-[var(--radius-sm)] vs-squircle inline-flex items-center gap-1.5 text-sm transition-colors duration-140 cursor-pointer touch-manipulation ${
                      isOpen
                        ? 'text-[var(--fg)] bg-[var(--bg-hover)] font-medium'
                        : isRouteActive
                          ? 'text-[var(--link)] font-medium hover:bg-[var(--bg-hover)]'
                          : 'text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <span>{menu.label}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 transition-transform duration-140 ${
                        isOpen
                          ? 'rotate-180 text-[var(--fg)]'
                          : isRouteActive
                            ? 'text-[var(--link)]'
                            : 'text-[var(--fg-subtle)]'
                      }`}
                    />
                  </button>
                </div>
              );
            })}

            <LocaleLink
              to="/docs"
              onPointerEnter={() => {
                if (!isAimingAtOpenPanel(0, 0)) scheduleMenuClose();
              }}
              className={`h-9 px-3 rounded-[var(--radius-sm)] vs-squircle inline-flex items-center text-sm transition-colors duration-140 ${
                currentPath.startsWith('/docs')
                  ? 'text-[var(--link)] font-medium hover:bg-[var(--bg-hover)]'
                  : 'text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {t.nav.documentation}
            </LocaleLink>
          </nav>
        </div>

        {/* Right Controls: Single-Instance Language, Theme, Desktop Auth & Mobile Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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

          <div className="hidden lg:block h-4 w-px bg-[var(--line)] mx-1" aria-hidden="true" />

          <div className="hidden lg:flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2 relative">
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
                  className="h-9 px-3 rounded-[var(--radius-sm)] vs-squircle inline-flex items-center gap-2 text-[13px] font-medium bg-transparent border border-[var(--line-control)] hover:border-[var(--line-control-hover)] hover:bg-[var(--bg-hover)] text-[var(--fg)] cursor-pointer transition-colors touch-manipulation"
                >
                  <User className="w-3.5 h-3.5 text-[var(--fg-secondary)]" aria-hidden="true" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown className="w-3 h-3 text-[var(--fg-subtle)]" aria-hidden="true" />
                </button>

                {userMenuOpen && (
                  <div role="menu" className="absolute right-0 top-full pt-2 z-50 w-56">
                    <div className="vs-dropdown-panel vs-menu-motion-right p-1.5 space-y-1">
                      <div className="px-3 py-2 border-b border-[var(--line)]">
                        <p className="text-[13px] font-medium text-[var(--fg)] truncate">{user.name}</p>
                        <p className="text-xs text-[var(--fg-secondary)] truncate">{user.email}</p>
                      </div>
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-xs)] text-[13px] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.nav.dashboard}</span>
                      </Link>
                      <Link
                        to="/dashboard/new"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-xs)] text-[13px] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.nav.deployService}</span>
                      </Link>
                      <Link
                        to="/dashboard/profile"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-xs)] text-[13px] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Profile &amp; Security</span>
                      </Link>
                      <Link
                        to="/dashboard/support"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-xs)] text-[13px] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <LifeBuoy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Support</span>
                      </Link>
                      <div className="border-t border-[var(--line)] pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setUserMenuOpen(false);
                            logout();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-xs)] text-[13px] text-[var(--err)] hover:bg-[var(--err-bg)] transition-colors cursor-pointer"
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
              <div className="flex items-center gap-2">
                <LocaleLink
                  to="/login"
                  className="vs-btn-secondary min-h-[36px] h-9 px-3.5 text-[13px]"
                >
                  {t.nav.signIn}
                </LocaleLink>
                <LocaleLink
                  to="/register"
                  className="vs-btn-primary min-h-[36px] h-9 px-4 text-[13px]"
                >
                  {t.nav.getStarted}
                </LocaleLink>
              </div>
            )}
          </div>

          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden w-11 h-11 rounded-[var(--radius-sm)] vs-squircle inline-flex items-center justify-center text-[var(--fg)] hover:bg-[var(--bg-hover)] border border-[var(--line-control)] cursor-pointer touch-manipulation"
          >
            {mobileOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Desktop Mega Menu — Aligned strictly to container edges, separated from page, zero double divider */}
      {activeMegaSection && (
        <div
          id={`mega-panel-${activeMegaSection.id}`}
          ref={megaPanelRef}
          role="menu"
          aria-label={activeMegaSection.label}
          onPointerEnter={cancelMenuClose}
          onPointerLeave={scheduleMenuClose}
          className="hidden lg:block absolute inset-x-0 top-full pt-2 z-50"
        >
          <div className="vs-container">
            <div className="rounded-[var(--radius-md)] vs-squircle vs-menu-motion bg-[var(--bg-menu)] border border-[var(--line-control)] shadow-[var(--shadow-lg)] p-6 xl:p-7">
              <div className="grid grid-cols-12 divide-x divide-[var(--line)]">
                {activeMegaSection.groups.map((group, gIdx) => (
                  <div
                    key={group.heading}
                    className={`col-span-6 ${gIdx > 0 ? 'pl-8' : 'pr-8'}`}
                  >
                    <div className="text-[13px] font-medium text-[var(--fg-secondary)] mb-3 px-3">
                      {group.heading}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const content = (
                          <>
                            <Icon className="w-4 h-4 text-[var(--fg-secondary)] group-hover:text-[var(--fg)] transition-colors shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-[var(--fg)] leading-snug">
                                  {item.label}
                                </span>
                                {item.external && (
                                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--fg-subtle)] shrink-0" aria-hidden="true" />
                                )}
                              </div>
                              <p className="text-[13px] text-[var(--fg-secondary)] leading-relaxed mt-0.5 line-clamp-2">
                                {item.desc}
                              </p>
                            </div>
                          </>
                        );

                        if (item.external) {
                          return (
                            <a
                              key={item.href}
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              role="menuitem"
                              onClick={() => setOpenMenuId(null)}
                              className="group flex items-start gap-3 p-3 rounded-[var(--radius-sm)] vs-squircle hover:bg-[var(--bg-hover)] transition-colors"
                            >
                              {content}
                            </a>
                          );
                        }

                        return (
                          <Link
                            key={item.href}
                            to={localePath(item.href)}
                            role="menuitem"
                            onClick={() => setOpenMenuId(null)}
                            className="group flex items-start gap-3 p-3 rounded-[var(--radius-sm)] vs-squircle hover:bg-[var(--bg-hover)] transition-colors"
                          >
                            {content}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Structured Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label={t.nav.mobileNavigation}
          className="lg:hidden fixed inset-x-0 top-[68px] sm:top-[72px] bottom-0 z-50 bg-[var(--bg)] overflow-y-auto overscroll-contain"
        >
          <div className="vs-container py-6 space-y-6">
            <div className="divide-y divide-[var(--line)] border-b border-[var(--line)]">
              {MEGA_MENUS.map((section) => {
                const expanded = mobileExpanded === section.id;
                return (
                  <div key={section.id} className="py-2">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setMobileExpanded(expanded ? null : section.id)}
                      className="w-full py-3 flex items-center justify-between text-base font-medium text-[var(--fg)] cursor-pointer touch-manipulation"
                    >
                      <span>{section.label}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 text-[var(--fg-secondary)] transition-transform ${
                          expanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {expanded && (
                      <div className="pb-4 pt-1 space-y-4">
                        {section.groups.map((group) => (
                          <div key={group.heading} className="space-y-1">
                            <div className="text-[13px] font-medium text-[var(--fg-secondary)] px-2 pb-1">
                              {group.heading}
                            </div>
                            {group.items.map((item) => {
                              const Icon = item.icon;
                              if (item.external) {
                                return (
                                  <a
                                    key={item.href}
                                    href={item.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => setMobileOpen(false)}
                                    className="flex items-start gap-3 p-2.5 rounded-[var(--radius-sm)] hover:bg-[var(--bg-hover)]"
                                  >
                                    <Icon className="w-4 h-4 text-[var(--fg-secondary)] mt-0.5 shrink-0" />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--fg)]">
                                        <span>{item.label}</span>
                                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--fg-subtle)]" aria-hidden="true" />
                                      </div>
                                      <p className="text-[13px] text-[var(--fg-secondary)] mt-0.5">
                                        {item.desc}
                                      </p>
                                    </div>
                                  </a>
                                );
                              }
                              return (
                                <Link
                                  key={item.href}
                                  to={localePath(item.href)}
                                  onClick={() => setMobileOpen(false)}
                                  className="flex items-start gap-3 p-2.5 rounded-[var(--radius-sm)] hover:bg-[var(--bg-hover)]"
                                >
                                  <Icon className="w-4 h-4 text-[var(--fg-secondary)] mt-0.5 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--fg)]">
                                      <span>{item.label}</span>
                                    </div>
                                    <p className="text-[13px] text-[var(--fg-secondary)] mt-0.5">
                                      {item.desc}
                                    </p>
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="py-2">
                <LocaleLink
                  to="/docs"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 text-base font-medium text-[var(--fg)] block"
                >
                  {t.nav.documentation}
                </LocaleLink>
              </div>
            </div>

            {/* Mobile Auth Actions */}
            <div className="pt-2 space-y-2.5">
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="vs-btn-primary w-full text-sm"
                  >
                    <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                    <span>{t.nav.dashboard}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="vs-btn-secondary w-full text-sm text-[var(--err)]"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </>
              ) : (
                <>
                  <LocaleLink
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="vs-btn-primary w-full text-sm"
                  >
                    {t.nav.getStarted}
                  </LocaleLink>
                  <LocaleLink
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="vs-btn-secondary w-full text-sm"
                  >
                    {t.nav.signIn}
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

// ─── Footer (Wide 1440px True-Black Architectural Grid) ─────────────────────

export const Footer = () => {
  const { t, localePath, locale } = useLanguage();
  const isDe = locale === 'de';

  const columns: Array<{
    heading: string;
    links: Array<{ label: string; href: string; beta?: boolean; external?: boolean }>;
  }> = [
    {
      heading: t.nav.infrastructure,
      links: [
        { label: t.nav.overview, href: '/infrastructure/' },
        { label: t.nav.mega.ocdTitle, href: '/deploy/', beta: true },
        { label: t.nav.dedicatedServers, href: '/infrastructure/dedicated/', beta: true },
        { label: t.nav.gameServers, href: '/infrastructure/gameservers/', beta: true },
        { label: t.nav.sftpStorage, href: '/infrastructure/storage/' },
        { label: t.nav.cloudVps, href: '/infrastructure/cloud/' },
        { label: t.nav.managedInfrastructure, href: '/infrastructure/managed/' },
        { label: t.nav.pricing, href: '/#catalog' },
      ],
    },
    {
      heading: t.nav.resources,
      links: [
        { label: t.nav.documentation, href: '/docs' },
        { label: t.nav.technicalGuides, href: '/guides/' },
        { label: t.nav.blog, href: '/resources/blog/' },
        { label: t.nav.forum, href: '/resources/forum/' },
        { label: t.nav.report, href: '/report/' },
        { label: t.nav.status, href: 'https://status.vaultscope.de/status/vs', external: true },
      ],
    },
    {
      heading: t.nav.company,
      links: [
        { label: t.nav.about, href: '/company/about/' },
        { label: t.nav.team, href: '/company/team/' },
        { label: t.nav.openSource, href: '/company/open-source/' },
        { label: t.nav.roadmap, href: '/company/roadmap/' },
        { label: t.nav.partners, href: '/company/partners/' },
        { label: t.nav.pressKit, href: '/company/press-kit/' },
        { label: t.nav.contact, href: '/company/contact/' },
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
    <footer className="border-t border-[var(--line)] bg-[var(--bg)] text-[var(--fg-secondary)]">
      <div className="vs-container py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Brand Identity */}
          <div className="lg:col-span-3 space-y-4">
            <LocaleLink to="/" aria-label="VaultScope Home" className="inline-flex -ml-[5px]">
              <Logo imgClassName="h-[28px] sm:h-[32px]" />
            </LocaleLink>
            <p className="text-sm text-[var(--fg)] font-medium tracking-tight">
              Beyond Today. Built For What&apos;s Next.
            </p>
            <p className="text-sm text-[var(--fg-secondary)] leading-relaxed max-w-xs">
              {t.footer.tagline}
            </p>
            <div className="pt-2 flex items-center gap-2" aria-label={isDe ? 'Soziale Medien' : 'Social Media'}>
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  title={social.name}
                  className="w-10 h-10 rounded-[var(--radius-sm)] vs-squircle border border-[var(--line-control)] bg-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:border-[var(--line-control-hover)] hover:bg-[var(--bg-hover)] inline-flex items-center justify-center transition-colors"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* 4-Column Directory */}
          <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
            {columns.map((col) => (
              <div key={col.heading} className="space-y-3.5 min-w-0">
                <h3 className="text-[13px] font-medium text-[var(--fg)]">{col.heading}</h3>
                <ul className="space-y-2.5 text-[13px]">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      {link.external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <Link
                          to={localePath(link.href)}
                          className="inline-flex items-center gap-2 text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
                        >
                          <span>{link.label}</span>
                        </Link>
                      )}
                    </li>
                  ))}
                  {col.heading === t.nav.legal && (
                    <li>
                      <button
                        type="button"
                        onClick={openConsentPreferences}
                        className="text-left text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                      >
                        {t.nav.cookieSettings}
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Legal & Status Bar */}
        <div className="mt-16 pt-8 border-t border-[var(--line)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-[var(--fg-secondary)]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span>{t.footer.copyright}</span>
            <span>{isDe ? 'Deutschland / EU (DSGVO)' : 'Germany / EU (GDPR)'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="https://git.vaultscope.de"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--fg)] transition-colors inline-flex items-center gap-1"
            >
              <span>Forgejo</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <a
              href="https://status.vaultscope.de/status/vs"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--fg)] transition-colors inline-flex items-center gap-1"
            >
              <span>{t.nav.status}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

// ─── FeatureSection (Wide 1380px Asymmetric Editorial Grid) ─────────────────

export const FeatureSection = ({
  title,
  description,
  features,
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
  const { localePath } = useLanguage();

  const textContent = (
    <div className="flex flex-col space-y-8">
      <div>
        <h2 className="text-display-m text-[var(--fg)] mb-4">{parseHighlight(title)}</h2>
        {description && (
          <p className="text-body-l text-[var(--fg-secondary)] max-w-[60ch]">{description}</p>
        )}
      </div>

      {features && features.length > 0 && (
        <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
          {features.map((f, i) => (
            <div
              key={i}
              className="py-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-4"
            >
              <h3 className="text-base font-semibold text-[var(--fg)] shrink-0 sm:w-56">
                {f.title}
              </h3>
              <p className="text-[15px] text-[var(--fg-secondary)] leading-relaxed flex-1">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      )}

      {ctaText && ctaLink && (
        <div>
          <Link to={localePath(ctaLink)}>
            <Button variant="outline">{ctaText}</Button>
          </Link>
        </div>
      )}
    </div>
  );

  if (visual) {
    return (
      <section className="py-20 lg:py-28 border-t border-[var(--line)]">
        <div className="vs-container">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className={`lg:col-span-6 ${reverse ? 'lg:order-2' : 'lg:order-1'}`}>
              {textContent}
            </div>
            <div className={`lg:col-span-6 ${reverse ? 'lg:order-1' : 'lg:order-2'}`}>
              {visual}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (features && features.length > 0) {
    return (
      <section className="py-20 lg:py-28 border-t border-[var(--line)]">
        <div className="vs-container">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5">
              <h2 className="text-display-m text-[var(--fg)] mb-4">{parseHighlight(title)}</h2>
              {description && (
                <p className="text-body-m text-[var(--fg-secondary)] mb-8">{description}</p>
              )}
              {ctaText && ctaLink && (
                <Link to={localePath(ctaLink)}>
                  <Button variant="outline">{ctaText}</Button>
                </Link>
              )}
            </div>
            <div className="lg:col-span-7 divide-y divide-[var(--line)] border-t border-[var(--line)] lg:border-t-0">
              {features.map((f, i) => (
                <div key={i} className="py-5 first:lg:pt-0 grid sm:grid-cols-12 gap-4 items-baseline">
                  <h3 className="sm:col-span-4 text-base font-semibold text-[var(--fg)]">
                    {f.title}
                  </h3>
                  <p className="sm:col-span-8 text-[15px] text-[var(--fg-secondary)] leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 lg:py-28 border-t border-[var(--line)]">
      <div className="vs-container">
        <div className="max-w-5xl">{textContent}</div>
      </div>
    </section>
  );
};

// ─── PageHero (Monumental Wide 1380px Editorial Hero) ───────────────────────

export type CtaConfig = string | { label: string; href: string };

export const PageHero = ({
  eyebrow,
  badge,
  title,
  description,
  subtitle,
  primaryCta,
  primaryLink,
  secondaryCta,
  secondaryLink,
  breadcrumbs,
  children,
  align = 'left',
  surface = 'brand',
  backdrop,
}: {
  eyebrow?: string;
  badge?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  subtitle?: React.ReactNode;
  primaryCta?: CtaConfig;
  primaryLink?: string;
  secondaryCta?: CtaConfig;
  secondaryLink?: string;
  breadcrumbs?: BreadcrumbItem[];
  children?: React.ReactNode;
  align?: 'center' | 'left';
  surface?: 'brand' | 'page';
  /** Photo behind the hero that scrolls slower than the page (see `BACKDROPS`). Brand surface only. */
  backdrop?: Backdrop;
}) => {
  const { localePath } = useLanguage();
  const isExternal = (url?: string) => url?.startsWith('http');
  const isAnchor = (url?: string) => url?.startsWith('#');

  const resolvedTag = eyebrow ?? badge;
  const resolvedDescription = description ?? subtitle;
  const resolvedPrimaryLabel = typeof primaryCta === 'object' ? primaryCta.label : primaryCta;
  const resolvedPrimaryHref = typeof primaryCta === 'object' ? primaryCta.href : primaryLink;
  const resolvedSecondaryLabel =
    typeof secondaryCta === 'object' ? secondaryCta.label : secondaryCta;
  const resolvedSecondaryHref =
    typeof secondaryCta === 'object' ? secondaryCta.href : secondaryLink;

  const centered = align === 'center' && !children;
  const isBrand = surface === 'brand';

  const renderCta = (label: string, url: string, variant: 'primary' | 'outline') => {
    const content =
      variant === 'primary' ? (
        <Button variant="primary" size="lg">
          {label}
        </Button>
      ) : (
        <span
          className={
            isBrand
              ? 'inline-flex items-center py-2 text-[15px] font-medium text-[#FAFAFA] underline decoration-white/45 underline-offset-4 hover:decoration-white transition-colors'
              : 'vs-link inline-flex items-center py-2 text-[15px] font-medium'
          }
        >
          {label}
        </span>
      );

    if (isExternal(url)) {
      const safeExternal = sanitizeSafeUrl(url, false);
      return (
        <a href={safeExternal ?? '#'} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      );
    }
    if (isAnchor(url)) {
      const safeHash = /^#[A-Za-z0-9._-]+$/.test(url) ? url : '#';
      return <a href={safeHash}>{content}</a>;
    }
    return <Link to={localePath(url)}>{content}</Link>;
  };

  const mainCopy = (
    <div
      className={`flex flex-col ${
        centered ? 'items-center text-center mx-auto max-w-4xl' : 'items-start text-left'
      }`}
    >
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <Breadcrumbs items={breadcrumbs} />
      ) : resolvedTag ? (
        <span className="vs-eyebrow mb-4">{resolvedTag}</span>
      ) : null}

      <h1 className="text-display-l text-[var(--fg)] mb-5 max-w-4xl">{parseHighlight(title)}</h1>

      {resolvedDescription && (
        <p
          className={`text-body-l text-[var(--fg-secondary)] max-w-[60ch] ${
            resolvedPrimaryLabel || resolvedSecondaryLabel ? 'mb-8' : ''
          }`}
        >
          {resolvedDescription}
        </p>
      )}

      {(resolvedPrimaryLabel || resolvedSecondaryLabel) && (
        <div
          className={`flex flex-wrap items-center gap-4 w-full ${
            centered ? 'justify-center' : 'justify-start'
          }`}
        >
          {resolvedPrimaryLabel &&
            resolvedPrimaryHref &&
            renderCta(resolvedPrimaryLabel, resolvedPrimaryHref, 'primary')}
          {resolvedSecondaryLabel &&
            resolvedSecondaryHref &&
            renderCta(resolvedSecondaryLabel, resolvedSecondaryHref, 'outline')}
        </div>
      )}
    </div>
  );

  const body = children ? (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
      <div className="lg:col-span-7">{mainCopy}</div>
      <div className="lg:col-span-5">{children}</div>
    </div>
  ) : (
    mainCopy
  );

  if (isBrand && backdrop) {
    return <BackdropHeroSection backdrop={backdrop}>{body}</BackdropHeroSection>;
  }

  return (
    <section
      className={
        isBrand
          ? 'vs-band-brand py-16 md:py-24'
          : 'pt-14 pb-14 md:pt-20 md:pb-16 border-b border-[var(--line)] bg-[var(--bg)]'
      }
    >
      <div className="vs-container">
        {body}
      </div>
    </section>
  );
};

// ─── SectionHeader (Bold Editorial Scale, Restraint on Eyebrows) ────────────

export const SectionHeader = ({
  eyebrow,
  title,
  subtitle,
  description,
  align = 'left',
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  description?: React.ReactNode;
  align?: 'left' | 'center';
}) => {
  const copy = subtitle ?? description;
  return (
    <div
      className={`mb-10 lg:mb-14 max-w-4xl ${
        align === 'center' ? 'mx-auto text-center' : 'text-left'
      }`}
    >
      {eyebrow && <span className="block vs-eyebrow mb-3">{eyebrow}</span>}
      <h2 className="text-display-m text-[var(--fg)]">{parseHighlight(title)}</h2>
      {copy && <p className="text-body-l text-[var(--fg-secondary)] mt-4 max-w-[62ch]">{copy}</p>}
    </div>
  );
};

// ─── CatalogErrorState (Open Hairline Band — No Rounded SaaS Card) ──────────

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
  const { locale: ctxLocale, localePath } = useLanguage();
  const isDe = isDeProp ?? (locale ?? ctxLocale) === 'de';
  const resolvedLabel =
    resourceLabel ??
    resourceName ??
    productLabel ??
    (isDe ? 'Infrastruktur-Ressourcen' : 'infrastructure catalog');
  const resolvedError = errorDetail ?? error;
  const resolvedFallbackHref = waitlistHref ?? fallbackHref ?? '#waitlist';
  const resolvedFallbackLabel = fallbackLabel ?? (isDe ? 'Zur Warteliste' : 'Join Waitlist');

  return (
    <div role="alert" className="border-y border-[var(--line)] py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--warn)] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--warn)]" />
              {isDe ? 'Vorübergehender API-Fehler' : 'Temporary Catalog Interruption'}
            </span>
            <span className="font-mono text-[var(--fg-faint)]">/api/storefront/catalog</span>
          </div>

          <h3 className="text-base font-semibold text-[var(--fg)]">
            {isDe
              ? `Live-Bestand und Preise für ${resolvedLabel} konnten nicht geladen werden`
              : `Unable to load live ${resolvedLabel} pricing and inventory`}
          </h3>

          <p className="text-sm text-[var(--fg-secondary)] leading-relaxed max-w-2xl">
            {isDe
              ? 'Die Verbindung zum VAMOS-Katalogdienst ist vorübergehend unterbrochen. Alle technischen Spezifikationen, Dokumentationen und die Wartelisten-Registrierung auf dieser Seite bleiben vollständig nutzbar.'
              : 'The connection to the live VAMOS catalog endpoint is temporarily unavailable. All technical specifications, architecture details, and waitlist registration on this page remain fully usable.'}
            {resolvedError ? ` (${resolvedError})` : ''}
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-wrap lg:justify-end items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="vs-btn-secondary h-9.5 px-4 text-xs"
          >
            {isDe ? 'Erneut versuchen' : 'Retry Catalog'}
          </button>
          <a
            href={
              /^#[A-Za-z0-9_-]+$/.test(resolvedFallbackHref.trim())
                ? resolvedFallbackHref.trim()
                : sanitizeSafeUrl(resolvedFallbackHref, true) ?? '#'
            }
            className="vs-btn-primary h-9.5 px-4 text-xs"
          >
            {resolvedFallbackLabel}
          </a>
          <Link
            to={localePath('/company/contact/')}
            className="text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] px-2 py-1.5 transition-colors"
          >
            {isDe ? 'Kontakt' : 'Contact Engineering'}
          </Link>
        </div>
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
    <table className="w-full min-w-[560px] sm:min-w-full text-left border-collapse border-t border-[var(--line)]">
      <thead>
        <tr className="border-b border-[var(--line)]">
          {headers.map((h, i) => (
            <th
              key={i}
              className="py-4 px-5 first:pl-0 last:pr-0 text-xs text-[var(--fg-faint)] font-medium"
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-[var(--line)] text-sm">
        {rows.map((row, rIdx) => (
          <tr key={rIdx} className="hover:bg-[var(--bg-hover)] transition-colors">
            {row.map((cell, cIdx) => (
              <td
                key={cIdx}
                className={`py-4 px-5 first:pl-0 last:pr-0 ${
                  cIdx === 0 ? 'font-medium text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
                }`}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </RuledTable>
);

// ─── CTABlock (Full-Width Architectural Action Split) ───────────────────────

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
}) => {
  const { localePath } = useLanguage();
  return (
    <section className="py-20 lg:py-24 border-t border-[var(--line)] bg-[var(--bg)]">
      <div className="vs-container flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
        <div className="max-w-3xl">
          <h2 className="text-display-m text-[var(--fg)] mb-3">{parseHighlight(title)}</h2>
          {subtitle && <p className="text-body-l text-[var(--fg-secondary)]">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3.5 shrink-0">
          <Link to={localePath(primaryHref)}>
            <Button variant="primary" size="lg">{primaryLabel}</Button>
          </Link>
          {secondaryLabel && secondaryHref && (
            <Link to={localePath(secondaryHref)}>
              <Button variant="outline" size="lg">{secondaryLabel}</Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};

// ─── LegalDocumentLayout ────────────────────────────────────────────────────

const LEGAL_DOC_LINKS = [
  { href: '/legal/imprint', en: 'Imprint (Impressum)', de: 'Impressum', code: 'DDG §5' },
  { href: '/legal/privacy', en: 'Privacy Policy', de: 'Datenschutzerklärung', code: 'GDPR / DSGVO' },
  { href: '/legal/terms', en: 'Terms of Service', de: 'Nutzungsbedingungen', code: 'AGB' },
  { href: '/legal/hosting-terms', en: 'Hosting Terms', de: 'Hosting-AGB', code: 'AGB-Host' },
  { href: '/legal/aup', en: 'Acceptable Use Policy', de: 'Nutzungsrichtlinie', code: 'AUP' },
  { href: '/legal/dpa', en: 'Data Processing Agreement', de: 'Auftragsverarbeitung', code: 'Art. 28' },
  { href: '/legal/cancellation', en: 'Cancellation Policy', de: 'Widerrufsbelehrung', code: 'Widerruf' },
];

export const LegalDocumentLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const { locale, localePath, stripLocale } = useLanguage();
  const isDe = locale === 'de';
  const currentPath = stripLocale(location.pathname).replace(/\/$/, '');

  return (
    <section className="py-16 lg:py-24 bg-[var(--bg)]">
      <div className="vs-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <aside className="lg:col-span-3 lg:sticky lg:top-24 lg:pr-8 lg:border-r border-[var(--line)] space-y-8">
            <div className="space-y-4">
              <div className="border-b border-[var(--line)] pb-3 flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--fg)]">
                  {isDe ? 'Rechtliches' : 'Legal Directory'}
                </span>
                <span className="text-xs text-[var(--fg-faint)]">EU / DE</span>
              </div>
              <nav
                aria-label={isDe ? 'Rechtliche Dokumente' : 'Legal documents'}
                className="space-y-1"
              >
                {LEGAL_DOC_LINKS.map((doc) => {
                  const isActive = currentPath === doc.href;
                  return (
                    <Link
                      key={doc.href}
                      to={localePath(doc.href)}
                      className={`flex items-center justify-between px-3 py-2 rounded-[var(--radius-xs)] text-[13px] transition-colors ${
                        isActive
                          ? 'bg-[var(--bg-hover)] text-[var(--link)] font-medium'
                          : 'text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <span>{isDe ? doc.de : doc.en}</span>
                      <span className="text-xs text-[var(--fg-subtle)]">
                        {doc.code}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-6 border-t border-[var(--line)] space-y-3 text-xs">
              <span className="text-xs font-medium text-[var(--fg)] block">
                {isDe ? 'Register & Kontakt' : 'Regulatory Ledger'}
              </span>
              <dl className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <dt className="text-[var(--fg-faint)]">
                    {isDe ? 'Rechtsraum' : 'Jurisdiction'}
                  </dt>
                  <dd className="text-[var(--fg)]">
                    {isDe ? 'Deutschland (BGB / DSGVO)' : 'Germany (BGB / GDPR)'}
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <dt className="text-[var(--fg-faint)]">{isDe ? 'Anbieter' : 'Entity'}</dt>
                  <dd className="text-[var(--fg)]">Anton Schmidt</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <dt className="text-[var(--fg-faint)]">
                    {isDe ? 'Datenschutz-E-Mail' : 'Privacy Contact'}
                  </dt>
                  <dd className="font-mono text-xs text-[var(--fg)] break-all sm:break-normal">
                    data@vaultscope.de
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <dt className="text-[var(--fg-faint)]">
                    {isDe ? 'Rechts- & DSA-Kontakt' : 'Legal & DSA Contact'}
                  </dt>
                  <dd className="font-mono text-xs text-[var(--fg)] break-all sm:break-normal">
                    administration@vaultscope.de
                  </dd>
                </div>
              </dl>
            </div>
          </aside>

          <div className="lg:col-span-9 [&_p]:max-w-[72ch] [&_li]:max-w-[72ch]">{children}</div>
        </div>
      </div>
    </section>
  );
};
