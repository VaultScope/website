import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../lib/api';
import { FIRST_STEPS, type FirstSteps } from '../../lib/firstSteps';
import { forget } from '../../lib/live';
import { ToastProvider } from '../Toast';
import { AccountSteps, AppSteps } from './FirstSteps';

const fresh = { service: false, secured: false, app: false, discord: false };

function answer(steps: FirstSteps, more: Record<string, unknown> = {}) {
  return vi.spyOn(api, 'get').mockImplementation(async (path: string) => (path === FIRST_STEPS ? steps : more[path]) as never);
}
const show = (what: React.ReactNode) => render(<MemoryRouter><ToastProvider>{what}</ToastProvider></MemoryRouter>);

describe('First steps', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    forget();
  });

  it('ticks what is done and offers the rest', async () => {
    answer({ account: { ...fresh, service: true }, services: [] });
    show(<AccountSteps />);
    const [service, secured] = await screen.findAllByRole('listitem');
    expect(within(service).getByText('Done')).toBeInTheDocument();
    expect(within(secured).getByRole('link', { name: 'Set up' })).toHaveAttribute('href', '/dashboard/profile/mfa');
  });

  it('leaves out Discord where it can’t be linked, and goes once everything is done', async () => {
    answer({ account: { service: true, secured: true, app: false }, services: [] });
    const first = show(<AccountSteps />);
    expect(await screen.findAllByRole('listitem')).toHaveLength(3);
    first.unmount();
    forget();
    const get = answer({ account: { service: true, secured: true, app: true }, services: [] });
    show(<AccountSteps />);
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(screen.queryByRole('listitem')).toBeNull();
  });

  it('is hidden for good, and comes back if that failed', async () => {
    answer({ account: fresh, services: [] });
    const put = vi.spyOn(api, 'put').mockRejectedValueOnce(new Error('no')).mockResolvedValue({ ok: true } as never);
    show(<AccountSteps />);
    fireEvent.click(await screen.findByRole('button', { name: 'Hide' }));
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    fireEvent.click(await screen.findByRole('button', { name: 'Hide' }));
    await waitFor(() => expect(put).toHaveBeenCalledTimes(2));
    expect(put).toHaveBeenLastCalledWith(`${FIRST_STEPS}/hidden`);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('gives our team no way to hide it', async () => {
    localStorage.setItem('vs_impersonating', 'true');
    answer({ account: fresh, services: [] });
    show(<AccountSteps />);
    await screen.findAllByRole('listitem');
    expect(screen.queryByRole('button', { name: 'Hide' })).toBeNull();
  });

  it('stands only at the services the API names, and asks for nothing else at others', async () => {
    const go = vi.fn();
    const app = { slug: 'wordpress', game: false, database: false, address: 'blog.vaultscope.dev', panel: 'https://ocd.vaultscope.de', go };
    const get = answer({ services: ['a'] }, { '/storefront/ocd/instances/a/backups': { backups: [], limit: 3, daily: { on: false, next_at: null } }, '/storefront/ocd/domains?service_id=a': { domains: [{ domain_type: 'vaultscope_subdomain' }] } });
    const other = show(<AppSteps id="b" {...app} />);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('listitem')).toBeNull();
    other.unmount();
    show(<AppSteps id="a" {...app} />);
    expect(await screen.findByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://blog.vaultscope.dev');
    fireEvent.click(await screen.findByRole('button', { name: 'Backups' }));
    expect(go).toHaveBeenCalledWith('backups');
    expect(await screen.findByText('Use your own domain (optional)')).toBeInTheDocument();
  });
});
