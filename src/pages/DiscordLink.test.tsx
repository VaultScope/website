import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../i18n';
import { api } from '../lib/api';
import type { DiscordStatus } from '../lib/discord';
import { DiscordCallback, DiscordLinkRedirect, DiscordLinkStart } from './DiscordLink';

const status = (link: Partial<NonNullable<DiscordStatus['link']>> = {}): DiscordStatus => ({
  available: true,
  link: {
    discord_username: 'Tester',
    linked_at: '2026-12-10T10:00:00Z',
    last_synced_at: null,
    last_error: null,
    synced: { ocd: 2, vps: 0, dedicated: 0, sftp: 1, game_servers: 0, verified_customer: true, partner: false },
    ...link,
  },
});
const BACK = '/dashboard/discord/callback?code=c1&state=s1';

function open(address = BACK) {
  return render(
    <StrictMode>
      <MemoryRouter initialEntries={[address]}>
        <LanguageProvider>
          <Routes>
            <Route path="/dashboard/discord/callback" element={<DiscordCallback />} />
            <Route path="/dashboard/discord/link" element={<DiscordLinkStart />} />
            <Route path="/discord/link" element={<DiscordLinkRedirect />} />
            <Route path="/dashboard/profile" element={<h1>Account</h1>} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    </StrictMode>,
  );
}
const heading = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name });

describe('Linking Discord', () => {
  let assign: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    localStorage.setItem('vs_claims', JSON.stringify({ sub: 'u1', email: 'a@b.de', audience: 'storefront', exp: Math.floor(Date.now() / 1000) + 3600 }));
    localStorage.setItem('vs_token', 'jwt');
    assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('completes the link once, removes the code from the address and names the roles', async () => {
    const replace = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    const post = vi.spyOn(api, 'post').mockResolvedValue(status());
    open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Linking Discord…');
    expect(await heading('Discord is linked')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Tester now belongs to your VaultScope account.');
    expect(post).toHaveBeenCalledExactlyOnceWith('/storefront/discord/link/complete', { code: 'c1', state: 's1' });
    expect(replace).toHaveBeenCalled();
    expect([...document.querySelectorAll('.s-roles li')].map((li) => li.textContent)).toEqual(['Verified customer', 'OCD', 'SFTP storage']);
    expect(screen.getByRole('link', { name: 'Open our Discord server' })).toHaveAttribute('href', 'https://discord.gg/aP64jMRbeh');
    expect(screen.getByRole('link', { name: 'Back to your account' })).toHaveAttribute('href', '/dashboard/profile');
  });

  it('asks to join the server first, and says when there are no roles or they are late', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue(status({ synced: null, last_error: 'Not a member of the Discord server yet; roles are given once they join.' }));
    const first = open();
    expect(await screen.findByRole('link', { name: 'Join our Discord server' })).toBeInTheDocument();
    expect(screen.getByText(/You are not on our Discord server yet/)).toBeInTheDocument();
    first.unmount();

    post.mockResolvedValue(status({ synced: { ocd: 0, vps: 0, dedicated: 0, sftp: 0, game_servers: 0, verified_customer: false, partner: false } }));
    const second = open();
    expect(await screen.findByText(/You get roles as soon as/)).toBeInTheDocument();
    second.unmount();

    post.mockResolvedValue(status({ synced: null, last_error: 'Discord answered with 500' }));
    open();
    expect(await screen.findByText(/We try again every ten minutes/)).toBeInTheDocument();
  });

  it('finds the finished link again when the page is reloaded, or leads to the account', async () => {
    const post = vi.spyOn(api, 'post');
    const get = vi.spyOn(api, 'get').mockResolvedValue(status());
    const first = open('/dashboard/discord/callback');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Checking your Discord link…');
    expect(await heading('Discord is linked')).toBeInTheDocument();
    // The navigation asks for the profile as well.
    expect(get.mock.calls.filter(([path]) => path === '/storefront/discord')).toHaveLength(1);
    first.unmount();

    get.mockResolvedValue({ available: true, link: null });
    const second = open('/dashboard/discord/callback');
    expect(await heading('Account')).toBeInTheDocument();
    second.unmount();

    get.mockRejectedValue(new Error('offline'));
    open('/dashboard/discord/callback');
    expect(await heading('Account')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('has nothing to press while Discord opens, and does not go there after leaving', async () => {
    let answer!: (value: { url: string }) => void;
    vi.spyOn(api, 'post').mockImplementation(() => new Promise((resolve) => { answer = resolve as typeof answer; }));
    const { unmount } = open('/dashboard/discord/link');
    const panel = document.querySelector<HTMLElement>('.s-login-panel')!;
    expect(within(panel).queryByRole('button')).not.toBeInTheDocument();
    expect(within(panel).queryByRole('link', { name: 'Back to your account' })).not.toBeInTheDocument();
    unmount();
    await act(async () => answer({ url: 'https://discord.com/oauth2/authorize?client_id=1' }));
    expect(assign).not.toHaveBeenCalled();
  });

  it('says that nothing was linked when coming back from Discord with the Back button', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ url: 'https://discord.com/oauth2/authorize?client_id=1' });
    open('/dashboard/discord/link');
    await waitFor(() => expect(assign).toHaveBeenCalled());
    act(() => { window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })); });
    expect(await heading('Linking cancelled')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('reports a cancelled authorization without calling the API', async () => {
    const post = vi.spyOn(api, 'post');
    open('/dashboard/discord/callback?error=access_denied&state=s1');
    expect(await heading('Linking cancelled')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it.each([
    ['This Discord link has expired. Please start again.', /valid for ten minutes/],
    ['This Discord account is already linked to another VaultScope account.', /Unlink it there first/],
    ["Discord linking isn't available right now.", /not available at the moment/],
    ['Something else', /That didn’t work/],
  ])('explains "%s" and can start again', async (message, reason) => {
    const post = vi.spyOn(api, 'post').mockRejectedValueOnce(new Error(message)).mockResolvedValue({ url: 'https://discord.com/oauth2/authorize?client_id=1' });
    open();
    expect(await heading('Discord is not linked')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(reason);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Try again' })); });
    expect(post).toHaveBeenLastCalledWith('/storefront/discord/link', {});
    expect(assign).toHaveBeenCalledWith('https://discord.com/oauth2/authorize?client_id=1');
  });

  it('goes straight to Discord from the address given to Discord, but nowhere else', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ url: 'https://discord.com/oauth2/authorize?client_id=1' });
    const first = open('/discord/link');
    expect(await heading('Opening Discord…')).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith('https://discord.com/oauth2/authorize?client_id=1');
    first.unmount();

    assign.mockClear();
    post.mockResolvedValue({ url: 'https://evil.example/' });
    open('/dashboard/discord/link');
    expect(await heading('Discord is not linked')).toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();
  });

  it('asks to sign in first and comes back with the code', async () => {
    localStorage.clear();
    const post = vi.spyOn(api, 'post');
    open();
    expect(await heading('Sign in to link Discord')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', `/register?redirect=${encodeURIComponent(BACK)}`);
    expect(post).not.toHaveBeenCalled();
  });
});
