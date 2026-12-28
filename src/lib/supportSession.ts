import { useEffect, useState } from 'react';
import { t } from '../i18n/pair';
import { api } from './api';
import { isAuthenticated, type AuthClaims } from './auth';
import { demo } from './demo';
import { problem } from './problem';

/** Takes the one-time code of a support session out of the address, before anything else sees it. */
function takeCode(): string | null {
  if (typeof window === 'undefined' || !window.location.hash) return null;
  try {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const code = params.get('impersonate_code')?.trim() || null;
    if (code || params.has('impersonate_token')) {
      window.history.replaceState({}, '', window.location.pathname + window.location.search);
    }
    return code;
  } catch {
    return null;
  }
}

/** Whether staff only look at this account. Null outside a support session. */
export function supportMode(): 'look' | 'act' | null {
  if (demo() || localStorage.getItem('vs_impersonating') !== 'true') return null;
  try {
    return String(JSON.parse(localStorage.getItem('vs_claims') ?? '{}').jti ?? '').endsWith(':view') ? 'look' : 'act';
  } catch {
    return 'look';
  }
}

interface Opened {
  claims: AuthClaims & { username?: string };
  username?: string;
  name?: string;
}

let pending: { code: string; answer: Promise<Opened> } | undefined;

/** A code works once. React may start the exchange twice, so the second try waits for the first. */
function exchangeOnce(code: string): Promise<Opened> {
  if (pending?.code !== code) pending = { code, answer: api.post<Opened>('/auth/impersonate/exchange', { code }) };
  return pending.answer;
}

/**
 * Staff open a customer's account from CAMOS with `#impersonate_code=…`. This exchanges the code
 * for a session. `opening` is true until that is through.
 */
export function useSupportSession(): { opening: boolean; error: string | null } {
  const [code, setCode] = useState(takeCode);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    let gone = false;

    const exchange = async () => {
      try {
        const ownSession = isAuthenticated() && localStorage.getItem('vs_impersonating') !== 'true';
        if (
          ownSession &&
          !window.confirm(t('You are signed in with your own account. Sign out of it and open this support session?', 'Sie sind mit Ihrem eigenen Konto angemeldet. Abmelden und diese Support-Sitzung öffnen?'))
        ) {
          return;
        }
        const res = await exchangeOnce(code);
        if (gone) return;
        const claims = res?.claims;
        if (!claims || claims.audience !== 'storefront' || typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()) {
          setError(t('This support session is not valid.', 'Diese Support-Sitzung ist ungültig.'));
          return;
        }
        const username = res.username || claims.username;
        localStorage.removeItem('vs_token');
        localStorage.setItem('vs_impersonating', 'true');
        if (res.name) localStorage.setItem('vs_user_name', res.name);
        if (username) localStorage.setItem('vs_username', username);
        localStorage.setItem('vs_claims', JSON.stringify({ ...claims, username }));
        setError(null);
      } catch (err) {
        if (!gone) setError(problem(err, t('The support session could not be opened.', 'Die Support-Sitzung konnte nicht geöffnet werden.')));
      } finally {
        if (!gone) setCode(null);
      }
    };

    void exchange();
    return () => {
      gone = true;
    };
  }, [code]);

  return { opening: !!code, error };
}
