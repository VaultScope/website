import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../i18n';
import { api } from '../../lib/api';
import { forget, load } from '../../lib/live';
import { ToastProvider } from '../Toast';
import { ServerBackup } from './ServerBackup';

vi.mock('../../lib/api', async (real) => ({ ...(await real<typeof import('../../lib/api')>()), api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));

const box = { id: 'box', name: 'Archive', status: 'running', product_category: 'storage', product_provider: 'sftpgo' };
const PATH = '/storefront/services/s1/server-backup';
const now = new Date().toISOString();
const connected = { storage_id: 'box', folder: '/servers/web-1', connected_at: now, last_ok_at: null, last_failed_at: null };
const answer = (backup: object | null, services: object[] = [box]) => vi.mocked(api.get).mockImplementation((async (path: string) => (path === '/storefront/services' ? services : { backup })) as never);
const show = () => render(<MemoryRouter><LanguageProvider><ToastProvider><ServerBackup id="s1" name="web" /></ToastProvider></LanguageProvider></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  forget();
});

it('shows the command until the server is connected', async () => {
  answer(null);
  vi.mocked(api.post).mockResolvedValue({ command: 'curl -fsSL https://example.com/api/b/x | sh', expires_at: now } as never);
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Set up' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Show command' }));
  expect(await screen.findByText(/curl -fsSL/)).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith(PATH, { storage_id: 'box' });
  answer(connected);
  await act(async () => void (await load(PATH)));
  expect(await screen.findByText('A backup is running')).toBeInTheDocument();
  expect(screen.queryByText(/curl -fsSL/)).toBeNull();
});

it('says when backups fail or stay away, and disconnects', async () => {
  answer({ ...connected, connected_at: '2025-12-31T00:00:00Z', last_ok_at: '2026-01-01T00:00:00Z', last_failed_at: now });
  vi.mocked(api.delete).mockResolvedValue({} as never);
  show();
  expect(await screen.findByText(/^Failed:/)).toBeInTheDocument();
  answer({ ...connected, connected_at: '2026-01-01T00:00:00Z', last_ok_at: '2026-01-02T00:00:00Z' });
  await act(async () => void (await load(PATH)));
  expect(await screen.findByText('Nothing for two days')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'More for the nightly backup' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Disconnect' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Disconnect' }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith(PATH));
});

it('leads to the storage when there is none', async () => {
  answer(null, []);
  show();
  expect(await screen.findByRole('link', { name: 'View storage' })).toHaveAttribute('href', '/dashboard/sftp');
});
