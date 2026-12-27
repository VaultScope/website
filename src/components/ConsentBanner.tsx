import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import {
  getStoredConsent,
  setAnalyticsConsent,
  OPEN_CONSENT_EVENT,
  trackPageView,
} from '../lib/analytics';
import { rememberAttribution, forgetAttribution } from '../lib/attribution';

export function ConsentBanner() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = getStoredConsent();
    if (!existing) {
      setVisible(true);
    }

    const handleOpen = () => setVisible(true);
    window.addEventListener(OPEN_CONSENT_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, handleOpen);
  }, []);

  if (!visible) return null;

  const handleChoice = (status: 'accepted' | 'rejected') => {
    setAnalyticsConsent(status);
    setVisible(false);
    if (status === 'accepted') rememberAttribution();
    else forgetAttribution();
    if (status === 'accepted') {
      trackPageView(window.location.pathname + window.location.search, document.title);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={isDe ? 'Datenschutz- und Cookie-Einstellungen' : 'Privacy and Cookie Settings'}
      className="s-consent fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-[var(--radius-lg)] vs-squircle border border-[var(--line-strong)] bg-[var(--bg-elevated)] p-5 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <h2 className="text-xs font-semibold text-[var(--fg)]">
          {isDe ? 'Datenschutz & Analyse' : 'Privacy & Analytics'}
        </h2>
        {getStoredConsent() && (
          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label={isDe ? 'Schließen' : 'Close'}
            className="text-[var(--fg-faint)] hover:text-[var(--fg)] p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="text-xs text-[var(--fg-secondary)] leading-relaxed mb-4">
        {isDe ? (
          <>
            Wir verwenden technisch notwendigen Speicher für Portal-Funktionen und zählen Besuche anonym ohne Cookies. Mit Ihrer Einwilligung merken wir uns zusätzlich für diesen Tab, über welche Kampagne Sie kamen, und laden Google Tag Manager / Analytics zur Reichweitenmessung. Details in unserer{' '}
            <LocaleLink
              to="/legal/privacy"
              className="underline underline-offset-4 text-[var(--fg)] hover:text-[var(--fg-secondary)]"
            >
              Datenschutzerklärung
            </LocaleLink>
            .
          </>
        ) : (
          <>
            We use strictly necessary storage for core portal features and count visits anonymously without cookies. With your consent, we also remember for this tab which campaign brought you here, and load Google Tag Manager / Analytics to measure traffic. See our{' '}
            <LocaleLink
              to="/legal/privacy"
              className="underline underline-offset-4 text-[var(--fg)] hover:text-[var(--fg-secondary)]"
            >
              Privacy Policy
            </LocaleLink>
            .
          </>
        )}
      </p>

      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => handleChoice('rejected')}
          className="flex-1 h-10 px-3 vs-btn-secondary text-xs"
        >
          {isDe ? 'Nur notwendige' : 'Essential Only'}
        </button>
        <button
          type="button"
          onClick={() => handleChoice('accepted')}
          className="flex-1 h-10 px-3 vs-btn-primary text-xs"
        >
          {isDe ? 'Analyse akzeptieren' : 'Accept Analytics'}
        </button>
      </div>
    </div>
  );
}
