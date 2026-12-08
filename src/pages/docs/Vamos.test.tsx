import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DocsVamos } from './Vamos';

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/docs/systems/vamos']}>
      <DocsVamos />
    </MemoryRouter>
  );

describe('DocsVamos', () => {
  it('renders heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'VAMOS overview' })).toBeDefined();
  });

  it('sets document title', () => {
    renderPage();
    expect(document.title).toBe('VAMOS overview — VaultScope Systems');
  });

  it('mentions Rust and Axum', () => {
    renderPage();
    expect(screen.getAllByText(/Rust/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Axum/).length).toBeGreaterThan(0);
  });

  it('lists every provisioning connector', () => {
    const { container } = renderPage();
    for (const provider of ['ocd_engine', 'sftpgo', 'hetzner_cloud', 'reliablesite']) {
      expect(container.textContent).toContain(provider);
    }
  });

  it('keeps the original anchors', () => {
    const { container } = renderPage();
    for (const id of ['overview', 'pelican-integration', 'cloudflare-dns', 'products-engine', 'architecture', 'crates']) {
      expect(container.querySelector(`#${id}`), id).not.toBeNull();
    }
  });
});
