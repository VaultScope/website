import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const mockPost = vi.fn();
vi.mock('../../../lib/api', () => ({ api: { post: (...a: unknown[]) => mockPost(...a) } }));

import { SftpPasswordCard } from './SftpPasswordCard';

describe('SftpPasswordCard', () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  it('asks for the account password and shows the new SFTP password once', async () => {
    mockPost.mockResolvedValue({ ok: true, username: 'alex', password: 'Abc123NewSftpPassword' });
    render(<SftpPasswordCard />);
    fireEvent.click(screen.getByRole('button', { name: /set new sftp password/i }));
    fireEvent.change(screen.getByLabelText(/confirm with your vaultscope password/i), { target: { value: 'secret-pw' } });
    fireEvent.click(screen.getByRole('button', { name: /^set password$/i }));
    expect((await screen.findByTestId('sftp-password')).textContent).toBe('Abc123NewSftpPassword');
    expect(mockPost).toHaveBeenCalledWith('/storefront/profile/sftp-password', { current_password: 'secret-pw' });
    expect(screen.queryByLabelText(/confirm with your vaultscope password/i)).toBeNull();
  });

  it('shows the API error and keeps the form open', async () => {
    mockPost.mockRejectedValue(new Error('Current password is incorrect'));
    render(<SftpPasswordCard />);
    fireEvent.click(screen.getByRole('button', { name: /set new sftp password/i }));
    fireEvent.change(screen.getByLabelText(/confirm with your vaultscope password/i), { target: { value: 'nope' } });
    fireEvent.click(screen.getByRole('button', { name: /^set password$/i }));
    expect(await screen.findByText('Current password is incorrect')).toBeDefined();
    expect(screen.getByLabelText(/confirm with your vaultscope password/i)).toBeDefined();
  });
});
