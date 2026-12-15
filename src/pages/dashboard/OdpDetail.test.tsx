import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { OdpDetail } from './OdpDetail';
import { ToastProvider } from '../../components/Toast';

vi.mock('../../lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { api } from '../../lib/api';
const mockGet = vi.mocked(api.get);
const mockPost = vi.mocked(api.post);

const mockService = {
  id: 'odp-789',
  hostname: 'app.example.com',
  name: 'My ODP App',
  status: 'running',
  product_id: 'prod-odp-1',
  ip: '10.20.30.40',
  provider_resource_id: 'odp-res-1',
  next_due: '2026-10-01T00:00:00Z',
};

const mockCatalog = [
  { id: 'prod-odp-1', name: 'ODP Pro', category: 'odp', specs: { location: 'Nuremberg', runtime: 'Node.js 20' } },
];

function renderComponent() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/dashboard/odp/odp-789']}>
        <Routes>
          <Route path="/dashboard/odp/:id" element={<OdpDetail />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>
  );
}

describe('OdpDetail', () => {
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

  it('renders ODP service details', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('app.example.com')).toBeDefined();
    });

    expect(screen.getByText('ODP Pro')).toBeDefined();
  });

  it('renders service identifiers', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText('odp-789').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders safe View in OCD link with noopener,noreferrer and blocks javascript: URLs', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      if (path.includes('/pelican')) {
        return Promise.resolve({ panel_url: 'javascript:alert(1)' });
      }
      return Promise.resolve(null);
    });

    renderComponent();
    await waitFor(() => {
      expect(screen.getByText('View in OCD')).toBeDefined();
    });
    expect(screen.queryByText('Pelican Panel')).toBeNull();

    const panelLink = screen.getByRole('link', { name: /^View in OCD$/i });
    expect(panelLink.getAttribute('href')).toBe('https://ocd.vaultscope.de/auth/oauth/redirect/authentik');
    expect(panelLink.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('requires confirmation before killing container and calls POST /services/:id/kill', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      if (path.includes('/pelican')) return Promise.resolve({ panel_url: 'https://ocd.vaultscope.de', wings_state: 'stopping' });
      return Promise.resolve(null);
    });
    mockPost.mockResolvedValue({ ok: true, status: 'executed', action: 'kill', wings_state: 'offline' });

    renderComponent();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Kill$/i })).toBeDefined();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Kill$/i }));
    expect(mockPost).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog', { name: 'Kill Container' });
    expect(dialog).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Kill Immediately' }));
    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/storefront/services/odp-789/kill');
    });
    expect(await screen.findByText('Container force-killed immediately.')).toBeDefined();
  });

  it('requires confirmation before reinstalling container', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      if (path.includes('/pelican')) return Promise.resolve({ panel_url: 'https://ocd.vaultscope.de', wings_state: 'running' });
      return Promise.resolve(null);
    });
    mockPost.mockResolvedValue({ ok: true });

    renderComponent();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Reinstall$/i })).toBeDefined();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Reinstall$/i }));
    expect(mockPost).not.toHaveBeenCalled();

    expect(await screen.findByRole('dialog', { name: 'Reinstall Container' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Reinstall' }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/storefront/ocd/instances/odp-789/reinstall');
    });
    expect(await screen.findByRole('button', { name: 'Reinstalled' })).toBeDefined();
  });

  it('shows Restarted confirmation state and Start button when wings_state is offline', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      if (path.includes('/pelican')) return Promise.resolve({ panel_url: 'https://ocd.vaultscope.de', wings_state: 'running' });
      return Promise.resolve(null);
    });
    mockPost.mockResolvedValue({ ok: true, status: 'executed', action: 'restart', wings_state: 'starting' });

    renderComponent();
    const restartBtn = await screen.findByRole('button', { name: /^Restart$/i });
    fireEvent.click(restartBtn);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/storefront/services/odp-789/restart');
    });
    expect(await screen.findByText('Container restart signal sent.')).toBeDefined();
    expect(await screen.findByRole('button', { name: 'Restarted' })).toBeDefined();

    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(mockService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      if (path.includes('/pelican')) return Promise.resolve({ panel_url: 'https://ocd.vaultscope.de', wings_state: 'offline' });
      return Promise.resolve(null);
    });
    mockPost.mockResolvedValue({ ok: true, status: 'executed', action: 'start', wings_state: 'starting' });

    renderComponent();
    const startBtn = await screen.findByRole('button', { name: /^Start$/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/storefront/services/odp-789/start');
    });
  });

  it('displays tier compatibility warning banner when MariaDB runs on OCD Container Starter', async () => {
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) {
        return Promise.resolve({
          ...mockService,
          product_id: 'prod-ocd-starter',
          ocd_template_slug: 'mariadb',
          config: { app_slug: 'mariadb' },
        });
      }
      if (path.includes('/storefront/catalog')) {
        return Promise.resolve([
          {
            id: 'prod-ocd-starter',
            name: 'OCD Container Starter',
            category: 'odp',
            specs: {
              tier_key: 'starter',
              cpu: '1 vCPU (Shared)',
              ram: '1 GB RAM (Shared)',
              disk: '15 GB Enterprise HDD Persistent Volume',
            },
          },
        ]);
      }
      if (path.includes('/storefront/ocd/apps')) {
        return Promise.resolve([
          {
            slug: 'mariadb',
            name: 'MariaDB Server',
            min_cpu_cores: 1,
            min_ram_mb: 1024,
            min_disk_gb: 20,
            compose_template: {
              tier_verification: {
                verified_min_tier: 'standard',
                failed_tiers: ['starter'],
                warnings: {
                  starter: 'Warning: MariaDB requires 20 GB Disk; Starter only offers 15 GB.',
                },
              },
            },
          },
        ]);
      }
      return Promise.resolve(null);
    });

    renderComponent();
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('20 GB');
  });

  it('toggles Cancel at Period End and Revoke Cancel optimistically', async () => {
    let cancelled = false;
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) {
        return Promise.resolve({ ...mockService, cancel_at_period_end: cancelled });
      }
      if (path.includes('/storefront/catalog')) return Promise.resolve(mockCatalog);
      return Promise.resolve(null);
    });
    mockPost.mockImplementation((path: string) => {
      if (path.endsWith('/cancel')) {
        cancelled = true;
        return Promise.resolve({ ok: true, cancel_at_period_end: true });
      }
      if (path.endsWith('/uncancel')) {
        cancelled = false;
        return Promise.resolve({ ok: true, cancel_at_period_end: false });
      }
      return Promise.resolve({ ok: true });
    });

    renderComponent();
    const cancelBtn = await screen.findByRole('button', { name: 'Cancel at Period End' });
    fireEvent.click(cancelBtn);

    const confirmCancelBtn = await screen.findByRole('button', { name: 'Confirm Cancellation' });
    fireEvent.click(confirmCancelBtn);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/storefront/services/odp-789/cancel', {
        mode: 'period_end',
      });
    });
    const revokeBtn = await screen.findByRole('button', { name: 'Revoke Cancel' });
    expect(revokeBtn).toBeDefined();

    fireEvent.click(revokeBtn);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/storefront/services/odp-789/uncancel');
    });
    expect(await screen.findByRole('button', { name: 'Cancel at Period End' })).toBeDefined();
  });
});

describe('OdpDetail in game server mode', () => {
  const gameService = { ...mockService, id: 'game-1', name: 'Survival', product_id: 'prod-game', product_category: 'gameserver' };
  const gameCatalog = [{ id: 'prod-game', name: 'Game 4 GB', category: 'gameserver', provider: 'ocd_engine', specs: {} }];

  function LocationProbe() {
    return <div data-testid="location">{useLocation().pathname}</div>;
  }

  function renderAt(path: string) {
    return render(
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/dashboard/odp/:id" element={<><OdpDetail /><LocationProbe /></>} />
            <Route path="/dashboard/games/:id" element={<><OdpDetail /><LocationProbe /></>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>,
    );
  }

  beforeEach(() => {
    mockGet.mockReset();
    mockGet.mockImplementation((path: string) => {
      if (path.includes('/storefront/services/')) return Promise.resolve(gameService);
      if (path.includes('/storefront/catalog')) return Promise.resolve(gameCatalog);
      return Promise.resolve(null);
    });
  });

  it('links back to Game Servers', async () => {
    renderAt('/dashboard/games/game-1');
    const back = await screen.findByRole('link', { name: 'Game Servers' });
    expect(back.getAttribute('href')).toBe('/dashboard/games');
  });

  it('moves a game server opened under /dashboard/odp to /dashboard/games', async () => {
    renderAt('/dashboard/odp/game-1');
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/dashboard/games/game-1'));
  });
});
