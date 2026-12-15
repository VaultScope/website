import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DsDetail } from './DsDetail';
import { ToastProvider } from '../../components/Toast';

vi.mock('../../lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { api } from '../../lib/api';
const mockGet = vi.mocked(api.get);
const mockPost = vi.mocked(api.post);

const mockService = {
  id: 'ds-456',
  hostname: 'bare-metal-01',
  name: 'DS Enterprise',
  status: 'running',
  product_id: 'prod-ds-1',
  ip: '195.1.2.3',
  provider_resource_id: 'hetzner-abc',
  next_due: '2026-11-01T00:00:00Z',
};

const mockCatalog = [
  { id: 'prod-ds-1', name: 'DS Enterprise', category: 'ds', specs: { location: 'Helsinki', ram: '128 GB', server_type: 'AMD EPYC 7763', disk: '4x 4TB Enterprise HDD' } },
];

function renderComponent() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/dashboard/ds/ds-456']}>
        <Routes>
          <Route path="/dashboard/ds/:id" element={<DsDetail />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>
  );
}

describe('DsDetail', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
  });

  it('shows loading state initially', () => {
    mockGet.mockReturnValue(new Promise(() => {}));
    renderComponent();
    expect(screen.getByText('Loading...')).toBeDefined();
  });

  it('shows "Service not found" when null', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(null);
      if (path.includes('/storefront/catalog')) return Promise.resolve([]);
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Service not found')).toBeDefined();
    });
  });

  it('tells an outage apart from a missing service', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.reject(Object.assign(new Error('Bad gateway'), { status: 502 }));
      return Promise.resolve([]);
    });
    renderComponent();
    expect(await screen.findByText('Could not load this service.')).toBeDefined();
    expect(screen.queryByText('Service not found')).toBeNull();
  });

  it('shows not found for a 404', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.reject(Object.assign(new Error('service not found'), { status: 404 }));
      return Promise.resolve([]);
    });
    renderComponent();
    expect(await screen.findByText('Service not found')).toBeDefined();
  });

  it('renders server details after load', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('bare-metal-01')).toBeDefined();
    });

    // Shown in the header and in the Billing panel.
    expect(screen.getAllByText('DS Enterprise').length).toBeGreaterThan(0);
    expect(screen.getByText('128 GB')).toBeDefined();
    expect(screen.getByText('AMD EPYC 7763')).toBeDefined();
  });

  it('renders VaultScope ID and Provider ID', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText('ds-456').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('hetzner-abc')).toBeDefined();
    });
  });

  it('masks IPv4 by default', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('195.•••.•••.•••')).toBeDefined();
    });
  });

  it('renders back link to Dedicated Servers list', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      const link = screen.getByText('Dedicated Servers').closest('a');
      expect(link?.getAttribute('href')).toBe('/dashboard/ds');
    });
  });

  it('renders Danger Zone with Delete button', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Delete')).toBeDefined();
    });
  });

  it('sanitizes IPMI endpoint URL and rejects javascript: URLs', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });
    mockPost.mockResolvedValueOnce({
      url: 'javascript:alert(1)',
      username: 'admin',
      password: 'secret',
    });

    const { container } = renderComponent();
    await waitFor(() => {
      expect(screen.getByText('IPMI / KVM')).toBeDefined();
    });

    fireEvent.click(screen.getByText('IPMI / KVM'));

    await waitFor(() => {
      expect(screen.getByText('IPMI / KVM Out-of-Band Session Active')).toBeDefined();
    });

    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(screen.getByText('N/A')).toBeDefined();
  });
});
