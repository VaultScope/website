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
  it('renders editorial company hero with brand slogan and non-pixel geometric display typography', () => {
    renderHome();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toBeDefined();
    expect(h1.className).not.toContain('font-pixel');
    expect(h1.textContent).toContain('Infrastructure and software, engineered together in Germany.');
    expect(screen.getByText(/Beyond Today\. Built For What's Next\./i)).toBeInTheDocument();
  });

  it('renders primary hero actions and supporting description in English and German', () => {
    const { unmount } = renderHome('/');
    const exploreLink = screen.getByRole('link', { name: /^Explore Services$/i });
    const aboutLink = screen.getByRole('link', { name: /^About VaultScope$/i });
    expect(exploreLink.getAttribute('href')).toContain('/infrastructure');
    expect(aboutLink.getAttribute('href')).toContain('/company/about');
    expect(
      screen.getByText(
        /We operate high-performance cloud servers, reliable SFTP storage, and dedicated European infrastructure built on open.?source technology—with transparent pricing and responsible data handling\./i,
      ),
    ).toBeDefined();
    unmount();

    renderHome('/de/');
    expect(
      screen.getByText(
        /Wir betreiben leistungsstarke Cloud-Server, zuverlässigen SFTP-Speicher und dedizierte europäische Infrastruktur auf Open.?Source-Basis – mit transparenten Preisen und verantwortungsvollem Umgang mit Daten\./i,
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
    renderHome();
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
