import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import { ToastProvider } from '../Toast';
import { AutoUpdate, type AutoUpdateState } from './AutoUpdate';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const off: AutoUpdateState = { on: false, unavailable: null, days: [1, 2, 3, 4, 5, 6, 7], from_hour: 3, hours: 2, time_zone: 'Europe/Berlin', major: false, next_at: null, step: null, last: null };
let answer: AutoUpdateState;
const show = () => render(<ToastProvider><MemoryRouter><AutoUpdate id="s1" name="Wiki" game={false} /></MemoryRouter></ToastProvider>);

beforeEach(() => {
  forget();
  vi.clearAllMocks();
  answer = off;
  api.get.mockImplementation(() => Promise.resolve(answer));
  api.put.mockResolvedValue({ ok: true });
});

it('asks for a time and for the risks before it is turned on', async () => {
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Set up' }));
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.getByRole('button', { name: 'Turn on' })).toBeDisabled();
  for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) fireEvent.click(dialog.getByRole('checkbox', { name: day }));
  fireEvent.click(dialog.getByRole('checkbox', { name: /I understand/ }));
  fireEvent.click(dialog.getByRole('button', { name: 'Turn on' }));
  expect(await dialog.findByText('Select at least one day.')).toBeInTheDocument();
  expect(api.put).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole('checkbox', { name: 'Sun' }));
  fireEvent.change(dialog.getByLabelText('From'), { target: { value: '23' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Turn on' }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith('/storefront/ocd/instances/s1/auto-update', expect.objectContaining({ days: [7], from_hour: 23, hours: 2, major: false, accept_risks: true })));
});

it('says how the last one ended', async () => {
  answer = { ...off, on: true, last: { result: 'undone', problem: 'start', from: '1.2', to: '1.3', at: '2026-12-01T03:20:00Z' } };
  show();
  expect(await screen.findByText(/1\.3 didn’t come up\. 1\.2 is running again/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Turn off' })).toBeInTheDocument();
});

it('explains why an app can’t', async () => {
  answer = { ...off, unavailable: 'at_start' };
  const { unmount } = show();
  expect(await screen.findByText(/loads the newest version at every start/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Set up' })).toBeNull();
  unmount();
  forget();
  answer = { ...off, unavailable: 'own_server' };
  show();
  await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
  expect(screen.queryByText('Automatic updates')).toBeNull();
});
