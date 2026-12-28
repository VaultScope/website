import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../i18n';
import { api } from '../../lib/api';
import { ToastProvider } from '../Toast';
import { StorageFiles } from './StorageFiles';

vi.mock('../../lib/api', async (real) => ({ ...(await real<typeof import('../../lib/api')>()), api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));

const link = { id: 'l1', url: 'https://example.com/api/s/t/a.mp4', path: '/clips/a.mp4', folder: false, expires_at: null, expired: false, opened: 1 };

it('goes into a folder, shares a file for a day and takes the link back', async () => {
  vi.mocked(api.get).mockImplementation((async (path: string) =>
    path.endsWith('/shares') ? [] : path.includes('clips') ? [{ name: 'a.mp4', folder: false, size: 10, modified_at: null }] : [{ name: 'clips', folder: true, size: 0, modified_at: null }]) as never);
  vi.mocked(api.post).mockResolvedValue(link as never);
  vi.mocked(api.delete).mockResolvedValue({} as never);
  render(<MemoryRouter><LanguageProvider><ToastProvider><StorageFiles path="/box/storage" /></ToastProvider></LanguageProvider></MemoryRouter>);

  expect(await screen.findByText(/None yet/)).toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: 'clips' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Share a.mp4' }));
  fireEvent.click(screen.getByRole('radio', { name: '1 day' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create link' }));
  await waitFor(() => expect(api.post).toHaveBeenCalled());
  const [path, body] = vi.mocked(api.post).mock.calls[0] as unknown as [string, { path: string; expires_at: string }];
  expect([path, body.path]).toEqual(['/box/storage/shares', '/clips/a.mp4']);
  expect(Math.abs(Date.parse(body.expires_at) - Date.now() - 86_400_000)).toBeLessThan(10_000);

  expect(await screen.findByText('Never expires, opened once')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Delete the link to a.mp4' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/box/storage/shares/l1'));
  expect(await screen.findByText(/None yet/)).toBeInTheDocument();
});
