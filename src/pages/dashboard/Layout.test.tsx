import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from './Layout';

function renderLayout(initialEntry = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<div>Dashboard Content</div>} />
        </Route>
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>,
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

    fireEvent.click(screen.getByLabelText('Sign out'));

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

  it('toggles left sidebar collapse state and renders hover tooltips when collapsed', () => {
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

    const sidebar = screen.getByLabelText('Dashboard sidebar');
    expect(sidebar.className).toContain('w-56');
    expect(screen.getByRole('link', { name: 'API' })).toBeDefined();

    fireEvent.click(screen.getByLabelText('Collapse sidebar'));
    expect(localStorage.getItem('vs_dashboard_sidebar_collapsed')).toBe('true');
    expect(sidebar.className).toContain('w-16');
    expect(screen.getByRole('tooltip', { name: 'API' })).toBeDefined();

    fireEvent.click(screen.getByLabelText('Expand sidebar'));
    expect(localStorage.getItem('vs_dashboard_sidebar_collapsed')).toBe('false');
    expect(sidebar.className).toContain('w-56');
  });
});
