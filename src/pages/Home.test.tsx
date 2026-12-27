import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n';
import { api } from '../lib/api';
import { fetchStorefrontTaxConfig, SAFE_DEFAULT_TAX_CONFIG } from '../lib/catalog';
import { apps, catalog, games, serve } from '../test/landingCatalog';
import { Home } from './Home';

vi.mock('../lib/api', () => ({ api: { get: vi.fn() } }));
vi.mock('../lib/catalog', async (original) => ({ ...(await original<typeof import('../lib/catalog')>()), fetchStorefrontTaxConfig: vi.fn() }));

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
const part = (name: string) => within(screen.getByRole('region', { name }));
const row = (id: string) => catalog.find((p) => p.id === id)!;
/** The dedicated servers on offer, each as the text of its row. */
const servers = (name = 'Dedicated servers') => part(name).getAllByRole('heading', { level: 3 }).map((h) => h.parentElement!.textContent!.replaceAll('\u00a0', ' '));

describe('Landing page: live catalogue', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset().mockImplementation(serve() as typeof api.get);
    vi.mocked(fetchStorefrontTaxConfig).mockResolvedValue(SAFE_DEFAULT_TAX_CONFIG);
  });

  it('shows the lowest price that can be ordered for every product, or why there is none', async () => {
    await open();
    // Neither the GPU server (sold out) nor the domain add-on, and the same price as in the list below.
    expect(screen.getByRole('link', { name: 'One-Click Deploy from €2.49' })).toHaveAttribute('href', '#ocd');
    expect(screen.getByRole('link', { name: 'Dedicated servers from €321.28' })).toHaveAttribute('href', '#dedicated');
    const more = part('More from VaultScope').getAllByRole('link');
    expect(more.map((link) => [link.getAttribute('href'), link.querySelector('.s-price')!.textContent])).toEqual([
      ['/infrastructure/storage/', 'from €8.40'],
      ['/infrastructure/cloud/', 'in preparation'],
      ['/infrastructure/managed/', 'on request'],
    ]);
  });

  it('offers each server build once and leaves out what is sold out', async () => {
    await open();
    // The EPYC is listed as ready stock and as a pre-order; the one that ships first is shown.
    const rows = servers().filter((text) => text.includes('€'));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatch(/^AMD EPYC 4545PAmsterdam, NL.*128 GB DDR5.*2 TB NVMe.*€321\.28/);
    expect(rows[1]).toMatch(/^AMD Ryzen 9950XAmsterdam, NL.*256 GB DDR5.*2 × 4 TB NVMe.*€643\.64/);
    expect(part('Dedicated servers').getAllByRole('link', { name: 'Configure' }).map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard/new?product=epyc',
      '/dashboard/new?product=ryzen-preorder',
    ]);
  });

  it('prices an app by the smallest plan it runs on', async () => {
    const heavy = { ...apps.find((a) => a.slug === 'nodejs')!, compose_template: { tier_verification: { verified_min_tier: 'standard' } } };
    vi.mocked(api.get).mockImplementation(serve({ catalog, apps: [heavy, apps[0]], games }) as typeof api.get);
    await open();
    const stage = part('One-Click Deploy');
    expect(stage.getByRole('heading', { name: 'Your own code, from €5.99 a month' })).toBeInTheDocument();
    expect(stage.getByText(/2.vCPU, 4.GB.RAM and 40.GB.storage/)).toBeInTheDocument();
    expect(stage.getByRole('link', { name: 'Deploy this app' })).toHaveAttribute('href', '/dashboard/new?category=odp&product=standard&app=nodejs');

    await userEvent.click(stage.getByRole('button', { name: /^Forgejo/ }));
    expect(stage.getByRole('heading', { name: 'Forgejo, from €2.49 a month' })).toBeInTheDocument();
    expect(stage.getByRole('link', { name: 'Deploy this app' })).toHaveAttribute('href', '/dashboard/new?category=odp&product=starter&app=forgejo');
  });

  it('offers only apps that can be deployed', async () => {
    vi.mocked(api.get).mockImplementation(serve({ catalog, apps: apps.map((a) => (a.slug === 'forgejo' ? { ...a, deployable: false } : a)), games }) as typeof api.get);
    await open();
    const stage = part('One-Click Deploy');
    expect(stage.getByRole('button', { name: /^Your own code/ })).toBeInTheDocument();
    expect(stage.queryByRole('button', { name: /^(Forgejo|Uptime Kuma)/ })).not.toBeInTheDocument();
  });

  it('prices a game by its lightest server type', async () => {
    await open();
    const stage = part('One-Click Deploy');
    await userEvent.click(stage.getByRole('button', { name: 'Game servers' }));
    expect(stage.getByRole('heading', { name: 'Minecraft, from €3.00 a month' })).toBeInTheDocument();
    expect(stage.getByRole('link', { name: 'Order this server' })).toHaveAttribute('href', '/dashboard/new?category=gameserver&product=g2&game=game-minecraft-paper');

    await userEvent.click(stage.getByRole('button', { name: /^Rust/ }));
    expect(stage.getByRole('heading', { name: 'Rust, from €18.00 a month' })).toBeInTheDocument();
    expect(stage.getByRole('link', { name: 'Order this server' })).toHaveAttribute('href', '/dashboard/new?category=gameserver&product=g12&game=game-rust-vanilla');
  });

  it.each([undefined, '', '-', 'N/A'])('invents no location when the catalogue says %j', async (location) => {
    const epyc = row('epyc');
    vi.mocked(api.get).mockImplementation(serve({ catalog: [{ ...epyc, specs: { ...epyc.specs, location } }], apps, games }) as typeof api.get);
    await open();
    const [text] = servers().filter((t) => t.includes('€'));
    expect(text).toMatch(/^AMD EPYC 4545Pup to 7 business days/);
    expect(document.body).not.toHaveTextContent('Germany (EU-Central)');
  });

  it('includes VAT in every price once it applies', async () => {
    vi.mocked(fetchStorefrontTaxConfig).mockResolvedValue({ taxMode: 'exclusive', taxRatePercent: 19, smallBusinessExempt: false, taxNotice: null });
    await open();
    expect(part('Dedicated servers').getByText('€382.32')).toBeInTheDocument();
    expect(screen.getAllByText('Includes 19% VAT. Cancel any month.')).toHaveLength(2);
    expect(document.body).not.toHaveTextContent('§ 19 UStG');
  });

  it('writes German prices the German way', async () => {
    await open('/de/');
    expect(part('Dedizierte Server').getByText(/^321,28\s€/)).toBeInTheDocument();
    expect(screen.getAllByText('Keine Umsatzsteuer (§ 19 UStG). Monatlich kündbar.')).toHaveLength(2);
  });

  it.each([
    ['/', 'Nothing is listed here right now.'],
    ['/de/', 'Hier ist gerade nichts gelistet.'],
  ])('says so on %s when nothing is published', async (path, text) => {
    vi.mocked(api.get).mockImplementation(serve({ catalog: [], apps: [], games: [] }) as typeof api.get);
    await open(path);
    expect(screen.getAllByText(text)).toHaveLength(2);
    expect(document.body).not.toHaveTextContent(/€\s?\d|\d\s€/);
  });

  it('shows no prices or locations when nothing can be loaded, and loads everything again on request', async () => {
    vi.mocked(api.get).mockImplementation(serve({}) as typeof api.get);
    await open();
    expect(screen.getAllByText('The current prices couldn’t be loaded.')).toHaveLength(2);
    expect(document.body).not.toHaveTextContent(/€\s?\d|Amsterdam|Falkenstein/);

    vi.mocked(api.get).mockImplementation(serve() as typeof api.get);
    await userEvent.click(part('Dedicated servers').getByRole('button', { name: 'Try again' }));
    expect(await part('Dedicated servers').findByText('€321.28')).toBeInTheDocument();
    expect(part('One-Click Deploy').getByRole('heading', { name: 'Your own code, from €2.49 a month' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('keeps the other products when only the apps cannot be loaded', async () => {
    vi.mocked(api.get).mockImplementation(serve({ catalog, games }) as typeof api.get);
    await open();
    expect(screen.getAllByText('The current prices couldn’t be loaded.')).toHaveLength(1);
    expect(part('One-Click Deploy').getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(part('Dedicated servers').getByText('€321.28')).toBeInTheDocument();
  });
});
