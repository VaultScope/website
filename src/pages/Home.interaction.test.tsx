import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n';
import { Home } from './Home';
import { Navbar, isPointInSafeTriangle } from '../components/Shared';

function renderHome(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LanguageProvider>
        <Home />
      </LanguageProvider>
    </MemoryRouter>,
  );
}

describe('Home page & Ecosystem Navigation interactions', () => {
  it('renders action-oriented hero headline without empty eyebrow and with non-pixel geometric display typography', () => {
    renderHome();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toBeDefined();
    expect(h1.className).not.toContain('font-pixel');
    expect(h1.textContent).toContain('Deploy apps. Run servers. Store backups.');
    expect(screen.queryByText(/Beyond Today\. Built For What's Next\./i)).toBeNull();
  });

  it('renders primary hero actions and supporting description in English and German', () => {
    const { unmount } = renderHome('/');
    const exploreLink = screen.getByRole('link', { name: /^Explore services$/i });
    const plansButton = screen.getByRole('button', { name: /^View plans and pricing$/i });
    expect(exploreLink.getAttribute('href')).toContain('/infrastructure');
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(plansButton);
    expect(screen.getByRole('dialog', { name: /All plans & live pricing/i })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      screen.getByText(
        /Deploy Docker apps on managed European nodes or your own Linux server, rent dedicated bare.?metal hardware, or store backups on encrypted SFTP storage — engineered in Germany\./i,
      ),
    ).toBeDefined();
    unmount();

    renderHome('/de/');
    const deH1 = screen.getByRole('heading', { level: 1 });
    expect(deH1.textContent).toContain('Apps deployen. Server betreiben. Backups sichern.');
    expect(
      screen.getByText(
        /Starten Sie Docker-Apps auf verwalteten EU-Nodes oder Ihrem eigenen Linux-Server, mieten Sie dedizierte Bare.?Metal-Hardware oder sichern Sie Backups auf verschlüsseltem SFTP-Speicher – entwickelt in Deutschland\./i,
      ),
    ).toBeDefined();
  });

  it('presents the complete VaultScope ecosystem across OCD, Infrastructure, Software, and Documentation', () => {
    renderHome();
    // Platform & Infrastructure (names appear in hero price list and product grid)
    expect(screen.getAllByText('VaultScope OCD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Dedicated Servers').length).toBeGreaterThan(0);
    expect(screen.getAllByText('SFTP Storage').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Cloud VPS').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Managed Infrastructure').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Documentation & Guides').length).toBeGreaterThan(0);

    // First-party open-source software
    expect(screen.getByText('VAMOS')).toBeInTheDocument();
    expect(screen.getByText('CAMOS')).toBeInTheDocument();
    expect(screen.getByText('Pegasus')).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: /VaultScope System Communication and Data Flow Diagram/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Hosted in Germany')).not.toBeInTheDocument();

    // Principles
    expect(screen.getByText('Why choose VaultScope')).toBeInTheDocument();
    expect(screen.getByText('Transparency')).toBeInTheDocument();
    expect(screen.getByText('Community')).toBeInTheDocument();
    expect(screen.getByText('Trust')).toBeInTheDocument();

    // Open-Source Partners Ecosystem
    expect(screen.getByText('Built alongside the open\u2011source ecosystem.')).toBeInTheDocument();
    expect(screen.getByAltText('FTHR Clips')).toHaveAttribute(
      'src',
      '/assets/partners/fthrclips-logo.png',
    );
    expect(screen.getByAltText('Nodvard')).toHaveAttribute(
      'src',
      '/assets/partners/nodvard.png',
    );
  });

  it('displays product specifications directly without a Specs toggle button', () => {
    renderHome();
    expect(screen.queryByRole('button', { name: /Specs/i })).toBeNull();
    expect(screen.getByText('sftp.vaultscope.de:2022')).toBeInTheDocument();
    expect(screen.getByText(/Portable OCI & Compose export to any VPS/i)).toBeInTheDocument();
  });

  it('allows switching live catalog category filter buttons', async () => {
    renderHome('/#catalog');
    const user = userEvent.setup();

    const tabButtons = screen.getAllByRole('button');
    const dedButton = tabButtons.find((b) => b.textContent === 'Dedicated');
    const vpsButton = tabButtons.find((b) => b.textContent === 'Cloud VPS');
    const ocdButton = tabButtons.find((b) => b.textContent === 'OCD');

    expect(dedButton).toBeDefined();
    expect(vpsButton).toBeDefined();
    expect(ocdButton).toBeDefined();

    await user.click(dedButton!);
    expect(dedButton!.getAttribute('aria-pressed')).toBe('true');

    await user.click(vpsButton!);
    expect(vpsButton!.getAttribute('aria-pressed')).toBe('true');
  });

  it('renders Newsletter section and engineering contact link', async () => {
    renderHome();
    expect(screen.getByText('Newsletter')).toBeDefined();
    expect(await screen.findByText(/Subscribe to our newsletter/i)).toBeDefined();
    const links = screen.getAllByRole('link');
    const contactLink = links.find((l) => l.getAttribute('href')?.includes('/contact'));
    expect(contactLink).toBeDefined();
  });

  it('verifies mega-menu triangular safe-zone geometry and Escape keyboard focus restoration', () => {
    // Triangular safe zone math verification
    const origin = { x: 240, y: 32 };
    const panelLeft = { x: 80, y: 64 };
    const panelRight = { x: 920, y: 64 };
    // Diagonal point moving toward panel center is inside triangle
    expect(isPointInSafeTriangle({ x: 380, y: 50 }, origin, panelLeft, panelRight)).toBe(true);
    // Point far horizontally outside triangle is false
    expect(isPointInSafeTriangle({ x: 960, y: 34 }, origin, panelLeft, panelRight)).toBe(false);

    render(
      <MemoryRouter initialEntries={['/']}>
        <LanguageProvider>
          <Navbar />
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByRole('button', { name: /Products/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /Pricing/i })).toBeNull();

    const infraBtn = screen.getByRole('button', { name: /Infrastructure/i });
    fireEvent.click(infraBtn);
    expect(screen.getByRole('menu', { name: /Infrastructure/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /VaultScope OCD/i })).toBeInTheDocument();

    // Escape closes menu and restores focus to trigger
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: /Infrastructure/i })).toBeNull();
    expect(document.activeElement).toBe(infraBtn);
  });
});
