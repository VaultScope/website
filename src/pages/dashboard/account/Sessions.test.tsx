import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../components/Toast';
import { api } from '../../../lib/api';
import { forget } from '../../../lib/live';
import { Sessions, type Session } from './Sessions';

const now = new Date().toISOString();
const base: Session = { id: 'here', current: true, method: 'password', browser: 'Firefox', system: 'Linux', ip: '203.0.113.1', country: 'DE', created_at: now, used_at: now };
const three: Session[] = [
  { ...base, id: 'phone', current: false, method: 'passkey', browser: 'Safari', system: 'iOS', ip: '203.0.113.2', country: null },
  base,
  { ...base, id: 'team', current: false, method: 'support', browser: null, system: null, ip: null, country: null },
];

const show = () => render(<MemoryRouter><ToastProvider><Sessions /></ToastProvider></MemoryRouter>);

describe('Signed-in devices', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    forget();
    vi.spyOn(api, 'get').mockResolvedValue(three);
  });

  it('puts this device first and offers no button for it', async () => {
    show();
    await screen.findByText('Firefox on Linux');
    const rows = screen.getAllByRole('listitem');
    expect(within(rows[0]).getByText(/This device, 203\.0\.113\.1, Germany/)).toBeInTheDocument();
    expect(within(rows[0]).queryByRole('button')).toBeNull();
    expect(screen.getByText('VaultScope support')).toBeInTheDocument();
  });

  it('signs out one device after asking', async () => {
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ ok: true });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out Safari on iOS' }));
    expect(del).not.toHaveBeenCalled();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(screen.queryByText('Safari on iOS')).toBeNull());
    expect(del).toHaveBeenCalledWith('/storefront/sessions/phone');
    expect(screen.getByText('Firefox on Linux')).toBeInTheDocument();
  });

  it('signs out all others and stays signed in here', async () => {
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ ok: true });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out all others' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
    expect(del).toHaveBeenCalledWith('/storefront/sessions');
  });
});
