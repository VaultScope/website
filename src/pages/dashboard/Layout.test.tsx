import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../../components/Toast';
import { DashboardLayout } from './Layout';

function renderLayout(initialEntry = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}><ToastProvider>
      <Routes>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<div>Dashboard Content</div>} />
        </Route>
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </ToastProvider></MemoryRouter>,
  );
}

describe('DashboardLayout auth & session hygiene', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('handles malformed JSON in vs_claims safely without crashing and blocks dashboard', () => {
    localStorage.setItem('vs_token', 'some-token');
    localStorage.setItem('vs_claims', '{not-valid-json');

    renderLayout();

    expect(screen.getByRole('heading', { name: 'Sign in to continue' })).toBeDefined();
    expect(screen.queryByText('Dashboard Content')).toBeNull();
  });

  it('rejects expired claims even when vs_token exists and clears auth storage', () => {
    localStorage.setItem('vs_token', 'expired-jwt');
    localStorage.setItem(
      'vs_claims',
      JSON.stringify({
        sub: 'u1',
        email: 'user@example.com',
        role: 'customer',
        audience: 'storefront',
        exp: Math.floor(Date.now() / 1000) - 60,
        iat: Math.floor(Date.now() / 1000) - 3600,
      }),
    );

    renderLayout();

    expect(screen.getByRole('heading', { name: 'Sign in to continue' })).toBeDefined();
    expect(screen.queryByText('Dashboard Content')).toBeNull();
    expect(localStorage.getItem('vs_token')).toBeNull();
  });

  it('renders outlet for valid session and clears all auth keys via unified logout', () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, json: async () => ({}) } as Response);

    localStorage.setItem('vs_token', 'valid-jwt');
    localStorage.setItem('vs_user_name', 'User');
    localStorage.setItem('vs_username', 'user1');
    localStorage.setItem('vs_preview_mode', '1');
    sessionStorage.setItem('vs_redirect', '/dashboard');
    localStorage.setItem(
      'vs_claims',
      JSON.stringify({
        sub: 'u1',
        email: 'user@example.com',
        username: 'user1',
        role: 'customer',
        audience: 'storefront',
        exp: Math.floor(Date.now() / 1000) + 3600,
        iat: Math.floor(Date.now() / 1000),
      }),
    );

    renderLayout();

    expect(screen.getByText('Dashboard Content')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/auth/logout'),
      expect.objectContaining({ method: 'POST' }),
    );
    expect(localStorage.getItem('vs_token')).toBeNull();
    expect(localStorage.getItem('vs_claims')).toBeNull();
    expect(localStorage.getItem('vs_user_name')).toBeNull();
    expect(localStorage.getItem('vs_username')).toBeNull();
    expect(localStorage.getItem('vs_preview_mode')).toBeNull();
    expect(sessionStorage.getItem('vs_redirect')).toBeNull();
    expect(screen.getByText('Login Page')).toBeDefined();
  });

  it('strips impersonate_code hash immediately and exchanges it via POST without reading raw hash JWTs', async () => {
    window.history.replaceState({}, '', '/dashboard#impersonate_code=abc1234567890abcdef');

    const expFuture = Math.floor(Date.now() / 1000) + 3600;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        token: 'exchanged.jwt.token',
        username: 'client1',
        name: 'Client One',
        claims: {
          sub: 'u-imp',
          email: 'client1@example.com',
          username: 'client1',
          role: 'customer',
          audience: 'storefront',
          exp: expFuture,
          iat: Math.floor(Date.now() / 1000),
        },
      }),
    } as Response);

    renderLayout();

    expect(window.location.hash).toBe('');
    await screen.findByText('Dashboard Content');
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/auth/impersonate/exchange'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ code: 'abc1234567890abcdef' }),
      }),
    );
    expect(localStorage.getItem('vs_token')).toBeNull();
    expect(JSON.parse(localStorage.getItem('vs_claims') || '{}').sub).toBe('u-imp');
    expect(localStorage.getItem('vs_impersonating')).toBe('true');
  });

  it('collapses the navigation to icons that keep their names, and remembers it', () => {
    localStorage.setItem('vs_token', 'valid-jwt');
    localStorage.setItem(
      'vs_claims',
      JSON.stringify({
        sub: 'u1',
        email: 'user@example.com',
        username: 'user1',
        role: 'customer',
        audience: 'storefront',
        exp: Math.floor(Date.now() / 1000) + 3600,
        iat: Math.floor(Date.now() / 1000),
      }),
    );

    renderLayout();

    const shell = document.querySelector('.d-shell')!;
    expect(shell.hasAttribute('data-slim')).toBe(false);
    expect(screen.getByRole('link', { name: 'API keys' }).title).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Collapse the navigation', expanded: true }));
    expect(localStorage.getItem('vs_dashboard_sidebar_collapsed')).toBe('true');
    expect(shell.hasAttribute('data-slim')).toBe(true);
    expect(screen.getByRole('link', { name: 'API keys' }).title).toBe('API keys');

    fireEvent.click(screen.getByRole('button', { name: 'Expand the navigation', expanded: false }));
    expect(localStorage.getItem('vs_dashboard_sidebar_collapsed')).toBe('false');
    expect(shell.hasAttribute('data-slim')).toBe(false);
  });
});

describe('DashboardLayout navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('vs_claims', JSON.stringify({ sub: 'u1', email: 'a@b.de', role: 'customer', audience: 'storefront', exp: Math.floor(Date.now() / 1000) + 3600 }));
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, status: 200, headers: new Headers(), json: async () => [] } as Response);
  });
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['profile', 'Account'],
    ['profile/mfa', 'Security'],
    ['profile/activity', 'Activity'],
    ['profile/logs', 'Activity'],
  ])('marks where /dashboard/%s is', (path, name) => {
    render(
      <MemoryRouter initialEntries={[`/dashboard/${path}`]}><ToastProvider>
        <Routes>
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route path="*" element={<div />} />
          </Route>
        </Routes>
      </ToastProvider></MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: 'Dashboard' });
    const current = [...nav.querySelectorAll('[aria-current="page"]')].map((a) => a.textContent);
    expect(current).toEqual([name]);
  });
});
