import { beforeEach, describe, expect, it } from 'vitest';
import { say, type Entry } from './activity';

const entry = (action: string, detail: string): Entry => ({ id: '1', area: 'security', action, detail, created_at: '2026-12-27T12:00:00Z' });

describe('say', () => {
  beforeEach(() => window.history.replaceState({}, '', '/dashboard/profile/activity'));

  // The API's own words: `finish_customer_login` in crates/api/src/routes/auth.rs.
  it('tells a sign-in with a passkey from one with a password', () => {
    const password = say(entry('login', 'Customer login by demo@example.com')).join('');
    const passkey = say(entry('login', 'Customer login by demo@example.com (passkey)')).join('');
    expect(passkey).toBe('Signed in with a passkey');
    expect(password).not.toContain('passkey');
  });
});
