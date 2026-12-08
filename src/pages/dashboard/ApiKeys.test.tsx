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
    expect(screen.queryByLabelText('Key Name')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'New key' }));
    fireEvent.change(screen.getByLabelText('Key Name'), {
      target: { value: 'Claude MCP' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create API Key' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/storefront/api-keys', {
        name: 'Claude MCP',
        expires_in_days: 90,
        scopes: ['services:read', 'ocd:read', 'billing:read', 'tickets:read', 'account:read'],
        channels: ['api', 'mcp'],
      });
    });

    expect(await screen.findByText(createdKey.token)).toBeDefined();
    expect(screen.getByRole('dialog', { name: /Claude MCP.*created/ })).toBeDefined();
    expect(screen.queryByLabelText('Key Name')).toBeNull();
    expect(getSpy).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'I saved the token' }));
    expect(screen.queryByText(createdKey.token)).toBeNull();

    const revokeButtons = await screen.findAllByRole('button', { name: 'Revoke' });
    fireEvent.click(revokeButtons[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm Revoke' }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/storefront/api-keys/key-2');
    });
  });

  it('builds least-privilege keys from presets and custom permissions with channels', async () => {
    vi.spyOn(api, 'get').mockResolvedValue([
      {
        id: 'k',
        name: 'Agent',
        key_prefix: 'vs_live_00000000',
        scopes: ['orders:ocd', 'ocd:read'],
        channels: ['mcp'],
        last_used_at: null,
        expires_at: null,
        created_at: '2026-12-01T10:00:00Z',
      },
    ]);
    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({
      id: 'new',
      name: 'x',
      key_prefix: 'vs_live_11111111',
      token: 'vs_live_tok',
      scopes: ['full'],
      channels: ['mcp'],
      last_used_at: null,
      expires_at: null,
      created_at: '2026-12-07T08:00:00Z',
    });

    render(
      <MemoryRouter>
        <ApiKeys />
      </MemoryRouter>,
    );

    expect(await screen.findByText('MCP only')).toBeDefined();
    expect(screen.getAllByText('Order OCD apps').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'New key' }));
    fireEvent.change(screen.getByLabelText('Key Name'), { target: { value: 'Claude' } });
    fireEvent.click(screen.getByRole('button', { name: /MCP only \(full\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Create API Key' }));
    await waitFor(() =>
      expect(postSpy).toHaveBeenLastCalledWith('/storefront/api-keys', {
        name: 'Claude',
        expires_in_days: 90,
        scopes: ['full'],
        channels: ['mcp'],
      }),
    );

    fireEvent.click(await screen.findByRole('button', { name: 'I saved the token' }));
    fireEvent.click(screen.getByRole('button', { name: 'New key' }));
    fireEvent.change(screen.getByLabelText('Key Name'), { target: { value: 'Ordering bot' } });
    fireEvent.click(screen.getByRole('button', { name: /Order OCD apps/ }));
    fireEvent.click(screen.getByRole('button', { name: /Permissions and channels/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /REST API/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /View billing/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Create API Key' }));
    await waitFor(() =>
      expect(postSpy).toHaveBeenLastCalledWith('/storefront/api-keys', {
        name: 'Ordering bot',
        expires_in_days: 90,
        scopes: ['services:read', 'ocd:read', 'orders:ocd', 'billing:read'],
        channels: ['mcp'],
      }),
    );

    fireEvent.click(await screen.findByRole('button', { name: 'I saved the token' }));
    fireEvent.click(screen.getByRole('button', { name: 'New key' }));
    fireEvent.change(screen.getByLabelText('Key Name'), { target: { value: 'None' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /MCP/, checked: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Create API Key' }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Allow at least one channel: REST API or MCP.');
  });
});
