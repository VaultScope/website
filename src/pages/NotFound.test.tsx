import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { NotFound } from './NotFound';
import { LanguageProvider } from '../i18n';

function renderComponent(route = '/missing-route') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <LanguageProvider>
        <NotFound />
      </LanguageProvider>
    </MemoryRouter>
  );
}

describe('NotFound', () => {
  it('renders "404" badge even when animated scene also shows 404', () => {
    renderComponent();
    expect(screen.getAllByText('404').length).toBeGreaterThanOrEqual(1);
  });

  it('renders "Page not found" heading in English', () => {
    renderComponent();
    expect(screen.getByText('Page not found.')).toBeDefined();
  });

  it('renders description text', () => {
    renderComponent();
    expect(screen.getByText(/doesn't exist or has been moved/)).toBeDefined();
  });

  it('renders "Go Home" button', () => {
    renderComponent();
    expect(screen.getByText('Go Home')).toBeDefined();
  });

  it('renders "Contact Us" button', () => {
    renderComponent();
    expect(screen.getByText('Contact Us')).toBeDefined();
  });

  it('renders animated searching scene, attempted path, and quick destination links', () => {
    renderComponent('/lost/container-path');
    expect(screen.getByLabelText('Animated route search scene for 404')).toBeDefined();
    expect(screen.getAllByText('/lost/container-path').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('One-Click Deploy (OCD)')).toBeDefined();
    expect(screen.getByText('Infrastructure')).toBeDefined();
    expect(screen.getByText('Documentation')).toBeDefined();
  });

  it('renders German copy and German search scene on /de/* paths', () => {
    renderComponent('/de/unknown-page');
    expect(screen.getByText('Seite nicht gefunden.')).toBeDefined();
    expect(screen.getByLabelText('Animierte Routen-Suche für Fehler 404')).toBeDefined();
    expect(screen.getByText('Zur Startseite')).toBeDefined();
  });

  it('sets document title to 404', () => {
    renderComponent();
    expect(document.title).toBe('404 — VaultScope');
  });
});
