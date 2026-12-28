/**
 * Passkeys (see VaultScope-API `routes/passkeys.rs`). The server sends standard WebAuthn
 * options; @simplewebauthn/browser turns them into the browser dialog and back into JSON.
 */
import {
  startAuthentication,
  startRegistration,
  browserSupportsWebAuthn,
  browserSupportsWebAuthnAutofill,
  WebAuthnAbortService,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';
import { api } from './api';

export interface PasskeyInfo {
  id: string;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

interface Ceremony<T> {
  challenge_id: string;
  options: T;
}

const API_BASE =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'vaultscope.de' || window.location.hostname.endsWith('.vaultscope.de'))
    ? '/api'
    : (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:3000/api';

export const passkeysSupported = () => browserSupportsWebAuthn();

/** True when the user closed the browser dialog or it timed out: show nothing. */
export function isPasskeyCancel(err: unknown): boolean {
  const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
  return name === 'NotAllowedError' || name === 'AbortError';
}

async function postJson<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Passkey sign-in failed (${res.status})`);
  return data as T;
}

/**
 * Signs in with a passkey. With `autofill`, waits for the user to pick a passkey from the
 * username field's suggestions instead of opening a dialog. Resolves to the same response
 * as a password sign-in.
 */
export async function signInWithPasskey<T>(autofill = false): Promise<T | null> {
  if (autofill && !(await browserSupportsWebAuthnAutofill())) return null;
  const start = await postJson<Ceremony<PublicKeyCredentialRequestOptionsJSON>>('/auth/passkey/login/start').catch((err) => {
    // Nobody asked for the suggestions yet, so there is nothing to report.
    if (autofill) return null;
    throw err;
  });
  if (!start) return null;
  const credential = await startAuthentication({ optionsJSON: start.options, useBrowserAutofill: autofill }).catch((err) => {
    // The same goes for a browser that refuses to wait for a choice.
    if (autofill) return null;
    throw err;
  });
  if (!credential) return null;
  return postJson<T>('/auth/passkey/login/finish', { challenge_id: start.challenge_id, credential });
}

/** Stops a waiting autofill request (e.g. when the page closes). */
export function cancelPasskeyRequest() {
  WebAuthnAbortService.cancelCeremony();
}

export const listPasskeys = () => api.get<PasskeyInfo[]>('/storefront/profile/passkeys');

export async function addPasskey(currentPassword: string, name: string): Promise<PasskeyInfo> {
  const start = await api.post<Ceremony<PublicKeyCredentialCreationOptionsJSON>>(
    '/storefront/profile/passkeys/register/start',
    { current_password: currentPassword },
  );
  const credential = await startRegistration({ optionsJSON: start.options });
  return api.post<PasskeyInfo>('/storefront/profile/passkeys/register/finish', {
    challenge_id: start.challenge_id,
    name,
    credential,
  });
}

export const removePasskey = (id: string) => api.delete<{ ok: boolean }>(`/storefront/profile/passkeys/${id}`);

/** A default name for a new passkey from the device, e.g. "Windows", "iPhone". */
export function suggestPasskeyName(ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''): string {
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) return 'Android';
  if (/Mac OS X/.test(ua)) return 'Mac';
  if (/Windows/.test(ua)) return 'Windows';
  if (/Linux/.test(ua)) return 'Linux';
  return 'Passkey';
}
