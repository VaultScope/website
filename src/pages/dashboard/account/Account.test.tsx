import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../components/Toast';
import { forget } from '../../../lib/live';
import { Account } from './Account';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../../lib/api', () => ({ api, API_BASE: '/api' }));

const profile = { id: 'cust-123', email: 'max@example.com', name: 'Max', username: 'max', created_at: '2026-01-15T10:00:00Z' };
let services: unknown[];
const show = () => render(<ToastProvider><MemoryRouter><Account /></MemoryRouter></ToastProvider>);

beforeEach(() => {
  localStorage.clear();
  forget();
  vi.clearAllMocks();
  services = [];
  api.get.mockImplementation((path: string) => Promise.resolve(path === '/storefront/profile' ? profile : path === '/storefront/services' ? services : null));
});

const openDelete = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
  return within(screen.getByRole('dialog'));
};

describe('Account', () => {
  it('shows who the customer is', async () => {
    show();
    expect(await screen.findByText('max@example.com')).toBeInTheDocument();
    expect(screen.getByText('cust-123')).toBeInTheDocument();
    expect(screen.getByText('15 Jan 2026')).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveValue('Max');
  });

  it('says when the account can’t be loaded', async () => {
    api.get.mockRejectedValue(new Error('down'));
    show();
    expect(await screen.findByRole('button', { name: /again|retry/i })).toBeInTheDocument();
  });

  it('requests the data export, and shows why it was refused', async () => {
    api.post.mockResolvedValueOnce({ ok: true }).mockRejectedValueOnce(new Error('An export was requested less than an hour ago.'));
    show();
    const request = await screen.findByRole('button', { name: 'Request' });
    fireEvent.click(request);
    expect(await screen.findByText(/Your data arrives by email/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/storefront/profile/data-export');
    await waitFor(() => expect(request).toBeEnabled());
    fireEvent.click(request);
    expect(await screen.findByText(/less than an hour ago|could not be requested/)).toBeInTheDocument();
  });

  it('deletes the account only with the password', async () => {
    api.delete.mockResolvedValue({ ok: true });
    show();
    const dialog = await openDelete();
    fireEvent.click(dialog.getByRole('button', { name: 'Delete the account' }));
    expect(api.delete).not.toHaveBeenCalled();
    fireEvent.change(dialog.getByLabelText('Your password'), { target: { value: 'pw' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Delete the account' }));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/storefront/profile', { password: 'pw' }));
  });

  it('keeps the account while services still run', async () => {
    services = [{ id: 's', name: 'Web', status: 'running' }];
    show();
    await screen.findByText('max@example.com');
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/storefront/services'));
    const dialog = await openDelete();
    expect(await dialog.findByText(/You still have 1 service/)).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Delete the account' })).toBeDisabled();
  });
});
