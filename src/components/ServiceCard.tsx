import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import { serviceTone, type ServiceTone } from '../lib/serviceDisplay';

const DOT: Record<ServiceTone, string> = {
  ok: 'bg-[var(--ok)]',
  busy: 'bg-[var(--warn)] animate-pulse',
  warn: 'bg-[var(--err)]',
  off: 'bg-[var(--fg-faint)]',
};

const PILL: Record<ServiceTone, string> = {
  ok: 'bg-[var(--ok-bg)] text-[var(--ok)]',
  busy: 'bg-[var(--warn-bg)] text-[var(--warn)]',
  warn: 'bg-[var(--err-bg)] text-[var(--err)]',
  off: 'bg-[var(--bg-subtle)] text-[var(--fg-muted)]',
};

const BADGE = {
  neutral: 'border border-[var(--line)] text-[var(--fg-muted)]',
  accent: 'bg-[var(--accent-subtle)] text-[var(--accent-bright)]',
  warn: 'bg-[var(--warn-bg)] text-[var(--warn)]',
} as const;

/** Small label on a service row, such as "Trial" or "Cancels at period end". */
export function ServiceBadge({ tone = 'neutral', children }: { tone?: keyof typeof BADGE; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-mono uppercase tracking-wide ${BADGE[tone]}`}>
      {children}
    </span>
  );
}

/** Class for the small icon buttons in a service row's actions (power controls and the like). */
export const CARD_ICON_BUTTON =
  'p-2 rounded-md text-[var(--fg-faint)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors';

export interface ServiceFact {
  label: string;
  value: ReactNode;
  mono?: boolean;
}

/** One fact column of a service table. Secondary columns only show on very wide screens. */
export interface ServiceColumn {
  label: string;
  secondary?: boolean;
  /** Takes twice the room of a normal column, for long values such as addresses. */
  wide?: boolean;
}

type Layout = 'stack' | 'table' | 'wide';

interface GridState {
  columns: ServiceColumn[];
  layout: Layout;
}

const GridContext = createContext<GridState>({ columns: [], layout: 'stack' });

function template(columns: ServiceColumn[], includeSecondary: boolean): string {
  const facts = columns
    .filter((c) => includeSecondary || !c.secondary)
    .map((c) => (c.wide ? ' minmax(10rem, 2fr)' : ' minmax(5rem, 1fr)'))
    .join('');
  return `minmax(12rem, 2fr) max-content${facts} max-content`;
}

/**
 * First guess, in rem, of the width a table needs: the columns' minimum widths, room for the
 * status pill and the actions, the gaps and the row padding. A table that still overflows
 * raises the guess (see ServiceGrid).
 */
function estimatedWidth(columns: ServiceColumn[], includeSecondary: boolean): number {
  const facts = columns.filter((c) => includeSecondary || !c.secondary);
  const factRem = facts.reduce((sum, c) => sum + (c.wide ? 10 : 5), 0);
  return 12 + 7 + factRem + 7 + (facts.length + 2) + 2.5;
}

function pickLayout(width: number, need: Record<'table' | 'wide', number>, hasSecondary: boolean): Layout {
  if (hasSecondary && width >= need.wide) return 'wide';
  if (width >= need.table) return 'table';
  return 'stack';
}

/**
 * Table of services; the same on every service list page. When it has room it is a table with
 * one row per service and a header; when it has not, each service is a stacked row. It goes by
 * its own width, not the screen's, so it also works beside a side panel. Secondary columns
 * only show when there is room for them too. Each row's facts must be given in the order of
 * `columns`.
 */
export function ServiceGrid({
  children,
  label,
  columns,
  flush = false,
  nameHeading = 'Service',
}: {
  children: ReactNode;
  label?: string;
  columns: ServiceColumn[];
  /** Leave out the outer border, for a table that sits inside another panel. */
  flush?: boolean;
  /** Heading of the first column. */
  nameHeading?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout>('stack');
  const hasSecondary = columns.some((c) => c.secondary);
  const columnsKey = columns.map((c) => `${c.label}:${c.wide ? 'w' : ''}${c.secondary ? 's' : ''}`).join('|');
  // Widths in px each layout needs. Starts from an estimate; raised when a table overflows.
  const need = useRef<Record<'table' | 'wide', number>>({ table: 0, wide: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    need.current = {
      table: estimatedWidth(columns, false) * rem,
      wide: estimatedWidth(columns, true) * rem,
    };
    const update = () => setLayout(pickLayout(el.clientWidth, need.current, hasSecondary));
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
    // columnsKey stands for columns, which callers often rebuild on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnsKey, hasSecondary]);

  // A table whose content is wider than the guess overflows: remember the width it really
  // needs and fall back to the next smaller layout.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || layout === 'stack') return;
    if (el.scrollWidth > el.clientWidth + 1) {
      need.current[layout] = Math.max(need.current[layout], el.scrollWidth + 1);
      setLayout(pickLayout(el.clientWidth, need.current, hasSecondary));
    }
    // Re-checked when the rows change, as longer content can make the table overflow.
  }, [layout, children, hasSecondary]);

  const isTable = layout !== 'stack';
  return (
    <GridContext.Provider value={{ columns, layout }}>
      <div
        ref={ref}
        style={isTable ? { gridTemplateColumns: template(columns, layout === 'wide') } : undefined}
        className={`${isTable ? 'grid gap-x-4' : ''} ${flush ? '' : 'vs-card'}`}
      >
        <div
          aria-hidden="true"
          className={`${
            isTable ? 'grid col-span-full grid-cols-subgrid' : 'hidden'
          } items-center px-5 py-2.5 border-b border-[var(--line)] text-[10px] font-mono uppercase tracking-wider text-[var(--fg-faint)]`}
        >
          <span>{nameHeading}</span>
          <span>Status</span>
          {columns.map((c) => (
            <span key={c.label} className={`truncate ${c.secondary && layout !== 'wide' ? 'hidden' : ''}`}>
              {c.label}
            </span>
          ))}
          <span className="text-right">Actions</span>
        </div>
        <ul
          aria-label={label}
          className={`divide-y divide-[var(--line)] ${isTable ? 'col-span-full grid grid-cols-subgrid' : ''}`}
        >
          {children}
        </ul>
      </div>
    </GridContext.Provider>
  );
}

/**
 * One service on a list page: VPS, dedicated server, OCD app, game server or SFTP storage.
 * Every list uses this row so the pages look and read the same.
 */
export function ServiceCard({
  icon: Icon,
  logoUrl,
  logoFill = false,
  title,
  titleSuffix,
  href,
  status,
  statusLabel,
  tone: toneOverride,
  subtitle,
  badges,
  facts,
  children,
  actions,
  manageLabel = 'Manage',
}: {
  icon: LucideIcon;
  logoUrl?: string | null;
  /** The logo is a full square icon (a game's) and fills the tile instead of sitting inside it. */
  logoFill?: boolean;
  title: string;
  /** Shown after the title and never cut off, e.g. the id tag that tells same-named servers apart. */
  titleSuffix?: string;
  /** Detail page. Leave out when the list page is the only page for the service. */
  href?: string;
  status: string;
  statusLabel?: string;
  /** Colour of the status pill, when `status` is not a service status (an order state, say). */
  tone?: ServiceTone;
  subtitle?: ReactNode;
  badges?: ReactNode;
  facts: ServiceFact[];
  children?: ReactNode;
  actions?: ReactNode;
  manageLabel?: string;
}) {
  const { columns, layout } = useContext(GridContext);
  const isTable = layout !== 'stack';
  const tone = toneOverride ?? serviceTone(status);
  return (
    <li
      className={`${
        isTable ? 'col-span-full grid grid-cols-subgrid items-center gap-y-2 px-5' : 'flex flex-col gap-3 px-4'
      } py-3.5 last:rounded-b-[var(--radius-md)] hover:bg-[var(--bg-hover)] transition-colors`}
    >
      <div className={isTable ? 'contents' : 'flex items-start justify-between gap-3'}>
        <div className="flex items-center gap-3 min-w-0">
          {logoUrl && logoFill ? (
            <img src={logoUrl} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" />
          ) : (
          <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center shrink-0">
            {logoUrl ? (
              <img src={logoUrl} alt="" className="w-5 h-5 object-contain" />
            ) : (
              <Icon className="w-4 h-4 text-[var(--accent-bright)]" aria-hidden="true" />
            )}
          </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              {href ? (
                <Link to={href} className="text-sm font-semibold text-[var(--fg)] truncate hover:underline">
                  {title}
                </Link>
              ) : (
                <span className="text-sm font-semibold text-[var(--fg)] truncate">{title}</span>
              )}
              {titleSuffix && <span className="shrink-0 text-xs font-mono text-[var(--fg-muted)]">{titleSuffix}</span>}
            </div>
            {subtitle && <div className="mt-0.5 text-xs text-[var(--fg-muted)] truncate">{subtitle}</div>}
            {badges && <div className="mt-1.5 flex flex-wrap gap-1.5">{badges}</div>}
          </div>
        </div>
        <div className="shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-mono uppercase tracking-wide whitespace-nowrap ${PILL[tone]}`}
          >
            <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${DOT[tone]}`} />
            {statusLabel || status}
          </span>
        </div>
      </div>

      {facts.length > 0 && (
        <dl className={isTable ? 'contents' : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2.5'}>
          {facts.map((f, i) => (
            <div key={f.label} className={`min-w-0 ${columns[i]?.secondary && layout === 'table' ? 'hidden' : ''}`}>
              <dt className={isTable ? 'sr-only' : 'text-[11px] text-[var(--fg-faint)]'}>{f.label}</dt>
              <dd className={`${isTable ? '' : 'mt-0.5'} text-xs text-[var(--fg)] truncate ${f.mono ? 'font-mono' : ''}`}>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div
        className={`flex items-center gap-1 ${
          isTable ? 'justify-end' : 'order-last justify-between border-t border-[var(--line)] pt-2'
        }`}
      >
        <div className="flex items-center gap-1 min-w-0">{actions}</div>
        {href && (
          <Link
            to={href}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)] transition-colors shrink-0"
          >
            {manageLabel}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {children && <div className={isTable ? 'col-span-full' : ''}>{children}</div>}
    </li>
  );
}
