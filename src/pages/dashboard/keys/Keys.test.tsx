import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { speak } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { KEYS, type ApiKey } from '../../../lib/apiKeys';
import { answers, failure, show } from '../../../test/dashboard';
import { Keys } from './Keys';

const key = (more: Partial<ApiKey>): ApiKey => ({ id: 'key-1', name: 'Existing CLI', key_prefix: 'vs_live_11223344', scopes: ['full'], channels: ['api', 'mcp'], last_used_at: null, expires_at: null, created_at: '2026-12-01T10:00:00Z', app: null, clients: [], ...more });
const CLAUDE = key({ id: 'app-1', name: 'Claude Code', key_prefix: 'vs_app', scopes: ['services:read', 'services:power'], channels: ['mcp'], app: { kind: 'mcp', user_name: null, device: 'Windows', described_by: null }, clients: [{ name: 'claude-code', version: '2.1.4', last_seen_at: '2026-12-20T10:00:00Z' }] });
const VI = key({ id: 'app-2', name: 'Vi', scopes: ['services:read'], channels: ['api'], app: { kind: 'bot', user_name: 'robin_h', device: null, described_by: null } });
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('API keys', () => {
  it('lists apps and keys apart, and tells two of the same app from each other', async () => {
    answers({ [KEYS]: [key({ clients: [{ name: 'codex-mcp-client', version: null, last_seen_at: '2026-12-20T10:00:00Z' }] }), CLAUDE, VI] });
    show(<Keys />, '/dashboard/api');

    const apps = await screen.findByRole('table', { name: 'Connected apps' });
    expect(within(apps).getByText('Version 2.1.4, Windows')).toBeInTheDocument();
    expect(within(apps).getByText('Discord account robin_h')).toBeInTheDocument();
    expect(within(apps).getByText('View services, start and stop')).toBeInTheDocument();
    const keys = screen.getByRole('table', { name: 'Your keys' });
    expect(within(keys).getByText('vs_live_11223344…')).toBeInTheDocument();
    expect(within(keys).getByText('Everything')).toBeInTheDocument();
    expect(within(keys).getByText('Codex')).toBeInTheDocument();
    expect(within(keys).queryByText('Claude Code')).toBeNull();
  });

  it('asks before an app loses its access, and before a key is deleted', async () => {
    answers({ [KEYS]: [key({}), VI] });
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({});
    show(<Keys />, '/dashboard/api');

    fireEvent.click(await screen.findByRole('button', { name: 'Revoke access for Vi' }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(button('Revoke access'));
    await waitFor(() => expect(remove).toHaveBeenCalledWith(`${KEYS}/app-2`));
    await waitFor(() => expect(screen.queryByText('Discord account robin_h')).toBeNull());

    fireEvent.click(button('Delete key Existing CLI'));
    fireEvent.click(button('Delete'));
    await waitFor(() => expect(remove).toHaveBeenLastCalledWith(`${KEYS}/key-1`));
  });

  it('says so when the keys can’t be loaded, instead of showing none', async () => {
    answers({ [KEYS]: failure(503) });
    show(<Keys />, '/dashboard/api');
    expect(await screen.findByText('Could not load your keys.')).toBeInTheDocument();
  });

  it('makes a key and shows it a single time', async () => {
    answers({ [KEYS]: [] });
    const token = `vs_live_${'ab'.repeat(32)}`;
    const post = vi.spyOn(api, 'post').mockResolvedValue({ ...key({ id: 'new', name: 'Backup script' }), token });
    const { where } = show(<Keys />, '/dashboard/api');

    fireEvent.click(await screen.findByRole('link', { name: 'New key' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: ' Backup script ' } });
    fireEvent.click(button('Create key'));
    expect(await screen.findByText(token)).toBeInTheDocument();
    expect(post).toHaveBeenCalledExactlyOnceWith(KEYS, { name: 'Backup script', expires_in_days: 90, scopes: ['account:read', 'services:read', 'ocd:read', 'billing:read', 'tickets:read'], channels: ['api', 'mcp'] });
    // Neither Escape nor a click beside it takes the key away.
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByText(token)).toBeInTheDocument();
    fireEvent.click(button('I saved it'));
    expect(screen.queryByText(token)).toBeNull();
    expect(where()).toBe('/dashboard/api');
  });

  it('gives a key only what was chosen for it', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ ...key({}), token: 'vs_live_x' });
    show(<Keys />, '/dashboard/api?action=new_key');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ordering' } });
    fireEvent.click(screen.getByRole('radio', { name: /^Order apps/ }));
    fireEvent.click(button('Individual permissions'));
    fireEvent.click(screen.getByRole('switch', { name: /^View invoices/ }));
    fireEvent.click(button('MCP'));
    fireEvent.change(screen.getByLabelText('Expiration'), { target: { value: '0' } });
    fireEvent.click(button('Create key'));
    await waitFor(() => expect(post).toHaveBeenCalledWith(KEYS, { name: 'Ordering', scopes: ['services:read', 'ocd:read', 'orders:ocd', 'billing:read'], channels: ['mcp'] }));
  });

  it('limits a key to one service and one group', async () => {
    answers({ [KEYS]: [], '/storefront/services': [{ id: 's1', name: 'web-prod', status: 'running', price: '5', next_due: null }], '/storefront/ocd/groups': [{ id: 'g1', name: 'Dev stack' }] });
    const post = vi.spyOn(api, 'post').mockResolvedValue({ ...key({}), token: 'vs_live_x' });
    show(<Keys />, '/dashboard/api?action=new_key');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Dev' } });
    fireEvent.click(button('Selected services'));
    // What is about the whole account can't be chosen any more.
    expect(screen.queryByRole('radio', { name: /^Order apps/ })).toBeNull();
    fireEvent.click(button('Create key'));
    expect(screen.getByText('Choose at least one service or group.')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('checkbox', { name: 'web-prod' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Dev stack' }));
    fireEvent.click(button('Create key'));
    await waitFor(() => expect(post).toHaveBeenCalledWith(KEYS, expect.objectContaining({ scopes: ['services:read', 'ocd:read'], only: { services: ['s1'], groups: ['g1'] } })));
  });

  it('lets a link fill in the form, but makes no key without the customer', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ ...key({}), token: 'vs_live_x' });
    show(<Keys />, '/dashboard/api?action=new_key&permissions=262&key_name=Vi&key_application_connected=true');
    expect(screen.getByLabelText('Name')).toHaveValue('Vi');
    expect(screen.getAllByRole('switch', { checked: true }).map((it) => it.textContent)).toEqual([expect.stringMatching(/^View services/), expect.stringMatching(/^Start and stop/), expect.stringMatching(/^View invoices/)]);
    expect(screen.getByRole('note')).toHaveTextContent('A link filled in this form');
    expect(post).not.toHaveBeenCalled();
    fireEvent.click(button('Create key'));
    await waitFor(() => expect(post).toHaveBeenCalledWith(KEYS, expect.objectContaining({ name: 'Vi', scopes: ['services:read', 'services:power', 'billing:read'] })));
  });

  it('asks for a name and a permission before it sends anything', async () => {
    const post = vi.spyOn(api, 'post');
    show(<Keys />, '/dashboard/api?action=new_key&permissions=1');
    fireEvent.click(button('Create key'));
    expect(screen.getByText('Give the key a name.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('switch', { name: /^View account data/ }));
    fireEvent.click(button('Create key'));
    expect(screen.getByText('Choose at least one permission.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('shows how to connect an app: by signing in, or with a key where that isn’t set up', async () => {
    let signIn = true;
    answers({ [KEYS]: [], '/storefront/config': () => ({ mcp_sign_in: signIn }) });
    const { unmount } = show(<Keys />, '/dashboard/api');
    fireEvent.click(await screen.findByRole('button', { name: 'Connect an app' }));
    expect(await screen.findByText('claude mcp login vaultscope')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Vi in Discord' }));
    expect(screen.getByText(/type \/connect/)).toBeInTheDocument();
    unmount();

    signIn = false;
    (await import('../../../lib/live')).forget();
    speak('de');
    show(<Keys />, '/dashboard/api');
    fireEvent.click(await screen.findByRole('button', { name: 'App verbinden' }));
    expect(screen.getByText(/Authorization: Bearer IHR_SCHLÜSSEL/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Schlüssel erstellen' })).toHaveAttribute('href', '/dashboard/api?action=new_key&permissions=1299&key_name=Claude%20Code');
  });
});
