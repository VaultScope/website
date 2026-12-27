import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import rack from '../../assets/backgrounds/rack-close-up.webp';
import rack1280 from '../../assets/backgrounds/rack-close-up-1280.webp';
import rack1920 from '../../assets/backgrounds/rack-close-up-1920.webp';
import logos from './logos.svg';
import { useLanguage } from '../../i18n';
import { useGlider } from './motion';

/** The rack photo behind everything VaultScope takes care of. */
export function Photo({ eager = false }: { eager?: boolean }) {
  return (
    <div className="lp-photo">
      <img
        src={rack1920}
        srcSet={`${rack1280} 1280w, ${rack1920} 1920w, ${rack} 2720w`}
        sizes="(min-width: 640px) 122vw, 100vw"
        alt=""
        decoding="async"
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
      />
    </div>
  );
}

export interface Option {
  id: string;
  label: ReactNode;
  /** 0 to 1: how far the tile is filled, to compare sizes at a glance. */
  level?: number;
}

interface PickProps {
  label: string;
  value: string;
  onChange: (id: string) => void;
  /**
   * `icons`: a picture above its name. `text`: a name on top, the price at the bottom.
   * `shelves`: a picture beside its name, sorted into named columns.
   */
  look: 'icons' | 'text' | 'shelves';
  options?: Option[];
  shelves?: { name: string; options: Option[] }[];
}

/** Radio group of large tiles with one highlight that slides to the chosen one. */
export function Choice({ label, value, onChange, look, options = [], shelves }: PickProps) {
  const id = useId();
  const cols = (shelves ?? options).length;
  const ref = useGlider<HTMLFieldSetElement>(`${value}|${cols}`);
  const tile = (option: Option) => (
    <label
      key={option.id}
      data-on={option.id === value ? '' : undefined}
      style={option.level === undefined ? undefined : ({ '--level': `${option.level * 100}%` } as CSSProperties)}
    >
      <input type="radio" className="sr-only" name={id} value={option.id} checked={option.id === value} onChange={() => onChange(option.id)} />
      {option.label}
    </label>
  );
  return (
    <fieldset ref={ref} className={`lp-pick lp-tiles lp-tiles--${look}`} style={{ '--cols': cols } as CSSProperties}>
      <legend className="sr-only">{label}</legend>
      <span className="lp-glide" aria-hidden="true" />
      {shelves
        ? shelves.map((shelf, i) => (
            <div key={shelf.name} role="group" aria-labelledby={`${id}-${i}`}>
              <span id={`${id}-${i}`}>{shelf.name}</span>
              {shelf.options.map(tile)}
            </div>
          ))
        : options.map(tile)}
    </fieldset>
  );
}

interface TabsProps {
  label: string;
  tabs: Option[];
  value: string;
  onChange: (id: string) => void;
  /** Prefix for tab and panel ids; the panel needs `id={`${base}-${tab}`}` and `role="tabpanel"`. */
  base: string;
}

export function Tabs({ label, tabs, value, onChange, base }: TabsProps) {
  const ref = useGlider<HTMLDivElement>(value);
  const move = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabs[(tabs.findIndex((t) => t.id === value) + step + tabs.length) % tabs.length];
    onChange(next.id);
    document.getElementById(`${base}-tab-${next.id}`)?.focus();
  };
  return (
    <div
      ref={ref}
      role="tablist"
      aria-label={label}
      className="lp-pick lp-tabs"
      onKeyDown={move}
    >
      <span className="lp-glide" aria-hidden="true" />
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`${base}-tab-${tab.id}`}
          aria-selected={tab.id === value}
          aria-controls={`${base}-${tab.id}`}
          tabIndex={tab.id === value ? 0 : -1}
          data-on={tab.id === value ? '' : undefined}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** A price whose digits roll to the new value when it changes. */
export function Price({ children }: { children: string }) {
  const chars = [...children];
  return (
    <span className="lp-price">
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {chars.map((char, i) => {
          const place = chars.length - i;
          return /\d/.test(char) ? (
            <span key={place} className="lp-digit">
              <span style={{ transform: `translateY(${Number(char) * -10}%)` }}>{'0\n1\n2\n3\n4\n5\n6\n7\n8\n9'}</span>
            </span>
          ) : (
            <span key={`${place}${char}`}>{char}</span>
          );
        })}
      </span>
    </span>
  );
}

/** Single-colour logo of an app from the picker. */
export function Logo({ id }: { id: string }) {
  return (
    <svg className="lp-logo" aria-hidden="true">
      <use href={`${logos}#${id}`} />
    </svg>
  );
}

/** Comments and strings stand back or stand out; everything else stays plain. */
function paint(code: string): ReactNode[] {
  return code.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`|(?:^|(?<=\s))(?:#|\/\/)[^\n]*)/gm).map((part, i) =>
    i % 2 ? (
      <span key={i} className={/^(#|\/\/)/.test(part) ? 'lp-code-note' : 'lp-code-text'}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Code with a button to copy it. */
export function Code({ children }: { children: string }) {
  const { copy, copied } = useLanguage().t.home.developers;
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(children);
    } catch {
      return;
    }
    setDone(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1800);
  };

  return (
    <div className="lp-code">
      <button type="button" className="lp-copy" onClick={onCopy} data-done={done ? '' : undefined}>
        <span className="lp-copy-icon" aria-hidden="true">
          <Copy />
          <Check />
        </span>
        <span aria-live="polite">{done ? copied : copy}</span>
      </button>
      <pre tabIndex={0}>
        <code>{paint(children)}</code>
      </pre>
    </div>
  );
}
