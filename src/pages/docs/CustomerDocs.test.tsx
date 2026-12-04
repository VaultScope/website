import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { GettingStarted } from './customer/GettingStarted';
import { SftpGuide } from './customer/SftpGuide';
import { McpGuide } from './customer/McpGuide';

describe('Customer Documentation Suite', () => {
  it('renders GettingStarted (User Login & Account) guide', () => {
    render(
      <MemoryRouter>
        <GettingStarted />
      </MemoryRouter>
    );
    expect(screen.getByText('User Login & Account Guide')).toBeDefined();
    expect(screen.getAllByText(/Two-Factor Authentication/).length).toBeGreaterThan(0);
  });

  it('renders SftpGuide guide', () => {
    render(
      <MemoryRouter>
        <SftpGuide />
      </MemoryRouter>
    );
    expect(screen.getByText('SFTP Storage Guide')).toBeDefined();
    expect(screen.getAllByText(/2022/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Built-in Web File Manager/).length).toBeGreaterThan(0);
  });

  it('renders McpGuide with hosted endpoint and AGPL-3.0 tools', () => {
    render(
      <MemoryRouter>
        <McpGuide />
      </MemoryRouter>
    );
    expect(screen.getByText('VaultScope MCP Server')).toBeDefined();
    expect(screen.getAllByText(/mcp\.vaultscope\.dev/i).length).toBeGreaterThan(0);
    expect(screen.getByText('vaultscope_list_products')).toBeDefined();
    expect(screen.getAllByText(/AGPL-3\.0/i).length).toBeGreaterThan(0);
  });
});
