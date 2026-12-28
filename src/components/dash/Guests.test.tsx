import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { eventText } from '../../lib/guests';
import { forget } from '../../lib/live';
import { ToastProvider } from '../Toast';
import { Guests } from './Guests';
import { Invitations, Shared } from './Shared';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const base = '/storefront/ocd/instances/s1';
let answers: Record<string, unknown>;
const show = (what: React.ReactNode) => render(<ToastProvider><MemoryRouter>{what}</MemoryRouter></ToastProvider>);

beforeEach(() => {
  forget();
  vi.clearAllMocks();
  answers = {};
  api.get.mockImplementation((path: string) => Promise.resolve(answers[path] ?? []));
  for (const m of [api.post, api.put, api.delete]) m.mockResolvedValue({});
});

it('invites someone with the chosen permissions only', async () => {
  show(<Guests id="s1" name="Survival" game />);
  fireEvent.click(await screen.findByRole('button', { name: 'Invite' }));
  const dialog = within(screen.getByRole('dialog'));
  // Game servers have no databases of their own.
  expect(dialog.queryByLabelText('Databases')).toBeNull();
  fireEvent.change(dialog.getByLabelText(/Email address/), { target: { value: ' friend@example.com ' } });
  fireEvent.click(dialog.getByLabelText('Files'));
  expect(dialog.getByText('Files can contain passwords and access keys.')).toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: 'Send invitation' }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(`${base}/guests`, { email: 'friend@example.com', rights: ['console', 'files'] }));
});

it('changes permissions, and removes access only after asking', async () => {
  answers[`${base}/guests`] = [{ id: 'g1', email: 'friend@example.com', rights: ['console'], accepted_at: '2026-12-01T00:00:00Z' }, { id: 'g2', email: 'new@example.com', rights: ['files'], accepted_at: null }];
  show(<Guests id="s1" name="Notes" game={false} />);
  expect(await screen.findByText(/^Invited\. .*Files/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit permissions for friend@example.com' }));
  const dialog = within(screen.getByRole('dialog'));
  fireEvent.click(dialog.getByLabelText('Console, start and stop'));
  expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  fireEvent.click(dialog.getByLabelText('Databases'));
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(`${base}/guests/g1`, { rights: ['databases'] }));

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Remove access for friend@example.com' }));
  expect(api.delete).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove access' }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith(`${base}/guests/g1`));
});

it('shows invitations until they are answered, then the server with its way into the panel', async () => {
  const one = { id: 'g1', name: 'Survival', owner: 'robin@example.com', slug: 'game-minecraft-paper', rights: ['console', 'files'] };
  answers['/storefront/ocd/shared'] = [{ ...one, accepted: false }, { ...one, id: 'g2', name: 'Notes', slug: 'forgejo', accepted: true, panel_url: 'https://ocd.vaultscope.de/server/abc' }];
  show(<><Invitations /><Shared /></>);
  expect(await screen.findByText('robin@example.com invites you to Survival')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Open in OCD panel' }).getAttribute('href')).toBe('https://ocd.vaultscope.de/auth/oauth/redirect/authentik');
  fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/ocd/shared/g1'));
  fireEvent.click(screen.getByRole('button', { name: 'Give up access to Notes' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Give up access' }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/storefront/ocd/shared/g2'));
});

it('names what the panel logs, the most exact name first', () => {
  expect(['server:power.restart', 'server:backup.restore-complete', 'server:startup.image', 'server:startup.edit', 'server:new.thing'].map(eventText)).toEqual(['Restarted', 'Backup restored', 'Version changed', 'Setting changed', 'Something else changed']);
});
