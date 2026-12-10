import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { OdpList } from './OdpList';
import { ToastProvider } from '../../components/Toast';

vi.mock('../../lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { api } from '../../lib/api';
const mockGet = vi.mocked(api.get);

const mockCatalog = [
  { id: 'prod-odp', name: 'ODP Standard', category: 'odp', specs: { location: 'Nuremberg' } },
  { id: 'prod-vps', name: 'VPS', category: 'vps', specs: {} },
];

const mockServices = [
  { id: 'svc-odp-1', hostname: 'app.example.com', name: 'My ODP', status: 'running', product_id: 'prod-odp', next_due: '2026-09-15T00:00:00Z', ip: '10.0.0.10' },
  { id: 'svc-vps-1', hostname: 'web-01', name: 'A VPS', status: 'running', product_id: 'prod-vps', next_due: null, ip: '10.0.0.5' },
];

function renderComponent() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <OdpList />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('OdpList', () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it('shows loading state', () => {
    mockGet.mockReturnValue(new Promise(() => {}));
    renderComponent();
    expect(screen.getByText('Loading...')).toBeDefined();
  });

  it('renders page heading', () => {
    mockGet.mockReturnValue(new Promise(() => {}));
    renderComponent();
    expect(screen.getByText(/One-Click Deploy \(OCD\)/i)).toBeDefined();
  });

  it('filters services to only show ODP category', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/storefront/services') return Promise.resolve(mockServices);
      if (path === '/storefront/catalog') return Promise.resolve(mockCatalog);
      return Promise.resolve([]);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText('app.example.com').length).toBeGreaterThan(0);
    });

    expect(screen.queryByText('A VPS')).toBeNull();
  });

  it('shows endpoint and location from catalog', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/storefront/services') return Promise.resolve(mockServices);
      if (path === '/storefront/catalog') return Promise.resolve(mockCatalog);
      return Promise.resolve([]);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Nuremberg')).toBeDefined();
    });
  });

  it('shows empty state when no ODP services', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/storefront/services') return Promise.resolve([]);
      if (path === '/storefront/catalog') return Promise.resolve(mockCatalog);
      return Promise.resolve([]);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('No OCD instances found.')).toBeDefined();
    });
  });

  it('renders "Deploy OCD" button', () => {
    mockGet.mockReturnValue(new Promise(() => {}));
    renderComponent();
    expect(screen.getByText('Deploy OCD')).toBeDefined();
  });

  it('lists the live apps in the app store with a managed deploy link', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === '/storefront/services') return Promise.resolve([]);
      if (path === '/storefront/catalog') return Promise.resolve(mockCatalog);
      if (path === '/storefront/ocd/apps') {
        return Promise.resolve([
          {
            slug: 'gitea',
            name: 'Gitea',
            category: 'Developer Tools',
            spdx_license: 'MIT',
            license_tier: 'osi_permissive',
            image_repo: 'ghcr.io/parkervcp/yolks',
            default_tag: 'debian',
            latest_version: '28.4.0',
          },
        ]);
      }
      if (path === '/storefront/ocd/nodes') {
        return Promise.resolve({ connected_nodes: [], discoverable_vaultscope_servers: [] });
      }
      return Promise.resolve([]);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Browse Docker App Store')).toBeDefined();
    });
    fireEvent.click(screen.getByText('Browse Docker App Store'));
    const link = await screen.findByRole('link', { name: 'Deploy Managed' });
    expect(link.getAttribute('href')).toBe('/dashboard/new?category=odp&app=gitea');
    expect(screen.queryByText('BYO VPS Export Only')).toBeNull();
  });
});
