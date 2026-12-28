import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { forget } from '../../lib/live';
import { AppDetail } from './AppDetail';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const app = { id: 'a1', name: 'My App', status: 'running', product_category: 'odp', product_name: 'OCD Container Starter', hostname: 'app.example.com' };
let answers: Record<string, unknown>;

function Where() {
  return <div data-testid="where">{useLocation().pathname}</div>;
}
const show = (at = '/dashboard/odp/a1') =>
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          <Route path="/dashboard/odp/:id" element={<><AppDetail /><Where /></>} />
          <Route path="/dashboard/games/:id" element={<><AppDetail /><Where /></>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
const live = (state: string, more = {}) => ({ live: { state, measured_at: '2026-12-27T10:00:00Z', uptime_seconds: 60, cpu_percent: 1, cpu_limit_percent: 100, memory_bytes: 1, memory_limit_bytes: 1073741824, disk_bytes: 1, disk_limit_bytes: 16106127360, ...more } });

beforeEach(() => {
  localStorage.clear();
  forget();
  vi.clearAllMocks();
  answers = { '/storefront/services/a1': app, '/storefront/ocd/instances/a1/stats': live('running') };
  api.get.mockImplementation((path: string) => Promise.resolve(answers[path] ?? null));
  api.post.mockResolvedValue({});
});

const menu = async (item: string) => {
  fireEvent.click(await screen.findByRole('button', { name: 'More' }));
  return screen.getByRole('menuitem', { name: item });
};

describe('AppDetail', () => {
  it('opens the OCD panel at its sign-in, never at a script address', async () => {
    answers['/storefront/ocd/instances/a1/pelican'] = { panel_url: 'javascript:alert(1)' };
    show();
    const link = await menu('Open in OCD panel');
    expect(link.getAttribute('href')).toBe('https://ocd.vaultscope.de/auth/oauth/redirect/authentik');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('forces a stop only after asking', async () => {
    show();
    fireEvent.click(await menu('Force stop'));
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Force stop' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/a1/kill'));
  });

  it('switches the version only after asking, and leaves it alone where there is no choice', async () => {
    const path = '/storefront/ocd/instances/a1/startup';
    answers[path] = { command: 'node index.js', image: 'y:24', choices: [{ name: 'Node.js 24', image: 'y:24' }, { name: 'Node.js 22', image: 'y:22' }] };
    api.put.mockResolvedValue({ restarting: true });
    show('/dashboard/odp/a1?tab=settings');
    fireEvent.change(await screen.findByRole('combobox', { name: 'Version' }), { target: { value: 'y:22' } });
    expect(api.put).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Switch and restart' }));
    await waitFor(() => expect(api.put).toHaveBeenCalledWith(path, { image: 'y:22' }));
    expect(await screen.findByText('Restarting with Node.js 22.')).toBeInTheDocument();
  });

  it('offers only to start what is off', async () => {
    answers['/storefront/ocd/instances/a1/stats'] = live('offline');
    show();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Restart' })).toBeNull());
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/a1/start'));
  });

  it('warns when the plan is smaller than the app needs', async () => {
    answers['/storefront/services/a1'] = { ...app, ocd_template_slug: 'mariadb' };
    answers['/storefront/ocd/apps/mariadb'] = {
      slug: 'mariadb', name: 'MariaDB Server', min_cpu_cores: 1, min_ram_mb: 1024, min_disk_gb: 20,
      compose_template: { tier_verification: { verified_min_tier: 'standard', failed_tiers: ['starter'], warnings: { starter: 'Warning: MariaDB requires 20 GB Disk; Starter only offers 15 GB.' } } },
    };
    show();
    expect((await screen.findByText('This plan doesn’t meet the app’s requirements')).closest('[role="alert"]')?.textContent).toContain('20 GB');
  });

  it('moves a game server to its own address, with the way back to game servers', async () => {
    answers['/storefront/services/a1'] = { ...app, product_category: 'gameserver' };
    show();
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/dashboard/games/a1'));
    expect((await screen.findByRole('link', { name: /Game servers/ })).getAttribute('href')).toBe('/dashboard/games');
  });
});
