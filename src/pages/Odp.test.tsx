import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from '../components/Shared';
import { LanguageProvider } from '../i18n';
import { api } from '../lib/api';
import { catalog, games, serve } from '../test/landingCatalog';
import { Odp } from './Odp';

vi.mock('../lib/api', () => ({ api: { get: vi.fn() } }));

// The store lists only what the API returns (apps that can really be deployed).
const LIVE_APPS = [
  {
    slug: 'nodvard-deck', name: 'Nodvard Deck', category: 'Developer Tools', image_repo: 'ghcr.io/x/deck', default_tag: 'latest',
    default_port: 8080, spdx_license: 'LicenseRef-VaultScope', license_tier: 'first_party', min_ram_mb: 256, min_disk_gb: 2,
    latest_version: '0.14.3', deployable: true,
  },
  {
    slug: 'postgres', name: 'PostgreSQL', category: 'Databases & Search', image_repo: 'ghcr.io/x/postgres', default_tag: '16',
    default_port: 5432, spdx_license: 'PostgreSQL', license_tier: 'osi_permissive', min_ram_mb: 2048, min_disk_gb: 20,
    latest_version: '16', deployable: true,
  },
  {
    slug: 'gitea', name: 'Gitea', category: 'Developer Tools', image_repo: 'ghcr.io/x/yolks', default_tag: 'debian',
    default_port: 3000, spdx_license: 'MIT', license_tier: 'osi_permissive', min_ram_mb: 512, min_disk_gb: 5,
    latest_version: '28.4.0', deployable: true,
  },
];

async function open(path = '/deploy') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider>
        <Navbar />
        <Routes>
          <Route path="/deploy" element={<Odp />} />
          <Route path="/de/deploy" element={<Odp />} />
        </Routes>
      </LanguageProvider>
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryAllByText(/^(Loading|Apps werden geladen|Preise werden geladen)/)).toHaveLength(0));
}
const store = () => within(document.getElementById('app-store')!);
const rowOf = (name: string) => store().getByRole('heading', { name: new RegExp(`^${name}`) }).parentElement!;

describe('Odp', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset().mockImplementation(serve({ catalog, apps: LIVE_APPS, games }) as typeof api.get);
  });

  it('lists only the plans the catalogue has, with price and order link', async () => {
    await open();
    const plans = within(document.getElementById('ocd-tiers')!);
    expect(plans.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['OCD Container Starter', 'OCD Container Standard']);
    expect(plans.getByText('€2.49')).toBeInTheDocument();
    expect(plans.getByText('€5.99')).toBeInTheDocument();
    expect(plans.getAllByRole('link', { name: 'Deploy' }).map((link) => link.getAttribute('href'))).toEqual(['/dashboard/new?product=starter', '/dashboard/new?product=standard']);
    expect(plans.getByText('No VAT (§ 19 UStG). Cancel any month.')).toBeInTheDocument();
  });

  it('lists only the live, deployable apps with version, licence and the price of the plan they need', async () => {
    await open();
    expect(rowOf('Gitea')).toHaveTextContent('Developer Tools, Version 28.4.0, MIT');
    expect(rowOf('Gitea')).toHaveTextContent('from €2.49');
    expect(rowOf('PostgreSQL')).toHaveTextContent('from €5.99');
    expect(within(rowOf('PostgreSQL')).getByRole('link', { name: 'Deploy' })).toHaveAttribute('href', '/dashboard/new?category=odp&product=standard&app=postgres');
    expect(store().getAllByRole('heading', { level: 3 })).toHaveLength(3);

    fireEvent.change(store().getByRole('searchbox', { name: 'Search apps' }), { target: { value: 'gitea' } });
    expect(store().getAllByRole('heading', { level: 3 })).toHaveLength(1);
  });

  it('filters the apps by the smallest plan they need', async () => {
    await open();
    const plan = store().getByLabelText('Smallest plan');
    const names = () => store().queryAllByRole('heading', { level: 3 }).map((h) => h.firstChild!.textContent);

    fireEvent.change(plan, { target: { value: 'standard' } });
    expect(names()).toEqual(['PostgreSQL']);
    fireEvent.change(plan, { target: { value: 'starter' } });
    expect(names()).toEqual(['Gitea', 'Nodvard Deck']);
    fireEvent.change(plan, { target: { value: 'pro' } });
    expect(store().getByText('No app matches these filters.')).toBeInTheDocument();
    fireEvent.click(store().getByRole('button', { name: 'Reset filters' }));
    expect(names()).toHaveLength(3);
  });

  it('says so when the apps cannot be loaded instead of showing a stale list', async () => {
    vi.mocked(api.get).mockImplementation(serve({ catalog, games }) as typeof api.get);
    await open();
    expect(store().getByText('The app list couldn’t be loaded.')).toBeInTheDocument();
    vi.mocked(api.get).mockImplementation(serve({ catalog, apps: LIVE_APPS, games }) as typeof api.get);
    fireEvent.click(store().getByRole('button', { name: 'Try again' }));
    expect(await store().findByRole('heading', { name: /^Gitea/ })).toBeInTheDocument();
  });

  it('switches to German with the language menu', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('One-Click Deploy');
    // The real transparent logo.
    expect(screen.getAllByAltText('VaultScope')[0].getAttribute('src')).toMatch(/^\/logos\/vaultscope-lockup-(dark|light)\.png$/);

    fireEvent.click(screen.getByRole('button', { name: /Select language/i }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Deutsch/i }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Tarife' })).toBeInTheDocument();
    expect(await within(document.getElementById('ocd-tiers')!).findByText(/^2,49\s€/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Hosting/i }));
    expect(screen.getByRole('menuitem', { name: /Übersicht/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ressourcen/i }));
    expect(screen.getByRole('menuitem', { name: /Blog/i })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Technische Guides|Technical Guides/i })).not.toBeInTheDocument();
  });

  it('describes product, offers, questions and breadcrumb to search engines', async () => {
    await open();
    const graph = () => JSON.parse(document.head.querySelector('script[data-vs-seo-jsonld="true"]')!.textContent || '[]') as Record<string, any>[];
    const node = (type: string) => graph().find((n) => n['@type'] === type)!;
    expect(document.title).toContain('Docker & App Hosting in Germany');
    expect(node('SoftwareApplication').url).toBe('https://vaultscope.de/deploy');
    expect(node('SoftwareApplication').offers).toMatchObject({ '@type': 'AggregateOffer', lowPrice: '2.49', highPrice: '5.99', offerCount: 2 });
    expect(node('BreadcrumbList').itemListElement[1].item).toBe('https://vaultscope.de/deploy');
    expect(node('FAQPage').mainEntity).toHaveLength(5);
  });
});
