import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../components/Toast';
import { forget } from '../../../lib/live';
import { Security } from './Security';

const { api, keys } = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  keys: { addPasskey: vi.fn(), removePasskey: vi.fn() },
}));
vi.mock('../../../lib/api', () => ({ api, API_BASE: '/api' }));
vi.mock('../../../lib/passkeys', async (orig) => ({ ...(await orig<typeof import('../../../lib/passkeys')>()), ...keys, passkeysSupported: () => true }));

let profile: Record<string, unknown>;
let passkeys: unknown[];
const show = (at = '/dashboard/profile/mfa') => render(<ToastProvider><MemoryRouter initialEntries={[at]}><Security /></MemoryRouter></ToastProvider>);
const dialog = () => within(screen.getByRole('dialog'));
const type = (label: string | RegExp, value: string) => fireEvent.change(dialog().getByLabelText(label), { target: { value } });

beforeEach(() => {
  forget();
  vi.clearAllMocks();
  passkeys = [{ id: 'k1', name: 'Laptop', created_at: '2026-12-01T10:00:00Z', last_used_at: null }];
  profile = { id: 'c1', email: 'a@b.de', two_factor_enabled: false };
  api.get.mockImplementation((path: string) =>
    Promise.resolve(
      path === '/storefront/profile' ? profile
        : path === '/storefront/profile/passkeys' ? passkeys
          : path === '/storefront/services' ? [{ id: 's', name: 'Web', status: 'running', product_category: 'odp', provider_resource_id: 'pelican-1:abc123' }]
            : [],
    ),
  );
});

describe('Security', () => {
  it('sets up two-factor authentication and shows the recovery codes once', async () => {
    api.post.mockResolvedValueOnce({ secret: 'JBSWY3DPEHPK3PXP', qr_url: 'data:image/png;base64,QUJD' }).mockResolvedValueOnce({ recovery_codes: ['AAAA-BBBB', 'CCCC-DDDD'] });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Set up' }));
    expect((await screen.findByRole('img', { name: /QR code/ })).getAttribute('src')).toBe('data:image/png;base64,QUJD');
    expect(screen.getByText('JBSW Y3DP EHPK 3PXP')).toBeInTheDocument();
    type('Code from the app', '123456');
    fireEvent.click(dialog().getByRole('button', { name: 'Turn on' }));
    expect(await screen.findByText('AAAA-BBBB')).toBeInTheDocument();
    expect(screen.getByText('CCCC-DDDD')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/storefront/profile/mfa/enable', { code: '123456' });
  });

  it('leaves the setup on Cancel', async () => {
    api.post.mockResolvedValue({ secret: 'ABCD' });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Set up' }));
    await screen.findByRole('dialog');
    fireEvent.click(dialog().getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Set up' })).toBeInTheDocument();
  });

  it('turns two-factor authentication off only with password and code', async () => {
    profile.two_factor_enabled = true;
    api.post.mockResolvedValue({ disabled: true });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Turn off' }));
    type('Code from your app', '654321');
    fireEvent.click(dialog().getByRole('button', { name: 'Turn off' }));
    expect(dialog().getByRole('alert').textContent).toContain('password');
    expect(api.post).not.toHaveBeenCalled();
    type('Your password', 'pw');
    fireEvent.click(dialog().getByRole('button', { name: 'Turn off' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/profile/mfa/disable', { password: 'pw', code: '654321' }));
    expect(await screen.findByRole('button', { name: 'Set up' })).toBeInTheDocument();
  });

  it('guides CAMOS staff to set it up, and back once it is on', async () => {
    const first = show('/dashboard/profile/mfa?from=camos');
    expect(await screen.findByText('CAMOS needs two-factor authentication')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Go to CAMOS' })).toBeNull();
    first.unmount();
    forget();
    profile.two_factor_enabled = true;
    show('/dashboard/profile/mfa?from=camos');
    expect((await screen.findByRole('link', { name: 'Go to CAMOS' })).getAttribute('href')).toBe('https://admin.vaultscope.de/login');
  });

  it('shows no staff note to customers', async () => {
    show();
    await screen.findByRole('button', { name: 'Set up' });
    expect(screen.queryByText(/CAMOS/)).toBeNull();
  });

  it('adds a passkey with the password, and says calmly when the device dialog was closed', async () => {
    const phone = { id: 'k2', name: 'Phone', created_at: '2026-12-11T10:00:00Z', last_used_at: null };
    keys.addPasskey.mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'NotAllowedError' })).mockImplementationOnce(async () => {
      passkeys = [...passkeys, phone];
      return phone;
    });
    show();
    await screen.findByText('Laptop');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    type('Name', 'Phone');
    type('Your password', 'pw');
    fireEvent.click(dialog().getByRole('button', { name: 'Continue' }));
    expect((await dialog().findByRole('alert')).textContent).toMatch(/not created/);
    fireEvent.click(dialog().getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Phone')).toBeInTheDocument();
    expect(keys.addPasskey).toHaveBeenCalledWith('pw', 'Phone');
  });

  it('removes a passkey after asking', async () => {
    keys.removePasskey.mockResolvedValue({ ok: true });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Laptop' }));
    expect(keys.removePasskey).not.toHaveBeenCalled();
    fireEvent.click(dialog().getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(screen.queryByText('Laptop')).toBeNull());
    expect(keys.removePasskey).toHaveBeenCalledWith('k1');
  });

  it('sets a new SFTP password with the account password and shows it once', async () => {
    api.post.mockRejectedValueOnce(new Error('Current password is incorrect')).mockResolvedValueOnce({ username: 'alex', password: 'Abc123NewSftp' });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Reset password' }));
    type('Your VaultScope password', 'secret-pw');
    fireEvent.click(dialog().getByRole('button', { name: 'Reset password' }));
    expect(await dialog().findByRole('alert')).toBeInTheDocument();
    fireEvent.click(dialog().getByRole('button', { name: 'Reset password' }));
    expect(await screen.findByText('Abc123NewSftp')).toBeInTheDocument();
    expect(screen.getByText('alex.abc123')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/storefront/profile/sftp-password', { current_password: 'secret-pw' });
  });

  it('changes the password', async () => {
    api.post.mockResolvedValue({ ok: true });
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Change' }));
    type('Current password', 'old-password');
    type('New password', 'new-password-1');
    type('Confirm new password', 'new-password-2');
    fireEvent.click(dialog().getByRole('button', { name: 'Change' }));
    expect(api.post).not.toHaveBeenCalled();
    type('Confirm new password', 'new-password-1');
    fireEvent.click(dialog().getByRole('button', { name: 'Change' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/profile/password', { current_password: 'old-password', new_password: 'new-password-1' }));
  });
});
