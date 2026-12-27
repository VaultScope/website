import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { forget } from '../../lib/live';
import { StorageDetail } from './StorageDetail';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const box = { host: 'sftp.vaultscope.de', port: 2022, username: 'vs_user', used_bytes: 1, quota_bytes: 100, files: 1, last_login_at: null, keys: [], unavailable: null };

describe('StorageDetail', () => {
  beforeEach(() => {
    localStorage.clear();
    forget();
    vi.clearAllMocks();
    api.get.mockImplementation((path: string) => {
      if (path === '/storefront/services/s1') return Promise.resolve({ id: 's1', name: 'Vault', status: 'running', product_category: 'sftp', config: { storage_gb: 150 } });
      if (path === '/storefront/services/s1/storage') return Promise.resolve(box);
      if (path === '/storefront/services/s1/credentials') return Promise.resolve({ password: 'decrypted-999' });
      return Promise.resolve(null);
    });
  });

  it('asks for the password only when needed, and copies it into the FTHR settings', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/dashboard/sftp/s1']}>
          <Routes><Route path="/dashboard/sftp/:id" element={<StorageDetail />} /></Routes>
        </MemoryRouter>
      </ToastProvider>,
    );
    fireEvent.click(await screen.findByRole('tab', { name: 'FTHR' }).catch(() => screen.findByRole('button', { name: 'FTHR' })));
    expect(api.get).not.toHaveBeenCalledWith('/storefront/services/s1/credentials');
    fireEvent.click(screen.getByRole('button', { name: 'Copy them' }));
    await waitFor(() => expect(write).toHaveBeenCalled());
    // The port is a number, as FTHR expects it.
    expect(JSON.parse(write.mock.calls[0][0])).toEqual({ username: 'vs_user', password: 'decrypted-999', port: 2022, domain: 'sftp.vaultscope.de', providerName: 'VaultScope' });
  });
});
