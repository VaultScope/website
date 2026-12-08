import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Locale helper for documentation pages. The URL decides the language
 * (`/de/*` is German), matching the rest of the storefront.
 */
export function useDocsLocale() {
  const { pathname } = useLocation();
  const de = pathname === '/de' || pathname.startsWith('/de/');
  const lang: 'en' | 'de' = de ? 'de' : 'en';
  const t = (enText: string, deText: string) => (de ? deText : enText);
  const path = (p: string) => (de ? `/de${p === '/' ? '' : p}` : p);
  return { de, lang, t, path };
}

/** Sets the document title for a docs page in the active language. */
export function useDocsTitle(enTitle: string, deTitle?: string) {
  const { de } = useDocsLocale();
  const title = de && deTitle ? deTitle : enTitle;
  useEffect(() => {
    document.title = title;
  }, [title]);
}
