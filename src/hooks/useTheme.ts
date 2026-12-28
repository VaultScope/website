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

export type Mode = 'dark' | 'light' | 'system';

/** What was chosen. Without a choice the device decides. */
export function getMode(): Mode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function applyDark(dark: boolean, chosen = true) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(dark ? 'dark' : 'light');
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  try {
    if (chosen) localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
    else localStorage.removeItem(THEME_STORAGE_KEY);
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
  const [mode, setMode] = useState<Mode>(getMode);

  useEffect(() => {
    syncThemeClassesOnly(isDark);
  }, [isDark]);

  useEffect(() => {
    const handleSync = (e: Event) => {
      setMode(getMode());
      const detail = (e as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') {
        setIsDark(detail);
      } else {
        setIsDark(getInitialDark());
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        setMode(getMode());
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

  const setTheme = useCallback((next: Mode) => {
    const nextDark = next === 'system' ? !window.matchMedia?.('(prefers-color-scheme: light)').matches : next === 'dark';
    applyDark(nextDark, next !== 'system');
    setMode(next);
    setIsDark(nextDark);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  return { isDark, mode, theme: isDark ? ('dark' as const) : ('light' as const), setTheme, toggleTheme };
}
