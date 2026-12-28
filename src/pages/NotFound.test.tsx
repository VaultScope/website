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
    </MemoryRouter>,
  );
}

describe('NotFound', () => {
  it('renders exact "404 Page not found" heading in English', () => {
    renderComponent();
    expect(screen.getByRole('heading', { name: '404 Page not found' })).toBeDefined();
  });

  it('renders exact "A black hole might have got it…" subtitle', () => {
    renderComponent();
    expect(screen.getByText('A black hole might have got it…')).toBeDefined();
  });

  it('renders "Go Home" button', () => {
    renderComponent();
    expect(screen.getByText('Go Home')).toBeDefined();
  });

  it('renders "Contact Us" button', () => {
    renderComponent();
    expect(screen.getByText('Contact Us')).toBeDefined();
  });

  it('renders animated purple-haloed black hole scene, attempted path, and quick links', async () => {
    renderComponent('/lost/container-path');
    expect(
      await screen.findByLabelText('Animated purple-haloed black hole scene for 404'),
    ).toBeDefined();
    expect(screen.getAllByText('/lost/container-path').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('One-Click Deploy (OCD)')).toBeDefined();
    expect(screen.getByText('Infrastructure')).toBeDefined();
    expect(screen.getByText('Documentation')).toBeDefined();
  });

  it('renders German copy and German black hole scene on /de/* paths', async () => {
    renderComponent('/de/unknown-page');
    expect(screen.getByRole('heading', { name: '404 Seite nicht gefunden' })).toBeDefined();
    expect(screen.getByText('Ein Schwarzes Loch hat sie wohl verschluckt …')).toBeDefined();
    expect(
      await screen.findByLabelText('Animiertes Schwarzes Loch mit violettem Lichtring für Fehler 404'),
    ).toBeDefined();
    expect(screen.getByText('Zur Startseite')).toBeDefined();
  });

  it('sets document title to 404', () => {
    renderComponent();
    expect(document.title).toBe('404 — VaultScope');
  });

  it('adapts cleanly to both light and dark themes without hardcoded dark surface overrides', () => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');
    localStorage.setItem('vs-theme', 'light');
    const { container, unmount } = renderComponent('/missing-light');
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.className).toContain('bg-[var(--bg)]');
    expect(wrapper.className).not.toContain('bg-[#000000]');
    expect(wrapper.className).not.toContain('[--bg:#000000]');
    unmount();
    localStorage.removeItem('vs-theme');
    document.documentElement.classList.remove('light');
    document.documentElement.classList.add('dark');
  });
});
