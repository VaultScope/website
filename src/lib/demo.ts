import { t } from '../i18n/pair';
import { Told } from './httpError';

/**
 * The example account. It opens at `/dashboard?demo`, in this tab only, and ends when the dashboard
 * is left. Its answers were recorded from the test copy (`demo/account.json`), so nothing in it
 * reaches the API, and nothing can be changed. Prices and products come from the live catalogue.
 */

const KEY = 'vs_demo';
const PUBLIC = /^\/storefront\/(catalog|config|ocd\/(apps|games)|forum|blog)(\/|\?|$)/;

/** Whoever looks around there. Never expires, and works nowhere: it holds no token. */
export const DEMO_CLAIMS = { sub: 'demo', email: 'robin@example.com', role: 'customer', audience: 'storefront' as const, iat: 0, exp: 32_503_680_000, username: 'demo', name: 'Robin Hartmann' };

export function demo(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    // Opening a customer's account from CAMOS ends it, too.
    if (!/^(\/de)?\/dashboard(\/|$)/.test(window.location.pathname) || window.location.hash.startsWith('#impersonate_code')) {
      sessionStorage.removeItem(KEY);
      return false;
    }
    if (new URLSearchParams(window.location.search).has('demo')) sessionStorage.setItem(KEY, '1');
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function leaveDemo() {
  // The address would open it again at once.
  if (window.location.search) window.history.replaceState(window.history.state, '', window.location.pathname);
  sessionStorage.removeItem(KEY);
}

export const noFiles = () => t('The example account has no files to download.', 'Im Beispielkonto gibt es keine Dateien zum Herunterladen.');

const DAY = 86_400_000;

/** The recording, as if it had been made just now. */
export function recent(text: string, now = Date.now()): Record<string, unknown> {
  const { at, answers } = JSON.parse(text) as { at: string; answers: Record<string, unknown> };
  const gone = now - Date.parse(at);
  const days = Math.floor(gone / DAY) * DAY;
  return JSON.parse(JSON.stringify(answers), (_, value) => {
    if (typeof value !== 'string') return value;
    if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(value)) return new Date(Date.parse(value) + gone).toISOString();
    if (/^\d{4}-\d\d-\d\d$/.test(value)) return new Date(Date.parse(value) + days).toISOString().slice(0, 10);
    return value;
  });
}

let recording: Promise<Record<string, unknown>> | undefined;

/** Undefined for what anyone may read: the API answers that itself. */
export function demoAnswer(path: string, method = 'GET'): Promise<unknown> | undefined {
  if (method !== 'GET') return Promise.reject(new Told(t('This is an example account. Nothing can be changed here.', 'Das ist ein Beispielkonto. Hier lässt sich nichts ändern.')));
  if (PUBLIC.test(path)) return undefined;
  recording ??= import('../demo/account.json?raw').then((file) => recent(file.default));
  return recording.then((answers) => {
    if (path in answers) return structuredClone(answers[path]);
    if (import.meta.env.DEV) console.warn(`The example account has no answer for ${path}`);
    throw Object.assign(new Told(t('This isn’t part of the example account.', 'Das gehört nicht zum Beispielkonto.')), { status: 404 });
  });
}
