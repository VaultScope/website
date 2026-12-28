import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../../lib/api';
import { REQUEST, type Question } from '../../../lib/apiKeys';
import { answers, failure, show } from '../../../test/dashboard';
import { Approve } from './Approve';

vi.mock('../../../components/site/AccountPage', () => ({ AccountPage: ({ children }: { children: React.ReactNode }) => children }));

const VI: Question = { kind: 'bot', name: 'Vi', described_by: null, user_name: 'robin_h', linked_user_name: null, on_this_computer: false, host: null, permissions: ['services:read', 'services:power', 'billing:read'], ends_at: '2026-12-27T18:00:00Z' };
const CLAUDE: Question = { ...VI, kind: 'mcp', name: 'Claude Code', user_name: null, on_this_computer: true, permissions: ['account:read', 'services:read', 'ocd:read', 'billing:read', 'tickets:read'], ends_at: null };
const VI_LINK = 'action=new_key&permissions=262&key_name=Vi&key_application_connected=true&request=abc';
const MCP_LINK = 'response_type=code&client_id=c1&redirect_uri=http%3A%2F%2F127.0.0.1%3A5000%2Fcallback&code_challenge=x&code_challenge_method=S256&state=s1&prompt=none';
const MCP_ASKED = { client_id: 'c1', response_type: 'code', redirect_uri: 'http://127.0.0.1:5000/callback', code_challenge: 'x', code_challenge_method: 'S256', state: 's1' };

const open = (link: string, asked: Record<string, string>, answer: Question | Error) => {
  answers({ [`${REQUEST}?${new URLSearchParams(asked)}`]: answer });
  return show(<Approve />, `/dashboard/api?${link}`);
};
const button = (name: string) => screen.findByRole('button', { name });
const assign = vi.fn();
beforeEach(() => {
  assign.mockReset();
  vi.stubGlobal('location', { ...window.location, assign });
});

describe('an app that asks for access', () => {
  it('connects Vi only once the customer allows it, with no more than was asked for', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ go_to: null });
    open(VI_LINK, { request: 'abc' }, VI);
    expect(await screen.findByRole('heading', { name: 'Give Vi access to your account?' })).toBeInTheDocument();
    expect(screen.getByText('robin_h')).toBeInTheDocument();
    expect(screen.getAllByRole('switch')).toHaveLength(3);
    expect(post).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('switch', { name: /^View invoices/ }));
    fireEvent.click(await button('Allow'));
    expect(await screen.findByRole('heading', { name: 'Vi is connected' })).toBeInTheDocument();
    expect(post).toHaveBeenCalledExactlyOnceWith(`${REQUEST}/allow`, { asked: { request: 'abc' }, permissions: ['services:read', 'services:power'] });
    expect(assign).not.toHaveBeenCalled();
  });

  it('asks for the password, or a code, before an app can delete something or cost money', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ go_to: null });
    const first = open(VI_LINK, { request: 'abc' }, { ...VI, permissions: ['services:read', 'services:manage'] });
    const allow = await button('Allow');
    expect(allow).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Your password'), { target: { value: 'secret-pw' } });
    fireEvent.click(allow);
    await waitFor(() => expect(post).toHaveBeenCalledWith(`${REQUEST}/allow`, { asked: { request: 'abc' }, permissions: ['services:read', 'services:manage'], ask_first: true, confirm: { password: 'secret-pw' } }));
    first.unmount();

    answers({ [`${REQUEST}?request=abc`]: { ...VI, permissions: ['services:read', 'services:manage'] }, '/storefront/profile': { id: 'c1', two_factor_enabled: true } });
    show(<Approve />, `/dashboard/api?${VI_LINK}`);
    fireEvent.change(await screen.findByLabelText('Code from your authenticator app'), { target: { value: '123456' } });
    // Without the risky one, nothing has to be confirmed.
    fireEvent.click(screen.getByRole('switch', { name: /^Reinstall and cancel/ }));
    expect(screen.queryByLabelText('Code from your authenticator app')).toBeNull();
    fireEvent.click(await button('Allow'));
    await waitFor(() => expect(post).toHaveBeenLastCalledWith(`${REQUEST}/allow`, { asked: { request: 'abc' }, permissions: ['services:read'] }));
  });

  it('warns when another Discord account asks than the one that is linked', async () => {
    open(VI_LINK, { request: 'abc' }, { ...VI, linked_user_name: 'someone_else' });
    expect(await screen.findByRole('note')).toHaveTextContent('linked to another Discord account, someone_else');
  });

  it('refuses, and connects nothing', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ go_to: null });
    open(VI_LINK, { request: 'abc' }, VI);
    fireEvent.click(await button('Don’t allow'));
    expect(await screen.findByRole('heading', { name: 'Vi was not granted access' })).toBeInTheDocument();
    expect(post).toHaveBeenCalledExactlyOnceWith(`${REQUEST}/refuse`, { asked: { request: 'abc' } });
  });

  it('says that an MCP client’s name isn’t verified, and takes the answer back to it', async () => {
    const back = 'http://127.0.0.1:5000/callback?code=1&state=s1';
    const post = vi.spyOn(api, 'post').mockResolvedValue({ go_to: back });
    open(MCP_LINK, MCP_ASKED, CLAUDE);
    expect(await screen.findByText(/calls itself “Claude Code”. The name isn’t verified/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Control services' }));
    fireEvent.change(screen.getByLabelText('Expiration'), { target: { value: '30' } });
    fireEvent.click(await button('Allow'));
    await waitFor(() => expect(assign).toHaveBeenCalledWith(back));
    // `prompt` was no part of what the API knows, so it isn't passed on.
    expect(post).toHaveBeenCalledWith(`${REQUEST}/allow`, { asked: MCP_ASKED, permissions: ['services:read', 'services:power', 'ocd:read', 'ocd:manage'], expires_in_days: 30, ask_first: true });
  });

  it('sums a mixed request up, and lets the customer choose something else', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ go_to: null });
    open(MCP_LINK, MCP_ASKED, { ...CLAUDE, permissions: [...CLAUDE.permissions, 'services:power'] });
    const asked = await screen.findByRole('radio', { name: 'As requested' });
    expect(asked).toBeChecked();
    expect(screen.getByText('View everything, start and stop')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Individual permissions' })).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(screen.getByRole('radio', { name: 'Read only' }));
    expect(asked).not.toBeChecked();
    fireEvent.click(asked);
    fireEvent.click(await button('Allow'));
    await waitFor(() => expect(post).toHaveBeenCalledWith(`${REQUEST}/allow`, { asked: MCP_ASKED, permissions: ['account:read', 'services:read', 'services:power', 'ocd:read', 'billing:read', 'tickets:read'] }));
  });

  it('names the site that vouches for a client', async () => {
    open(MCP_LINK, MCP_ASKED, { ...CLAUDE, name: 'Claude', on_this_computer: false, host: 'claude.ai', described_by: 'claude.ai' });
    expect(await screen.findByText('claude.ai')).toBeInTheDocument();
    expect(screen.queryByText(/isn’t verified/)).toBeNull();
  });

  it('never opens an address that runs a script', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ go_to: 'javascript:alert(1)' });
    open(MCP_LINK, MCP_ASKED, CLAUDE);
    fireEvent.click(await button('Allow'));
    await screen.findByRole('heading', { name: 'Claude Code is connected' });
    expect(assign).not.toHaveBeenCalled();
  });

  it.each([
    [failure(404, 'This link has expired or was already used. Start again in the app.'), 'This link is no longer valid', /Type \/connect in Discord again/],
    [failure(400, 'This request is not complete. Start again in the app.'), 'This app can’t be connected', /Start again in the app/],
  ])('explains why a request can’t be answered', async (error, title, text) => {
    open(VI_LINK, { request: 'abc' }, error);
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull();
  });

  it('asks again after a lost connection', async () => {
    let lost = true;
    answers({ [`${REQUEST}?request=abc`]: () => (lost ? new Error('Failed to fetch') : VI) });
    show(<Approve />, `/dashboard/api?${VI_LINK}`);
    const again = await button('Try again');
    lost = false;
    await act(async () => fireEvent.click(again));
    expect(await button('Allow')).toBeEnabled();
  });
});
