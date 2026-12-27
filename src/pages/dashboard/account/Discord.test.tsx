import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../components/Toast';
import { api } from '../../../lib/api';
import { isDiscordAuthorizeUrl, type DiscordStatus } from '../../../lib/discord';
import { forget } from '../../../lib/live';
import { DiscordPanel } from './Discord';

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
const show = () => render(<ToastProvider><MemoryRouter><DiscordPanel /></MemoryRouter></ToastProvider>);

describe('Discord linking', () => {
  let assign: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.restoreAllMocks();
    forget();
    assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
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

  it('sends the browser to Discord, and nowhere else', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ available: true, link: null });
    const post = vi.spyOn(api, 'post').mockResolvedValueOnce({ url: 'https://evil.example/' }).mockResolvedValueOnce({ url: 'https://discord.com/oauth2/authorize?client_id=1' });
    show();
    const button = await screen.findByRole('button', { name: 'Link' });
    await act(async () => { fireEvent.click(button); });
    expect(assign).not.toHaveBeenCalled();
    expect(screen.getByText(/Discord could not be opened|Unexpected link/)).toBeInTheDocument();
    await act(async () => { fireEvent.click(button); });
    expect(post).toHaveBeenCalledWith('/storefront/discord/link', {});
    expect(assign).toHaveBeenCalledWith('https://discord.com/oauth2/authorize?client_id=1');
  });

  it('shows the linked account and its roles, and unlinks', async () => {
    vi.spyOn(api, 'get').mockResolvedValue(linked);
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ ok: true });
    show();
    expect(await screen.findByText('Tester')).toBeInTheDocument();
    expect(screen.getByText('Your roles: Verified customer, Partner, OCD, SFTP storage')).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Unlink' })); });
    expect(del).toHaveBeenCalledWith('/storefront/discord');
    expect(await screen.findByRole('button', { name: 'Link' })).toBeInTheDocument();
  });

  it('hides itself when linking is off and nothing is linked', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ available: false, link: null });
    const { container } = show();
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(container.querySelector('section')).toBeNull();
  });
});
