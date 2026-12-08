import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DocsCamos } from './Camos';

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/docs/systems/camos']}>
      <DocsCamos />
    </MemoryRouter>
  );

describe('DocsCamos', () => {
  it('renders heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'CAMOS overview' })).toBeDefined();
  });

  it('sets document title', () => {
    renderPage();
    expect(document.title).toBe('CAMOS overview — VaultScope Systems');
  });

  it('describes CAMOS as the internal control plane', () => {
    renderPage();
    expect(screen.getByText(/internal control plane/)).toBeDefined();
  });

  it('lists product management', () => {
    renderPage();
    expect(screen.getByText('Product & Catalog Management')).toBeDefined();
  });

  it('does not claim IP allowlisting in the container', () => {
    const { container } = renderPage();
    expect(container.textContent).toContain('does not filter by IP');
  });

  it('keeps the original anchors', () => {
    const { container } = renderPage();
    for (const id of ['overview', 'product-creation', 'pelican-cloudflare-settings', 'capabilities', 'tech-stack', 'security']) {
      expect(container.querySelector(`#${id}`), id).not.toBeNull();
    }
  });
});
