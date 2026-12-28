import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import type { Service } from '../../lib/services';
import { ToastProvider } from '../Toast';
import { Firewall, FIREWALLS, type FirewallSet } from './Firewall';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const ssh = { protocol: 'tcp' as const, ports: '22', sources: ['203.0.113.7/32'], note: 'SSH' };
const service = { id: 's1', name: 'web' } as Service;
let all: FirewallSet[];
const show = () => render(<ToastProvider><MemoryRouter><Firewall service={service} name="web" console /></MemoryRouter></ToastProvider>);

beforeEach(() => {
  forget();
  vi.clearAllMocks();
  all = [];
  api.get.mockImplementation((path: string) => Promise.resolve(path === FIREWALLS ? all : [service, { id: 's2', name: 'db' }]));
  api.put.mockResolvedValue({ ok: true });
});

it('creates one and puts it onto the server, without a second one if that fails', async () => {
  api.post.mockResolvedValue({ id: 'f1', name: 'Standard', rules: [], servers: [] });
  api.put.mockRejectedValueOnce(new Error('Something is still being done to this server. Try again in a minute.')).mockResolvedValue({ id: 'f1', name: 'Standard', rules: [], servers: [] });
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Set up' }));
  const dialog = within(screen.getByRole('dialog'));
  fireEvent.click(dialog.getByRole('button', { name: 'Website' }));
  fireEvent.change(dialog.getByLabelText('Addresses allowed by rule 1'), { target: { value: '203.0.113.7, 2001:db8::/64' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Turn on' }));
  expect(await dialog.findByRole('alert')).toBeInTheDocument();
  const sent = api.post.mock.calls[0][1];
  expect(sent.rules.map((r: { protocol: string; ports: string | null }) => `${r.protocol} ${r.ports}`)).toEqual(['tcp 22', 'icmp null', 'tcp 80', 'tcp 443']);
  expect(sent.rules[0].sources).toEqual(['203.0.113.7', '2001:db8::/64']);
  expect(api.put).toHaveBeenLastCalledWith('/storefront/services/s1/server/firewall', { firewall_id: 'f1' });
  fireEvent.click(dialog.getByRole('button', { name: 'Turn on' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(api.post).toHaveBeenCalledTimes(1);
});

it('shows the rules, and warns before SSH is shut out', async () => {
  all = [{ id: 'f1', name: 'Web', rules: [ssh], servers: ['s1', 's2'] }];
  show();
  expect(await screen.findByText('From 203.0.113.7')).toBeInTheDocument();
  expect(await screen.findByText(/also on db/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.queryByText(/No rule lets SSH in/)).toBeNull();
  fireEvent.change(dialog.getByLabelText('Port of rule 1'), { target: { value: '2000-3000' } });
  expect(dialog.getByText(/No rule lets SSH in/)).toBeInTheDocument();
  fireEvent.change(dialog.getByLabelText('Port of rule 1'), { target: { value: '20-30' } });
  expect(dialog.queryByText(/No rule lets SSH in/)).toBeNull();
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(`${FIREWALLS}/f1`, expect.objectContaining({ name: 'Web' })));
});

it('offers the ones there are, and deletes only what no server has', async () => {
  all = [{ id: 'f1', name: 'Web', rules: [ssh], servers: ['s2'] }, { id: 'f2', name: 'Old', rules: [], servers: [] }];
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Set up' }));
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.queryByRole('button', { name: 'Delete Web' })).toBeNull();
  fireEvent.click(dialog.getByRole('button', { name: 'Delete Old' }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith(`${FIREWALLS}/f2`));
  await waitFor(() => expect(dialog.getAllByRole('button', { name: 'Use' })[0]).toBeEnabled());
  fireEvent.click(dialog.getAllByRole('button', { name: 'Use' })[0]);
  await waitFor(() => expect(api.put).toHaveBeenCalledWith('/storefront/services/s1/server/firewall', { firewall_id: 'f1' }));
});
