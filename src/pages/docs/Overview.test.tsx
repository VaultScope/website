import { render, screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DocsOverview } from './Overview';

function renderAt(path = '/docs') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <DocsOverview />
    </MemoryRouter>,
  );
}

describe('DocsOverview', () => {
  it('renders the main heading and sets the document title', () => {
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'VaultScope documentation' })).toBeInTheDocument();
    expect(document.title).toContain('VaultScope Docs');
  });

  it('links common tasks, including API keys and MCP', () => {
    renderAt();
    const tasks = screen.getByRole('list', { name: 'Common tasks' });
    expect(within(tasks).getByRole('link', { name: /Create an API key/ }).getAttribute('href')).toBe('/docs/api/keys');
    expect(within(tasks).getByRole('link', { name: /Connect an AI assistant/ }).getAttribute('href')).toBe('/docs/mcp/connect');
  });

  it('lists connection details for SFTP, the API and MCP', () => {
    renderAt();
    expect(document.getElementById('connection-details')).not.toBeNull();
    expect(screen.getAllByText('sftp.vaultscope.de').length).toBeGreaterThan(0);
    expect(screen.getByText('https://api.vaultscope.de/api')).toBeInTheDocument();
    expect(screen.getByText('https://mcp.vaultscope.dev/mcp')).toBeInTheDocument();
  });

  it('renders German copy and German links under /de', () => {
    renderAt('/de/docs');
    expect(screen.getByRole('heading', { level: 1, name: 'VaultScope-Dokumentation' })).toBeInTheDocument();
    const tasks = screen.getByRole('list', { name: 'Häufige Aufgaben' });
    expect(within(tasks).getByRole('link', { name: /API-Schlüssel erstellen/ }).getAttribute('href')).toBe('/de/docs/api/keys');
  });
});
