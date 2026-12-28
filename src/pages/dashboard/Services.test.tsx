import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { forget } from '../../lib/live';
import { Services } from './Services';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const services = [
  { id: 'v1', name: 'Web Server', status: 'running', product_category: 'vps', hostname: 'web-01.vaultscope.de', price: '30', next_due: '2027-01-01T00:00:00Z' },
  { id: 'f1', name: 'Backups', status: 'running', product_category: 'sftp', hostname: 'sftp.vaultscope.de', price: '12' },
  { id: 'o1', name: 'Nextcloud', status: 'running', product_category: 'odp', ocd_template_slug: 'nextcloud', hostname: 'cloud.vaultscope.dev' },
  { id: 'd1', name: 'Metal', status: 'pending', order_state: 'hardware_setup', order_state_note: 'Chassis racked in AMS01', product_category: 'dedicated' },
  { id: 'x', name: 'Old Server', status: 'terminated', product_category: 'vps' },
];
let answers: Record<string, unknown>;

function Where() {
  const at = useLocation();
  return <div data-testid="where">{at.pathname + at.search}</div>;
}
const show = (at = '/dashboard', type?: 'vps' | 'game' | 'ocd') =>
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          <Route path="/dashboard" element={<Services type={type} />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  forget();
  vi.clearAllMocks();
  answers = { '/storefront/services': services };
  api.get.mockImplementation((path: string) => Promise.resolve(answers[path] ?? []));
  api.post.mockResolvedValue({});
});

const hrefOf = (name: string) => screen.getByRole('link', { name }).getAttribute('href');

describe('Services', () => {
  it('lists what still exists, each with its own page, and how far an order is', async () => {
    show();
    expect(await screen.findByText('4 services, 1 being set up')).toBeInTheDocument();
    expect(hrefOf('Web Server')).toBe('/dashboard/vps/v1');
    expect(hrefOf('Backups')).toBe('/dashboard/sftp/f1');
    expect(hrefOf('Metal')).toBe('/dashboard/ds/d1');
    expect(screen.getByText('web-01.vaultscope.de')).toBeInTheDocument();
    expect(screen.getByText('Installing the system')).toBeInTheDocument();
    expect(screen.getByText('Chassis racked in AMS01')).toBeInTheDocument();
    expect(screen.queryByText('Old Server')).toBeNull();
  });

  it('shows only one kind where asked for, and how to order one when there is none', async () => {
    show('/dashboard', 'game');
    expect((await screen.findByRole('link', { name: 'Order now' })).getAttribute('href')).toContain('/dashboard/new?category=');
    expect(screen.queryByText('Web Server')).toBeNull();
  });

  it('restarts from the list, and asks before it stops', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Actions for Nextcloud' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Restart' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/o1/restart'));
    expect(await screen.findByText('Nextcloud is restarting.')).toBeInTheDocument();

    api.post.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Nextcloud' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Stop' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(api.post).not.toHaveBeenCalled();
  });

  it('says so when the services can’t be loaded, instead of showing none', async () => {
    api.get.mockRejectedValue(new Error('HTTP 503'));
    show();
    expect(await screen.findByRole('button', { name: /again|retry/i })).toBeInTheDocument();
    expect(screen.queryByText('No services yet')).toBeNull();
  });

  it('points to an unpaid invoice', async () => {
    answers['/storefront/billing'] = { has_unpaid_invoices: true, open_invoices_count: 1, amount_due: '29.99' };
    show();
    expect(await screen.findByText('1 unpaid invoice')).toBeInTheDocument();
    expect(screen.getByText(/€29\.99 to pay/)).toBeInTheDocument();
    expect(hrefOf('View and pay')).toBe('/dashboard/billing');
  });

  it('sends a deploy link on to the order, without asking the API', () => {
    show('/dashboard?deploy=nodvard-deck');
    expect(screen.getByTestId('where').textContent).toContain('/dashboard/new?');
    expect(screen.getByTestId('where').textContent).toContain('nodvard-deck');
    expect(api.get).not.toHaveBeenCalled();
  });

  it('shows one group with what it costs and uses, and restarts it as a whole', async () => {
    const app = (id: string, name: string, price: string, group?: string, more = {}) => ({ id, name, status: 'running', product_category: 'odp', ocd_template_slug: id, price, ocd_group_id: group, ...more });
    answers = {
      '/storefront/services': [app('a', 'Shop', '6', 'g1'), app('b', 'Shop DB', '60', 'g1', { billing_cycle: 'yearly' }), app('c', 'Wiki', '9')],
      '/storefront/ocd/groups': [{ id: 'g1', name: 'Webshop' }, { id: 'g2', name: 'Empty' }],
      '/storefront/ocd/glances': [
        { service_id: 'a', running: true, cpu_percent: [10, 20], cpu_limit_percent: 100, memory_bytes: 1024 ** 3, traffic_bytes: 0, port: null, srv: null },
        { service_id: 'b', running: true, cpu_percent: [40], cpu_limit_percent: 100, memory_bytes: 1024 ** 3, traffic_bytes: 0, port: null, srv: null },
      ],
      '/storefront/config': { tax_rate_percent: '0', small_business_exempt: true },
    };
    api.post.mockResolvedValue({ affected_instances: 2, total_instances: 2 });
    show('/dashboard', 'ocd');
    expect(await screen.findByRole('link', { name: 'Wiki' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Empty/ })).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: /^Webshop/ }));
    expect(screen.queryByRole('link', { name: 'Wiki' })).toBeNull();
    const whole = within(screen.getByRole('region', { name: 'Webshop' }));
    expect(whole.getByText('€11.00')).toBeInTheDocument();
    expect(whole.getByText('30%')).toBeInTheDocument();
    expect(whole.getByText('2 GB')).toBeInTheDocument();
    fireEvent.click(whole.getByRole('button', { name: 'Restart all' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/ocd/groups/g1/action', { action: 'restart' }));
    expect(await screen.findByText('Restarting 2 apps.')).toBeInTheDocument();
  });
});
