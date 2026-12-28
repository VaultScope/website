import { afterEach, describe, expect, it, vi } from 'vitest';
import { signInWithPasskey, isPasskeyCancel, suggestPasskeyName } from './passkeys';

vi.mock('@simplewebauthn/browser', async (original) => ({
  ...(await original<object>()),
  browserSupportsWebAuthnAutofill: async () => true,
  startAuthentication: async () => {
    throw new DOMException('The operation is insecure.', 'SecurityError');
  },
}));

afterEach(() => vi.restoreAllMocks());

describe('signInWithPasskey', () => {
  it('stays quiet when the suggestions cannot be prepared, but not when the user asked', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 503, json: async () => ({ error: 'Unavailable' }) } as Response);
    await expect(signInWithPasskey(true)).resolves.toBeNull();
    await expect(signInWithPasskey()).rejects.toThrow('Unavailable');
  });

  it('stays quiet when the browser refuses to wait for a choice', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, status: 200, json: async () => ({ challenge_id: '1', options: {} }) } as Response);
    await expect(signInWithPasskey(true)).resolves.toBeNull();
    await expect(signInWithPasskey()).rejects.toThrow('insecure');
  });
});

describe('passkey helpers', () => {
  it('names the device and recognises a closed dialog', () => {
    expect(suggestPasskeyName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('iPhone');
    expect(suggestPasskeyName('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows');
    expect(isPasskeyCancel(Object.assign(new Error(), { name: 'AbortError' }))).toBe(true);
    expect(isPasskeyCancel(new Error('server said no'))).toBe(false);
  });
});
