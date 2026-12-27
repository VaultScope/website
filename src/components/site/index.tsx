import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { AnimatePresence, LazyMotion, MotionConfig, m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, Search as SearchIcon, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n';
import { photo, type PhotoName } from './photos';
import { glide, spring } from './smooth';

/** Building blocks of the public site. Styles are in `site.css`. */

const ease = [0.22, 1, 0.36, 1] as const;
const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/** Wraps the public pages, so the parts below can animate and respect reduced motion. */
export function SiteMotion({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={() => import('./motionFeatures').then((f) => f.default)}>{children}</LazyMotion>
    </MotionConfig>
  );
}

/* ── Buttons and links ─────────────────────────────────────────────────────── */

/** A link to a part of this page, another site, or (localised) another page. */
export function To({ href, children, ...rest }: { href: string; children: ReactNode; className?: string; title?: string; style?: CSSProperties }) {
  const { localePath } = useLanguage();
  if (/^(#|mailto:)/.test(href)) return <a href={href} {...rest}>{children}</a>;
  if (/^https?:/.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
  return <Link to={localePath(href)} {...rest}>{children}</Link>;
}

interface BtnProps {
  href?: string;
  onClick?: () => void;
  soft?: boolean;
  small?: boolean;
  type?: 'button' | 'submit';
  /** The form it sends, when it stands outside of it. */
  form?: string;
  /** For what can't be undone. */
  danger?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/** Lettering in square pixels, for what is violet. On hover a wave of pixels runs through it. */
export function Px({ children }: { children: ReactNode }) {
  return <span className="s-px">{children}</span>;
}

/** Pill button. On hover, pixels rise in it. */
export function Btn({ href, onClick, soft, small, type = 'button', form, danger, disabled, className, children }: BtnProps) {
  const plain = soft || danger;
  const text = plain ? children : <Px>{children}</Px>;
  const look = cx(plain ? 'vs-btn-secondary' : 'vs-btn-primary', 's-btn', small && 'small', className);
  return href ? (
    <To href={href} className={look}>{text}</To>
  ) : (
    <button type={type} form={form} onClick={onClick} disabled={disabled} className={look} data-danger={danger || undefined}>{text}</button>
  );
}

/* ── Text ──────────────────────────────────────────────────────────────────── */

/** Text whose letters roll over when it changes. */
export function Roll({ text }: { text: string }) {
  return (
    <span className="s-roll">
      <span className="sr-only">{text}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span key={text} aria-hidden="true" className="s-roll-line" initial="below" animate="on" exit="above">
          {[...text].map((char, i) => (
            <m.span key={i} transition={{ duration: 0.38, ease, delay: i * 0.012 }} variants={{ below: { y: '105%' }, on: { y: '0%' }, above: { y: '-105%' } }}>
              {char}
            </m.span>
          ))}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

/** Swaps its content softly when `id` changes. */
export function Swap({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.div key={id} className={className} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
        {children}
      </m.div>
    </AnimatePresence>
  );
}

/* ── Sections ──────────────────────────────────────────────────────────────── */

interface SectionProps {
  id?: string;
  title?: ReactNode;
  text?: ReactNode;
  /** Stands at the right of the heading: a switch, a link. */
  aside?: ReactNode;
  className?: string;
  children?: ReactNode;
}

export function Section({ id, title, text, aside, className, children }: SectionProps) {
  const headingId = useId();
  return (
    <section id={id} className="s-sec" aria-labelledby={title ? headingId : undefined}>
      <div className={cx('vs-container', className)}>
        {title && (
          <div className="s-head">
            <div>
              <h2 id={headingId} className="s-h2">{title}</h2>
              {text && <p className="s-lead">{text}</p>}
            </div>
            {aside}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

/** A line of text with an action, for the end of a page or between two sections. */
export function Band({ title, text, children, level: H = 'h2' }: { title: ReactNode; text?: ReactNode; children?: ReactNode; level?: 'h2' | 'h3' }) {
  return (
    <div className="s-band">
      <div>
        <H>{title}</H>
        {text && <p>{text}</p>}
      </div>
      {children && <div className="s-btns">{children}</div>}
    </div>
  );
}

/** Short facts side by side, without boxes. */
export function Facts({ items, min = 240 }: { items: readonly { title: ReactNode; text: ReactNode }[]; min?: number }) {
  return (
    <div className="s-cols" style={{ '--col': `${min}px` } as CSSProperties}>
      {items.map((item, i) => (
        <div key={i}>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </div>
      ))}
    </div>
  );
}

/* ── Photo with a cut-out corner ───────────────────────────────────────────── */

interface PhotoProps {
  name: PhotoName;
  alt: string;
  corner?: 'tl' | 'tr' | 'bl' | 'br';
  /** Width of the cut-out in px. */
  width?: number;
  height?: number;
  /** Which part of the picture stays in view, as in `object-position`. */
  position?: string;
  /** Moves the picture sideways by this many percent, e.g. with a choice beside it. */
  shift?: number;
  /** The first picture of a page. */
  eager?: boolean;
  sizes?: string;
  className?: string;
  children?: ReactNode;
}

/** It drifts a little while scrolling and comes closer on hover. On phones the text stands below. */
export function Photo({ name, alt, corner = 'bl', width, height, position, shift = 0, eager, sizes = '(min-width: 1320px) 1240px, 96vw', className, children }: PhotoProps) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], still ? ['0%', '0%'] : ['-4%', '4%']);
  const file = photo(name);
  const vars = { '--w': width && `${width}px`, '--h': height && `${height}px`, '--pos': position } as CSSProperties;
  return (
    <div ref={ref} className={cx('s-photo', className)} style={vars}>
      <div className="s-clip">
        <div className="s-zoom">
          <div className="s-shift" style={{ transform: `translateX(${shift}%)` }}>
            <AnimatePresence initial={false}>
              <m.img
                key={name}
                src={file.src}
                srcSet={file.srcSet}
                sizes={sizes}
                alt={alt}
                loading={eager ? 'eager' : 'lazy'}
                fetchPriority={eager ? 'high' : undefined}
                decoding="async"
                style={{ y }}
                initial={{ clipPath: 'inset(0% 0% 0% 100%)' }}
                animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                exit={{ opacity: 0.99 }}
                transition={{ duration: 0.8, ease }}
              />
            </AnimatePresence>
          </div>
        </div>
      </div>
      {children && <div className={cx('s-notch', corner)}>{children}</div>}
    </div>
  );
}

/* ── Choices ───────────────────────────────────────────────────────────────── */

interface SegProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  items: readonly (readonly [T, ReactNode])[];
  /** Set when each choice shows its own panel: makes it a tab list for the panel with this id. */
  panel?: string;
}

/** Two or more choices in one pill; the violet part slides. */
export function Seg<T extends string>({ label, value, onChange, items, panel }: SegProps<T>) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: KeyboardEvent) => {
    const now = items.findIndex(([key]) => key === value);
    const to = { ArrowRight: now + 1, ArrowLeft: now - 1 + items.length, Home: 0, End: items.length - 1 }[e.key];
    if (!panel || to === undefined) return;
    e.preventDefault();
    const at = to % items.length;
    onChange(items[at][0]);
    ref.current?.querySelectorAll('button')[at]?.focus();
  };
  return (
    <div ref={ref} className="s-seg" role={panel ? 'tablist' : 'group'} aria-label={label} onKeyDown={move}>
      {items.map(([key, name]) => {
        const on = key === value;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            {...(panel
              ? { role: 'tab', id: `${panel}-tab-${key}`, 'aria-selected': on, 'aria-controls': panel, tabIndex: on ? 0 : -1 }
              : { 'aria-pressed': on })}
          >
            {on && <m.i className="s-on" layoutId={id} transition={spring} style={{ borderRadius: 40 }} />}
            <Px>{name}</Px>
          </button>
        );
      })}
    </div>
  );
}

interface OptionsProps {
  label: string;
  value: string;
  onChange: (id: string) => void;
  items: { id: string; name: string; note?: string }[];
  className?: string;
}

/** A list of large pills, one of them chosen. */
export function Options({ label, value, onChange, items, className }: OptionsProps) {
  const id = useId();
  return (
    <div className={cx('s-opts', className)} role="group" aria-label={label}>
      {items.map((item) => {
        const on = item.id === value;
        return (
          <button key={item.id} type="button" className="s-opt" aria-pressed={on} onClick={() => onChange(item.id)}>
            {on && <m.i className="s-on" layoutId={id} transition={spring} style={{ borderRadius: 40 }} />}
            <span>{on ? <Px>{item.name}</Px> : item.name}</span>
            {item.note && <small>{item.note}</small>}
          </button>
        );
      })}
    </div>
  );
}

/* ── Fields ────────────────────────────────────────────────────────────────── */

/** A label above its field. */
export function Field({ label, className, children }: { label: ReactNode; className?: string; children: ReactNode }) {
  return (
    <label className={cx('s-field', className)}>
      <span>{label}</span>
      {children}
    </label>
  );
}

/** Search field of a list. */
export function Search({ id, label, value, onChange, clear }: { id?: string; label: string; value: string; onChange: (value: string) => void; clear: string }) {
  return (
    <div className="s-search">
      <SearchIcon aria-hidden="true" />
      <input id={id} type="text" className="vs-input" placeholder={label} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && (
        <button type="button" className="s-icon" onClick={() => onChange('')} aria-label={clear}>
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Link back to the list a page belongs to. */
export function Back({ href, children }: { href: string; children: ReactNode }) {
  return (
    <To href={href} className="s-back">
      <ArrowLeft aria-hidden="true" />
      {children}
    </To>
  );
}

/** Stands in for a page that doesn't exist, or one that is still loading. */
export function Missing({ title, text, children }: { title: ReactNode; text?: ReactNode; children?: ReactNode }) {
  return (
    <section className="s-plain">
      <div className="vs-container">
        <h1 className="s-h1">{title}</h1>
        {text && <p className="s-lead">{text}</p>}
        {children && <div className="s-btns">{children}</div>}
      </div>
    </section>
  );
}

/* ── Rows ──────────────────────────────────────────────────────────────────── */

interface RowsProps<T> {
  items: T[];
  /** Widths of the columns, as in `grid-template-columns`. */
  cols: string;
  rowKey: (item: T, i: number) => string;
  children: (item: T, i: number) => ReactNode;
  className?: string;
  /** For lists that get filtered: the rows glide to their new places. */
  smooth?: boolean;
  /** Stands in the list when it has no rows. */
  none?: ReactNode;
}

const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.12 } } };

/** One pill per entry. */
export function Rows<T>({ items, cols, rowKey, children, className, smooth, none }: RowsProps<T>) {
  const list = items.map(rowKey).join();
  return (
    <div className={cx('s-rows', className)} style={{ '--cols': cols } as CSSProperties}>
      <AnimatePresence mode="popLayout" initial={false}>
        {items.map((item, i) => (
          <m.article
            key={rowKey(item, i)}
            className="s-row"
            {...(smooth && { ...fade, ...glide(list) })}
          >
            {children(item, i)}
          </m.article>
        ))}
        {!items.length && none && <m.div key="none" {...fade} {...glide(list)}>{none}</m.div>}
      </AnimatePresence>
    </div>
  );
}

/** Coloured dot with its meaning in words. */
export function State({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className={cx('w-2 h-2 rounded-full shrink-0', ok ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]')} />
      {children}
    </span>
  );
}

/** Stands where live plans would be while they load, or when they can't be loaded. */
export function Notice({ text, retry, children }: { text: ReactNode; retry?: { label: string; onClick: () => void }; children?: ReactNode }) {
  return (
    <div className="s-band" role={retry ? 'alert' : 'status'}>
      <p>{text}</p>
      {(retry || children) && (
        <div className="s-btns">
          {retry && <Btn small soft onClick={retry.onClick}>{retry.label}</Btn>}
          {children}
        </div>
      )}
    </div>
  );
}

/* ── Questions ─────────────────────────────────────────────────────────────── */

export function Faq({ items, first = 0 }: { items: readonly (readonly [string, ReactNode])[]; first?: number }) {
  const id = useId();
  const [open, setOpen] = useState(first);
  return (
    <div className="s-faq">
      {items.map(([question, answer], i) => (
        <div key={question} className="s-q">
          <h3>
            <button type="button" aria-expanded={open === i} aria-controls={`${id}-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
              {question}
              <i aria-hidden="true" />
            </button>
          </h3>
          <div id={`${id}-${i}`} className="s-a" data-open={open === i ? '' : undefined}>
            <div>
              <p>{answer}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Picture that settles into place ───────────────────────────────────────── */

/** A dashboard picture that grows to its full size as it comes into view. */
export function Settle({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [0.94, 1]);
  return (
    <m.div ref={ref} className={className} style={{ scale }}>
      {children}
    </m.div>
  );
}

/** Copies text; `done` is true for a moment afterwards. */
export function useCopy(text: string) {
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setDone(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1800);
  };
  return { done, copy };
}
