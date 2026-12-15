import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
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
      // Pages of closed sections are still in the menu, just folded away.
      const link = (name: string) => within(nav).getByRole('link', { name, hidden: true });
      expect(link('Create your account').getAttribute('href')).toBe('/docs/getting-started/account');
      expect(link('Permissions and channels').getAttribute('href')).toBe('/docs/api/permissions');
      expect(link('Tool reference').getAttribute('href')).toBe('/docs/mcp/tools');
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

    it('opens only the section of the current page', () => {
      renderComponent('/docs/billing');
      const nav = sidebar();
      expect(within(nav).getByRole('button', { name: /Billing and help/i }).getAttribute('aria-expanded')).toBe('true');
      for (const group of ['Getting started', 'OCD apps', 'REST API', 'MCP server']) {
        expect(within(nav).getByRole('button', { name: new RegExp(group, 'i') }).getAttribute('aria-expanded')).toBe('false');
      }
      expect(within(nav).queryByRole('link', { name: 'Permissions and channels' })).toBeNull();
    });

    it('expands and collapses sidebar groups on click', () => {
      renderComponent('/docs/billing');
      const groupToggle = within(sidebar()).getByRole('button', { name: /Billing and help/i });
      expect(within(sidebar()).getByRole('link', { name: 'Billing and invoices' })).toBeDefined();

      fireEvent.click(groupToggle);
      expect(groupToggle.getAttribute('aria-expanded')).toBe('false');
      expect(within(sidebar()).queryByRole('link', { name: 'Billing and invoices' })).toBeNull();

      fireEvent.click(groupToggle);
      expect(groupToggle.getAttribute('aria-expanded')).toBe('true');
    });

    it('opens a closed section while the pointer rests on it', () => {
      vi.useFakeTimers();
      try {
        renderComponent('/docs/billing');
        const toggle = within(sidebar()).getByRole('button', { name: /REST API/i });
        const section = toggle.parentElement as HTMLElement;

        fireEvent.mouseEnter(section);
        act(() => {
          vi.advanceTimersByTime(200);
        });
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(within(sidebar()).getByRole('link', { name: 'Permissions and channels' })).toBeDefined();

        fireEvent.mouseLeave(section);
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
      } finally {
        vi.useRealTimers();
      }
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
