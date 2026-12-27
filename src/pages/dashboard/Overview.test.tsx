import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { DashboardOverview } from './Overview';
import { setQuickNavIds } from '../../lib/quickNav';

vi.mock('../../lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { api } from '../../lib/api';
const mockGet = vi.mocked(api.get);

const mockServices = [
  { id: 'svc-1', name: 'Web Server', status: 'running', hostname: 'web-01.vaultscope.de', ip: '10.0.0.1', price: '29.99', next_due: '2026-09-01', config: {} },
  { id: 'svc-2', name: 'DB Server', status: 'running', hostname: 'db-01.vaultscope.de', ip: '10.0.0.2', price: '49.99', next_due: '2026-09-01', config: {} },
  { id: 'svc-3', name: 'Old Server', status: 'terminated', hostname: 'old-01', ip: '10.0.0.3', price: '19.99', next_due: null, config: {} },
];

function renderComponent() {
  return render(
    <MemoryRouter>
      <DashboardOverview />
    </MemoryRouter>
  );
}

describe('DashboardOverview', () => {
  beforeEach(() => {
    mockGet.mockReset();
    localStorage.clear();
  });

  it('shows loading state initially', () => {
    mockGet.mockReturnValue(new Promise(() => {}));
    renderComponent();
    expect(screen.getByText('Loading services...')).toBeDefined();
  });

  it('renders service count excluding terminated', async () => {
    mockGet.mockResolvedValue(mockServices);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('2 Services')).toBeDefined();
    });
  });

  it('does not render "All operational", "Active Footprint", or "Frankfurt DE-FRA1 & Nuremberg"', async () => {
    mockGet.mockResolvedValue(mockServices);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('2 Services')).toBeDefined();
    });

    expect(screen.queryByText('All operational')).toBeNull();
    expect(screen.queryByText('Active Footprint')).toBeNull();
    expect(screen.queryByText(/Frankfurt DE-FRA1 & Nuremberg/i)).toBeNull();
  });

  it('shows attention message when a service is not running', async () => {
    const withPending = [...mockServices];
    withPending[0] = { ...withPending[0], status: 'pending' };
    mockGet.mockResolvedValue(withPending);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Some services need attention')).toBeDefined();
    });
  });

  it('calculates total monthly billing without VAT under the small-business rule', async () => {
    mockGet.mockResolvedValue(mockServices);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('€79.98 / month')).toBeDefined();
      expect(screen.getByText('No VAT charged (§ 19 UStG)')).toBeDefined();
    });
  });

  it('adds the VAT rate configured in CAMOS', async () => {
    mockGet.mockImplementation(((path: string) =>
      Promise.resolve(
        path === '/storefront/config'
          ? { tax_mode: 'exclusive', tax_rate_percent: 19, small_business_exempt: false }
          : mockServices,
      )) as typeof api.get);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('€95.18 / month incl. VAT')).toBeDefined();
      expect(screen.getByText('€79.98 net + 19% VAT')).toBeDefined();
    });
  });

  it('renders service table with names and hostnames', async () => {
    mockGet.mockResolvedValue(mockServices);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Web Server')).toBeDefined();
      expect(screen.getByText('web-01.vaultscope.de')).toBeDefined();
      expect(screen.getByText('DB Server')).toBeDefined();
      expect(screen.getByText('db-01.vaultscope.de')).toBeDefined();
    });
  });

  it('does not render terminated services in the table', async () => {
    mockGet.mockResolvedValue(mockServices);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Web Server')).toBeDefined();
    });

    expect(screen.queryByText('Old Server')).toBeNull();
  });

  it('shows empty state when no services', async () => {
    mockGet.mockResolvedValue([]);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/No services yet/)).toBeDefined();
    });
  });

  it('leaves ordering to the header button, so the page has no order button of its own', async () => {
    mockGet.mockResolvedValue([]);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/No services yet/)).toBeDefined();
    });
    expect(screen.queryByText('Order New')).toBeNull();
  });

  it('renders "View tickets" link', () => {
    mockGet.mockReturnValue(new Promise(() => {}));
    renderComponent();
    expect(screen.getByText('View tickets')).toBeDefined();
  });

  it('routes SFTP services to /dashboard/sftp/:id and VPS to /dashboard/vps/:id', async () => {
    mockGet.mockResolvedValue([
      { id: 'sftp-1', name: 'SFTP Sovereign Storage', product_category: 'sftp', product_provider: 'sftpgo', status: 'running', hostname: 'sftp.vaultscope.de', ip: '10.20.10.60', price: '12.00', next_due: null, config: {} },
      { id: 'vps-1', name: 'Standard VPS Instance', product_category: 'vps', product_provider: 'hetzner_cloud', status: 'running', hostname: 'vps.vaultscope.de', ip: '1.2.3.4', price: '20.00', next_due: null, config: {} },
    ]);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SFTP Sovereign Storage')).toBeDefined();
    });

    const manageLinks = screen.getAllByText('Manage').map(el => el.closest('a')?.getAttribute('href'));
    expect(manageLinks).toEqual(['/dashboard/sftp/sftp-1', '/dashboard/vps/vps-1']);
  });

  it('renders customized quick navigation items', async () => {
    setQuickNavIds(['sftp', 'mfa']);
    mockGet.mockResolvedValue([]);
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('SFTP')).toBeDefined();
      expect(screen.getByText('2FA Security')).toBeDefined();
    });
    expect(screen.queryByText('VPS')).toBeNull();
  });

  it('renders open invoice payment warning banner from billing endpoint', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/storefront/services') return Promise.resolve(mockServices);
      if (path === '/storefront/billing') {
        return Promise.resolve({
          balance: '€29.99',
          status: '1 open invoice awaiting payment',
          has_unpaid_invoices: true,
          has_overdue_invoices: false,
          upcoming_renewals_count: 0,
        });
      }
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Open Invoice Awaiting Payment')).toBeDefined();
      expect(screen.getByText(/Outstanding amount: €29.99/)).toBeDefined();
    });

    const payLink = screen.getByText('Pay Invoice').closest('a');
    expect(payLink?.getAttribute('href')).toBe('/dashboard/profile/billing');
  });

  it('renders 7-day upcoming renewal warning banner when upcoming_renewals_count > 0', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/storefront/services') return Promise.resolve(mockServices);
      if (path === '/storefront/billing') {
        return Promise.resolve({
          balance: '€0.00',
          status: 'No outstanding balance',
          has_unpaid_invoices: false,
          has_overdue_invoices: false,
          upcoming_renewals_count: 2,
        });
      }
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Upcoming Payment Required Within 7 Days')).toBeDefined();
      expect(screen.getByText('2 subscription renewal(s) scheduled within the next 7 days.')).toBeDefined();
    });

    const reviewLink = screen.getByText('Review Billing').closest('a');
    expect(reviewLink?.getAttribute('href')).toBe('/dashboard/profile/billing');
  });

  it('redirects /dashboard/?deploy=nodvard-deck to /dashboard/new?category=odp&app=nodvard-deck', () => {
    function LocationProbe() {
      const loc = useLocation();
      return <div data-testid="loc">{loc.pathname + loc.search}</div>;
    }

    render(
      <MemoryRouter initialEntries={['/dashboard/?deploy=nodvard-deck']}>
        <Routes>
          <Route path="/dashboard" element={<DashboardOverview />} />
          <Route path="/dashboard/new" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('loc').textContent).toBe('/dashboard/new?category=odp&app=nodvard-deck');
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('redirects /dashboard/?deploy=n8n&mode=vps to /dashboard/odp?deploy=n8n&mode=vps', () => {
    function LocationProbe() {
      const loc = useLocation();
      return <div data-testid="loc">{loc.pathname + loc.search}</div>;
    }

    render(
      <MemoryRouter initialEntries={['/dashboard/?deploy=n8n&mode=vps']}>
        <Routes>
          <Route path="/dashboard" element={<DashboardOverview />} />
          <Route path="/dashboard/odp" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('loc').textContent).toBe('/dashboard/odp?deploy=n8n&mode=vps');
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('shows a retryable error instead of an empty state when services fail to load', async () => {
    mockGet.mockImplementation(((path: string) =>
      path === '/storefront/services' ? Promise.reject(new Error('HTTP 503')) : Promise.resolve([])) as typeof api.get);
    render(<MemoryRouter><DashboardOverview /></MemoryRouter>);
    expect(await screen.findByText('Could not load your services.')).toBeDefined();
    expect(screen.queryByText('No services yet')).toBeNull();
    expect(screen.queryByText('Some services need attention')).toBeNull();
  });
});
