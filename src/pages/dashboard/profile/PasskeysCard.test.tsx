import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../lib/passkeys', async (orig) => {
  const real = await orig<typeof import('../../../lib/passkeys')>();
  return {
    ...real,
    passkeysSupported: () => true,
    listPasskeys: vi.fn(),
    addPasskey: vi.fn(),
    removePasskey: vi.fn(),
  };
});

import { PasskeysCard } from './PasskeysCard';
import { addPasskey, listPasskeys, removePasskey, isPasskeyCancel, suggestPasskeyName } from '../../../lib/passkeys';

const existing = { id: 'k1', name: 'Laptop', created_at: '2026-12-01T10:00:00Z', last_used_at: null };

describe('PasskeysCard', () => {
  beforeEach(() => {
    vi.mocked(listPasskeys).mockResolvedValue([existing]);
    vi.mocked(addPasskey).mockReset();
    vi.mocked(removePasskey).mockReset();
  });

  it('lists passkeys and adds one with the current password', async () => {
    vi.mocked(addPasskey).mockResolvedValue({ id: 'k2', name: 'Phone', created_at: '2026-12-11T10:00:00Z', last_used_at: null });
    render(<PasskeysCard />);
    expect(await screen.findByText('Laptop')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /add passkey/i }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Phone' } });
    const submit = screen.getByRole('button', { name: 'Create passkey' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/VaultScope password/), { target: { value: 'pw' } });
    fireEvent.click(submit);
    await waitFor(() => expect(addPasskey).toHaveBeenCalledWith('pw', 'Phone'));
    expect(await screen.findByText('Phone')).toBeDefined();
  });

  it('shows a calm message when the device dialog is closed', async () => {
    vi.mocked(addPasskey).mockRejectedValue(Object.assign(new Error('x'), { name: 'NotAllowedError' }));
    render(<PasskeysCard />);
    fireEvent.click(await screen.findByRole('button', { name: /add passkey/i }));
    fireEvent.change(screen.getByLabelText(/VaultScope password/), { target: { value: 'pw' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create passkey' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/not created/);
  });

  it('removes a passkey after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.mocked(removePasskey).mockResolvedValue({ ok: true });
    render(<PasskeysCard />);
    fireEvent.click(await screen.findByRole('button', { name: 'Remove passkey Laptop' }));
    await waitFor(() => expect(removePasskey).toHaveBeenCalledWith('k1'));
    await waitFor(() => expect(screen.queryByText('Laptop')).toBeNull());
  });
});

describe('passkey helpers', () => {
  it('names the device and recognises a closed dialog', () => {
    expect(suggestPasskeyName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('iPhone');
    expect(suggestPasskeyName('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows');
    expect(isPasskeyCancel(Object.assign(new Error(), { name: 'AbortError' }))).toBe(true);
    expect(isPasskeyCancel(new Error('server said no'))).toBe(false);
  });
});
