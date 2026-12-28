import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../i18n';
import { ToastProvider } from '../../components/Toast';
import { forget } from '../../lib/live';
import MovePage from './Move';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const app = (id: string, name: string, more = {}) => ({ id, name, status: 'running', product_category: 'odp', product_provider: 'ocd_engine', ocd_template_slug: 'ntfy', ...more });
let moves: object[] = [];
const move = (more = {}) => ({ id: 'm1', service_ids: ['a', 'b'], keep_running: false, state: 'waiting', step: null, step_service: null, server_name: null, problem: null, folder: '/opt/vaultscope/1', created_at: '2026-12-28T10:00:00Z', finished_at: null, ...more });
const page = (query = '') =>
  render(<MemoryRouter initialEntries={[`/dashboard/move${query}`]}><LanguageProvider><ToastProvider><MovePage /></ToastProvider></LanguageProvider></MemoryRouter>);

beforeEach(() => {
  forget();
  moves = [];
  api.get.mockReset().mockImplementation(async (path: string) => (path.endsWith('/moves') ? moves : [app('a', 'Alpha', { ocd_group_id: 'g' }), app('b', 'Beta', { ocd_group_id: 'g' }), app('c', 'Gamma'), app('d', 'Paused', { status: 'suspended' })]));
  api.post.mockReset();
});

it('makes a command for a group and names databases that stay', async () => {
  page('?group=g');
  expect(await screen.findByRole('checkbox', { name: 'Alpha' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Gamma' })).not.toBeChecked();
  expect(screen.queryByRole('checkbox', { name: 'Paused' })).toBeNull();
  api.post.mockResolvedValue({ id: 'm1', command: 'curl x | sudo sh', expires_at: '2026-12-28T11:00:00Z', apps: [{ service_id: 'a', ports: [80], databases: ['s1_shop'] }, { service_id: 'b', ports: [], databases: [] }] });
  moves = [move()];
  fireEvent.click(screen.getByRole('button', { name: 'Show command' }));
  expect(await screen.findByText('curl x | sudo sh')).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith('/storefront/ocd/moves', { service_ids: ['a', 'b'], keep_running: false });
  expect(screen.getByText(/s1_shop \(Alpha\)/)).toBeInTheDocument();
});

it('shows how far a move is, also after the page was loaded again', async () => {
  moves = [move({ state: 'running', step: 'load', step_service: 'b', server_name: 'my-box' }), move({ id: 'm0', state: 'failed', service_ids: ['c'] })];
  page();
  expect(await screen.findByRole('heading', { name: 'Moving to my-box' })).toBeInTheDocument();
  expect(screen.getByText('The data of Beta is on its way to your server (2 of 2).')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText('Copy the data')).toHaveAttribute('aria-current', 'step'));
  expect(screen.getByText('Failed')).toBeInTheDocument();
});
