import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { forget } from '../../lib/live';
import { ServerDetail } from './ServerDetail';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const vps = { id: 'svc-1', name: 'Web', status: 'running', product_category: 'vps', product_name: 'CX22', ip: '185.1.2.3', price: '20', next_due: '2027-02-01T00:00:00Z' };
const machine = { state: 'running', rescue: false, iso: null, system: 'Debian 13', addresses: [{ address: '185.1.2.3', names: [] }], can: ['restart', 'stop'], task: null, unavailable: null };
let service: Record<string, unknown>;
let server: Record<string, unknown>;

const show = (at = '/dashboard/vps/svc-1') =>
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          <Route path="/dashboard/vps/:id" element={<ServerDetail />} />
          <Route path="/dashboard/ds/:id" element={<ServerDetail />} />
          <Route path="/dashboard/sftp/:id" element={<p>Storage page</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  forget();
  vi.clearAllMocks();
  service = { ...vps };
  server = { ...machine };
  api.get.mockImplementation((path: string) => {
    if (path === '/storefront/services/svc-1') return Promise.resolve(service);
    if (path === '/storefront/services/svc-1/server') return Promise.resolve(server);
    return Promise.resolve(null);
  });
  api.post.mockResolvedValue({});
});

describe('ServerDetail', () => {
  it('tells a service that isn’t there apart from an outage', async () => {
    api.get.mockRejectedValue(Object.assign(new Error('not found'), { status: 404 }));
    show();
    expect(await screen.findByText('Service not found')).toBeInTheDocument();
  });

  it('offers to try again when the service can’t be loaded', async () => {
    api.get.mockRejectedValue(Object.assign(new Error('down'), { status: 503 }));
    show();
    expect(await screen.findByRole('button', { name: /again|retry/i })).toBeInTheDocument();
    expect(screen.queryByText('Service not found')).toBeNull();
  });

  it('shows the server, the way back, and restarts it', async () => {
    show();
    expect(await screen.findByText('ssh root@185.1.2.3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Cloud VPS/ }).getAttribute('href')).toBe('/dashboard/vps');
    expect(screen.getByText('CX22')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Restart' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/svc-1/restart'));
  });

  it('moves a storage service to its own page', async () => {
    service = { ...vps, product_category: 'sftp' };
    show();
    expect(await screen.findByText('Storage page')).toBeInTheDocument();
  });

  it('cancels at the end of the period only once confirmed', async () => {
    show('/dashboard/vps/svc-1?tab=settings');
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel service' }));
    const dialog = within(screen.getByRole('dialog'));
    const go = dialog.getByRole('button', { name: 'Cancel at period end' });
    expect(go).toBeDisabled();
    service = { ...vps, cancel_at_period_end: true };
    fireEvent.click(dialog.getByRole('checkbox'));
    fireEvent.click(go);
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/svc-1/cancel', { mode: 'end_of_period', reason: undefined, feedback: undefined }));
    fireEvent.click(await screen.findByRole('button', { name: 'Undo cancellation' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/svc-1/uncancel', {}));
  });

  it('never links a script address as the remote access of a dedicated server', async () => {
    service = { ...vps, product_category: 'dedicated' };
    server = { ...machine, can: ['remote_access'] };
    const usual = api.get.getMockImplementation()!;
    api.get.mockImplementation((path: string) => (path.endsWith('/server/access') ? Promise.resolve({ address: 'javascript:alert(1)', username: 'admin', password: null, note: null }) : usual(path)));
    const { container } = show('/dashboard/ds/svc-1');
    fireEvent.click(await screen.findByRole('button', { name: 'View KVM credentials' }));
    expect(await screen.findByText('admin')).toBeInTheDocument();
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(screen.getByRole('link', { name: /Dedicated servers/ }).getAttribute('href')).toBe('/dashboard/ds');
  });
});
