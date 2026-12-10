import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DiscordCard, DiscordCallback, type DiscordStatus } from './Discord';
import { isDiscordAuthorizeUrl } from '../../lib/discord';
import { api } from '../../lib/api';

const linked: DiscordStatus = {
  available: true,
  link: {
    discord_username: 'Tester',
    linked_at: '2026-12-10T10:00:00Z',
    last_synced_at: '2026-12-10T10:01:00Z',
    last_error: null,
    synced: { ocd: 2, vps: 0, dedicated: 0, sftp: 1, game_servers: 0, verified_customer: true, partner: true },
  },
};

describe('Discord linking', () => {
  let assign: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.restoreAllMocks();
    assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign, pathname: '/dashboard/discord/callback' });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('only accepts Discord authorization URLs', () => {
    expect(isDiscordAuthorizeUrl('https://discord.com/oauth2/authorize?client_id=1')).toBe(true);
    expect(isDiscordAuthorizeUrl('https://evil.example/oauth2/authorize?x')).toBe(false);
    expect(isDiscordAuthorizeUrl('https://discord.com.evil.example/oauth2/authorize?x')).toBe(false);
    expect(isDiscordAuthorizeUrl('javascript:alert(1)')).toBe(false);
    expect(isDiscordAuthorizeUrl(undefined)).toBe(false);
  });

  it('starts linking and sends the browser to Discord', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ available: true, link: null });
    const post = vi.spyOn(api, 'post').mockResolvedValue({ url: 'https://discord.com/oauth2/authorize?client_id=1&state=abc' });
    render(<MemoryRouter><DiscordCard /></MemoryRouter>);
    const button = await screen.findByRole('button', { name: /Link Discord/ });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(post).toHaveBeenCalledWith('/storefront/discord/link', {});
    expect(assign).toHaveBeenCalledWith('https://discord.com/oauth2/authorize?client_id=1&state=abc');
  });

  it('refuses to redirect anywhere but Discord', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ available: true, link: null });
    vi.spyOn(api, 'post').mockResolvedValue({ url: 'https://evil.example/' });
    render(<MemoryRouter><DiscordCard /></MemoryRouter>);
    const button = await screen.findByRole('button', { name: /Link Discord/ });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(assign).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeDefined();
  });

  it('shows the linked account and its roles, and unlinks', async () => {
    vi.spyOn(api, 'get').mockResolvedValue(linked);
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ available: true, link: null });
    render(<MemoryRouter><DiscordCard /></MemoryRouter>);
    expect(await screen.findByText('Tester')).toBeDefined();
    expect(screen.getByText(/Verified Customer/)).toBeDefined();
    expect(screen.getByText('Partner')).toBeDefined();
    expect(screen.getByText('OCD: 2')).toBeDefined();
    expect(screen.getByText('SFTP: 1')).toBeDefined();
    expect(screen.queryByText(/VPS/)).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Unlink/ }));
    });
    expect(del).toHaveBeenCalledWith('/storefront/discord');
    expect(await screen.findByRole('button', { name: /Link Discord/ })).toBeDefined();
  });

  it('hides itself when linking is off and nothing is linked', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ available: false, link: null });
    const { container } = render(<MemoryRouter><DiscordCard /></MemoryRouter>);
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });

  it('completes the link once from the callback', async () => {
    const replace = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    const post = vi.spyOn(api, 'post').mockResolvedValue(linked);
    render(
      <MemoryRouter initialEntries={['/dashboard/discord/callback?code=c1&state=s1']}>
        <Routes>
          <Route path="/dashboard/discord/callback" element={<DiscordCallback />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/Discord linked/)).toBeDefined();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/storefront/discord/link/complete', { code: 'c1', state: 's1' });
    expect(replace).toHaveBeenCalled();
  });

  it('reports a cancelled authorization without calling the API', async () => {
    const post = vi.spyOn(api, 'post');
    render(
      <MemoryRouter initialEntries={['/dashboard/discord/callback?error=access_denied&state=s1']}>
        <Routes>
          <Route path="/dashboard/discord/callback" element={<DiscordCallback />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/cancelled/)).toBeDefined();
    expect(post).not.toHaveBeenCalled();
  });
});
