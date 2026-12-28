import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../i18n';
import { VerifyEmail } from './VerifyEmail';

const answer = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
const fetched = vi.fn();
const sent = () => fetched.mock.calls.map(([url, init]) => [String(url).replace(/^.*\/auth/, ''), JSON.parse(init.body)]);

// Every test has a token of its own: a link is only sent once, however often the page opens.
let count = 0;
function open(address = '/verify-email?token=') {
  const token = `t${++count}`;
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[address.replace('token=', `token=${token}`)]}>
        <LanguageProvider>
          <VerifyEmail />
        </LanguageProvider>
      </MemoryRouter>
    </StrictMode>,
  );
  return token;
}
const heading = (name: string) => screen.findByRole('heading', { level: 1, name }, { timeout: 2500 });

describe('VerifyEmail', () => {
  beforeEach(() => {
    localStorage.clear();
    fetched.mockReset();
    vi.stubGlobal('fetch', fetched);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('checks the link once, takes it out of the address and says that it worked', async () => {
    const replace = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    fetched.mockResolvedValue(answer(200, { ok: true }));
    const token = open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Checking your link…');
    expect(await heading('Email address confirmed')).toBeInTheDocument();
    expect(sent()).toEqual([['/verify-email', { token }]]);
    expect(replace).toHaveBeenCalled();
    expect(replace.mock.calls.every(([, , address]) => !String(address).includes('token'))).toBe(true);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });

  it('leads on to the dashboard who is signed in', async () => {
    localStorage.setItem('vs_token', 'jwt');
    localStorage.setItem('vs_claims', JSON.stringify({ sub: 'u1', email: 'a@b.de', audience: 'storefront', exp: Math.floor(Date.now() / 1000) + 3600 }));
    fetched.mockResolvedValue(answer(200));
    open();
    expect(await screen.findByRole('link', { name: 'Go to dashboard' }, { timeout: 2500 })).toHaveAttribute('href', '/dashboard');
  });

  it('sends a new link when the old one has expired', async () => {
    fetched.mockResolvedValueOnce(answer(400, { error: 'expired' })).mockResolvedValueOnce(answer(429)).mockResolvedValue(answer(200));
    open();
    expect(await heading('This link no longer works')).toBeInTheDocument();
    const [field, button] = [screen.getByLabelText('Email address'), () => screen.getByRole('button', { name: 'Send new link' })];
    await userEvent.type(field, 'nobody');
    await userEvent.click(button());
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a valid email address.');
    expect(fetched).toHaveBeenCalledTimes(1);

    await userEvent.type(field, '@example.com');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(button());
    expect(await screen.findByRole('alert')).toHaveTextContent('Wait a minute');
    await userEvent.click(button());
    expect(await heading('Check your inbox')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('If nobody@example.com has an account that isn’t confirmed yet');
    expect(sent().at(-1)).toEqual(['/resend-verification', { email: 'nobody@example.com' }]);

    await userEvent.click(screen.getByRole('button', { name: 'Use another address' }));
    expect(screen.getByLabelText('Email address')).toHaveValue('nobody@example.com');
  });

  it('can try the same link again after a lost connection', async () => {
    fetched.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(answer(429)).mockResolvedValue(answer(200));
    open();
    expect(await heading('Your address is not confirmed yet')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Check your internet connection');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Too many attempts'), { timeout: 2500 });
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await heading('Email address confirmed')).toBeInTheDocument();
    expect(new Set(sent().map(([, body]) => body.token)).size).toBe(1);
  });

  it('tells billing addresses apart', async () => {
    fetched.mockResolvedValue(answer(200));
    open('/verify-email?token=&type=billing');
    expect(await heading('Billing email confirmed')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
  });

  it('says that a new address counts, and signs this device out', async () => {
    localStorage.setItem('vs_token', 'old');
    fetched.mockResolvedValue(answer(200));
    open('/verify-email?token=change-1&type=change');
    expect(await heading('Your email address was changed')).toBeInTheDocument();
    expect(localStorage.getItem('vs_token')).toBeNull();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('offers a new link when opened without one, in German on /de', () => {
    open('/de/verify-email');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('E\u2011Mail\u2011Adresse bestätigen');
    expect(screen.getByRole('button', { name: 'Neuen Link senden' })).toBeInTheDocument();
    expect(fetched).not.toHaveBeenCalled();
  });
});
