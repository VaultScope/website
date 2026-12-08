import { X } from 'lucide-react';
import { openDocsSearch } from '../search/searchEvents';
import { useDocsLocale } from '../useDocsLocale';

interface SearchHighlightBannerProps {
  query: string;
  onClear: () => void;
}

/** Shown after arriving from docs search: lets the reader return to the search or dismiss. */
export const SearchHighlightBanner = ({ query, onClear }: SearchHighlightBannerProps) => {
  const { t } = useDocsLocale();
  if (!query || !query.trim()) return null;

  return (
    <div className="not-prose mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-[var(--fg-secondary)]">
      <span>
        {t('From your search for', 'Aus Ihrer Suche nach')} <strong className="font-medium text-[var(--fg)]">&ldquo;{query}&rdquo;</strong>
      </span>
      <button type="button" onClick={openDocsSearch} className="vs-link cursor-pointer">
        {t('Search again', 'Erneut suchen')}
      </button>
      <button
        type="button"
        onClick={onClear}
        className="inline-flex items-center gap-1 min-h-[24px] text-[var(--fg-secondary)] hover:text-[var(--fg)] cursor-pointer"
        aria-label={t('Dismiss search note', 'Suchhinweis ausblenden')}
      >
        <X aria-hidden="true" className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
