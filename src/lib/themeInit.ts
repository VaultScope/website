try {
  const stored = localStorage.getItem('vs-theme');
  let theme: 'dark' | 'light' = 'dark';
  if (stored === 'light' || stored === 'dark') {
    theme = stored;
  } else if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  ) {
    theme = 'light';
  }
  document.documentElement.classList.remove('dark', 'light');
  document.documentElement.classList.add(theme);
  document.documentElement.setAttribute('data-theme', theme);
  const metaColor = theme === 'light' ? '#FFFFFF' : '#000000';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', metaColor);
} catch {
  document.documentElement.classList.add('dark');
  document.documentElement.setAttribute('data-theme', 'dark');
}

export {};
