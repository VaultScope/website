import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DocsProjects } from './Projects';

const renderPage = (path = '/docs/systems') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <DocsProjects />
    </MemoryRouter>
  );

describe('DocsProjects', () => {
  it('renders the main heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Systems overview' })).toBeDefined();
  });

  it('sets document title', () => {
    renderPage();
    expect(document.title).toBe('Systems overview — VaultScope Systems');
  });

  it('links each system to its guide', () => {
    renderPage();
    const expected: Array<[string, string]> = [
      ['Storefront', '/docs/systems/storefront'],
      ['VAMOS', '/docs/systems/vamos'],
      ['CAMOS', '/docs/systems/camos'],
      ['MCP server', '/docs/systems/mcp'],
    ];
    for (const [name, href] of expected) {
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
    }
  });

  it('keeps the original section anchors', () => {
    const { container } = renderPage();
    for (const id of ['systems-list', 'architecture-flow', 'sdk-examples', 'lifecycle-summary']) {
      expect(container.querySelector(`#${id}`), id).not.toBeNull();
    }
  });

  it('keeps German routing for links under /de', () => {
    renderPage('/de/docs/systems');
    expect(screen.getByRole('link', { name: 'VAMOS' }).getAttribute('href')).toBe('/de/docs/systems/vamos');
  });
});
