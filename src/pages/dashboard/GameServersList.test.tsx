import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));
const toast = vi.fn();
vi.mock('../../components/Toast', () => ({ useToast: () => ({ toast }) }));

import { api } from '../../lib/api';
import { GameServersList } from './GameServersList';

const mockGet = vi.mocked(api.get);
const mockPost = vi.mocked(api.post);

const catalog = [
  { id: 'p-game', name: 'Game 4 GB', category: 'gameserver', provider: 'ocd_engine' },
  { id: 'p-ocd', name: 'OCD Standard', category: 'odp', provider: 'ocd_engine' },
];
const games = [{ slug: 'minecraft-paper', name: 'Paper', game: { game: 'minecraft', variant: 'paper', ports: 1 } }];
const services = [
  { id: 'g1', name: 'Survival', hostname: 'mc.example.test', status: 'running', product_id: 'p-game', product_category: 'gameserver', ocd_template_slug: 'minecraft-paper', next_due: '2027-01-01T00:00:00Z' },
  { id: 'g2', name: 'Creative', status: 'stopped', product_id: 'p-game', product_category: 'gameserver', ocd_template_slug: 'minecraft-paper' },
  { id: 'o1', name: 'Nextcloud', status: 'running', product_id: 'p-ocd', product_category: 'odp', ocd_template_slug: 'nextcloud' },
];

function mockApi(list = services) {
  mockGet.mockImplementation((path: string) =>
    Promise.resolve(path === '/storefront/services' ? list : path === '/storefront/catalog' ? catalog : games) as any,
  );
}

const renderList = () =>
  render(
    <MemoryRouter>
      <GameServersList />
    </MemoryRouter>,
  );

describe('GameServersList', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
    toast.mockReset();
  });
  afterEach(() => vi.restoreAllMocks());

  it('lists only game servers, with game type, plan and running count', async () => {
    mockApi();
    renderList();
    expect(await screen.findByText('Survival')).toBeDefined();
    expect(screen.getByText('Creative')).toBeDefined();
    expect(screen.queryByText('Nextcloud')).toBeNull();
    expect(screen.getAllByText('Minecraft: Java Edition · Paper').length).toBe(2);
    expect(screen.getByText('1/2 running')).toBeDefined();
    expect(screen.getByText('Survival').closest('a')?.getAttribute('href')).toBe('/dashboard/games/g1');
  });

  it('enables only the power actions that fit the state', async () => {
    mockApi();
    renderList();
    await screen.findByText('Survival');
    expect((screen.getByRole('button', { name: 'Start Survival' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Stop Survival' }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: 'Start Creative' }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: 'Restart Creative' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('starts a server through the services power endpoint', async () => {
    mockApi();
    mockPost.mockResolvedValue({});
    renderList();
    fireEvent.click(await screen.findByRole('button', { name: 'Start Creative' }));
    await waitFor(() => expect(mockPost).toHaveBeenCalledWith('/storefront/services/g2/start'));
    expect(toast).toHaveBeenCalledWith('Creative is starting.', 'success');
  });

  it('asks before stopping and does nothing when declined', async () => {
    mockApi();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderList();
    fireEvent.click(await screen.findByRole('button', { name: 'Stop Survival' }));
    expect(confirm).toHaveBeenCalled();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('tells apart servers that share a default name', async () => {
    const twin = { product_id: 'p-game', product_category: 'gameserver', ocd_template_slug: 'minecraft-paper', status: 'running', name: 'Game 4 GB (minecraft-paper)', hostname: 'srv-01a27485' };
    mockApi([
      { ...twin, id: '01a27485-0000-7000-8000-00000000aaa1' },
      { ...twin, id: '01a27485-0000-7000-8000-00000000bbb2' },
    ]);
    renderList();
    expect(await screen.findByText('#00aaa1')).toBeDefined();
    expect(screen.getByText('#00bbb2')).toBeDefined();
    // The tag is part of each server's accessible name too.
    expect(screen.getByRole('button', { name: 'Stop Game 4 GB (minecraft-paper) #00aaa1' })).toBeDefined();
  });

  it('shows an empty state that links to ordering a game server', async () => {
    mockApi([services[2]]);
    renderList();
    const link = await screen.findByRole('link', { name: /Create your first game server/ });
    expect(link.getAttribute('href')).toBe('/dashboard/new?category=game');
  });

  it('offers a retry when the services cannot be loaded', async () => {
    mockGet.mockRejectedValue(new Error('down'));
    renderList();
    await waitFor(() => expect(screen.queryByText('Loading...')).toBeNull());
    expect(screen.getByRole('button', { name: /retry|try again/i })).toBeDefined();
  });
});
