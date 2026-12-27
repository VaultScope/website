import { render, screen, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n';
import { api } from '../lib/api';
import { checkGameOnPlan } from '../lib/gameServers';

vi.mock('../lib/api', () => ({
  api: {
    get: vi.fn(),
  },
}));

const game = (slug: string, name: string, gameId: string, ram: number, deployable = true) => ({
  slug,
  name,
  description: '',
  category: 'Game Servers',
  min_cpu_cores: '1.0',
  min_ram_mb: ram,
  min_disk_gb: 15,
  env_schema: [],
  deployable,
  unavailable_reason: deployable ? null : 'Needs an API key.',
  game: { game: gameId, variant: slug, ports: 1 },
});

const plan = (id: string, ramGb: number, price: string) => ({
  id,
  name: `Game ${ramGb} GB`,
  category: 'gameserver',
  provider: 'ocd_engine',
  price,
  stock: null,
  hidden: false,
  specs: { ram_mb: ramGb * 1024, cpu_cores: ramGb >= 8 ? 3 : 1, disk_gb: Math.max(15, ramGb * 5) },
});

function mockApi(plans: unknown[]) {
  vi.mocked(api.get).mockImplementation(async (path: string) => {
    if (path === '/storefront/ocd/games') {
      return [
        game('game-minecraft-paper', 'Minecraft: Paper', 'minecraft', 2048),
        game('game-minecraft-curseforge', 'Minecraft: CurseForge modpack', 'minecraft', 6144, false),
        game('game-rust', 'Rust', 'rust', 10240),
      ];
    }
    if (path === '/storefront/catalog') return plans;
    return {};
  });
}

async function renderPage() {
  const { InfrastructureGameServers } = await import('./InfrastructureGameServers');
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <InfrastructureGameServers />
      </LanguageProvider>
    </MemoryRouter>,
  );
}

describe('InfrastructureGameServers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists the games with their types and marks unavailable ones', async () => {
    mockApi([]);
    await renderPage();
    expect(await screen.findByText('Paper')).toBeInTheDocument();
    expect(screen.getByText(/CurseForge modpack · soon/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Rust' })).toBeInTheDocument();
  });

  it('says plans launch soon while none are on sale', async () => {
    mockApi([]);
    await renderPage();
    expect(await screen.findByText(/^Game server plans launch soon/)).toBeInTheDocument();
  });

  it('shows each plan with the games it runs and an order link', async () => {
    mockApi([plan('p2', 2, '3.00'), plan('p10', 10, '15.00')]);
    await renderPage();
    const small = (await screen.findByRole('heading', { name: /^2.GB RAM/ })).parentElement!;
    expect(await within(small).findByText('Minecraft')).toBeInTheDocument();
    expect(within(small).getByRole('link', { name: 'Order' })).toHaveAttribute(
      'href',
      '/dashboard/new?category=gameserver&product=p2',
    );
    const big = screen.getByRole('heading', { name: /^10.GB RAM/ }).parentElement!;
    expect(within(big).getByText('Minecraft, Rust')).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/storefront/ocd/games'));
  });
});

describe('checkGameOnPlan', () => {
  it('reports what a plan is missing', () => {
    const t = { min_ram_mb: 10240, min_cpu_cores: '3.0', min_disk_gb: 30 };
    expect(checkGameOnPlan(t, { specs: { ram_mb: 10240, cpu_cores: 3, disk_gb: 50 } })).toEqual({ ok: true, missing: [] });
    expect(checkGameOnPlan(t, { specs: { ram_mb: 8192, cpu_cores: 3, disk_gb: 40 } }).missing).toEqual(['10 GB RAM']);
    // cpu_pct counts when cpu_cores is absent (300 % = 3 vCPU).
    expect(checkGameOnPlan(t, { specs: { ram_mb: 10240, cpu_pct: 300, disk_gb: 30 } }).ok).toBe(true);
  });
});
