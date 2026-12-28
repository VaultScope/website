import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { ArrowLeft, Boxes, Check, ChevronDown, Copy, Database, Ellipsis, Eye, EyeOff, Folder, FolderLock, Gamepad2, HardDrive, Server, SquareTerminal, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import logos from '../../assets/apps.svg';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { gameFromSlug, gameIconUrl } from '../../lib/gameServers';
import { problem } from '../../lib/problem';
import type { ServiceKind } from '../../lib/serviceKind';
import type { Tone } from '../../lib/services';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { Px, To, useCopy } from '../site';
import { useToast } from '../Toast';
import { Pixels, useGrid, type Column as Pillar } from './Pixels';

/** Building blocks of the dashboard. Styles are in `dash.css`. */

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/* ── Page ──────────────────────────────────────────────────────────────────── */

interface PageProps {
  /** Stands in the browser's tab, and as the heading unless `heading` says otherwise. */
  title: string;
  heading?: ReactNode;
  text?: ReactNode;
  icon?: ReactNode;
  /** Where one came from: a page, or what brings one back there. */
  back?: [to: string | (() => void), name: string];
  /** At the right end: what can be done here. */
  side?: ReactNode;
  children?: ReactNode;
}

/** A page fills everything beside the navigation. Its name and what can be done with it stand in the first line. */
export function Page({ title, heading, text, icon, back, side, children }: PageProps) {
  useDocumentMeta({ title: `${title} — VaultScope` });
  return (
    <div className="d-in">
      <header className="d-head">
        {back &&
          (typeof back[0] === 'string' ? (
            <To href={back[0]} className="s-icon" {...{ 'aria-label': back[1], title: back[1] }}><ArrowLeft aria-hidden="true" /></To>
          ) : (
            <button type="button" className="s-icon" onClick={back[0]} aria-label={back[1]} title={back[1]}><ArrowLeft aria-hidden="true" /></button>
          ))}
        {icon}
        <div>
          {heading ?? <h1 className="s-h1">{title}</h1>}
          {text && <p>{text}</p>}
        </div>
        {side && <div className="d-acts">{side}</div>}
      </header>
      {children}
    </div>
  );
}

/* ── Tables ────────────────────────────────────────────────────────────────── */

export interface Column<T> {
  name: string;
  /** Its share of the width, as a grid column. */
  width?: string;
  cell: (row: T) => ReactNode;
  /** Only there when the screen is at least small (s: not on phones), medium (m) or large (l). */
  from?: 's' | 'm' | 'l';
  /** Numbers and what can be done stand at the right. */
  end?: boolean;
  /** The name is only read out: the cells say enough. */
  quiet?: boolean;
}

/**
 * A list over the whole width, with a name above each column. On a phone every row becomes a few
 * lines of its own. `T` is one row; `id` tells the rows apart.
 */
export function Table<T>({ label, columns, rows, id }: { label: string; columns: (Column<T> | false | null | undefined)[]; rows: T[]; id: (row: T) => string }) {
  const shown = columns.filter((c): c is Column<T> => !!c);
  const widths = (not: string[]) => shown.filter((c) => !not.includes(c.from ?? '')).map((c) => c.width ?? 'minmax(0, 1fr)').join(' ');
  const cls = (c: Column<T>) => cx(c.from, c.end && 'end') || undefined;
  return (
    <div className="d-table" role="table" aria-label={label} style={{ '--l': widths([]), '--m': widths(['l']), '--s': widths(['l', 'm']) } as CSSProperties}>
      <div className="d-th" role="row">
        {shown.map((c) => <span key={c.name} role="columnheader" className={cls(c)}>{c.quiet ? <span className="sr-only">{c.name}</span> : c.name}</span>)}
      </div>
      {rows.map((row) => (
        <div key={id(row)} className="d-tr" role="row">
          {shown.map((c) => <div key={c.name} role="cell" className={cls(c)}>{c.cell(row)}</div>)}
        </div>
      ))}
    </div>
  );
}

/** A part of a page on its own ground. */
export function Panel({ title, text, side, children, className, id }: { title?: ReactNode; text?: ReactNode; side?: ReactNode; children?: ReactNode; className?: string; id?: string }) {
  const heading = useId();
  return (
    <section id={id} className={cx('d-panel', className)} aria-labelledby={title ? heading : undefined}>
      {(title || side) && (
        <header>
          <div>
            {title && <h2 id={heading} className="s-h2">{title}</h2>}
            {text && <p>{text}</p>}
          </div>
          {side && <div className="d-acts">{side}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/* ── What something is ─────────────────────────────────────────────────────── */

const KIND_ICON: Record<ServiceKind, LucideIcon> = { vps: Server, dedicated: HardDrive, ocd: Boxes, game: Gamepad2, storage: FolderLock, unknown: Server };

/** Apps with a logo in `assets/apps.svg`. */
const LOGOS = new Set(['nodejs', 'python', 'rust', 'go', 'java', 'bun', 'deno', 'dart', 'elixir', 'luvit', 'wordpress', 'caddy', 'docker-container', 'forgejo', 'gitea', 'pocketbase', 'mariadb', 'postgres', 'redis', 'uptime-kuma', 'ntfy']);
const CATEGORY_ICON: [RegExp, LucideIcon][] = [
  [/database/i, Database],
  [/file|media/i, Folder],
  [/runtime|developer/i, SquareTerminal],
];

/** Icon of a service: the game's, the app's logo, or one for its kind. The name stands beside it. */
export function Kind({ kind, slug, category, big }: { kind: ServiceKind; slug?: string | null; category?: string | null; big?: boolean }) {
  const game = kind === 'game' ? gameIconUrl(gameFromSlug(slug) ?? slug) : null;
  const Icon = (kind === 'ocd' && CATEGORY_ICON.find(([words]) => words.test(category ?? ''))?.[1]) || KIND_ICON[kind];
  return (
    <span className={cx('d-kind', big && 'big')} aria-hidden="true">
      {game ? (
        <img src={game} alt="" width={60} height={60} decoding="async" />
      ) : kind === 'ocd' && slug && LOGOS.has(slug) ? (
        <svg fill="currentColor"><use href={`${logos}#${slug}`} /></svg>
      ) : (
        <Icon />
      )}
    </span>
  );
}

/** Coloured dot with its meaning in words. It blinks while something is under way (`busy`). */
export function Status({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className="d-state" data-tone={tone}>{children}</span>;
}

export const Defs = ({ children }: { children: ReactNode }) => <dl className="d-defs">{children}</dl>;

/** One line of a list of facts: name, value, and what can be done with it. */
export function Def({ label, children, acts }: { label: ReactNode; children: ReactNode; acts?: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
      {acts && <dd className="acts">{acts}</dd>}
    </div>
  );
}

/** Copies `text`. `what` says what that is, in the reader's language: "address". */
export function CopyIcon({ text, what }: { text: string; what: string }) {
  const { done, copy } = useCopy(text);
  const name = done ? t('Copied', 'Kopiert') : t(`Copy ${what}`, `${what} kopieren`);
  return (
    <button type="button" className="s-icon" data-done={done || undefined} onClick={copy} aria-label={name} title={name}>
      {done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </button>
  );
}

/** The number of a service, which support can ask for. */
export const IdDef = ({ id }: { id: string }) => (
  <Def label={t('Service ID', 'Dienst-ID')} acts={<CopyIcon text={id} what={t('the service ID', 'Dienst-ID')} />}>
    <span className="d-code d-cut block" title={id}>{id}</span>
  </Def>
);

interface SecretProps {
  label: ReactNode;
  value?: string | null;
  /** Asks for the value, once someone wants to see it. */
  load?: () => Promise<string | null | undefined>;
  what: string;
  acts?: ReactNode;
}

/** A line for something secret: covered until asked for, and copied without uncovering it. */
export function SecretDef({ label, value, load, what, acts }: SecretProps) {
  const { error: failed } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState<string>();
  const known = value || loaded;
  if (!known && !load) return <Def label={label} acts={acts}>–</Def>;
  const show = async () => {
    if (known) return setOpen(!open);
    setBusy(true);
    try {
      const found = await load!();
      if (!found) throw new Error();
      setLoaded(found);
      setOpen(true);
    } catch (e) {
      failed(problem(e, t('This could not be loaded. Try again.', 'Das konnte nicht geladen werden. Bitte versuchen Sie es noch einmal.')));
    } finally {
      setBusy(false);
    }
  };
  const name = open ? t(`Hide ${what}`, `${what} verbergen`) : t(`Show ${what}`, `${what} anzeigen`);
  return (
    <Def
      label={label}
      acts={
        <>
          <button type="button" className="s-icon" onClick={() => void show()} disabled={busy} aria-label={name} title={name}>
            {open ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
          {known && <CopyIcon text={known} what={what} />}
          {acts}
        </>
      }
    >
      <span className="d-code">{open && known ? known : '•'.repeat(12)}</span>
    </Def>
  );
}

/* ── Choices ───────────────────────────────────────────────────────────────── */

interface TabsProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  items: readonly { id: T; name: string; count?: number }[];
  /** Id of the panel that the tabs change. Without it they are a filter. */
  panel?: string;
  className?: string;
}

/**
 * The violet ground of a list (`.s-on`) lies behind its chosen entry (`data-on`) and slides over
 * when another one is chosen. This only measures; the motion is CSS.
 */
export function useDrop(ref: RefObject<HTMLElement | null>, chosen: string) {
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    let settled = 0;
    const still = (ms: number) => {
      window.clearTimeout(settled);
      settled = window.setTimeout(() => list.removeAttribute('data-still'), ms);
    };
    let at = '';
    const place = () => {
      const lit = [...list.querySelectorAll<HTMLElement>('[data-on]')];
      // What stands below a part of the navigation is hidden on a narrow screen. Then the part itself is lit.
      const on = lit.filter((entry) => entry.offsetWidth).pop() ?? lit[0];
      list.toggleAttribute('data-none', !on);
      if (!on) return;
      const now = [on.offsetLeft, on.offsetTop, on.offsetWidth, on.offsetHeight];
      if (at && at !== String(now)) {
        // The same entry stands somewhere else now, so its ground goes along instead of sliding after it.
        list.setAttribute('data-still', '');
        still(120);
      }
      at = String(now);
      ['--x', '--y', '--w', '--h'].forEach((name, i) => list.style.setProperty(name, `${now[i]}px`));
      return on;
    };
    const on = place();
    if (!on) return;
    const show = (left: number, behavior: ScrollBehavior) => list.scrollWidth > list.clientWidth && list.scrollTo?.({ left: left - 40, behavior });
    show(on.offsetLeft, list.dataset.still === undefined ? 'smooth' : 'instant');
    // The pixel letters and the numbers come after the page and change every width; a narrow window changes the whole list.
    const again = () => {
      const now = place();
      if (now && (now.offsetLeft < list.scrollLeft || now.offsetLeft + now.offsetWidth > list.scrollLeft + list.clientWidth)) show(now.offsetLeft, 'instant');
    };
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(again);
    watch?.observe(list);
    list.querySelectorAll('a, button').forEach((entry) => watch?.observe(entry));
    still(400);
    return () => {
      watch?.disconnect();
      window.clearTimeout(settled);
    };
  }, [ref, chosen]);
}

/** Choices in one pill. */
export function Tabs<T extends string>({ label, value, onChange, items, panel, className }: TabsProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  useDrop(ref, `${value} ${items.map((i) => `${i.id}${i.count ?? ''}`).join()}`);

  const move = (e: KeyboardEvent) => {
    const now = items.findIndex((i) => i.id === value);
    const to = { ArrowRight: now + 1, ArrowLeft: now - 1 + items.length, Home: 0, End: items.length - 1 }[e.key];
    if (!panel || to === undefined) return;
    e.preventDefault();
    const at = to % items.length;
    onChange(items[at].id);
    ref.current?.querySelectorAll('button')[at]?.focus();
  };

  return (
    <div ref={ref} className={cx('s-seg d-tabs', className)} data-still="" role={panel ? 'tablist' : 'group'} aria-label={label} onKeyDown={move}>
      <i className="s-on" aria-hidden="true" />
      {items.map((item) => {
        const on = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            data-on={on || undefined}
            onClick={() => onChange(item.id)}
            {...(panel ? { role: 'tab', id: `${panel}-tab-${item.id}`, 'aria-selected': on, 'aria-controls': panel, tabIndex: on ? 0 : -1 } : { 'aria-pressed': on })}
          >
            <Px>{item.name}</Px>
            {item.count !== undefined && <small>{item.count}</small>}
          </button>
        );
      })}
    </div>
  );
}

interface PickProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'title'> {
  title: ReactNode;
  /** At the right of the title, such as the price. */
  side?: ReactNode;
  text?: ReactNode;
  icon?: ReactNode;
}

/** One of several, with its own details. Several of the same `name` are one choice. */
export function Pick({ title, side, text, icon, ...input }: PickProps) {
  return (
    <label className={cx('d-pick', !!icon && 'icon')}>
      <input type="radio" className="sr-only" {...input} />
      {icon}
      <span>
        <b>{title}</b>
        {side}
      </span>
      {text && <small>{text}</small>}
    </label>
  );
}

/** A few short choices next to each other. */
export function Choice({ label, value, onChange, items, name }: { label: string; value: string; onChange: (value: string) => void; items: readonly (readonly [string, ReactNode])[]; name?: string }) {
  const own = useId();
  return (
    <div className="d-choice" role="radiogroup" aria-label={label}>
      {items.map(([id, text]) => (
        <label key={id}>
          <input type="radio" className="sr-only" name={name ?? own} value={id} checked={id === value} onChange={() => onChange(id)} />
          {text}
        </label>
      ))}
    </div>
  );
}

/** Any number of short choices. */
export function Many({ label, value, onChange, items }: { label: ReactNode; value: string[]; onChange: (value: string[]) => void; items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <fieldset className="s-field">
      <legend>{label}</legend>
      <div className="d-choice">
        {items.map(([id, text]) => (
          <label key={id}>
            <input type="checkbox" className="sr-only" checked={value.includes(id)} onChange={(e) => onChange(e.target.checked ? [...value, id] : value.filter((v) => v !== id))} />
            <Check aria-hidden="true" />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** On or off. */
export function Switch({ checked, onChange, label, text, disabled, risky }: { risky?: boolean; checked: boolean; onChange: (on: boolean) => void; label: ReactNode; text?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="d-switch" data-risky={risky || undefined} onClick={() => onChange(!checked)} disabled={disabled}>
      <span>
        {label}
        {text && <small>{text}</small>}
      </span>
      <i aria-hidden="true" />
    </button>
  );
}

/** More of a page, folded in until asked for. */
export function Fold({ label, start = false, children }: { label: ReactNode; start?: boolean; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(start);
  return (
    <div className="d-fold">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {label}
        <ChevronDown aria-hidden="true" />
      </button>
      <div id={id} className="s-a" data-open={open ? '' : undefined}>
        <div>{children}</div>
      </div>
    </div>
  );
}

/* ── Menu ──────────────────────────────────────────────────────────────────── */

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  /** A page of the dashboard, or another site. */
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  /** Can't be used now. The label should say why, or the page. */
  disabled?: boolean;
}

/** A button that opens a small menu. `false` leaves an entry out, 'line' separates two groups. */
export function Menu({ label, items, head, children }: { label: string; items: (MenuItem | 'line' | false | null | undefined)[]; head?: ReactNode; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const { localePath } = useLanguage();

  const entries = () => [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  const close = (back = false) => {
    setOpen(false);
    if (back) root.current?.querySelector('button')?.focus();
  };

  // Below the button, unless it would run out of the window there and fits above.
  useLayoutEffect(() => {
    const menu = open && root.current?.querySelector<HTMLElement>('[role="menu"]');
    if (!menu) return;
    const { bottom, height } = menu.getBoundingClientRect();
    if (bottom > window.innerHeight && root.current!.getBoundingClientRect().top > height + 60) menu.dataset.up = '';
  }, [open]);

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    const away = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.stopPropagation();
      return close(e.key === 'Escape');
    }
    const all = entries();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1 + all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined || !all.length) return;
    e.preventDefault();
    all[to % all.length].focus();
  };

  return (
    <div ref={root} className="d-menu-at" onKeyDown={open ? onKey : undefined}>
      <button
        type="button"
        className={children ? undefined : 's-icon'}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={label}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' || open) return;
          e.preventDefault();
          setOpen(true);
        }}
      >
        {children ?? <Ellipsis aria-hidden="true" />}
      </button>
      {open && (
        <div id={id} role="menu" aria-label={label} className="d-menu">
          {head}
          {items.map((item, i) => {
            if (!item) return null;
            if (item === 'line') return <hr key={i} />;
            const inside = (
              <>
                {item.icon && <item.icon aria-hidden="true" />}
                {item.label}
              </>
            );
            const rest = { role: 'menuitem', tabIndex: -1, 'data-danger': item.danger || undefined } as const;
            if (item.href && /^https?:/.test(item.href)) return <a key={i} href={item.href} target="_blank" rel="noopener noreferrer" onClick={() => close()} {...rest}>{inside}</a>;
            if (item.href) return <Link key={i} to={localePath(item.href)} onClick={() => close()} {...rest}>{inside}</Link>;
            return (
              <button
                key={i}
                type="button"
                aria-disabled={item.disabled || undefined}
                onClick={() => {
                  if (item.disabled) return;
                  close(true);
                  item.onClick?.();
                }}
                {...rest}
              >
                {inside}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── While there is nothing to show ────────────────────────────────────────── */

/** Holds the place of what is loading. It only shows once that takes a moment. */
export function Wait({ rows = 3, height, what = t('Loading', 'Wird geladen') }: { rows?: number; height?: number; what?: string }) {
  return (
    <div role="status">
      <span className="sr-only">{what}</span>
      <div className="d-wait" style={height ? ({ '--h': `${height}px` } as CSSProperties) : undefined} aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => <i key={i} />)}
      </div>
    </div>
  );
}

/** An empty list: what will stand here, and how to get there. */
export function None({ title, children, act }: { title: ReactNode; children?: ReactNode; act?: ReactNode }) {
  return (
    <div className="d-none">
      <h2 className="s-h2">{title}</h2>
      {children && <p>{children}</p>}
      {act && <div className="s-btns">{act}</div>}
    </div>
  );
}

/**
 * The last day of a value as small columns of pixels, up to `max`. `wide` fills the width it is
 * given. It is decorative: the numbers stand beside it, and on the service's own page.
 */
export function Spark({ values, max, wide }: { values: (number | null)[]; max?: number; wide?: boolean }) {
  const [ref, grid] = useGrid<HTMLSpanElement>(wide ? 5 : 4);
  const known = values.filter((v): v is number => v !== null);
  const top = Math.max(max ?? 0, ...known) || 1;
  const columns = useMemo(
    () => Array.from({ length: grid.cols }, (_, col): Pillar => {
      const v = values[Math.min(values.length - 1, Math.floor((col * values.length) / grid.cols))];
      return v === null || v === undefined ? null : [v / top];
    }),
    [values, top, grid.cols],
  );
  if (known.length < 2) return null;
  return <span ref={ref} className={cx('d-spark', wide && 'wide')}><Pixels grid={grid} columns={columns} /></span>;
}
