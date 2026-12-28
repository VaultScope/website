import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { forget } from '../../lib/live';
import { Billing } from './Billing';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));
vi.mock('../../components/dash/Pay', () => ({ default: ({ clientSecret }: { clientSecret: string }) => <p>Payment form {clientSecret}</p> }));

let answers: Record<string, unknown>;
const show = () => render(<ToastProvider><MemoryRouter><Billing /></MemoryRouter></ToastProvider>);

beforeEach(() => {
  localStorage.clear();
  forget();
  vi.clearAllMocks();
  answers = {
    '/storefront/billing': {},
    '/storefront/invoices': [],
    '/storefront/services': [],
    '/storefront/config': { stripe_public_key: 'pk_test_123' },
    '/storefront/profile': { id: 'c1', email: 'a@b.de', name: 'Max Mustermann', company: 'Muster GmbH', address: 'Musterstraße 1', postal_code: '10115', city: 'Berlin', country: 'DE', vat_id: 'DE123456789' },
  };
  api.get.mockImplementation((path: string) => Promise.resolve(answers[path] ?? []));
});

describe('Billing', () => {
  it('shows the billing address, and says when there is nothing yet', async () => {
    show();
    expect(await screen.findByText('Musterstraße 1')).toBeInTheDocument();
    expect(screen.getByText('Muster GmbH')).toBeInTheDocument();
    expect(screen.getByText('10115 Berlin')).toBeInTheDocument();
    expect(screen.getByText(/DE123456789/)).toBeInTheDocument();
    expect(await screen.findByText(/No invoices yet/)).toBeInTheDocument();
    expect(screen.getByText('Nothing at the moment.')).toBeInTheDocument();
  });

  it('adds up what is paid each month, with the VAT that is configured', async () => {
    answers['/storefront/config'] = { tax_mode: 'exclusive', tax_rate_percent: 19, small_business_exempt: false };
    answers['/storefront/services'] = [
      { id: 'a', name: 'One', status: 'running', price: '29.99' },
      { id: 'b', name: 'Two', status: 'running', price: '49.99' },
      { id: 'c', name: 'Gone', status: 'terminated', price: '19.99' },
    ];
    show();
    expect(await screen.findByText(/2 services for €95\.18 a month, with 19% VAT/)).toBeInTheDocument();
  });

  it('warns about open and overdue invoices, and starts the payment', async () => {
    answers['/storefront/invoices'] = [
      { id: 'open', invoice_number: 'INV-OPEN1', total: '29.99', status: 'pending', due_date: '2099-01-01' },
      { id: 'over', invoice_number: 'INV-OVER1', total: '15.00', status: 'overdue', due_date: '2026-07-24' },
    ];
    api.post.mockResolvedValue({ client_secret: 'pi_secret_1' });
    show();
    expect((await screen.findByRole('alert')).textContent).toContain('INV-OVER1');
    expect(screen.getAllByRole('button', { name: 'Pay now' })).toHaveLength(2);
    fireEvent.click(screen.getAllByRole('button', { name: 'Pay now' })[1]);
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/invoices/open/create-payment-intent'));
    expect(await screen.findByText('Payment form pi_secret_1')).toBeInTheDocument();
  });

  it('puts what is open first, filters many invoices and packs them into one file', async () => {
    const of = (n: number, status: string, issued: string) => ({ id: `i${n}`, invoice_number: `INV-${n}`, total: '5.00', status, issue_date: issued, due_date: '2099-01-01' });
    answers['/storefront/invoices'] = [of(1, 'paid', '2026-05-01'), of(2, 'paid', '2026-04-01'), of(3, 'paid', '2025-12-01'), of(4, 'void', '2025-11-01'), of(5, 'paid', '2025-10-01'), of(6, 'pending', '2025-09-01')];
    const fetched = vi.fn(async () => ({ ok: true, blob: async () => new Blob(['%PDF']) }));
    vi.stubGlobal('fetch', fetched);
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }));
    Blob.prototype.arrayBuffer ??= async () => new ArrayBuffer(4);
    show();
    const table = await screen.findByRole('table', { name: 'Invoices' });
    const numbers = () => [...table.querySelectorAll('*')].filter((e) => !e.children.length && /^INV-\d$/.test(e.textContent ?? '')).map((e) => e.textContent);
    expect(numbers()).toEqual(['INV-6', 'INV-1', 'INV-2', 'INV-3', 'INV-4', 'INV-5']);
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'paid' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2025' } });
    expect(numbers()).toEqual(['INV-3', 'INV-5']);
    fireEvent.click(screen.getByRole('button', { name: 'Download 2 as ZIP' }));
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledOnce());
    expect(fetched).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});
