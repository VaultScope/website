import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Link, type LinkProps, useLocation, useNavigate } from 'react-router-dom';
import { en } from './locales/en/index';
import { de } from './locales/de/index';
import { speak } from './pair';

export type Locale = 'en' | 'de';

export interface LanguageContextValue {
  locale: Locale;
  t: typeof en;
  localePath: (path: string) => string;
  switchLocale: (newLocale: Locale) => void;
  stripLocale: (path: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const locales = { en, de } as const;

function getLocaleFromPath(pathname: string): Locale {
  if (pathname === '/de' || pathname.startsWith('/de/')) return 'de';
  return 'en';
}

function stripLocalePath(pathname: string): string {
  if (pathname === '/de') return '/';
  if (pathname.startsWith('/de/')) return pathname.slice(3);
  return pathname;
}

function localizePath(locale: Locale, path: string): string {
  if (path.startsWith('http') || path.startsWith('#') || path.startsWith('mailto:')) return path;
  const clean = stripLocalePath(path);
  if (locale === 'en') return clean;
  return `/de${clean === '/' ? '' : clean}`;
}

/** Addresses that don't tell a language: the account's, and those that only lead there. */
const SILENT = /^\/(dashboard|profile|discord)(\/|$)/;
/** The language of the public page seen last. */
let lastRead: Locale | null = null;
/** The one chosen in the account, or with the switch of the public pages. */
const CHOICE = 'vs_lang';

function chosenLocale(): Locale | null {
  try {
    const kept = localStorage.getItem(CHOICE);
    return kept === 'de' || kept === 'en' ? kept : null;
  } catch {
    return null;
  }
}

const browserLocale = (): Locale => (navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en');

const fallbackContextValue: LanguageContextValue = {
  locale: 'en',
  t: en,
  localePath: (path: string) => localizePath('en', path),
  switchLocale: () => {},
  stripLocale: stripLocalePath,
};

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [chosen, setChosen] = useState(chosenLocale);
  const locale = SILENT.test(location.pathname) ? chosen ?? lastRead ?? browserLocale() : getLocaleFromPath(location.pathname);
  const t = locales[locale];
  speak(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  useEffect(() => {
    if (!SILENT.test(location.pathname)) lastRead = getLocaleFromPath(location.pathname);
  }, [location.pathname]);

  const value = useMemo(() => ({
    locale,
    t,
    localePath: (path: string) => localizePath(locale, path),
    switchLocale: (newLocale: Locale) => {
      try {
        localStorage.setItem(CHOICE, newLocale);
      } catch {
        // Then it holds until the page is loaded again.
      }
      setChosen(newLocale);
      const stripped = stripLocalePath(location.pathname);
      const next = SILENT.test(stripped) ? stripped : localizePath(newLocale, stripped);
      if (next !== location.pathname) navigate(`${next}${location.search}${location.hash}`);
    },
    stripLocale: stripLocalePath,
  }), [locale, t, location.pathname, location.search, location.hash, navigate]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  return ctx ?? fallbackContextValue;
}

export const useTranslation = useLanguage;

export function useLocalePath() {
  const { localePath } = useLanguage();
  return localePath;
}

export function LocaleLink({ to, ...props }: LinkProps) {
  const { localePath } = useLanguage();
  const resolved = typeof to === 'string' ? localePath(to) : to;
  return <Link to={resolved} {...props} />;
}

