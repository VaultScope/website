import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '../components/Shared';
import { NotFoundBlackHoleScene } from '../components/NotFoundBlackHoleScene';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';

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
    { label: isDe ? 'Dokumentation' : 'Documentation', to: '/docs' },
  ];

  return (
    <div
      className="relative flex-1 flex flex-col items-center justify-end min-h-[calc(100dvh-4rem)] overflow-hidden px-5 sm:px-6 pt-56 sm:pt-72 lg:pt-80 pb-12 sm:pb-14 bg-[var(--bg)] text-[var(--fg)] transition-colors duration-200"
    >
      {/* Full-bleed raymarched Schwarzschild Black Hole background (light & dark theme adaptive, zero cutting borders) */}
      <NotFoundBlackHoleScene isDe={isDe} />

      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center text-center mt-14 sm:mt-20">
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[var(--fg)] dark:drop-shadow-[0_2px_20px_rgba(0,0,0,0.9)]">
          {isDe ? '404 Seite nicht gefunden' : '404 Page not found'}
        </h1>

        <p className="mt-3 text-base sm:text-lg text-[var(--accent-bright)] max-w-[44ch] dark:drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)]">
          {isDe ? 'Ein Schwarzes Loch hat sie wohl verschluckt...' : 'A black hole might got it...'}
        </p>

        {/* Attempted Route Badge */}
        <div className="mt-5 inline-flex items-center px-3.5 py-1.5 rounded-[var(--radius-xs)] vs-squircle border border-[var(--accent-border)] bg-[var(--bg-elevated)] font-mono text-xs text-[var(--fg)] max-w-full overflow-hidden">
          <span className="truncate">{location.pathname || '/'}</span>
        </div>

        {/* Primary Recovery Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
          <LocaleLink to="/" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto">
              <span>{isDe ? 'Zur Startseite' : 'Go Home'}</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </LocaleLink>
          <LocaleLink to="/company/contact/" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto">
              {isDe ? 'Kontakt' : 'Contact Us'}
            </Button>
          </LocaleLink>
        </div>

        {/* Discrete Quick Links */}
        <div className="mt-8 pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
          <span className="font-mono uppercase tracking-wider text-[var(--fg-faint)]">
            {isDe ? 'Schnellzugriff:' : 'Try instead:'}
          </span>
          {quickDestinations.map((dest) => (
            <LocaleLink
              key={dest.to}
              to={dest.to}
              className="text-[var(--fg-secondary)] hover:text-[var(--fg)] underline underline-offset-4 transition-colors"
            >
              {dest.label}
            </LocaleLink>
          ))}
        </div>
      </div>
    </div>
  );
};
