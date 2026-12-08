import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, FileText, Hash } from 'lucide-react';
import { searchDocs, type SearchMatch } from '../search/docsIndex';
import { HighlightText } from './HighlightText';
import { useDocsLocale } from '../useDocsLocale';

interface DocsSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUGGESTIONS = {
  en: ['port 2022', 'custom domain', 'recovery code', 'invoice PDF', 'IPMI', 'API key', 'rsync', 'MCP'],
  de: ['Port 2022', 'eigene Domain', 'Wiederherstellungscode', 'Rechnung PDF', 'IPMI', 'API key', 'rsync', 'MCP'],
};

export const DocsSearchModal = ({ isOpen, onClose }: DocsSearchModalProps) => {
  const { lang, t, path: getPath } = useDocsLocale();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results: SearchMatch[] = query.trim() ? searchDocs(query, lang).slice(0, 12) : [];

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      const id = window.setTimeout(() => inputRef.current?.focus(), 0);
      return () => window.clearTimeout(id);
    }
  }, [isOpen]);

  // Escape closes even when focus has left the dialog (e.g. after clicking the backdrop area).
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const el = document.getElementById(`docs-search-option-${selectedIndex}`);
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedIndex, isOpen]);

  const handleSelect = (match: SearchMatch) => {
    const anchor = match.matchedSection ? `#${match.matchedSection.id}` : '';
    const q = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
    navigate(getPath(`${match.article.path}${q}${anchor}`));
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault();
      setSelectedIndex((p) => (p + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault();
      setSelectedIndex((p) => (p - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Tab') {
      // Keep focus inside the dialog: the input is the only stop besides the clear button.
      const focusables = Array.from(
        (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('input, button:not([tabindex="-1"])'),
      );
      if (focusables.length) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  };

  if (!isOpen) return null;

  const listboxId = 'docs-search-results';
  const activeId = results.length ? `docs-search-option-${selectedIndex}` : undefined;

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4 not-prose">
      <div className="fixed inset-0 bg-[var(--bg-overlay)]" onClick={onClose} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Search documentation', 'Dokumentation durchsuchen')}
        onKeyDown={handleKeyDown}
        className="relative z-10 w-full max-w-xl max-h-[76vh] flex flex-col overflow-hidden rounded-[var(--radius-lg)] vs-squircle bg-[var(--bg-menu)] border border-[var(--line-control)] shadow-2xl"
      >
        <div className="flex items-center gap-3 px-4 h-14 border-b border-[var(--line)]">
          <Search aria-hidden="true" className="w-4 h-4 text-[var(--fg-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listboxId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={t('Search documentation, guides, and APIs...', 'Anleitungen, Referenz und APIs durchsuchen …')}
            className="w-full bg-transparent text-[15px] text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            aria-label={t('Search documentation input', 'Suchbegriff')}
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="w-8 h-8 inline-flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              aria-label={t('Clear search query', 'Suche leeren')}
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="overflow-y-auto">
          {query.trim() === '' ? (
            <div className="p-4">
              <p className="text-[13px] text-[var(--fg-secondary)] mb-2.5">{t('Try', 'Zum Beispiel')}</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS[lang].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setQuery(s);
                      inputRef.current?.focus();
                    }}
                    className="min-h-[32px] px-3 rounded-[var(--radius-sm)] border border-[var(--line-control)] text-[13px] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--bg-hover)] transition-colors duration-150 cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-10 text-center" role="status">
              <p className="text-[15px] font-medium text-[var(--fg)]">{t('No results', 'Keine Treffer')}</p>
              <p className="mt-1.5 text-[13.5px] text-[var(--fg-secondary)]">
                {t('Nothing matches', 'Nichts passt zu')} &ldquo;{query}&rdquo;.{' '}
                {t('Try a shorter term, or browse the guides in the sidebar. ', 'Versuchen Sie einen kürzeren Begriff oder die Anleitungen in der Seitenleiste. ')}
                <button
                  type="button"
                  className="vs-link cursor-pointer"
                  onClick={() => {
                    navigate(getPath('/docs/customer/support'));
                    onClose();
                  }}
                >
                  {t('Contact support', 'Support kontaktieren')}
                </button>
              </p>
            </div>
          ) : (
            <ul id={listboxId} role="listbox" aria-label={t('Search results', 'Suchergebnisse')} className="divide-y divide-[var(--line)]">
              {results.map((match, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <li
                    id={`docs-search-option-${idx}`}
                    key={`${match.article.id}-${match.matchedSection?.id ?? 'page'}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(match)}
                    onMouseMove={() => setSelectedIndex(idx)}
                    className={`px-4 py-3 cursor-pointer ${isSelected ? 'bg-[var(--bg-hover)]' : ''}`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        {match.matchedSection ? (
                          <Hash aria-hidden="true" className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                        ) : (
                          <FileText aria-hidden="true" className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                        )}
                        <span className="text-[14px] font-medium text-[var(--fg)] truncate">
                          <HighlightText text={match.article.title} query={query} />
                          {match.matchedSection && (
                            <span className="font-normal text-[var(--fg-secondary)]">
                              {' / '}
                              <HighlightText text={match.matchedSection.title} query={query} />
                            </span>
                          )}
                        </span>
                      </div>
                      <span className="text-xs text-[var(--fg-secondary)] shrink-0">{match.article.category}</span>
                    </div>
                    <p className="mt-1 pl-5.5 text-[13px] leading-relaxed text-[var(--fg-secondary)] line-clamp-2">
                      <HighlightText text={match.matchSnippet} query={query} />
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="hidden sm:flex items-center justify-between px-4 h-10 border-t border-[var(--line)] text-xs text-[var(--fg-secondary)]">
          <span className="flex gap-4">
            <span>↑ ↓ {t('to move', 'auswählen')}</span>
            <span>↵ {t('to open', 'öffnen')}</span>
          </span>
          <span>Esc {t('to close', 'schließen')}</span>
        </div>
      </div>
    </div>
  );
};
