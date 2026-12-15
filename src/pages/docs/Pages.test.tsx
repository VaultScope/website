import type { ComponentType } from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ALL_NAV_ITEMS, LEGACY_REDIRECTS } from './docsNav';
import { LegacyDocsRedirect, resolveLegacyDocsPath } from './components/DocPage';
import { DocsOverview } from './Overview';
import * as Start from './start/StartPages';
import * as Ocd from './ocd/OcdPages';
import * as Infra from './infra/InfraPages';
import * as Games from './games/GamePages';
import * as Account from './account/AccountPages';
import * as Api from './api/ApiPages';
import * as Mcp from './mcp/McpPages';
import discovery from '../../../public/.well-known/mcp.json';

vi.mock('../../lib/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/catalog')>();
  return { ...actual, useCatalogProducts: () => ({ allProducts: [], status: 'ready', reload: () => {} }) };
});

const PAGES: Record<string, ComponentType> = {
  '/docs': DocsOverview,
  '/docs/getting-started': Start.GettingStartedPage,
  '/docs/getting-started/account': Start.AccountPage,
  '/docs/getting-started/security': Start.SecurityPage,
  '/docs/getting-started/choose-service': Start.ChooseServicePage,
  '/docs/getting-started/first-order': Start.FirstOrderPage,
  '/docs/ocd': Ocd.OcdOverviewPage,
  '/docs/ocd/deploy': Ocd.OcdDeployPage,
  '/docs/ocd/manage': Ocd.OcdManagePage,
  '/docs/ocd/domains': Ocd.OcdDomainsPage,
  '/docs/ocd/databases': Ocd.OcdDatabasesPage,
  '/docs/ocd/own-server': Ocd.OcdOwnServerPage,
  '/docs/ocd/panel': Games.OcdPanelPage,
  '/docs/game-servers': Games.GameServersOverviewPage,
  '/docs/game-servers/manage': Games.GameServersManagePage,
  '/docs/storage': Infra.StoragePage,
  '/docs/storage/backups': Infra.BackupsPage,
  '/docs/dedicated': Infra.DedicatedPage,
  '/docs/dedicated/maintenance': Infra.DedicatedMaintenancePage,
  '/docs/vps': Infra.VpsPage,
  '/docs/billing': Account.BillingPage,
  '/docs/support': Account.SupportPage,
  '/docs/troubleshooting': Account.TroubleshootingPage,
  '/docs/api': Api.ApiOverviewPage,
  '/docs/api/keys': Api.ApiKeysPage,
  '/docs/api/permissions': Api.ApiPermissionsPage,
  '/docs/api/orders': Api.ApiOrdersPage,
  '/docs/api/reference': Api.ApiReferencePage,
  '/docs/api/errors': Api.ApiErrorsPage,
  '/docs/mcp': Mcp.McpOverviewPage,
  '/docs/mcp/connect': Mcp.McpConnectPage,
  '/docs/mcp/tools': Mcp.McpToolsPage,
  '/docs/mcp/resources-prompts': Mcp.McpResourcesPage,
  '/docs/mcp/security': Mcp.McpSecurityPage,
  '/docs/mcp/examples': Mcp.McpExamplesPage,
};

afterEach(cleanup);

function renderPage(path: string, Page: ComponentType) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Page />
    </MemoryRouter>,
  );
}

describe('documentation pages', () => {
  it('has a page component for every navigation entry', () => {
    expect(Object.keys(PAGES).sort()).toEqual(ALL_NAV_ITEMS.map((i) => i.path).sort());
  });

  for (const item of ALL_NAV_ITEMS) {
    it(`renders ${item.path} in English and German`, () => {
      const Page = PAGES[item.path];
      renderPage(item.path, Page);
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      cleanup();

      renderPage(`/de${item.path}`, Page);
      const h1 = screen.getByRole('heading', { level: 1 });
      expect(h1.textContent?.length).toBeGreaterThan(0);
      // German pages link inside /de.
      const internal = Array.from(document.querySelectorAll('a[href^="/docs"]'));
      expect(internal).toEqual([]);
    });
  }

  it('documents all MCP tools exposed by the server', () => {
    renderPage('/docs/mcp/tools', Mcp.McpToolsPage);
    // public/.well-known/mcp.json mirrors TOOL_NAMES in VaultScope-MCP/src/server.ts.
    const tools: string[] = discovery.tools;
    expect(Mcp.MCP_TOOL_COUNT).toBe(tools.length);
    for (const name of tools) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it('documents every API key permission', () => {
    renderPage('/docs/api/permissions', Api.ApiPermissionsPage);
    for (const p of [
      'account:read', 'services:read', 'services:power', 'services:manage', 'ocd:read', 'ocd:manage',
      'orders:ocd', 'orders:create', 'billing:read', 'billing:pay', 'tickets:read', 'tickets:write',
    ]) {
      expect(screen.getAllByText(p).length).toBeGreaterThan(0);
    }
  });

  it('keeps old deep-link anchors on the pages they moved to', () => {
    for (const entry of Object.values(LEGACY_REDIRECTS)) {
      for (const target of Object.values(entry.hashes ?? {})) {
        const [path, hash] = target.split('#');
        if (!hash) continue;
        renderPage(path, PAGES[path]);
        expect(document.getElementById(hash), target).not.toBeNull();
        cleanup();
      }
    }
  });
});

describe('legacy documentation URLs', () => {
  it('maps old guides and anchors to the new pages', () => {
    expect(resolveLegacyDocsPath('/docs/customer/getting-started', '#two-factor-auth')).toBe('/docs/getting-started/security#two-factor-auth');
    expect(resolveLegacyDocsPath('/docs/customer/ocd', '#domains-addon')).toBe('/docs/ocd/domains#domains-addon');
    expect(resolveLegacyDocsPath('/docs/customer/sftp', '#fthr-integration')).toBe('/docs/storage#fthr-integration');
    expect(resolveLegacyDocsPath('/de/docs/customer/billing', '')).toBe('/docs/billing');
  });

  it('sends removed systems pages to the docs home, and VAMOS pages to the API docs', () => {
    expect(resolveLegacyDocsPath('/docs/runbooks', '')).toBe('/docs');
    expect(resolveLegacyDocsPath('/docs/systems/storefront/install', '')).toBe('/docs');
    expect(resolveLegacyDocsPath('/docs/systems/vamos/config', '')).toBe('/docs/api');
    expect(resolveLegacyDocsPath('/docs/systems/mcp', '')).toBe('/docs/mcp');
  });

  it('redirects in the browser and keeps the German prefix', () => {
    const Where = () => {
      const l = useLocation();
      return <p data-testid="where">{l.pathname + l.hash}</p>;
    };
    render(
      <MemoryRouter initialEntries={['/de/docs/customer/mcp#available-tools']}>
        <Routes>
          <Route path="/de/docs/customer/mcp" element={<LegacyDocsRedirect />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('where').textContent).toBe('/de/docs/mcp/tools');
  });
});
