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
  it('renders the hero headline without empty eyebrow and with non-pixel geometric display typography', () => {
    renderHome();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toBeDefined();
    expect(h1.className).not.toContain('font-pixel');
    expect(h1.textContent).toContain("The host you'd build yourself.");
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
        /Deploy Docker apps on managed European nodes or your own Linux server, host game servers, rent dedicated bare.?metal hardware, or store backups on encrypted SFTP storage — engineered in Germany\./i,
      ),
    ).toBeDefined();
    unmount();

    renderHome('/de/');
    const deH1 = screen.getByRole('heading', { level: 1 });
    expect(deH1.textContent).toContain('Der Hoster, den Sie sich selbst bauen würden.');
    expect(
      screen.getByText(
        /Starten Sie Docker-Apps auf verwalteten EU-Nodes oder Ihrem eigenen Linux-Server, hosten Sie Gameserver, mieten Sie dedizierte Bare.?Metal-Hardware oder sichern Sie Backups auf verschlüsseltem SFTP-Speicher – entwickelt in Deutschland\./i,
      ),
    ).toBeDefined();
  });

  it('presents the complete VaultScope ecosystem across OCD, Infrastructure, Software, and Documentation', () => {
    renderHome();
    // Platform & Infrastructure (names appear in hero price list and product grid)
    expect(screen.getAllByText('VaultScope OCD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Game Servers').length).toBeGreaterThan(0);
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

    // Why VaultScope: concrete reasons, not slogans
    expect(screen.getByText('Why choose VaultScope')).toBeInTheDocument();
    for (const reason of ['Built in Germany', 'No lock-in', 'Clear prices', 'Open source']) {
      expect(screen.getByRole('heading', { level: 3, name: reason })).toBeInTheDocument();
    }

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
    expect(screen.getByText('Minecraft, FiveM, Rust, Palworld, Satisfactory')).toBeInTheDocument();
  });

  it('links each product card once, by what it does', () => {
    renderHome();
    const cards: [string, string][] = [
      ['Deploy Docker apps', '/deploy/'],
      ['Host a game server', '/infrastructure/game-servers/'],
      ['Run dedicated hardware', '/infrastructure/dedicated/'],
      ['Store encrypted backups', '/infrastructure/storage/'],
      ['Run a Linux VPS', '/infrastructure/cloud/'],
    ];
    for (const [name, href] of cards) {
      const links = screen.getAllByRole('link', { name });
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveAttribute('href', href);
    }
  });

  it('shows the dashboard with one tab per product', () => {
    renderHome();
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual(['Overview', 'Game server', 'OCD apps', 'Storage']);
    fireEvent.click(screen.getByRole('tab', { name: 'Game server' }));
    expect(screen.getByRole('heading', { name: 'One address to share with your players.' })).toBeInTheDocument();
  });

  it('answers common questions in collapsed sections with links where useful', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: 'Questions, answered' })).toBeInTheDocument();
    const question = screen.getByText('Can I cancel anytime?');
    expect(question.closest('details')).not.toHaveAttribute('open');
    expect(screen.getByRole('link', { name: 'Read the DPA' })).toHaveAttribute('href', '/legal/dpa');
  });

  it('ends with a call to action to get started, compare plans or talk to us', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: 'Your server’s ready. Are you?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'Talk to us' })).toHaveAttribute('href', '/company/contact/');
    const compare = screen.getAllByRole('button', { name: 'Compare all plans' });
    fireEvent.click(compare[compare.length - 1]);
    expect(screen.getByRole('dialog', { name: /All plans & live pricing/i })).toBeInTheDocument();
  });

  it('uses formal German on /de for the new sections', () => {
    renderHome('/de');
    expect(screen.getByRole('heading', { name: 'Ihr Server ist bereit. Sie auch?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Gameserver hosten' })).toHaveAttribute('href', '/de/infrastructure/game-servers/');
    expect(screen.getByText('Kann ich jederzeit kündigen?')).toBeInTheDocument();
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
