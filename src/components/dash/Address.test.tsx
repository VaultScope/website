import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import { ToastProvider } from '../Toast';
import { Address, WebLogin } from './Address';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

let answer: unknown;
const show = (what: React.ReactNode) => render(<ToastProvider><MemoryRouter>{what}</MemoryRouter></ToastProvider>);

beforeEach(() => {
  forget();
  vi.clearAllMocks();
  api.get.mockImplementation(() => Promise.resolve(answer));
  api.put.mockResolvedValue({ ok: true });
});

it('names the record that is wrong, and repairs only our own', async () => {
  answer = { records: [{ type: 'A', name: 'a.vaultscope.dev', expected: ['192.0.2.1'], found: ['198.51.100.1'], ok: false }], certificate: { issuer: "Let's Encrypt", valid_until: '2020-01-01T00:00:00Z' } };
  const repair = vi.fn(() => Promise.resolve(true));
  const at = (ours: boolean) => <Address id="d1" domain="a.vaultscope.dev" game={false} ours={ours} busy={false} onRepair={repair} onClose={() => {}} />;
  const { unmount } = show(at(true));
  expect(await screen.findByText('Should be 192.0.2.1')).toBeInTheDocument();
  expect(screen.getByText('Expired')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Set up DNS again' }));
  expect(repair).toHaveBeenCalled();
  unmount();
  show(at(false));
  await screen.findByText('Should be 192.0.2.1');
  expect(screen.queryByRole('button', { name: 'Set up DNS again' })).toBeNull();
});

it('offers a password only where the ingress can ask for one', async () => {
  answer = { username: null, in_force: false, available: false };
  const { unmount } = show(<WebLogin service="s1" name="Wiki" />);
  await waitFor(() => expect(api.get).toHaveBeenCalled());
  expect(screen.queryByText('Password protection')).toBeNull();
  unmount();
  forget();
  answer = { username: null, in_force: false, available: true };
  show(<WebLogin service="s1" name="Wiki" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Set up' }));
  const dialog = within(screen.getByRole('dialog'));
  fireEvent.change(dialog.getByLabelText('Name'), { target: { value: 'my team' } });
  fireEvent.change(dialog.getByLabelText('Password'), { target: { value: 'long enough' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Use letters, digits, dots, hyphens and underscores.')).toBeInTheDocument();
  fireEvent.change(dialog.getByLabelText('Name'), { target: { value: 'team' } });
  answer = { username: 'team', in_force: false, available: true };
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith('/storefront/ocd/instances/s1/web-login', { username: 'team', password: 'long enough' }));
  expect(await screen.findByText('On within a minute')).toBeInTheDocument();
});
