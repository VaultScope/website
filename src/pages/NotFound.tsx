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
      className="relative flex-1 flex flex-col items-center justify-end min-h-[calc(100vh-4rem)] overflow-hidden px-6 pt-72 sm:pt-80 pb-14 bg-[#000000] text-[#FAFAFA] [--bg:#000000] [--bg-surface:#07050D] [--bg-elevated:#0E0A18] [--bg-hover:#161026] [--fg:#FAFAFA] [--fg-secondary:#D4D4D8] [--fg-muted:#A1A1AA] [--fg-faint:#71717A] [--line:rgba(255,255,255,0.12)] [--line-strong:rgba(157,123,255,0.34)] [--cta-bg:#FAFAFA] [--cta-fg:#000000] [--cta-hover:#E4E4E7]"
    >
      {/* Full-bleed raymarched Schwarzschild Black Hole background (zero cutting borders) */}
      <NotFoundBlackHoleScene isDe={isDe} />

      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center text-center mt-20 sm:mt-24">
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#FAFAFA] drop-shadow-[0_2px_20px_rgba(0,0,0,0.9)]">
          {isDe ? '404 Seite nicht gefunden' : '404 Page not found'}
        </h1>

        <p className="mt-3 text-base sm:text-lg text-[#C4B5FD]/90 max-w-[44ch] drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)]">
          {isDe ? 'Ein Schwarzes Loch hat sie wohl verschluckt...' : 'A black hole might got it...'}
        </p>

        {/* Attempted Route Badge */}
        <div className="mt-5 inline-flex items-center px-3.5 py-1 rounded-full border border-[#8152F5]/35 bg-[#090512]/80 backdrop-blur-xs font-mono text-xs text-[#DDD6FE] max-w-full overflow-hidden">
          <span className="truncate">{location.pathname || '/'}</span>
        </div>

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
  );
};
