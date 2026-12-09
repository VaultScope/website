import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { initAnalyticsConsent, setAnalyticsConsent, trackPageView } from './analytics';

describe('analytics consent sensitive route guard', () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = '';
    delete window.dataLayer;
    delete window.gtag;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState({}, '', '/');
  });

  it('never initializes gtag or loads GTM on sensitive dashboard/auth routes even if accepted', () => {
    localStorage.setItem('vs_consent', JSON.stringify({ status: 'accepted', updatedAt: '2026-01-01T00:00:00Z' }));

    for (const sensitivePath of [
      '/dashboard',
      '/de/dashboard/billing',
      '/login',
      '/de/login',
      '/register',
      '/verify-email/abc',
      '/reset-password',
      '/de/reset-password',
    ]) {
      window.history.replaceState({}, '', sensitivePath);
      delete window.dataLayer;
      delete window.gtag;

      initAnalyticsConsent();
      expect(window.dataLayer).toBeUndefined();
      expect(document.querySelectorAll('script[data-gtm-id]').length).toBe(0);

      setAnalyticsConsent('accepted');
      expect(window.dataLayer).toBeUndefined();
      expect(document.querySelectorAll('script[data-gtm-id]').length).toBe(0);
    }
  });

  it('grants consent via dataLayer only on non-sensitive marketing routes', () => {
    window.history.replaceState({}, '', '/infrastructure/storage');
    window.dataLayer = [];

    setAnalyticsConsent('accepted');
    expect(window.dataLayer.length).toBeGreaterThan(0);
  });

  it('initializes consent mode when navigating from cold sensitive route to marketing route', () => {
    localStorage.setItem('vs_consent', JSON.stringify({ status: 'accepted', updatedAt: '2026-01-01T00:00:00Z' }));
    window.history.replaceState({}, '', '/login');
    initAnalyticsConsent();
    expect(window.dataLayer).toBeUndefined();

    window.history.replaceState({}, '', '/');
    trackPageView('/');
    expect(window.dataLayer).toBeDefined();
    expect(window.dataLayer!.length).toBeGreaterThan(0);
  });
});
