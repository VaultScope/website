import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAuthStorage } from '../../lib/auth';
import { forget } from '../../lib/live';
import type { Notice } from '../../lib/notices';
import { Notifications } from '../../pages/dashboard/Notifications';
import { Affected, Notices } from './Notices';

const { api, failed } = vi.hoisted(() => ({ api: { get: vi.fn(), put: vi.fn(), delete: vi.fn() }, failed: vi.fn() }));
vi.mock('../../lib/api', () => ({ api }));
vi.mock('../Toast', () => ({ useToast: () => ({ error: failed, success: vi.fn() }) }));

const notice = (id: string, more: Partial<Notice> = {}): Notice => ({
  id, title_en: `Title ${id}`, title_de: `Titel ${id}`, text_en: '', text_de: '', link: null, link_en: null, link_de: null,
  icon: 'wrench', color: 'amber', starts_at: '2026-12-27T10:00:00Z', ends_at: null, current: true, hidden: false, ...more,
});
const signIn = (sub = 'c1') => localStorage.setItem('vs_claims', JSON.stringify({ sub, audience: 'storefront', exp: Date.now() / 1000 + 3600 }));
const show = (what = <Notices support={false} />) => render(<MemoryRouter>{what}</MemoryRouter>);

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  signIn();
  forget();
  api.put.mockResolvedValue({ ok: true });
  api.delete.mockResolvedValue({ ok: true });
});

describe('Notices', () => {
  it('stand on the page of the service that they are about, and only there', async () => {
    api.get.mockImplementation(async (path: string) =>
      path.endsWith('/services') ? [{ service_id: 's1', notices: ['a'], down_since: '2026-12-27T10:00:00Z' }] : [notice('a', { hidden: true }), notice('b')],
    );
    show(<><Notices support={false} service="s1" /><Affected service="s1" /></>);
    expect(await screen.findByText('Title a')).toBeTruthy();
    expect(screen.getAllByText('Title a')).toHaveLength(1);
    expect(screen.getByText('Our server isn’t responding')).toBeTruthy();
    expect(screen.getByText('Title b')).toBeTruthy();
  });

  it('say nothing on the page of a service that is fine', async () => {
    api.get.mockImplementation(async (path: string) => (path.endsWith('/services') ? [{ service_id: 's1', notices: ['a'], down_since: null }] : [notice('a')]));
    show(<Affected service="s2" />);
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
    expect(screen.queryByText('Title a')).toBeNull();
  });

  it('shows what applies now, two at a time', async () => {
    api.get.mockResolvedValue([notice('a', { link: '/dashboard/billing', link_en: 'Open billing', link_de: 'x' }), notice('b'), notice('c'), notice('old', { current: false }), notice('no', { hidden: true })]);
    show();
    expect(await screen.findByText('Title a')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open billing' }).getAttribute('href')).toBe('/dashboard/billing');
    expect(screen.queryByText('Title c')).toBeNull();
    expect(screen.queryByText('Title old')).toBeNull();
    expect(screen.queryByText('Title no')).toBeNull();
    expect(screen.getByRole('link', { name: '1 more notification' })).toBeTruthy();
  });

  it('stays closed until the next sign-in, for this account only', async () => {
    api.get.mockResolvedValue([notice('a')]);
    const first = show();
    fireEvent.click(await screen.findByRole('button', { name: 'Close until you sign in again' }));
    expect(screen.queryByText('Title a')).toBeNull();
    expect(api.put).not.toHaveBeenCalled();
    first.unmount();
    const second = show();
    expect(screen.queryByText('Title a')).toBeNull();
    second.unmount();

    clearAuthStorage();
    signIn();
    forget();
    show();
    expect(await screen.findByText('Title a')).toBeTruthy();
  });

  it('is hidden for good, and comes back if that fails', async () => {
    api.get.mockResolvedValue([notice('a')]);
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Don’t show again' }));
    expect(screen.queryByText('Title a')).toBeNull();
    expect(api.put).toHaveBeenCalledWith('/storefront/notices/a/hidden');

    api.put.mockRejectedValue(new Error('internal server error'));
    forget();
    show();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Don’t show again' }))[0]);
    await waitFor(() => expect(failed).toHaveBeenCalledWith('The notification could not be hidden.'));
    expect(screen.getAllByText('Title a').length).toBeGreaterThan(0);
  });

  it('lets support close one, but not hide it for the customer', async () => {
    api.get.mockResolvedValue([notice('a')]);
    show(<Notices support />);
    expect(await screen.findByRole('button', { name: 'Close until you sign in again' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Don’t show again' })).toBeNull();
  });
});

describe('Notifications', () => {
  it('lists all, also the hidden and the ended ones', async () => {
    api.get.mockResolvedValue([notice('a'), notice('b', { hidden: true }), notice('c', { current: false, ends_at: '2026-12-27T12:00:00Z' })]);
    show(<Notifications />);
    expect(await screen.findByText('Title c')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Earlier' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show at the top of every page' }));
    expect(api.delete).toHaveBeenCalledWith('/storefront/notices/b/hidden');
    expect(screen.queryByRole('button', { name: 'Show at the top of every page' })).toBeNull();
  });
});
