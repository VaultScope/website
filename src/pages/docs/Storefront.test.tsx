import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DocsStorefront } from './Storefront';

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/docs/systems/storefront']}>
      <DocsStorefront />
    </MemoryRouter>
  );

describe('DocsStorefront', () => {
  it('renders heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Storefront overview' })).toBeDefined();
  });

  it('sets document title', () => {
    renderPage();
    expect(document.title).toBe('Storefront overview — VaultScope Systems');
  });

  it('mentions React and Vite', () => {
    renderPage();
    expect(screen.getAllByText(/React 19/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Vite 8/).length).toBeGreaterThan(0);
  });

  it('describes the product catalog and ordering workflow', () => {
    renderPage();
    expect(screen.getByText('Dynamic Product Catalog')).toBeDefined();
    expect(screen.getByText('Automated Ordering Workflow')).toBeDefined();
  });

  it('no longer claims SSH key management for SFTP', () => {
    const { container } = renderPage();
    expect(container.textContent).not.toMatch(/SSH key management/i);
  });

  it('keeps the original anchors', () => {
    const { container } = renderPage();
    for (const id of ['overview', 'ocd-domains', 'code-examples', 'capabilities', 'tech-stack']) {
      expect(container.querySelector(`#${id}`), id).not.toBeNull();
    }
  });
});
