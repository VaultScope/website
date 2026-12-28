import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Navbar, isPointInSafeTriangle } from '../components/Shared';
import { LanguageProvider } from '../i18n';
import { api } from '../lib/api';
import { serve } from '../test/landingCatalog';
import { Home } from './Home';

vi.mock('../lib/api', () => ({ api: { get: vi.fn() } }));

async function open(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider>
        <Home />
      </LanguageProvider>
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryAllByText(/^(Loading prices|Preise werden geladen)/)).toHaveLength(0));
}

describe('Landing page: structure and interaction', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset().mockImplementation(serve() as typeof api.get);
    vi.stubGlobal('scrollTo', vi.fn());
  });

  it('says what it is about and names every part by what is in it', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Deploy in one click.Or rent the whole server.');
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'One-Click Deploy',
      'Domains',
      'Dedicated servers',
      'More from VaultScope',
      'Companies',
      'Manage your services',
      'Before you order',
      'Newsletter',
      'Partners',
    ]);
  });

  it.each(['/#games', '/#apps'])('opens the kind that %s points to', async (path) => {
    await open(path);
    const stage = within(screen.getByRole('region', { name: 'One-Click Deploy' }));
    expect(stage.getByRole('button', { name: path === '/#games' ? 'Game servers' : 'Apps' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows what an address looks like, included or your own', async () => {
    await open();
    const domains = within(screen.getByRole('region', { name: 'Domains' }));
    expect(domains.getAllByRole('listitem')[0]).toHaveTextContent('.vaultscope.dev');
    await userEvent.click(domains.getByRole('button', { name: 'Your own domain' }));
    expect(domains.getAllByRole('listitem')[0]).toHaveTextContent('.example.com');
    expect(domains.getByText(/€1\.99/)).toBeInTheDocument();
  });

  it('shows the ways to manage services as tabs, each with its own link', async () => {
    await open();
    const user = userEvent.setup();
    const section = within(screen.getByRole('region', { name: 'Manage your services' }));
    const link = () => section.getByRole('link');
    expect(section.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Dashboard', 'API', 'AI assistants']);
    expect(section.getByRole('tabpanel')).toHaveAccessibleName('Dashboard');
    expect(section.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/apps/', '/dashboard?demo']);

    await user.click(section.getByRole('tab', { name: 'Dashboard' }));
    await user.keyboard('{ArrowRight}');
    expect(section.getByRole('tab', { name: 'API' })).toHaveFocus();
    expect(section.getByRole('tabpanel')).toHaveAccessibleName('API');
    expect(link()).toHaveAttribute('href', 'https://docs.vaultscope.de/api/quickstart');

    await user.click(within(section.getByRole('tabpanel')).getByRole('button', { name: 'Copy' }));
    expect(await section.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toContain('curl "$API/services"');

    await user.click(section.getByRole('tab', { name: 'AI assistants' }));
    expect(section.getByRole('tabpanel')).toHaveTextContent('https://mcp.vaultscope.dev/mcp');
    expect(link()).toHaveAttribute('href', 'https://docs.vaultscope.de/mcp/setup');
  });

  it('leads companies to a conversation and the DPA', async () => {
    await open();
    expect(screen.getByRole('link', { name: 'Talk to us' })).toHaveAttribute('href', '/company/contact/');
    expect(screen.getByRole('link', { name: 'Read the DPA' })).toHaveAttribute('href', '/legal/dpa');
  });

  it('answers questions one at a time', async () => {
    await open();
    const questions = [...screen.getByRole('region', { name: 'Before you order' }).querySelectorAll('button[aria-expanded]')];
    expect(questions).toHaveLength(6);
    const openOnes = () => questions.map((question) => question.getAttribute('aria-expanded')).flatMap((value, i) => (value === 'true' ? [i] : []));
    expect(openOnes()).toEqual([0]);
    await userEvent.click(questions[2]);
    expect(openOnes()).toEqual([2]);
    await userEvent.click(questions[2]);
    expect(openOnes()).toEqual([]);
  });

  it('ends with the newsletter and the partners', async () => {
    await open();
    expect(within(screen.getByRole('region', { name: 'Newsletter' })).getByRole('button', { name: 'Subscribe' })).toBeInTheDocument();
    expect(screen.getByAltText('FTHR Clips')).toHaveAttribute('src', '/assets/partners/fthrclips-logo.png');
    expect(screen.getByAltText('Nodvard')).toHaveAttribute('src', '/assets/partners/nodvard.png');
  });

  it('speaks formal German on /de and keeps visitors there', async () => {
    await open('/de/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mit einem Klick online.Oder gleich der ganze Server.');
    expect(screen.getByRole('heading', { name: 'Vor der Bestellung' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'AVV lesen' })).toHaveAttribute('href', '/de/legal/dpa');
    expect(screen.getByRole('link', { name: 'Alle Server ansehen' })).toHaveAttribute('href', '/de/infrastructure/dedicated/');
    expect(document.body).not.toHaveTextContent(/\b(du|dein\w*|dir|dich)\b/i);
  });
});

describe('Navbar mega menu', () => {
  // What Chrome sends once the closed menu was removed from under the pointer: no "out" first, and React drops the "enter".
  it('opens for a name that only gets an "over" event, but not for touch', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <LanguageProvider>
          <Navbar />
        </LanguageProvider>
      </MemoryRouter>,
    );
    const name = screen.getByRole('button', { name: /Company/i });
    const over = (pointerType: string) => fireEvent.pointerOver(name.firstElementChild!, { pointerType, relatedTarget: name.closest('header') });
    over('touch');
    await act(() => new Promise((done) => setTimeout(done, 120)));
    expect(screen.queryByRole('menu')).toBeNull();
    over('mouse');
    expect(await screen.findByRole('menu', { name: /Company/i })).toBeInTheDocument();
  });

  it('keeps the panel open on the way to it and gives the focus back on Escape', () => {
    const origin = { x: 240, y: 32 };
    const panelLeft = { x: 80, y: 64 };
    const panelRight = { x: 920, y: 64 };
    // A point on the way to the panel lies inside the safe triangle, one far beside it doesn't.
    expect(isPointInSafeTriangle({ x: 380, y: 50 }, origin, panelLeft, panelRight)).toBe(true);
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

    const hosting = screen.getByRole('button', { name: /Hosting/i });
    act(() => {
      fireEvent.click(hosting);
    });
    expect(screen.getByRole('menu', { name: /Hosting/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /VaultScope OCD/i })).toBeInTheDocument();

    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });
    expect(screen.queryByRole('menu', { name: /Hosting/i })).toBeNull();
    expect(document.activeElement).toBe(hosting);
  });
});
