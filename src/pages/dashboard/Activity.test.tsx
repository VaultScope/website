import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { ACTIVITY } from '../../lib/activity';
import { forget } from '../../lib/live';
import { Activity } from './Activity';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const items = [{ id: '1', area: 'services', action: 'power_start', created_at: '2026-12-27T09:00:00Z', service_name: 'Web' }];
const answer = (list: unknown[]) => ({ items: list, total: list.length, page: 1, total_pages: 1, areas: list.length ? [{ area: 'services', count: list.length }] : [] });
const show = () => render(<ToastProvider><MemoryRouter><Activity /></MemoryRouter></ToastProvider>);

describe('Activity', () => {
  beforeEach(() => {
    forget();
    vi.clearAllMocks();
    api.get.mockImplementation((path: string) => Promise.resolve(path.startsWith('/storefront/activity') ? answer(items) : []));
  });

  it('lists what happened, and asks the API again for an area and a search', async () => {
    show();
    expect(await screen.findByText('Web')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith(ACTIVITY);
    fireEvent.click(screen.getByRole('button', { name: /Security/ }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining('area=security')));
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'vps-prod' } });
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining('search=vps-prod')));
  });

  it('says when there is nothing', async () => {
    api.get.mockImplementation((path: string) => Promise.resolve(path.startsWith('/storefront/activity') ? answer([]) : []));
    show();
    expect(await screen.findByText('Nothing found')).toBeInTheDocument();
  });
});
