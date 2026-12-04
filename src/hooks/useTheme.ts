import { useState, useEffect, useCallback } from 'react';

const THEME_STORAGE_KEY = 'vs-theme';
const THEME_EVENT = 'vs-theme-change';

export function getInitialDark(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light') return false;
    if (saved === 'dark') return true;
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: light)').matches
    ) {
      return false;
    }
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('light')) {
    return false;
  }
  return true;
}

export function applyDark(dark: boolean) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(dark ? 'dark' : 'light');
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  try {
    localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
  } catch {
    // Ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<boolean>(THEME_EVENT, { detail: dark }));
  }
}

function syncThemeClassesOnly(dark: boolean) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(dark ? 'dark' : 'light');
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  const metaColor = dark ? '#000000' : '#FFFFFF';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', metaColor);
  document.querySelector('meta[name="msapplication-TileColor"]')?.setAttribute('content', metaColor);
}

export function useTheme() {
  const [isDark, setIsDark] = useState<boolean>(getInitialDark);

  useEffect(() => {
    syncThemeClassesOnly(isDark);
  }, [isDark]);

  useEffect(() => {
    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') {
        setIsDark(detail);
      } else {
        setIsDark(getInitialDark());
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        setIsDark(getInitialDark());
      }
    };

    let mediaQuery: MediaQueryList | null = null;
    const handleMediaChange = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem(THEME_STORAGE_KEY)) {
          const nextDark = !e.matches;
          syncThemeClassesOnly(nextDark);
          setIsDark(nextDark);
        }
      } catch {
        // Ignore storage errors
      }
    };

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleMediaChange);
      }
    }

    window.addEventListener(THEME_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
      if (mediaQuery && typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleMediaChange);
      }
    };
  }, []);

  const setTheme = useCallback((mode: 'dark' | 'light') => {
    const nextDark = mode === 'dark';
    applyDark(nextDark);
    setIsDark(nextDark);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  return { isDark, theme: isDark ? ('dark' as const) : ('light' as const), setTheme, toggleTheme };
}
