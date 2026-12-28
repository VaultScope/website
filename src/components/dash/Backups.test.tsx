import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../i18n';
import { api } from '../../lib/api';
import { ToastProvider } from '../Toast';
import { Backups } from './Backups';

vi.mock('../../lib/api', async (real) => ({ ...(await real<typeof import('../../lib/api')>()), api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));

const made = { id: 'b1', name: 'Before the update', state: 'done', size_bytes: 4096, created_at: '2026-12-01T10:00:00Z', completed_at: '2026-12-01T10:01:00Z', copy: null };
const box = { id: 'box', name: 'Archive', status: 'running', product_category: 'storage', product_provider: 'sftpgo' };
let count = 0;
const show = (list: object, services: object[] = [box]) => {
  vi.mocked(api.get).mockImplementation((async (path: string) => (path === '/storefront/services' ? services : { backups: [made], limit: 3, daily: { on: false, next_at: null }, storage: null, unavailable: null, ...list })) as never);
  render(<MemoryRouter><LanguageProvider><ToastProvider><Backups id={`b${(count += 1)}`} name="Notes" game={false} /></ToastProvider></LanguageProvider></MemoryRouter>);
  return `/storefront/ocd/instances/b${count}/backups`;
};

beforeEach(async () => {
  vi.clearAllMocks();
  (await import('../../lib/live')).forget();
  for (const call of [api.put, api.post]) vi.mocked(call).mockResolvedValue({} as never);
});

it('copies one backup, and every new one from then on', async () => {
  const path = show({});
  fireEvent.click(await screen.findByRole('button', { name: 'Copy Before the update to a storage' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Copy' }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(`${path}/b1/copy`, { storage_id: 'box' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('switch', { name: /Copy new backups/ }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(`${path}/storage`, { storage_id: 'box', keep: 14 }));
});

it('says where a copy is and why one failed, and changes how many stay', async () => {
  const path = show({
    storage: { storage_id: 'box', keep: 7 },
    backups: [
      { ...made, copy: { storage_id: 'box', path: '/backups/notes-1/a.tar.gz', state: 'done', problem: null } },
      { ...made, id: 'b2', name: 'Big', copy: { storage_id: 'box', path: '/x/b', state: 'failed', problem: 'full' } },
    ],
  });
  expect(await screen.findByRole('link', { name: 'Copy in Archive' })).toHaveAttribute('href', '/dashboard/sftp/box?tab=files&dir=%2Fbackups%2Fnotes-1');
  expect(screen.getByText('Not copied: the storage is full')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Copies to keep'), { target: { value: '30' } });
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(`${path}/storage`, { storage_id: 'box', keep: 30 }));
});
