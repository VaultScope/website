import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n';
import { Navbar } from '../components/Shared';

describe('Odp', () => {
  it('renders the calm editorial hero with typographic primitives and no fake UI or broken artwork', async () => {
    const { Odp } = await import('./Odp');
    render(
      <MemoryRouter initialEntries={['/deploy']}>
        <LanguageProvider>
          <Odp />
        </LanguageProvider>
      </MemoryRouter>,
    );

    const hero = document.getElementById('ocd-hero');
    expect(hero).not.toBeNull();
    const scopedHero = within(hero!);

    expect(
      scopedHero.getByRole('heading', { level: 1, name: /Built to move with you\./i }),
    ).toBeInTheDocument();
    expect(
      scopedHero.getByText(
        /Deploy, manage and migrate applications across managed infrastructure and your own servers — without vendor lock-in\./i,
      ),
    ).toBeInTheDocument();

    // Verify broken missing artwork JPEGs and experimental blobs are completely absent
    expect(hero!.querySelectorAll('img')).toHaveLength(0);
    expect(document.getElementById('how-ocd-works')).toBeNull();
    expect(document.getElementById('bubble-controls')).toBeNull();
    expect(document.getElementById('brand-showcase')).toBeNull();
  });

  it('switches cleanly between working Deploy, Manage, and Migrate platform workflow tabs', async () => {
    const { Odp } = await import('./Odp');
    render(
      <MemoryRouter initialEntries={['/deploy']}>
        <LanguageProvider>
          <Odp />
        </LanguageProvider>
      </MemoryRouter>,
    );

    const workflow = document.getElementById('workflow');
    expect(workflow).not.toBeNull();
    const scoped = within(workflow!);

    // Tab 1: Deploy — functional configuration preview
    expect(scoped.getByText(/Launch production containers in seconds\./i)).toBeInTheDocument();
    fireEvent.click(scoped.getByRole('button', { name: /External BYO-VPS \(SSH\)/i }));
    expect(scoped.getByText('byo-vps-ssh')).toBeInTheDocument();

    fireEvent.click(scoped.getByRole('button', { name: /8 vCPU/i }));
    expect(scoped.getByText(/8 vCPU · 16 GB RAM · 160 GB Storage/i)).toBeInTheDocument();

    // Tab 2: Manage — clean OCD Control Plane preview
    fireEvent.click(scoped.getByRole('tab', { name: /Manage/i }));
    expect(scoped.getByText(/Centralized operations across every host\./i)).toBeInTheDocument();
    expect(scoped.getByText('Active Containers')).toBeInTheDocument();

    fireEvent.click(scoped.getByRole('button', { name: /Groups & Secrets/i }));
    expect(scoped.getByText('Group: prod-cloud-stack')).toBeInTheDocument();

    // Tab 3: Migrate — zero lock-in portability flow + real portable bundle manifest
    fireEvent.click(scoped.getByRole('tab', { name: /Migrate/i }));
    expect(scoped.getByText(/Portable infrastructure without vendor lock-in\./i)).toBeInTheDocument();
    expect(scoped.getByText('VaultScope Managed (FSN1)')).toBeInTheDocument();
    expect(scoped.getByText('Your Own Linux VPS')).toBeInTheDocument();
    expect(scoped.getByText('docker-compose.yml')).toBeInTheDocument();
    expect(scoped.getByText('restore.sh')).toBeInTheDocument();
    expect(workflow!.querySelector('img')).toBeNull();
  });

  it('renders and filters the open-source application catalog while preserving locked To VPS action', async () => {
    const { Odp } = await import('./Odp');
    render(
      <MemoryRouter initialEntries={['/deploy']}>
        <LanguageProvider>
          <Odp />
        </LanguageProvider>
      </MemoryRouter>,
    );

    const appStore = document.getElementById('app-store');
    expect(appStore).not.toBeNull();
    const scoped = within(appStore!);

    expect(appStore).toHaveTextContent('Nextcloud Hub');
    expect(appStore).toHaveTextContent('Vaultwarden');
    expect(appStore).toHaveTextContent('PostgreSQL');
    expect(appStore).toHaveTextContent('PolyForm-Noncommercial-1.0.0');
    expect(appStore).toHaveTextContent(/Commercial License Held by VaultScope/i);
    expect(appStore).toHaveTextContent(/BYO VPS Export Only/i);

    // Verify locked To VPS buttons remain disabled
    const toVpsButtons = scoped.getAllByRole('button', { name: /To VPS/i });
    expect(toVpsButtons.length).toBeGreaterThan(0);
    expect(toVpsButtons[0]).toBeDisabled();

    // Verify search filter works
    const searchInput = scoped.getByPlaceholderText(/Search applications/i);
    fireEvent.change(searchInput, { target: { value: 'Vaultwarden' } });
    expect(appStore).toHaveTextContent('Vaultwarden');
    expect(appStore).not.toHaveTextContent('PaperMC Server');
  });

  it('supports full German i18n and clean neutral Navbar mega-menu & language switching', async () => {
    const { Odp } = await import('./Odp');
    render(
      <MemoryRouter initialEntries={['/deploy']}>
        <LanguageProvider>
          <Navbar />
          <Routes>
            <Route path="/deploy" element={<Odp />} />
            <Route path="/de/deploy" element={<Odp />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Built to move with you\./i }),
    ).toBeInTheDocument();

    // Verify real transparent VaultScope logo asset is rendered (never Vite logo)
    const logos = screen.getAllByAltText('VaultScope');
    expect(logos.length).toBeGreaterThan(0);
    expect(logos[0].getAttribute('src')).toMatch(/^\/logos\/vaultscope-lockup-(dark|light)\.png$/);

    // Open Language dropdown and switch to Deutsch
    fireEvent.click(screen.getByRole('button', { name: /Select language/i }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Deutsch/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: /Gebaut, um mit dir zu wachsen\./i }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Deployen, verwalten und migrieren in einem System\./i),
      ).toBeInTheDocument();
    });

    // Verify Infrastructure mega menu renders translated German items
    fireEvent.click(screen.getByRole('button', { name: /Infrastruktur/i }));
    expect(screen.getByRole('menuitem', { name: /Übersicht/i })).toBeInTheDocument();
  });

  it('sets document title', async () => {
    const { Odp } = await import('./Odp');
    render(
      <MemoryRouter initialEntries={['/deploy']}>
        <LanguageProvider>
          <Odp />
        </LanguageProvider>
      </MemoryRouter>,
    );
    expect(document.title).toBeTruthy();
  });
});
