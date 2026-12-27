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
  await waitFor(() => expect(screen.queryAllByText(/^(Loading plans|Tarife werden geladen)/)).toHaveLength(0));
}
const product = (name: string) => within(screen.getByRole('article', { name }));
const row = (id: string) => catalog.find((p) => p.id === id)!;

describe('Landing page: live catalogue', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset().mockImplementation(serve() as typeof api.get);
    vi.mocked(fetchStorefrontTaxConfig).mockResolvedValue(SAFE_DEFAULT_TAX_CONFIG);
  });

  it('sorts all six products into categories, each with its lowest price or why there is none', async () => {
    await open();
    const category = (name: string) =>
      within(screen.getByRole('group', { name }))
        .getAllByRole('button')
        .map((button) => button.querySelector('.lp-stairs-name')!.textContent);

    // The cheapest plan that can be ordered: neither the GPU server (sold out) nor the domain add-on.
    expect(category('Servers')).toEqual(['Dedicated servers from €299.00 a month', 'Cloud VPS in preparation']);
    expect(category('Apps and games')).toEqual(['Apps from €2.49 a month', 'Game servers from €3.00 a month']);
    expect(category('Storage')).toEqual(['SFTP storage from €8.40 a month']);
    expect(category('Managed')).toEqual(['Infrastructure on request']);
  });

  it('offers each server build once and leaves out what is sold out', async () => {
    await open();
    const dedicated = product('Dedicated servers');
    const servers = dedicated.getAllByRole('radio').map((radio) => radio.closest('label')!.textContent);

    // The EPYC is listed as ready stock and as a pre-order; the one that ships first is shown.
    expect(servers).toEqual(['AMD EPYC 4545P128 GB DDR52 TB NVMe€321.28', 'AMD Ryzen 9950X256 GB DDR52 × 4 TB NVMe€643.64']);
    expect(dedicated.getByText('Amsterdam, NL, ready in up to 7 business days')).toBeInTheDocument();
    expect(dedicated.getByRole('link', { name: 'Configure this server' })).toHaveAttribute('href', '/dashboard/new?product=epyc');

    await userEvent.click(dedicated.getAllByRole('radio')[1]);
    expect(dedicated.getByText('Amsterdam, NL, pre-order, ready in up to 2 weeks')).toBeInTheDocument();
    expect(dedicated.getByRole('link', { name: 'Configure this server' })).toHaveAttribute('href', '/dashboard/new?product=ryzen-preorder');
  });

  it('prices an app by the smallest plan it runs on', async () => {
    await open();
    const panel = product('Apps');
    expect(within(panel.getByRole('group', { name: 'Databases' })).getByRole('radio', { name: 'PostgreSQL' })).not.toBeChecked();
    expect(panel.getByRole('radio', { name: 'Forgejo' })).toBeChecked();
    expect(panel.getByText('€2.49')).toBeInTheDocument();
    expect(panel.getByText('Smallest size: 1 vCPU, 1 GB RAM, 15 GB disk')).toBeInTheDocument();

    await userEvent.click(panel.getByRole('radio', { name: 'PostgreSQL' }));
    expect(panel.getByText('€5.99')).toBeInTheDocument();
    expect(panel.getByText('Smallest size: 2 vCPU, 4 GB RAM, 40 GB disk')).toBeInTheDocument();
    expect(panel.getByRole('link', { name: 'Deploy PostgreSQL' })).toHaveAttribute('href', '/dashboard/new?category=odp&product=standard&app=postgres');
  });

  it('shows only apps that can be deployed, and only categories that have one', async () => {
    await open();
    const panel = product('Apps');
    expect(panel.getAllByRole('radio').map((radio) => (radio as HTMLInputElement).value)).toEqual(['forgejo', 'postgres', 'nodejs']);
    expect(panel.queryByRole('group', { name: 'Monitoring and web' })).not.toBeInTheDocument();
    expect(panel.getByRole('link', { name: /^All 4 apps/ })).toHaveAttribute('href', '/deploy/');
  });

  it('prices a game by its lightest server type', async () => {
    await open();
    const panel = product('Game servers');
    expect(panel.getByText('€3.00')).toBeInTheDocument();
    expect(panel.getByRole('link', { name: 'Order a Minecraft server' })).toHaveAttribute('href', '/dashboard/new?category=gameserver&product=g2&game=game-minecraft-paper');

    await userEvent.click(panel.getByRole('radio', { name: 'Rust' }));
    expect(panel.getByText('€18.00')).toBeInTheDocument();
    expect(panel.getByRole('link', { name: 'Order a Rust server' })).toHaveAttribute('href', '/dashboard/new?category=gameserver&product=g12&game=game-rust-vanilla');
  });

  it('compares storage sizes by their price per 100 GB', async () => {
    await open();
    const panel = product('SFTP storage');
    expect(panel.getByText('Falkenstein, DE, €2.40 per 100 GB')).toBeInTheDocument();
    await userEvent.click(panel.getByRole('radio', { name: /^150 GB/ }));
    expect(panel.getByText('Falkenstein, DE, €5.60 per 100 GB')).toBeInTheDocument();
    expect(panel.getByRole('link', { name: 'Order 150 GB' })).toHaveAttribute('href', '/dashboard/new?product=sftp-150');
  });

  it.each([undefined, '', '-', 'N/A'])('invents no location when the catalogue says %j', async (location) => {
    const epyc = row('epyc');
    vi.mocked(api.get).mockImplementation(serve({ catalog: [{ ...epyc, specs: { ...epyc.specs, location } }], apps, games }) as typeof api.get);
    await open();
    expect(product('Dedicated servers').getByText('ready in up to 7 business days')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('Germany (EU-Central)');
  });

  it('includes VAT in every price once it applies', async () => {
    vi.mocked(fetchStorefrontTaxConfig).mockResolvedValue({ taxMode: 'exclusive', taxRatePercent: 19, smallBusinessExempt: false, taxNotice: null });
    await open();
    const panel = product('SFTP storage');
    expect(panel.getByText('€14.27', { selector: '.lp-price .sr-only' })).toBeInTheDocument();
    expect(panel.getByText('Includes 19% VAT. Cancel any month.')).toBeInTheDocument();
  });

  it('writes German prices the German way', async () => {
    await open('/de/');
    const panel = product('Dedizierte Server');
    expect(panel.getByText('321,28 €', { selector: '.lp-price .sr-only' })).toBeInTheDocument();
    expect(panel.getByText('Keine Umsatzsteuer (§ 19 UStG). Monatlich kündbar.')).toBeInTheDocument();
  });

  it.each([
    ['/', 'Nothing is listed here right now.'],
    ['/de/', 'Hier ist gerade nichts gelistet.'],
  ])('says so on %s when nothing is published', async (path, text) => {
    vi.mocked(api.get).mockImplementation(serve({ catalog: [], apps: [], games: [] }) as typeof api.get);
    await open(path);
    expect(screen.getAllByText(text)).toHaveLength(4);
    expect(document.body).not.toHaveTextContent(/€\s?\d|\d\s€/);
  });

  it('shows no prices or locations when nothing can be loaded, and loads everything again on request', async () => {
    vi.mocked(api.get).mockImplementation(serve({}) as typeof api.get);
    await open();
    expect(screen.getAllByText('The current plans couldn’t be loaded.')).toHaveLength(4);
    expect(product('Dedicated servers').getByRole('link', { name: /^All details/ })).toHaveAttribute('href', '/infrastructure/dedicated/');
    expect(document.body).not.toHaveTextContent(/€\s?\d|Amsterdam|Falkenstein/);

    vi.mocked(api.get).mockImplementation(serve() as typeof api.get);
    await userEvent.click(product('Apps').getByRole('button', { name: 'Try again' }));
    expect(await product('Apps').findByText('€2.49')).toBeInTheDocument();
    expect(product('Game servers').getByRole('radio', { name: 'Minecraft' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('keeps the other products when only the apps cannot be loaded', async () => {
    vi.mocked(api.get).mockImplementation(serve({ catalog, games }) as typeof api.get);
    await open();
    expect(screen.getAllByText('The current plans couldn’t be loaded.')).toHaveLength(1);
    expect(product('Apps').getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(product('SFTP storage').getByText('€11.99', { selector: '.lp-price .sr-only' })).toBeInTheDocument();
  });
});
