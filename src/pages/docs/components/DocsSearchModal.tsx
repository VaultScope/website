import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, X, FileText, Hash } from 'lucide-react';
import { searchDocs, type SearchMatch } from '../search/docsIndex';
import { HighlightText } from './HighlightText';

interface DocsSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const POPULAR_QUERIES = [
  'SFTP Port 2022',
  'Web File Manager',
  'FTHR JSON',
  'FileZilla',
  'WinSCP',
  'Sign In',
  'Two-Factor Authentication',
  'Verify Email',
];

export const DocsSearchModal = ({ isOpen, onClose }: DocsSearchModalProps) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isGerman = location.pathname.startsWith('/de');
  const getPath = (p: string) => (isGerman ? `/de${p}` : p);

  const results: SearchMatch[] = query.trim() ? searchDocs(query) : [];

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results.length > 0 && results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      }
    }
  };

  const handleSelect = (match: SearchMatch) => {
    const targetAnchor = match.matchedSection ? `#${match.matchedSection.id}` : '';
    const searchParam = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
    const targetUrl = getPath(`${match.article.path}${targetAnchor}${searchParam}`);
    navigate(targetUrl);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 sm:pt-28 px-4 not-prose">
      <div
        className="fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search documentation"
        onKeyDown={handleKeyDown}
        className="relative w-full max-w-xl rounded-[var(--radius-lg)] vs-squircle bg-[var(--bg-menu)] border border-[var(--line-control)] shadow-2xl overflow-hidden flex flex-col max-h-[78vh] z-10"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--line)] bg-[var(--bg)]">
          <Search className="w-4 h-4 text-[var(--fg-faint)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search documentation, guides, and APIs..."
            className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--fg-faint)] focus:outline-none"
            aria-label="Search documentation input"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors cursor-pointer"
              aria-label="Clear search query"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-xs font-mono text-[var(--fg-secondary)] bg-[var(--bg-input)] border border-[var(--line)]">
              ESC
            </kbd>
          )}
        </div>

        <div ref={resultsRef} className="overflow-y-auto divide-y divide-[var(--line)]">
          {query.trim() === '' ? (
            <div className="py-5 px-4 space-y-3">
              <p className="text-xs font-medium text-[var(--fg-faint)]">Suggested topics</p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_QUERIES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setQuery(q);
                      inputRef.current?.focus();
                    }}
                    className="px-2.5 py-1 rounded text-xs border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--line-strong)] text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--fg-faint)] space-y-1.5">
              <p className="text-sm font-medium text-[var(--fg)]">No matches found</p>
              <p>
                No documentation pages matched{' '}
                <span className="font-mono text-[var(--fg)]">&ldquo;{query}&rdquo;</span>
              </p>
            </div>
          ) : (
            results.map((match, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={`${match.article.id}-${match.matchedSection?.id || idx}`}
                  onClick={() => handleSelect(match)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-3.5 cursor-pointer transition-colors ${
                    isSelected ? 'bg-[var(--bg-hover)]' : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      {match.matchedSection ? (
                        <Hash className="w-3.5 h-3.5 text-[var(--fg-faint)] shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-[var(--fg-faint)] shrink-0" />
                      )}
                      <h4 className="text-sm font-medium text-[var(--fg)] truncate">
                        <HighlightText text={match.article.title} query={query} />
                      </h4>
                      {match.matchedSection && (
                        <span className="text-xs text-[var(--fg-faint)] truncate">
                          / <HighlightText text={match.matchedSection.title} query={query} />
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[var(--fg-secondary)] shrink-0">
                      {match.article.category}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--fg-secondary)] line-clamp-2 leading-relaxed pl-5.5">
                    <HighlightText text={match.matchSnippet} query={query} />
                  </p>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2.5 border-t border-[var(--line)] bg-[var(--bg)] text-xs text-[var(--fg-secondary)]">
          <div className="flex items-center gap-3">
            <span>↑ ↓ navigate</span>
            <span>↵ open</span>
          </div>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
