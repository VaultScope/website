import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

it('puts the same thing done several times into one line, and names who did it', async () => {
  const at = (id: string, minute: string, more = {}) => ({ id, area: 'services', action: 'console_opened', created_at: `2026-12-27T09:${minute}:00Z`, service_name: 'Web', actor: 'you', ...more });
  forget();
  api.get.mockImplementation((path: string) => Promise.resolve(path.startsWith('/storefront/activity') ? answer([at('a', '30'), at('b', '20'), at('c', '10', { actor: 'api_key', api_key: 'CI' }), at('d', '00', { actor: 'system' })]) : []));
  show();
  const twice = await screen.findByRole('button', { name: '2 times' });
  expect(screen.getAllByText('Web')).toHaveLength(3);
  expect(screen.getByText('CI')).toBeInTheDocument();
  expect(screen.getByText('Automatic')).toBeInTheDocument();
  const before = document.querySelectorAll('time').length;
  fireEvent.click(twice);
  expect(document.querySelectorAll('time')).toHaveLength(before + 2);
});

it('finds a service by typing', async () => {
  forget();
  const service = (id: string, name: string) => ({ id, name, status: 'running', product_category: 'vps' });
  api.get.mockImplementation((path: string) => Promise.resolve(path.startsWith('/storefront/activity') ? answer(items) : [service('1', 'alpha'), service('2', 'beta')]));
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Service: All services' }));
  const box = screen.getByRole('combobox', { name: 'Search: Service' });
  fireEvent.change(box, { target: { value: 'bet' } });
  expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(1);
  fireEvent.keyDown(box, { key: 'Enter' });
  await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining('service=2')));
  expect(screen.queryByRole('listbox')).toBeNull();
});
