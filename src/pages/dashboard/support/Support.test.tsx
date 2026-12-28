import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../components/Toast';
import { forget } from '../../../lib/live';
import { NewTicket } from './NewTicket';
import { Ticket } from './Ticket';
import { Tickets } from './Tickets';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../../lib/api', () => ({ api, API_BASE: '/api' }));

const ticket = { id: 'tkt-1', ticket_number: 'TKT-001', subject: 'Server unreachable', status: 'open', priority: 'high', created_at: '2026-08-25T10:00:00Z', updated_at: '2026-08-25T10:00:00Z' };
const message = (id: string, author_type: string, content: string, more = {}) => ({ id, author_type, content, created_at: '2026-08-25T10:00:00Z', ...more });
const talk = {
  ticket,
  messages: [
    message('m1', 'customer', 'My server is down!', { attachments: [{ filename: 'error.png', url: '/uploads/tickets/error.png' }, { filename: 'evil.png', url: 'javascript:alert(1)' }] }),
    message('m2', 'staff', 'Looking into it now.'),
  ],
};
let answers: Record<string, unknown>;

const show = (at: string) =>
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          <Route path="/dashboard/support" element={<Tickets />} />
          <Route path="/dashboard/support/new" element={<NewTicket />} />
          <Route path="/dashboard/support/:id" element={<Ticket />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );

beforeEach(() => {
  forget();
  sessionStorage.clear();
  vi.clearAllMocks();
  answers = { '/storefront/tickets': [], '/storefront/tickets/tkt-1': talk, '/storefront/services': [] };
  api.get.mockImplementation((path: string) => Promise.resolve(answers[path] ?? null));
  api.post.mockResolvedValue({ ticket: 'pass' });
});
afterEach(() => vi.unstubAllGlobals());

describe('Tickets', () => {
  it('lists open tickets, with those waiting for an answer counted among them', async () => {
    answers['/storefront/tickets'] = [ticket, { ...ticket, id: 'w', subject: 'Question', status: 'waiting_customer' }, { ...ticket, id: 'c', subject: 'Done', status: 'closed' }];
    show('/dashboard/support');
    const links = (await screen.findAllByRole('link')).map((a) => a.textContent);
    expect(links.indexOf('Question')).toBeLessThan(links.indexOf('Server unreachable'));
    expect(screen.queryByText('Done')).toBeNull();
    expect(screen.getByText('Waiting for your reply')).toBeInTheDocument();
  });

  it('says when there is none', async () => {
    show('/dashboard/support');
    expect(await screen.findByText('No tickets yet')).toBeInTheDocument();
  });
});

describe('NewTicket', () => {
  it('opens a ticket for a service that still exists', async () => {
    answers['/storefront/services'] = [
      { id: 'svc-mc', name: 'Survival', status: 'running', product_category: 'gameserver' },
      { id: 'svc-old', name: 'Old box', status: 'terminated', product_category: 'vps' },
    ];
    api.post.mockResolvedValue({ ...ticket, id: 'tkt-1' });
    show('/dashboard/support/new');
    await screen.findByRole('option', { name: /Survival/ });
    expect(screen.queryByRole('option', { name: /Old box/ })).toBeNull();
    fireEvent.change(screen.getByLabelText('Which service is it about?'), { target: { value: 'svc-mc' } });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Lag' } });
    fireEvent.change(document.getElementById('ticket-text')!, { target: { value: 'TPS drops' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/tickets', { subject: 'Lag', content: 'TPS drops', category: 'support', priority: 'normal', related_service_id: 'svc-mc' }));
    // It goes on to the ticket.
    expect(await screen.findByText('Looking into it now.')).toBeInTheDocument();
  });
});

describe('Ticket', () => {
  it('shows the conversation with its pictures, and never a script address', async () => {
    const { container } = show('/dashboard/support/tkt-1');
    expect(await screen.findByText('My server is down!')).toBeInTheDocument();
    expect(screen.getByText('Looking into it now.')).toBeInTheDocument();
    expect(screen.getByText('TKT-001')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'error.png' }).getAttribute('src')).toBe('/api/uploads/tickets/error.png');
    expect(container.querySelector('[src^="javascript:"], [href^="javascript:"]')).toBeNull();
    expect(screen.getByRole('link', { name: /Back to your tickets/ }).getAttribute('href')).toBe('/dashboard/support');
  });

  it('says when the ticket isn’t there', async () => {
    api.get.mockRejectedValue(Object.assign(new Error('not found'), { status: 404 }));
    show('/dashboard/support/tkt-1');
    expect(await screen.findByText('Ticket not found')).toBeInTheDocument();
  });

  it('sends an answer, shows it, and sends nothing empty', async () => {
    api.post.mockImplementation(async () => {
      const made = message('m3', 'customer', 'Thanks!');
      answers['/storefront/tickets/tkt-1'] = { ticket, messages: [...talk.messages, made] };
      return made;
    });
    show('/dashboard/support/tkt-1');
    await screen.findByText('My server is down!');
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Your reply'), { target: { value: 'Thanks!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/tickets/tkt-1/messages', { content: 'Thanks!', attachments: [] }));
    await waitFor(() => expect(screen.getByRole('log').textContent).toContain('Thanks!'));
  });

  it('takes log files along, and closes the ticket', async () => {
    api.post.mockImplementation(async (path: string) =>
      path.endsWith('/attachments') ? { id: 'f1', filename: 'latest.log', url: '/api/uploads/tickets/f1.txt', size: 2048 }
        : path.endsWith('/close') ? { ...ticket, status: 'closed' }
          : { ...message('m3', 'customer', ''), attachments: [{ id: 'f1', filename: 'latest.log', url: '/api/uploads/tickets/f1.txt', size: 2048 }] });
    const { container } = show('/dashboard/support/tkt-1');
    await screen.findByText('My server is down!');
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [new File(['x'], 'latest.log')] } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('button', { name: /^latest\.log/ })).toHaveTextContent('2 KB');
    fireEvent.click(screen.getByRole('button', { name: 'Mark as solved' }));
    expect(await screen.findByText(/This ticket is closed/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/storefront/tickets/tkt-1/close', {});
  });

  it('refuses other files, and those that are too large', async () => {
    const { container } = show('/dashboard/support/tkt-1');
    await screen.findByText('My server is down!');
    const input = container.querySelector('input[type="file"]')!;
    fireEvent.change(input, { target: { files: [new File(['x'], 'document.pdf', { type: 'application/pdf' })] } });
    expect(screen.getByText(/can’t be attached/)).toBeInTheDocument();
    const big = new File(['x'], 'huge.png', { type: 'image/png' });
    Object.defineProperty(big, 'size', { value: 11 * 1024 * 1024 });
    fireEvent.change(input, { target: { files: [big] } });
    expect(screen.getByText(/is larger than 10 MB/)).toBeInTheDocument();
  });

  it('listens with a single-use pass instead of the login token, and closes with the page', async () => {
    localStorage.setItem('vs_token', 'secret-bearer-jwt');
    const close = vi.fn();
    const Source = vi.fn(function (this: { close: () => void }) { this.close = close; });
    vi.stubGlobal('EventSource', Source);
    const { unmount } = show('/dashboard/support/tkt-1');
    await waitFor(() => expect(Source).toHaveBeenCalledTimes(1));
    expect(api.post).toHaveBeenCalledWith('/auth/sse-ticket', {});
    expect(Source).toHaveBeenCalledWith('/api/storefront/tickets/tkt-1/events?ticket=pass');
    unmount();
    expect(close).toHaveBeenCalled();
    localStorage.clear();
  });

  it('does not connect when the page is left before the pass arrives', async () => {
    let give!: (pass: { ticket: string }) => void;
    api.post.mockReturnValue(new Promise((resolve) => { give = resolve; }));
    const Source = vi.fn();
    vi.stubGlobal('EventSource', Source);
    const { unmount } = show('/dashboard/support/tkt-1');
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/auth/sse-ticket', {}));
    unmount();
    give({ ticket: 'late' });
    await Promise.resolve();
    expect(Source).not.toHaveBeenCalled();
  });
});

describe('Offers', () => {
  const offer = { id: 'o1', message_id: 'm2', title: 'Moving the shop', net: '49.90', tax_rate: '0', tax: '0.00', total: '49.90', valid_until: new Date(Date.now() + 864e5).toISOString(), state: 'open', decided_at: null, invoice_id: null };
  const path = '/storefront/tickets/tkt-1/offers/o1';

  it('orders what costs something only with both consents', async () => {
    answers['/storefront/tickets/tkt-1'] = { ...talk, offers: [offer] };
    show('/dashboard/support/tkt-1');
    fireEvent.click(await screen.findByRole('button', { name: 'Order' }));
    const order = screen.getByRole('button', { name: 'Order with obligation to pay (€49.90)' });
    expect(order).toBeDisabled();
    screen.getAllByRole('checkbox').forEach((box) => fireEvent.click(box));
    const done = { ...offer, state: 'accepted', decided_at: new Date().toISOString(), invoice_id: 'inv' };
    api.post.mockResolvedValue(done);
    answers['/storefront/tickets/tkt-1'] = { ...talk, offers: [done] };
    fireEvent.click(order);
    expect(await screen.findByRole('link', { name: 'Go to the invoice' })).toHaveAttribute('href', '/dashboard/billing');
    expect(api.post).toHaveBeenCalledWith(path, { accept: true, total: '49.90' });
  });

  it('agrees to a question with one click, and to nothing that has expired', async () => {
    answers['/storefront/tickets/tkt-1'] = { ...talk, offers: [{ ...offer, total: '0.00', net: '0.00' }, { ...offer, id: 'o2', message_id: 'm1', title: 'Old', valid_until: '2026-01-01T00:00:00Z' }] };
    show('/dashboard/support/tkt-1');
    fireEvent.click(await screen.findByRole('button', { name: 'Agree' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith(path, { accept: true, total: '0.00' }));
    expect(screen.getByText(/^Expired/)).toBeInTheDocument();
  });
});
