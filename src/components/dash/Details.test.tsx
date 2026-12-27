import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import type { Service } from '../../lib/services';
import { ToastProvider } from '../Toast';
import { Details, waitsForDetails } from './Details';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const panel = { key: 'panel', variable: 'panel', label: 'Control panel', type: 'select', required: true, choices: [{ id: 'none', label: 'None', recurring: '0', once: '0' }, { id: 'plesk', label: 'Plesk', recurring: '12.00', once: '3.00' }] };
const service = (form: object, status = 'pending') => ({ id: 's1', name: 'web-1', status, config: { order_form: form } }) as unknown as Service;
const show = (s: Service) => render(<ToastProvider><MemoryRouter><Details service={s} /></MemoryRouter></ToastProvider>);

describe('Details an order still needs', () => {
  let invoice = 'pending';
  beforeEach(() => {
    forget();
    vi.clearAllMocks();
    invoice = 'pending';
    api.get.mockImplementation((path: string) => Promise.resolve(path === '/storefront/invoices' ? [{ id: 'i1', status: invoice }] : {}));
    api.post.mockResolvedValue({ next: 'setup' });
  });

  it('is asked only before the setup', () => {
    expect(waitsForDetails(service({ open: [panel] }))).toBe(true);
    expect(waitsForDetails(service({ open: [] }))).toBe(false);
    expect(waitsForDetails(service({ open: [panel] }, 'terminated'))).toBe(false);
    expect(waitsForDetails({ id: 's', status: 'pending' } as Service)).toBe(false);
  });

  it('says what an answer costs before it is ordered', async () => {
    api.post.mockResolvedValue({ next: 'invoice' });
    show(service({ open: [panel] }));
    fireEvent.click(screen.getByRole('button', { name: 'Start setup' }));
    expect(await screen.findByText('This field is required.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Control panel'), { target: { value: 'plesk' } });
    expect(screen.getByText(/invoice for €15.00/)).toHaveTextContent('goes up by €12.00');
    fireEvent.click(screen.getByRole('button', { name: 'Order with obligation to pay (€15.00)' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/services/s1/details', { answers: { panel: 'plesk' } }));
  });

  it('leads to the open invoice, and asks again once that is cancelled', async () => {
    const view = show(service({ open: [panel], invoice_id: 'i1' }));
    expect(screen.getByRole('link', { name: 'Go to the invoice' })).toHaveAttribute('href', '/dashboard/billing');
    view.unmount();
    forget();
    invoice = 'void';
    show(service({ open: [panel], invoice_id: 'i1' }));
    expect(await screen.findByRole('button', { name: 'Start setup' })).toBeInTheDocument();
  });
});
