import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { DocsLayout } from './Layout';
import { DocsOverview } from './Overview';
import { BillingGuide } from './customer/BillingGuide';
import { DocsRunbooks } from './Runbooks';

function renderComponent(route = '/docs') {
  const routes = (
    <>
      <Route index element={<DocsOverview />} />
      <Route path="customer/billing" element={<BillingGuide />} />
      <Route path="runbooks" element={<DocsRunbooks />} />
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
    </MemoryRouter>
  );
}

const sidebar = () => screen.getAllByRole('navigation', { name: /documentation navigation/i })[0];

describe('DocsLayout', () => {
  describe('Documentation sidebar', () => {
    it('renders customer guide links', () => {
      renderComponent('/docs');
      const nav = sidebar();
      expect(within(nav).getByRole('link', { name: 'Overview' })).toBeDefined();
      expect(within(nav).getByRole('link', { name: 'Get started' }).getAttribute('href')).toBe('/docs/customer/getting-started');
      expect(within(nav).getByRole('link', { name: 'Store backups (SFTP)' }).getAttribute('href')).toBe('/docs/customer/sftp');
    });

    it('marks the current page', () => {
      renderComponent('/docs/customer/billing');
      const current = within(sidebar()).getByRole('link', { name: 'Billing & invoices' });
      expect(current.getAttribute('aria-current')).toBe('page');
    });

    it('expands and collapses sidebar groups', () => {
      renderComponent('/docs');
      const groupToggle = within(sidebar()).getByRole('button', { name: /Account & help/i });
      expect(groupToggle.getAttribute('aria-expanded')).toBe('true');
      expect(within(sidebar()).getByText('Billing & invoices')).toBeInTheDocument();

      fireEvent.click(groupToggle);
      expect(groupToggle.getAttribute('aria-expanded')).toBe('false');
      expect(within(sidebar()).queryByText('Billing & invoices')).toBeNull();

      fireEvent.click(groupToggle);
      expect(groupToggle.getAttribute('aria-expanded')).toBe('true');
    });

    it('shows systems pages in the Systems & API section', () => {
      renderComponent('/docs/runbooks');
      expect(within(sidebar()).getByRole('link', { name: /runbooks/i }).getAttribute('aria-current')).toBe('page');
    });

    it('uses German labels and /de links under /de', () => {
      renderComponent('/de/docs');
      const nav = screen.getAllByRole('navigation', { name: /Dokumentationsnavigation/i })[0];
      expect(within(nav).getByRole('link', { name: 'Loslegen' }).getAttribute('href')).toBe('/de/docs/customer/getting-started');
    });
  });

  describe('On this page outline', () => {
    it('derives the outline from the page headings', () => {
      renderComponent('/docs/customer/billing');
      const toc = screen.getByRole('complementary', { name: /On this page/i });
      const ids = within(toc)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'));
      expect(ids).toContain('#pdf-and-payment');
      expect(ids).toContain('#gobd-compliance');
    });

    it('is omitted on pages with fewer than three sections', () => {
      renderComponent('/docs');
      expect(screen.queryByRole('complementary', { name: /On this page/i })).toBeNull();
    });
  });

  describe('Mobile navigation drawer', () => {
    it('renders mobile menu toggle button', () => {
      renderComponent('/docs/customer/sftp');
      expect(screen.getByRole('button', { name: /open documentation navigation/i })).toBeDefined();
    });

    it('opens, closes with the button, and closes with Escape', () => {
      renderComponent('/docs/customer/sftp');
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
      expect(screen.getByPlaceholderText(/search documentation, guides, and apis/i)).toBeDefined();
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
