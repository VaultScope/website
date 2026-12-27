import { afterEach, describe, expect, it, vi } from 'vitest';
import { signInWithPasskey } from './passkeys';

vi.mock('@simplewebauthn/browser', async (original) => ({
  ...(await original<object>()),
  browserSupportsWebAuthnAutofill: async () => true,
}));

afterEach(() => vi.restoreAllMocks());

describe('signInWithPasskey', () => {
  it('stays quiet when the suggestions cannot be prepared, but not when the user asked', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 503, json: async () => ({ error: 'Unavailable' }) } as Response);
    await expect(signInWithPasskey(true)).resolves.toBeNull();
    await expect(signInWithPasskey()).rejects.toThrow('Unavailable');
  });
});
