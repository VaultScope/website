import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { GettingStarted } from './customer/GettingStarted';
import { OcdGuide } from './customer/OcdGuide';
import { SftpGuide } from './customer/SftpGuide';
import { VpsGuide } from './customer/VpsGuide';
import { DedicatedGuide } from './customer/DedicatedGuide';
import { BillingGuide } from './customer/BillingGuide';
import { OrderingGuide } from './customer/OrderingGuide';
import { SupportGuide } from './customer/SupportGuide';
import { TroubleshootingGuide } from './customer/TroubleshootingGuide';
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
    expect(screen.getAllByText(/Invoice Recipients/).length).toBeGreaterThan(0);
  });

  it('renders OcdGuide with Pelican, custom domains add-on, and export bundle details', () => {
    render(
      <MemoryRouter>
        <OcdGuide />
      </MemoryRouter>
    );
    expect(screen.getByText('One-Click Deploy (OCD) Guide')).toBeDefined();
    expect(screen.getAllByText(/ocd\.vaultscope\.de/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/€1\.99\/mo/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/docker-compose\.yml/).length).toBeGreaterThan(0);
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

  it('renders VpsGuide and DedicatedGuide with accurate dashboard controls', () => {
    render(
      <MemoryRouter>
        <VpsGuide />
        <DedicatedGuide />
      </MemoryRouter>
    );
    expect(screen.getByText('Cloud VPS Management Guide')).toBeDefined();
    expect(screen.getAllByText(/Network \/ BGP/).length).toBeGreaterThan(0);
    expect(screen.getByText('Dedicated Bare-Metal Servers Guide')).toBeDefined();
    expect(screen.getAllByText(/IPMI \/ KVM Out-of-Band Session Active/).length).toBeGreaterThan(0);
  });

  it('renders BillingGuide with verified account/billing paths and invoice rules', () => {
    render(
      <MemoryRouter>
        <BillingGuide />
      </MemoryRouter>
    );
    expect(screen.getByText('Billing, VAT & GoBD Invoices Guide')).toBeDefined();
    expect(screen.getAllByText(/14-day due date/i).length).toBeGreaterThan(0);
  });

  it('renders SupportGuide with verified ticket categories and Open Ticket flow', () => {
    render(
      <MemoryRouter>
        <SupportGuide />
      </MemoryRouter>
    );
    expect(screen.getByText('Support Desk Guide')).toBeDefined();
    expect(screen.getAllByText(/Open Ticket/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Network \/ BGP/).length).toBeGreaterThan(0);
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

  it('renders OrderingGuide and TroubleshootingGuide with verified flows and report paths', () => {
    render(
      <MemoryRouter>
        <OrderingGuide />
      </MemoryRouter>
    );
    expect(screen.getByText('Ordering, Promo Codes & Partner Campaigns')).toBeDefined();
    expect(screen.getAllByText(/limit_one_per_user/).length).toBeGreaterThan(0);

    render(
      <MemoryRouter>
        <TroubleshootingGuide />
      </MemoryRouter>
    );
    expect(screen.getByText('Troubleshooting, Recovery & Compliance Reports')).toBeDefined();
    expect(screen.getAllByText(/_vaultscope-challenge/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\/report\/abuse/).length).toBeGreaterThan(0);
  });
});
