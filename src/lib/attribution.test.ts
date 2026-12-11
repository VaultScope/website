import { describe, it, expect, beforeEach } from 'vitest';
import { readLanding, rememberAttribution, getAttribution, forgetAttribution, captureVisit } from './attribution';

describe('attribution', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('reads UTM parameters first, then the referrer', () => {
    expect(readLanding('?utm_source=newsletter&utm_medium=email&utm_campaign=spring')).toEqual({
      source: 'newsletter', medium: 'email', campaign: 'spring',
    });
    expect(readLanding('', 'www.reddit.com')).toEqual({ source: 'reddit.com', medium: 'referral' });
    expect(readLanding('')).toBeNull();
  });

  it('keeps nothing without consent', () => {
    window.history.replaceState({}, '', '/?utm_source=ads');
    captureVisit();
    expect(sessionStorage.length).toBe(0);
    rememberAttribution();
    expect(getAttribution()).toBeUndefined();
  });

  it('keeps the source for the tab once consent is given, and forgets it', () => {
    window.history.replaceState({}, '', '/?utm_source=ads');
    captureVisit();
    localStorage.setItem('vs_consent', JSON.stringify({ status: 'accepted', updatedAt: new Date().toISOString() }));
    rememberAttribution();
    expect(getAttribution()).toEqual({ source: 'ads', medium: undefined, campaign: undefined });
    forgetAttribution();
    expect(getAttribution()).toBeUndefined();
  });
});
