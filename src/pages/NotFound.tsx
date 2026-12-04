import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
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
      className="relative flex-1 flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] overflow-hidden px-6 pt-24 pb-20 bg-[#000000] text-[#FAFAFA] [--bg:#000000] [--bg-surface:#07050D] [--bg-elevated:#0E0A18] [--bg-hover:#161026] [--fg:#FAFAFA] [--fg-secondary:#D4D4D8] [--fg-muted:#A1A1AA] [--fg-faint:#71717A] [--line:rgba(255,255,255,0.12)] [--line-strong:rgba(157,123,255,0.34)] [--cta-bg:#FAFAFA] [--cta-fg:#000000] [--cta-hover:#E4E4E7]"
    >
      {/* Full-viewport cosmic purple surrounding aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 58% at 50% 34%, rgba(129, 82, 245, 0.22) 0%, rgba(105, 59, 208, 0.11) 38%, rgba(46, 16, 101, 0.05) 68%, rgba(0, 0, 0, 0) 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-3xl mx-auto flex flex-col items-center text-center">
        {/* Interactive Black Hole with Purple Surrounding Lensing Halo */}
        <NotFoundBlackHoleScene requestedPath={location.pathname || '/'} isDe={isDe} />

        {/* Requested Copy & Attempted Path */}
        <div className="mt-2 sm:mt-4 flex flex-col items-center">
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#FAFAFA]">
            {isDe ? '404 Seite nicht gefunden' : '404 Page not found'}
          </h1>

          <p className="mt-3 text-base sm:text-lg text-[#C4B5FD]/85 max-w-[44ch]">
            {isDe ? 'Ein Schwarzes Loch hat sie wohl verschluckt...' : 'A black hole might got it...'}
          </p>

          <div className="mt-6 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#8152F5]/35 bg-[#8152F5]/10 font-mono text-xs text-[#DDD6FE] max-w-full overflow-hidden">
            <Sparkles className="w-3.5 h-3.5 text-[#9D7BFF] shrink-0" />
            <span className="truncate">{location.pathname || '/'}</span>
          </div>

          <p className="mt-3 font-mono text-[11px] text-[#71717A]">
            {isDe
              ? 'Maus bewegen zum Neigen · Klicken für mehr Materie'
              : 'Move pointer to warp orbit · Click to feed particles'}
          </p>

          {/* Primary Recovery Actions */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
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

          {/* Discrete Quick Links */}
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
            <span className="font-mono uppercase tracking-wider text-[#71717A]">
              {isDe ? 'Schnellzugriff:' : 'Try instead:'}
            </span>
            {quickDestinations.map((dest) => (
              <LocaleLink
                key={dest.to}
                to={dest.to}
                className="text-[#D4D4D8] hover:text-white underline underline-offset-4 transition-colors"
              >
                {dest.label}
              </LocaleLink>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
