import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../lib/api';
import { forget } from '../../lib/live';
import { Keys } from '../../pages/dashboard/account/Keys';
import { ToastProvider } from '../Toast';
import { fromForm, Settings } from './Settings';

const laptop = { id: 'k1', name: 'Laptop', public_key: 'ssh-ed25519 AAAA1 me@laptop', fingerprint: 'SHA256:one', created_at: '2026-12-01T00:00:00Z' };
const work = { ...laptop, id: 'k2', name: 'Work', public_key: 'ssh-ed25519 AAAA2', fingerprint: 'SHA256:two' };
const fields = fromForm([{ variable: 'keys', label: 'SSH keys', type: 'ssh_key_selector' }]);

/** An order form around the setting, as on the order page. */
function Form({ sent, seen }: { sent: () => void; seen: (value: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); sent(); }}>
      <Settings fields={fields} values={{ keys: value }} onChange={(_, v) => { setValue(v); seen(v); }} />
    </form>
  );
}
const show = (what: ReactNode) => render(<MemoryRouter><ToastProvider>{what}</ToastProvider></MemoryRouter>);

describe('saved SSH keys', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    forget();
    vi.spyOn(api, 'get').mockImplementation((path: string) => Promise.resolve(path.endsWith('ssh-keys') ? [laptop, work] : [{ id: 's1', name: 'Docker', content: '#cloud-config', updated_at: '2026-12-01T00:00:00Z' }]) as never);
  });

  it('are chosen for a new server, and a new one is saved and chosen without sending the order', async () => {
    const [sent, seen] = [vi.fn(), vi.fn()];
    const post = vi.spyOn(api, 'post').mockResolvedValue({ ...laptop, id: 'k3', name: 'Phone', public_key: 'ssh-ed25519 AAAA3' });
    show(<Form sent={sent} seen={seen} />);
    fireEvent.click(await screen.findByLabelText('Laptop'));
    expect(seen).toHaveBeenLastCalledWith('ssh-ed25519 AAAA1 me@laptop');
    fireEvent.click(screen.getByRole('button', { name: 'Add an SSH key' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Public key'), { target: { value: 'ssh-ed25519 AAAA3' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(seen).toHaveBeenLastCalledWith('ssh-ed25519 AAAA1 me@laptop\nssh-ed25519 AAAA3'));
    expect(post).toHaveBeenCalledWith('/storefront/ssh-keys', { public_key: 'ssh-ed25519 AAAA3', name: undefined });
    expect(sent).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Phone')).toBeChecked();
  });

  it('can be pasted where the list does not load', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('down'));
    const seen = vi.fn();
    show(<Form sent={vi.fn()} seen={seen} />);
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'ssh-rsa AAAA' } });
    expect(seen).toHaveBeenLastCalledWith('ssh-rsa AAAA');
  });

  it('are renamed and deleted in the account, and scripts are edited there', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue({ ok: true });
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ ok: true });
    show(<Keys />);
    fireEvent.click(await screen.findByRole('button', { name: 'Rename Work' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Office' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Office')).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith('/storefront/ssh-keys/k2', { name: 'Office' });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Laptop' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByText('Laptop')).not.toBeInTheDocument());
    expect(del).toHaveBeenCalledWith('/storefront/ssh-keys/k1');

    fireEvent.click(screen.getByRole('button', { name: 'Edit Docker' }));
    fireEvent.change(screen.getByLabelText('Script'), { target: { value: '#!/bin/bash\necho hi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(put).toHaveBeenLastCalledWith('/storefront/scripts/s1', { name: 'Docker', content: '#!/bin/bash\necho hi' }));
  });
});
