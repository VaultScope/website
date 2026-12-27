import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { LanguageProvider } from '../i18n';
import { Login } from './Login';

function renderLogin(initialEntry = '/login') {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <LanguageProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/de/login" element={<Login />} />
            <Route path="/dashboard" element={<div>Dashboard Home</div>} />
            <Route path="/dashboard/vps" element={<div>Dashboard VPS</div>} />
            <Route path="/dashboard/profile" element={<div>Dashboard Profile</div>} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe('Login page security & redirects', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    '/login?redirect=https://evil.com/phish',
    '/login?redirect=//evil.com/phish',
    '/login?redirect=/\\evil.com',
    '/login?redirect=javascript:alert(1)',
    '/login?redirect=/login',
    '/login?redirect=/register',
  ])('blocks open redirect / auth loop for %s and falls back to /dashboard', async (entry) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        token: 'header.eyJzdWIiOiJ1MSIsImVtYWlsIjoidUBleGFtcGxlLmNvbSJ9.sig',
        claims: { sub: 'u1', email: 'u@example.com', role: 'customer', audience: 'storefront', exp: 9999999999, iat: 1000 },
        username: 'user1',
        email_verified: true,
      }),
    } as Response);

    renderLogin(entry);

    fireEvent.change(screen.getByLabelText(/Email or Username/i), { target: { value: 'user1' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText('Dashboard Home')).toBeDefined();
    });
  });

  it('allows valid same-origin relative redirect paths and decodes Base64URL JWT payloads', async () => {
    // Base64URL payload containing '-' and '_' without '=' padding:
    // {"sub":"u-1","email":"u@example.com","name":"Test_User?>"}
    const payloadJson = JSON.stringify({ sub: 'u-1', email: 'u@example.com', name: 'Test_User?>' });
    const base64Url = Buffer.from(payloadJson)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        token: `eyJhbGciOiJIUzI1NiJ9.${base64Url}.sig`,
        username: 'user1',
        email_verified: true,
      }),
    } as Response);

    renderLogin('/login?redirect=%2Fdashboard%2Fvps%3Fid%3D1');

    fireEvent.change(screen.getByLabelText(/Email or Username/i), { target: { value: 'user1' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText('Dashboard VPS')).toBeDefined();
    });

    const savedClaims = JSON.parse(localStorage.getItem('vs_claims') || '{}');
    expect(savedClaims.sub).toBe('u-1');
    expect(savedClaims.name).toBe('Test_User?>');
  });

  it('shows a failed sign-in as an error, and the second step when the account asks for a code', async () => {
    const answer = (ok: boolean, body: object) => ({ ok, status: ok ? 200 : 401, json: async () => body }) as Response;
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(answer(false, { error: 'Invalid credentials' })).mockResolvedValueOnce(answer(true, { mfa_required: true }));
    renderLogin();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Email or Username/i), { target: { value: 'user1' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Two-factor sign-in' })).toBeInTheDocument();
    expect(screen.getByLabelText('6-digit code or recovery code')).toBeInTheDocument();
  });

  const refused = (status: number, error?: string) => () => Promise.resolve({ ok: false, status, json: async () => ({ error }) } as Response);
  it.each<[string, string, () => Promise<Response>, RegExp]>([
    ['a wrong password', '/login', refused(401, 'unauthorized'), /^Sign-in failed\. Please check/],
    ['a wrong password, in German', '/de/login', refused(401, 'unauthorized'), /^Anmeldung fehlgeschlagen\. Bitte prüfen/],
    ['an unconfirmed address', '/login', refused(400, 'Please verify your email address before signing in.'), /^Please verify your email address/],
    ['an unconfirmed address, in German', '/de/login', refused(400, 'Please verify your email address before signing in.'), /^Bitte bestätigen Sie zuerst/],
    ['a fault on the server', '/login', refused(500, 'internal server error'), /^Signing in isn’t possible right now/],
    ['an answer without a reason', '/login', refused(502), /^Signing in isn’t possible right now/],
    ['a server that can’t be reached', '/de/login', () => Promise.reject(new TypeError('Failed to fetch')), /^Die Anmeldung ist gerade nicht möglich/],
    ['a reason it doesn’t know, unchanged', '/de/login', refused(400, 'Something new'), /^Something new$/],
  ])('explains %s', async (_, path, answer, text) => {
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce(answer);
    const { container } = renderLogin(path);
    fireEvent.change(container.querySelector('#login-email')!, { target: { value: 'user1' } });
    fireEvent.change(container.querySelector('#login-password')!, { target: { value: 'Password123!' } });
    fireEvent.submit(container.querySelector('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });
});
