/**
 * Marketing analytics (see VaultScope-API `analytics.rs`).
 *
 * - On the first page load of a visit, one request counts the visit: UTM parameters,
 *   the referrer's host and the landing path. Nothing is stored on the device and the
 *   API keeps no IP address or identifier, so this needs no consent.
 * - Only with analytics consent, the campaign is kept in sessionStorage (gone when the tab
 *   closes) and sent with sign-up and order, so CAMOS can show which campaign converts.
 */
import { getStoredConsent } from './analytics';

export interface Attribution {
  source: string;
  medium?: string;
  campaign?: string;
}

const KEY = 'vs_attr';
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

let landing: Attribution | null = null;
let counted = false;

function privacySignal(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

function referrerHost(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const host = new URL(document.referrer).hostname;
    return host && host !== window.location.hostname ? host : undefined;
  } catch {
    return undefined;
  }
}

/** Where this visit came from: UTM parameters, otherwise the referring site. */
export function readLanding(search: string, refHost?: string): Attribution | null {
  const p = new URLSearchParams(search);
  const source = p.get('utm_source')?.trim();
  if (source) {
    return {
      source: source.slice(0, 64),
      medium: p.get('utm_medium')?.trim().slice(0, 64) || undefined,
      campaign: p.get('utm_campaign')?.trim().slice(0, 64) || undefined,
    };
  }
  if (refHost) return { source: refHost.replace(/^www\./, '').slice(0, 64), medium: 'referral' };
  return null;
}

/** Counts this visit once per page load and remembers its source if consent was given. */
export function captureVisit(): void {
  if (typeof window === 'undefined' || counted) return;
  counted = true;
  const refHost = referrerHost();
  landing = readLanding(window.location.search, refHost);
  if (getStoredConsent()?.status === 'accepted') rememberAttribution();
  if (privacySignal() || import.meta.env.MODE === 'test') return;
  const p = new URLSearchParams(window.location.search);
  const body = {
    utm_source: p.get('utm_source') || undefined,
    utm_medium: p.get('utm_medium') || undefined,
    utm_campaign: p.get('utm_campaign') || undefined,
    referrer_host: refHost,
    landing: window.location.pathname,
  };
  fetch(`${API_BASE}/analytics/visit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'omit',
    keepalive: true,
  }).catch(() => {});
}

/** After consent: keep the first source of this visit for the open tab. */
export function rememberAttribution(): void {
  if (!landing) return;
  try {
    if (!sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, JSON.stringify(landing));
  } catch {
    // Storage unavailable: nothing is remembered.
  }
}

/** On withdrawn consent: forget it. */
export function forgetAttribution(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** The remembered source, only while analytics consent is given. */
export function getAttribution(): Attribution | undefined {
  if (getStoredConsent()?.status !== 'accepted') return undefined;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return undefined;
    const v = JSON.parse(raw);
    return v && typeof v.source === 'string' ? (v as Attribution) : undefined;
  } catch {
    return undefined;
  }
}
