import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../../lib/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));
vi.mock('../../../lib/passkeys', () => ({
  addPasskey: vi.fn(),
  isPasskeyCancel: () => false,
  listPasskeys: vi.fn().mockResolvedValue([]),
  passkeysSupported: () => true,
  removePasskey: vi.fn(),
  suggestPasskeyName: () => 'Passkey',
}));

import { api } from '../../../lib/api';
import { ProfilePreferences, ProfilePrivacy, ProfileSecurity } from './Subpages';

const renderPage = (el: React.ReactElement) => render(<MemoryRouter>{el}</MemoryRouter>);

describe('profile subpages', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.get).mockResolvedValue({});
  });

  it('Security holds password, passkeys, 2FA and SFTP', async () => {
    renderPage(<ProfileSecurity />);
    expect(screen.getByRole('button', { name: 'Change password' })).toBeDefined();
    expect(screen.getByRole('button', { name: /Add passkey/ })).toBeDefined();
    expect(screen.getByRole('button', { name: /Set new SFTP password/ })).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Two-factor authentication' })).toBeDefined();
    expect(screen.queryByText('Quick Navigation')).toBeNull();
  });

  it('Preferences holds quick navigation and hides an unavailable Discord section', async () => {
    renderPage(<ProfilePreferences />);
    expect(screen.getByText('Quick Navigation')).toBeDefined();
    expect(screen.getByRole('button', { name: /Reset Defaults/ })).toBeDefined();
    await waitFor(() => expect(vi.mocked(api.get)).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Change password' })).toBeNull();
  });

  it('Privacy holds data export and account closure', () => {
    renderPage(<ProfilePrivacy />);
    expect(screen.getByRole('button', { name: /Email me my data/ })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Delete Account' })).toBeDefined();
  });
});
