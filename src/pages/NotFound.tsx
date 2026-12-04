import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { Button } from '../components/Shared';
import { NotFoundSearchScene } from '../components/NotFoundSearchScene';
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
    <div className="flex-1 flex flex-col items-center justify-center px-6 pt-28 pb-24 bg-[var(--bg)] text-[var(--fg)]">
      <div className="vs-container w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left: Editorial Copy & Recovery Actions */}
        <div className="lg:col-span-6 border-t-2 border-[var(--accent)] pt-8 md:pt-10">
          <div className="flex items-center gap-3 mb-4">
            <p className="font-mono text-xs font-semibold text-[var(--accent-bright)]">
              404
            </p>
            <span className="text-xs font-mono text-[var(--fg-faint)]">
              · {isDe ? 'Route nicht im Index' : 'Unindexed route'}
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-[-0.03em] text-[var(--fg)] mb-4">
            {isDe ? 'Seite nicht gefunden.' : 'Page not found.'}
          </h1>

          <p className="text-sm sm:text-base text-[var(--fg-muted)] leading-relaxed max-w-[46ch] mb-6">
            {isDe
              ? 'Die gesuchte Seite existiert nicht oder wurde verschoben.'
              : "The page you're looking for doesn't exist or has been moved."}
          </p>

          <div className="mb-8 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg-surface)] font-mono text-xs text-[var(--fg-secondary)] max-w-full overflow-hidden">
            <Compass className="w-3.5 h-3.5 text-[var(--accent-bright)] shrink-0" />
            <span className="truncate">{location.pathname || '/'}</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-5 border-t border-[var(--line)]">
            <LocaleLink to="/">
              <Button>
                <span>{isDe ? 'Zur Startseite' : 'Go Home'}</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </LocaleLink>
            <LocaleLink to="/company/contact/">
              <Button variant="outline">{isDe ? 'Kontakt' : 'Contact Us'}</Button>
            </LocaleLink>
          </div>

          {/* Quick Jump Links */}
          <div className="mt-8 pt-6 border-t border-[var(--line)] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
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

        {/* Right: Interactive Animated Scout Search Scene */}
        <div className="lg:col-span-6">
          <NotFoundSearchScene requestedPath={location.pathname || '/'} isDe={isDe} />
        </div>
      </div>
    </div>
  );
};
