import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { api } from './api';
import { getStoredClaims, logout } from './auth';
import { demo, recent } from './demo';

const at = (path: string) => window.history.replaceState(null, '', path);
beforeEach(() => {
  localStorage.setItem('vs_claims', JSON.stringify({ sub: 'me', email: 'me@example.org', exp: 9_999_999_999, audience: 'storefront' }));
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]')));
});
afterEach(() => {
  at('/');
  demo();
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('is open in the dashboard only, until it is left', () => {
  at('/dashboard');
  expect(demo()).toBe(false);
  at('/de/dashboard?demo');
  expect(getStoredClaims()?.sub).toBe('demo');
  at('/dashboard/odp');
  expect(demo()).toBe(true);
  at('/dashboards');
  expect(demo()).toBe(false);
  at('/dashboard');
  expect(getStoredClaims()?.sub).toBe('me');
  at('/dashboard#impersonate_code=x');
  expect(demo()).toBe(false);
});

it('never asks the API about an account, and changes nothing', async () => {
  at('/dashboard?demo');
  expect(await api.get<unknown[]>('/storefront/services')).not.toHaveLength(0);
  await expect(api.post('/storefront/services/x/stop')).rejects.toThrow('Nothing can be changed here');
  await expect(api.get('/storefront/nothing')).rejects.toMatchObject({ status: 404 });
  expect(fetch).not.toHaveBeenCalled();
  await api.get('/storefront/catalog');
  expect(vi.mocked(fetch).mock.calls[0][1]).toMatchObject({ credentials: 'omit' });
});

it('leaves the session of whoever looks at it alone', () => {
  at('/dashboard?demo');
  logout();
  expect(demo()).toBe(false);
  expect(getStoredClaims()?.sub).toBe('me');
  expect(fetch).not.toHaveBeenCalled();
});

it('moves the times of the recording to now', () => {
  const text = JSON.stringify({ at: '2026-01-01T12:00:00Z', answers: { a: [{ seen: '2026-01-01T11:59:00.000Z', due: '2026-01-10', ip: '2026-01-01T' }] } });
  expect(recent(text, Date.parse('2026-01-11T13:00:00Z')).a).toEqual([{ seen: '2026-01-11T12:59:00.000Z', due: '2026-01-20', ip: '2026-01-01T' }]);
});
