import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import { ToastProvider } from '../Toast';
import { HandOver, TakeOver } from './Transfer';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const path = '/storefront/services/s1/transfer';
const At = () => <output>{useLocation().pathname}</output>;
const show = (what: React.ReactNode) => render(<ToastProvider><MemoryRouter>{what}<At /></MemoryRouter></ToastProvider>);
const offered = { name: 'web', plan: 'VPS S', category: 'vps', owner: 'a…@example.com', total: '5.00', regular_total: '10.00', discount_cycles: 2, billing_cycle: 'monthly', next_due: '2027-01-20T00:00:00Z', blocked: false };
let state: object;

beforeEach(() => {
  forget();
  vi.clearAllMocks();
  state = { expires_at: null, blockers: [], backup_password: false };
  api.get.mockImplementation((p: string) => Promise.resolve(p === path ? state : []));
  api.delete.mockResolvedValue({});
});

it('lists what is still open instead of making a code', async () => {
  state = { expires_at: null, blockers: ['invoice', 'guests'], backup_password: false };
  show(<HandOver id="s1" name="web" onClose={() => {}} />);
  expect(await screen.findByText('Pay the open invoice for it.')).toBeInTheDocument();
  expect(screen.getByText(/End shared access/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Create code' })).toBeNull();
});

it('makes a code after the password, and says why it can’t', async () => {
  show(<HandOver id="s1" name="web" onClose={() => {}} />);
  const password = await screen.findByLabelText('Password of your account');
  expect(screen.getByRole('button', { name: 'Create code' })).toBeDisabled();
  api.post.mockRejectedValueOnce(new Error('Current password is incorrect'));
  fireEvent.change(password, { target: { value: 'wrong' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create code' }));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  api.post.mockResolvedValueOnce({ code: 'ABCD-EFGH-JKLM-NPQR', expires_at: '2027-01-04T00:00:00Z' });
  fireEvent.click(screen.getByRole('button', { name: 'Create code' }));
  expect(await screen.findByText('ABCD-EFGH-JKLM-NPQR')).toBeInTheDocument();
  expect(api.post).toHaveBeenLastCalledWith(path, { password: 'wrong' });
});

it('withdraws a code that is out', async () => {
  state = { expires_at: '2027-01-04T00:00:00Z', blockers: [], backup_password: true };
  const closed = vi.fn();
  show(<HandOver id="s1" name="web" onClose={closed} />);
  expect(await screen.findByText(/password of the encrypted backups/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Withdraw the code' }));
  await waitFor(() => expect(closed).toHaveBeenCalled());
  expect(api.delete).toHaveBeenCalledWith(path);
});

it('shows the price before anybody agrees, and takes over at that price', async () => {
  api.post.mockResolvedValueOnce(offered).mockResolvedValueOnce({ id: 's1' });
  show(<TakeOver onClose={() => {}} />);
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: ' abcd-efgh ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  const dialog = within(await screen.findByRole('dialog', { name: /Take over web/ }));
  expect(dialog.getByText(/2 more payments, then €10\.00/)).toBeInTheDocument();
  const take = dialog.getByRole('button', { name: /obligation to pay \(€5\.00/ });
  dialog.getAllByRole('checkbox').forEach((box) => { expect(take).toBeDisabled(); fireEvent.click(box); });
  fireEvent.click(take);
  await waitFor(() => expect(api.post).toHaveBeenLastCalledWith('/storefront/transfers/accept', { code: 'abcd-efgh', total: '5.00', agreed: true }));
  await waitFor(() => expect(document.querySelector('output')).toHaveTextContent('/dashboard/vps/s1'));
});

it('has nothing to agree to while something is open on the other side', async () => {
  api.post.mockResolvedValueOnce({ ...offered, blocked: true });
  show(<TakeOver onClose={() => {}} />);
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'abcd' } });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByText(/still has to settle something/)).toBeInTheDocument();
  expect(screen.queryByRole('checkbox')).toBeNull();
});
