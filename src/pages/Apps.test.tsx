import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { LanguageProvider } from '../i18n';
import { Apps } from './Apps';

const renderAt = (path: string) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <LanguageProvider>
          <Apps />
        </LanguageProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );

describe('Apps', () => {
  it('links both platforms to their latest release and issue tracker', () => {
    renderAt('/apps');
    const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    for (const repo of ['ios-client', 'android-client']) {
      expect(hrefs).toContain(`https://github.com/VaultScope/${repo}/releases/latest`);
      expect(hrefs).toContain(`https://github.com/VaultScope/${repo}/issues`);
    }
  });

  it('states the alpha status and the minimum OS versions', () => {
    renderAt('/apps');
    expect(screen.getByText('Use at your own risk')).toBeInTheDocument();
    expect(screen.getByText('Android 11 or newer')).toBeInTheDocument();
    expect(screen.getByText('iOS 18 or newer')).toBeInTheDocument();
  });

  it('renders in German under /de', () => {
    renderAt('/de/apps');
    expect(screen.getByText('Nutzung auf eigenes Risiko')).toBeInTheDocument();
    expect(screen.getByText('Android 11 oder neuer')).toBeInTheDocument();
  });
});
