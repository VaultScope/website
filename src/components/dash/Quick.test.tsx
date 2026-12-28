import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Layers } from 'lucide-react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import { ToastProvider } from '../Toast';
import Quick from './Quick';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const answers: Record<string, unknown> = {
  '/storefront/services': [
    { id: 'o1', name: 'Forgejo', status: 'running', product_category: 'odp', ocd_template_slug: 'forgejo', hostname: 'git.vaultscope.dev' },
    { id: 'v1', name: 'web-prod', status: 'running', product_category: 'vps', ip: '192.0.2.7' },
    { id: 'x', name: 'Gone', status: 'terminated', product_category: 'vps' },
  ],
  '/storefront/ocd/domains': { domains: [{ id: 'd1', domain: 'code.example.org', service_id: 'o1' }, { id: 'd0', domain: 'git.vaultscope.dev', service_id: 'o1' }] },
  '/storefront/tickets': [{ id: 't1', subject: 'Slow disk', status: 'open', ticket_number: 1042 }],
  '/storefront/ocd/glances': [{ service_id: 'o1', running: true, cpu_percent: [], port: null, srv: null }],
};
const Where = () => {
  const at = useLocation();
  return <p data-testid="where">{at.pathname + at.search}</p>;
};
const closed = vi.fn();
const show = async () => {
  render(<MemoryRouter initialEntries={['/dashboard']}><ToastProvider><Quick pages={[{ name: 'Billing', path: '/dashboard/billing', icon: Layers }]} onClose={closed} /><Where /></ToastProvider></MemoryRouter>);
  await screen.findByRole('option', { name: /Forgejo/ });
  return screen.getByRole('combobox');
};
const names = () => screen.getAllByRole('option').map((o) => o.textContent);

describe('Quick', () => {
  beforeEach(() => {
    localStorage.clear();
    forget();
    vi.clearAllMocks();
    api.get.mockImplementation((path: string) => Promise.resolve(answers[path] ?? []));
    api.post.mockResolvedValue({});
  });

  it('shows services and pages at first, and leaves out what is gone', async () => {
    await show();
    expect(names()).toEqual(['Forgejogit.vaultscope.dev', 'web-prod192.0.2.7', 'Billing', 'New service', 'New support ticket']);
  });

  it('finds services by address, domains and tickets by number', async () => {
    const field = await show();
    fireEvent.change(field, { target: { value: '192.0' } });
    expect(names()).toEqual(['web-prod192.0.2.7']);
    fireEvent.change(field, { target: { value: '1042' } });
    expect(names()).toEqual(['Slow disk']);
    fireEvent.change(field, { target: { value: 'example.org' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.getByTestId('where')).toHaveTextContent('/dashboard/odp/o1?tab=domains');
    expect(closed).toHaveBeenCalled();
  });

  it('goes through the results with the arrows', async () => {
    const field = await show();
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { selected: true })).toHaveTextContent('web-prod');
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(screen.getByRole('option', { selected: true })).toHaveTextContent('New support ticket');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.getByTestId('where')).toHaveTextContent('/dashboard/support/new');
  });

  it('restarts an app, and says when nothing fits', async () => {
    const field = await show();
    fireEvent.change(field, { target: { value: 'restart forg' } });
    fireEvent.click(screen.getByRole('option', { name: 'Restart Forgejo' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/o1/restart'));
    fireEvent.change(field, { target: { value: 'zzz' } });
    expect(screen.getByText('Nothing found for “zzz”.')).toBeInTheDocument();
    fireEvent.keyDown(field, { key: 'Enter' });
  });
});
