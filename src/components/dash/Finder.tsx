import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { t } from '../../i18n/pair';

export interface Found {
  id: string;
  name: string;
  /** Entries with the same words here stand together, below these words. */
  group?: string;
}

/** One of many: a list that opens below the button and can be searched by typing. */
export function Finder({ label, value, onChange, items }: { label: string; value: string; onChange: (id: string) => void; items: Found[] }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [words, setWords] = useState('');
  const [at, setAt] = useState(0);
  const wanted = words.trim().toLowerCase();
  const found = wanted ? items.filter((i) => i.name.toLowerCase().includes(wanted)) : items;
  const chosen = items.find((i) => i.id === value) ?? items[0];

  const show = () => {
    setWords('');
    setAt(Math.max(0, items.findIndex((i) => i.id === value)));
    setOpen(true);
  };
  const close = (back = true) => {
    setOpen(false);
    if (back) root.current?.querySelector('button')?.focus();
  };
  const choose = (item?: Found) => {
    if (!item) return;
    onChange(item.id);
    close();
  };

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  useEffect(() => {
    if (open) root.current?.querySelector(`[data-at]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, at]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab') return close(false);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1 + found.length }[e.key];
    if (e.key === 'Enter') choose(found[at]);
    else if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    } else if (to !== undefined && found.length) setAt(to % found.length);
    else return;
    e.preventDefault();
  };

  return (
    <div ref={root} className="d-menu-at d-finder">
      <button
        type="button"
        className="vs-input"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${chosen?.name ?? ''}`}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (open || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
          e.preventDefault();
          show();
        }}
      >
        <span>{chosen?.name}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="d-menu">
          <input
            className="vs-input"
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls={id}
            aria-activedescendant={found[at] && `${id}-${at}`}
            aria-label={t(`Search: ${label}`, `Suchen: ${label}`)}
            placeholder={t('Search', 'Suchen')}
            autoComplete="off"
            spellCheck={false}
            value={words}
            onChange={(e) => {
              setWords(e.target.value);
              setAt(0);
            }}
            onKeyDown={onKey}
          />
          <div id={id} role="listbox" aria-label={label}>
            {found.map((item, i) => (
              <div key={item.id}>
                {item.group && item.group !== found[i - 1]?.group && <p aria-hidden="true">{item.group}</p>}
                <div id={`${id}-${i}`} role="option" aria-selected={item.id === chosen?.id} data-at={i === at || undefined} onClick={() => choose(item)} onPointerMove={() => i !== at && setAt(i)}>
                  <span>{item.name}</span>
                  {item.id === chosen?.id && <Check aria-hidden="true" />}
                </div>
              </div>
            ))}
            {!found.length && <p role="status">{t('Nothing found', 'Nichts gefunden')}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
