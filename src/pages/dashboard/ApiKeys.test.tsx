import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ApiKeys } from './ApiKeys';
import { api } from '../../lib/api';

describe('ApiKeys dashboard page', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads active keys, creates a new key with one-time secret display, and revokes a key', async () => {
    const initialKeys = [
      {
        id: 'key-1',
        name: 'Existing CLI',
        key_prefix: 'vs_live_11223344',
        scopes: ['full'],
        last_used_at: null,
        expires_at: null,
        created_at: '2026-12-01T10:00:00Z',
      },
    ];
    const createdKey = {
      id: 'key-2',
      name: 'Claude MCP',
      key_prefix: 'vs_live_aabbccdd',
      token: 'vs_live_aabbccdd11223344556677889900aabbccdd11223344556677889900aabbccdd',
      scopes: ['full'],
      last_used_at: null,
      expires_at: '2027-03-01T10:00:00Z',
      created_at: '2026-12-07T08:00:00Z',
    };

    const getSpy = vi
      .spyOn(api, 'get')
      .mockResolvedValueOnce(initialKeys)
      .mockResolvedValueOnce([createdKey, ...initialKeys]);
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce(createdKey);
    const deleteSpy = vi.spyOn(api, 'delete').mockResolvedValueOnce({ deleted: true });

    render(
      <MemoryRouter>
        <ApiKeys />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Existing CLI')).toBeDefined();
    expect(screen.getByText('vs_live_11223344...')).toBeDefined();

    fireEvent.change(screen.getByLabelText('Key Name'), {
      target: { value: 'Claude MCP' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create API Key' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/storefront/api-keys', {
        name: 'Claude MCP',
        expires_in_days: 90,
        scopes: ['read', 'services'],
      });
    });

    expect(await screen.findByText(createdKey.token)).toBeDefined();
    expect(getSpy).toHaveBeenCalledTimes(2);

    const revokeButtons = await screen.findAllByRole('button', { name: 'Revoke' });
    fireEvent.click(revokeButtons[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm Revoke' }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/storefront/api-keys/key-2');
    });
  });
});
