import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { DocsLayout } from './Layout';
import { DocsOverview } from './Overview';
import { BillingPage } from './account/AccountPages';
import { ApiPermissionsPage } from './api/ApiPages';

function renderComponent(route = '/docs') {
  const routes = (
    <>
      <Route index element={<DocsOverview />} />
      <Route path="billing" element={<BillingPage />} />
      <Route path="api/permissions" element={<ApiPermissionsPage />} />
      <Route path="*" element={<DocsOverview />} />
    </>
  );
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/docs/*" element={<DocsLayout />}>
          {routes}
        </Route>
        <Route path="/de/docs/*" element={<DocsLayout />}>
          {routes}
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

const sidebar = () => screen.getAllByRole('navigation', { name: /documentation navigation/i })[0];

describe('DocsLayout', () => {
  describe('Documentation sidebar', () => {
    it('lists every section, including the API and MCP docs, with nested pages', () => {
      renderComponent('/docs');
      const nav = sidebar();
      for (const group of ['Getting started', 'OCD apps', 'Servers and storage', 'Billing and help', 'REST API', 'MCP server']) {
        expect(within(nav).getByRole('button', { name: new RegExp(group, 'i') })).toBeDefined();
      }
      expect(within(nav).getByRole('link', { name: 'Create your account' }).getAttribute('href')).toBe('/docs/getting-started/account');
      expect(within(nav).getByRole('link', { name: 'Permissions and channels' }).getAttribute('href')).toBe('/docs/api/permissions');
      expect(within(nav).getByRole('link', { name: 'Tool reference' }).getAttribute('href')).toBe('/docs/mcp/tools');
    });

    it('no longer offers the internal systems documentation', () => {
      renderComponent('/docs');
      const nav = sidebar();
      expect(within(nav).queryByText(/systems/i)).toBeNull();
      expect(within(nav).queryByText(/runbooks|architecture|vamos|camos/i)).toBeNull();
    });

    it('marks the current page', () => {
      renderComponent('/docs/billing');
      const current = within(sidebar()).getByRole('link', { name: 'Billing and invoices' });
      expect(current.getAttribute('aria-current')).toBe('page');
    });

    it('expands and collapses sidebar groups', () => {
      renderComponent('/docs');
      const groupToggle = within(sidebar()).getByRole('button', { name: /Billing and help/i });
      expect(groupToggle.getAttribute('aria-expanded')).toBe('true');
      expect(within(sidebar()).getByText('Billing and invoices')).toBeInTheDocument();

      fireEvent.click(groupToggle);
      expect(groupToggle.getAttribute('aria-expanded')).toBe('false');
      expect(within(sidebar()).queryByText('Billing and invoices')).toBeNull();

      fireEvent.click(groupToggle);
      expect(groupToggle.getAttribute('aria-expanded')).toBe('true');
    });

    it('uses German labels and /de links under /de', () => {
      renderComponent('/de/docs');
      const nav = screen.getAllByRole('navigation', { name: /Dokumentationsnavigation/i })[0];
      expect(within(nav).getByRole('link', { name: 'Konto anlegen' }).getAttribute('href')).toBe('/de/docs/getting-started/account');
    });
  });

  describe('Breadcrumbs', () => {
    it('shows Docs → section → page', () => {
      renderComponent('/docs/api/permissions');
      const crumbs = screen.getByRole('navigation', { name: /breadcrumbs/i });
      expect(within(crumbs).getByRole('link', { name: 'Docs' }).getAttribute('href')).toBe('/docs');
      expect(within(crumbs).getByRole('link', { name: 'REST API' }).getAttribute('href')).toBe('/docs/api');
      expect(within(crumbs).getByText('Permissions and channels').getAttribute('aria-current')).toBe('page');
    });
  });

  describe('On this page outline', () => {
    it('derives the outline from the page headings', () => {
      renderComponent('/docs/billing');
      const toc = screen.getByRole('complementary', { name: /On this page/i });
      const ids = within(toc)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'));
      expect(ids).toContain('#pdf-and-payment');
      expect(ids).toContain('#gobd-compliance');
    });
  });

  describe('Mobile navigation drawer', () => {
    it('opens, closes with the button, and closes with Escape', () => {
      renderComponent('/docs/billing');
      const openButton = screen.getByRole('button', { name: /open documentation navigation/i });

      fireEvent.click(openButton);
      expect(screen.getByRole('dialog', { name: /documentation menu/i })).toBeDefined();
      fireEvent.click(screen.getByRole('button', { name: /close navigation/i }));
      expect(screen.queryByRole('dialog', { name: /documentation menu/i })).toBeNull();

      fireEvent.click(openButton);
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByRole('dialog', { name: /documentation menu/i })).toBeNull();
    });
  });

  describe('Docs search modal integration', () => {
    it('opens search modal when clicking search button in sidebar', () => {
      renderComponent('/docs');
      const searchButtons = screen.getAllByRole('button', { name: /search documentation/i });
      fireEvent.click(searchButtons[0]);
      expect(screen.getByRole('dialog', { name: /search documentation/i })).toBeDefined();
    });

    it('opens search modal on Ctrl+K and closes on Escape', () => {
      renderComponent('/docs');
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      expect(screen.getByRole('dialog', { name: /search documentation/i })).toBeDefined();
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByRole('dialog', { name: /search documentation/i })).toBeNull();
    });
  });
});
