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
  await waitFor(() => expect(screen.queryAllByText(/^(Loading plans|Tarife werden geladen)/)).toHaveLength(0));
}
const chosen = () => screen.getAllByRole('article').filter((article) => article.hasAttribute('data-on')).map((article) => article.id);

describe('Landing page: structure and interaction', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset().mockImplementation(serve() as typeof api.get);
    vi.stubGlobal('scrollTo', vi.fn());
  });

  it('says what it is about and leads to the prices or to a conversation', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Run it yourself. Or let us run it.');
    expect(screen.getByText(/^Hosting for homelabs, developers and companies\./)).toBeInTheDocument();
    const contact = screen.getAllByRole('link', { name: 'Talk to us' });
    expect(contact.map((link) => link.getAttribute('href'))).toEqual(['/company/contact/', '/company/contact/']);

    await userEvent.click(screen.getByRole('link', { name: 'See plans and prices' }));
    expect(screen.getByRole('region', { name: 'Products and prices' })).toHaveFocus();
  });

  it('names every part by what is in it', async () => {
    await open();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Products and prices',
      'For homelabs and developers',
      'For companies',
      'Before you order',
      'Newsletter',
      'Partners',
    ]);
    expect(screen.getAllByRole('article').map((article) => within(article).getByRole('heading', { level: 3 }).textContent)).toEqual([
      'Dedicated servers',
      'Cloud VPS',
      'Apps',
      'Game servers',
      'SFTP storage',
      'Managed infrastructure',
    ]);
  });

  it('opens one product at a time and marks it in the overview', async () => {
    await open();
    expect(chosen()).toEqual(['apps']);

    const storage = within(screen.getByRole('group', { name: 'Storage' })).getByRole('button');
    await userEvent.click(storage);
    expect(chosen()).toEqual(['storage']);
    expect(storage).toHaveAttribute('aria-pressed', 'true');
    expect(storage).toHaveFocus();
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
  });

  it('says for every product what the customer controls and what VaultScope does', async () => {
    await open();
    for (const article of screen.getAllByRole('article')) {
      const [yours, ours] = [...article.querySelectorAll('.lp-share dd')].map((dd) => dd.textContent);
      expect(yours).toBeTruthy();
      expect(ours).toBeTruthy();
    }
    expect(within(screen.getByRole('article', { name: 'Dedicated servers' })).getByText('BIOS, operating system, software, data')).toBeInTheDocument();
  });

  it('opens the product that a link points to', async () => {
    await open('/#games');
    expect(chosen()).toEqual(['games']);
    await waitFor(() => expect(screen.getByRole('article', { name: 'Game servers' })).toHaveFocus());
  });

  it('collects addresses for the VPS launch instead of offering an order', async () => {
    await open();
    const vps = within(screen.getByRole('article', { name: 'Cloud VPS' }));
    expect(vps.getByText('We announce the start in our newsletter.')).toBeInTheDocument();
    expect(vps.getByRole('button', { name: 'Subscribe' })).toBeInTheDocument();
    expect(vps.getAllByRole('link').map((link) => link.getAttribute('href'))).not.toContainEqual(expect.stringContaining('/dashboard/new'));
  });

  it('shows the ways to manage services as tabs, each with its own link', async () => {
    await open();
    const user = userEvent.setup();
    const section = within(screen.getByRole('region', { name: 'For homelabs and developers' }));
    const link = () => section.getByRole('link');
    expect(section.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Dashboard', 'API', 'AI assistants']);
    expect(section.getByRole('tabpanel')).toHaveAccessibleName('Dashboard');
    expect(link()).toHaveAttribute('href', '/apps/');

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

  it('answers companies by department', async () => {
    await open();
    const section = screen.getByRole('region', { name: 'For companies' });
    expect([...section.querySelectorAll('dt')].map((dt) => dt.textContent)).toEqual(['Legal', 'Finance', 'IT']);
    expect(within(section).getByRole('link', { name: 'Read the DPA' })).toHaveAttribute('href', '/legal/dpa');
  });

  it('sorts the questions by topic and keeps the answers closed', async () => {
    await open();
    const section = screen.getByRole('region', { name: 'Before you order' });
    expect(within(section).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Ordering', 'Payment', 'Your data']);
    const questions = [...section.querySelectorAll('details')];
    expect(questions).toHaveLength(6);
    expect(questions.every((question) => !question.open)).toBe(true);
    // One shared name: opening an answer closes the one before.
    expect(new Set(questions.map((question) => question.getAttribute('name'))).size).toBe(1);
  });

  it('ends with the newsletter and the partners', async () => {
    await open();
    expect(within(screen.getByRole('region', { name: 'Newsletter' })).getByRole('button', { name: 'Subscribe' })).toBeInTheDocument();
    expect(screen.getByAltText('FTHR Clips')).toHaveAttribute('src', '/assets/partners/fthrclips-logo.png');
    expect(screen.getByAltText('Nodvard')).toHaveAttribute('src', '/assets/partners/nodvard.png');
  });

  it('speaks formal German on /de and keeps visitors there', async () => {
    await open('/de/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Selbst betreiben. Oder betreiben lassen.');
    expect(screen.getByRole('group', { name: 'Apps und Spiele' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vor der Bestellung' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'AVV lesen' })).toHaveAttribute('href', '/de/legal/dpa');
    expect(within(screen.getByRole('article', { name: 'Gameserver' })).getByRole('link', { name: /^Alle Details/ })).toHaveAttribute('href', '/de/infrastructure/gameservers/');
    expect(document.body).not.toHaveTextContent(/\b(du|dein\w*|dir|dich)\b/i);
  });
});

describe('Navbar mega menu', () => {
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
