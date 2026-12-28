import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { useLocation } from 'react-router-dom';
import { Btn } from '../components/site';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';

// The scene comes with a large library for 3D, which no other page needs.
const NotFoundBlackHoleScene = lazy((): Promise<{ default: ComponentType<{ isDe: boolean }> }> => import('../components/NotFoundBlackHoleScene').then((m) => ({ default: m.NotFoundBlackHoleScene })).catch(() => ({ default: () => null })));

export const NotFound = () => {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const location = useLocation();

  useEffect(() => {
    document.title = '404 — VaultScope';
  }, []);

  const quickDestinations = [
    { label: isDe ? 'One-Click Deploy (OCD)' : 'One-Click Deploy (OCD)', to: '/deploy' },
    { label: isDe ? 'Infrastruktur' : 'Infrastructure', to: '/infrastructure' },
    { label: isDe ? 'Dokumentation' : 'Documentation', to: 'https://docs.vaultscope.de' },
  ];

  return (
    <div
      className="relative flex-1 flex flex-col items-center justify-end min-h-[calc(100dvh-4rem)] overflow-hidden px-5 sm:px-6 pt-56 sm:pt-72 lg:pt-80 pb-12 sm:pb-14 bg-[var(--bg)] text-[var(--fg)] transition-colors duration-200"
    >
      {/* Full-bleed raymarched Schwarzschild Black Hole background (light & dark theme adaptive, zero cutting borders) */}
      <Suspense><NotFoundBlackHoleScene isDe={isDe} /></Suspense>

      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center text-center mt-14 sm:mt-20">
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[var(--fg)] dark:drop-shadow-[0_2px_20px_rgba(0,0,0,0.9)]">
          {isDe ? '404 Seite nicht gefunden' : '404 Page not found'}
        </h1>

        <p className="mt-3 text-base sm:text-lg text-[var(--link)] max-w-[44ch]">
          {isDe ? 'Ein Schwarzes Loch hat sie wohl verschluckt …' : 'A black hole might have got it…'}
        </p>

        {/* Attempted Route Badge */}
        <div className="mt-5 inline-flex items-center px-5 py-2 rounded-full bg-[var(--soft,var(--bg-input))] font-mono text-[15px] text-[var(--fg)] max-w-full overflow-hidden">
          <span className="truncate">{location.pathname || '/'}</span>
        </div>

        {/* Primary Recovery Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Btn href="/">{isDe ? 'Zur Startseite' : 'Go Home'}</Btn>
          <Btn soft href="/company/contact/">{isDe ? 'Kontakt' : 'Contact Us'}</Btn>
        </div>

        {/* Discrete Quick Links */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[16px]">
          <span className="text-[var(--fg-secondary)]">
            {isDe ? 'Schnellzugriff:' : 'Try instead:'}
          </span>
          {quickDestinations.map((dest) => (
            <LocaleLink
              key={dest.to}
              to={dest.to}
              className="vs-link font-medium"
            >
              {dest.label}
            </LocaleLink>
          ))}
        </div>
      </div>
    </div>
  );
};
