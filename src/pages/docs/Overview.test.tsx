import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DocsOverview } from './Overview';

function renderAt(path = '/docs') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <DocsOverview />
    </MemoryRouter>
  );
}

describe('DocsOverview', () => {
  it('renders the main heading', () => {
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'VaultScope Documentation' })).toBeDefined();
  });

  it('renders the description', () => {
    renderAt();
    expect(screen.getByText(/Guides for ordering and running VaultScope services/)).toBeDefined();
  });

  it('points new users to Get started', () => {
    renderAt();
    const links = screen.getAllByRole('link', { name: 'Get started' });
    expect(links.some((a) => a.getAttribute('href') === '/docs/customer/getting-started')).toBe(true);
  });

  it('keeps legacy anchors for old deep links', () => {
    const { container } = renderAt();
    for (const id of ['welcome', 'user-login', 'ocd-overview', 'sftp-overview', 'mcp-integration', 'connection-details']) {
      expect(container.querySelector(`#${id}`), id).not.toBeNull();
    }
  });

  it('lists SFTP connection details', () => {
    renderAt();
    expect(screen.getAllByText('2022').length).toBeGreaterThan(0);
    expect(screen.getByText('sftp.vaultscope.de')).toBeDefined();
  });

  it('sets document title', () => {
    renderAt();
    expect(document.title).toBe('Documentation Overview — VaultScope');
  });

  it('renders German copy and German links under /de', () => {
    renderAt('/de/docs');
    expect(screen.getByRole('heading', { level: 1, name: 'VaultScope-Dokumentation' })).toBeDefined();
    expect(document.title).toBe('Dokumentation — VaultScope');
    const links = screen.getAllByRole('link', { name: 'Loslegen' });
    expect(links.some((a) => a.getAttribute('href') === '/de/docs/customer/getting-started')).toBe(true);
  });
});
