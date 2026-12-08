import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n';
import { api } from '../lib/api';

vi.mock('../lib/api', () => ({
  api: {
    get: vi.fn(),
  },
}));

function mockHomeApi(catalogRows: any[] | Error, ocdApps: any[] = []) {
  vi.mocked(api.get).mockImplementation(async (endpoint: string) => {
    if (endpoint === '/storefront/catalog') {
      if (catalogRows instanceof Error) throw catalogRows;
      return catalogRows;
    }
    if (endpoint === '/storefront/ocd/apps') {
      return ocdApps;
    }
    if (endpoint === '/storefront/config') {
      return {
        small_business_exempt: true,
        tax_rate_percent: '0',
        tax_notice: 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.',
      };
    }
    return [];
  });
}

describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing and shows empty catalog notice when API returns no plans', async () => {
    mockHomeApi([]);
    const { Home } = await import('./Home');
    render(
      <MemoryRouter initialEntries={['/#catalog']}>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/No public self-service plans currently published in live catalog/i),
      ).toBeDefined();
    });
  });

  it('formats location and bandwidth cleanly without trailing dash when bandwidth is missing', async () => {
    mockHomeApi([
      {
        id: 'vps-no-bw',
        name: 'VS-Cloud-NoBW',
        category: 'vps',
        provider: 'proxmox',
        price: '10.00',
        stock: 3,
        specs: {
          cpu: 2,
          ram: 4,
          storage: 80,
        },
      },
      {
        id: 'vps-with-bw',
        name: 'VS-Cloud-WithBW',
        category: 'vps',
        provider: 'proxmox',
        price: '20.00',
        stock: 5,
        specs: {
          cpu: 4,
          ram: 8,
          storage: 160,
          bandwidth: '20 TB',
          location: 'Falkenstein, DE',
        },
      },
    ]);

    const { Home } = await import('./Home');
    const { container } = render(
      <MemoryRouter initialEntries={['/#catalog']}>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('VS-Cloud-NoBW').length).toBeGreaterThan(0);
    });

    const text = document.body.textContent ?? '';
    expect(text).toContain('Germany (EU-Central)');
    expect(text).not.toContain('Germany (EU-Central) · —');
    expect(text).toContain('Falkenstein, DE');
    expect(text).toContain('20 TB');
  });

  it('filters out N/A and dash bandwidth placeholders and falls back location when empty', async () => {
    mockHomeApi([
      {
        id: 'vps-na-bw',
        name: 'VS-Cloud-NA',
        category: 'vps',
        provider: 'proxmox',
        price: '12.00',
        stock: 2,
        specs: {
          cpu: 2,
          ram: 4,
          storage: 60,
          bandwidth: 'N/A',
          location: '',
          description: '-',
        },
      },
      {
        id: 'vps-custom-loc',
        name: 'VS-Cloud-CustomLoc',
        category: 'vps',
        provider: 'proxmox',
        price: '15.00',
        stock: 2,
        specs: {
          cpu: 4,
          ram: 8,
          storage: 120,
          bandwidth: '-',
          location: 'Frankfurt, DE',
        },
      },
    ]);

    const { Home } = await import('./Home');
    const { container } = render(
      <MemoryRouter initialEntries={['/#catalog']}>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('VS-Cloud-NA').length).toBeGreaterThan(0);
    });

    const text = document.body.textContent ?? '';
    expect(text).toContain('Germany (EU-Central)');
    expect(text).toContain('Frankfurt, DE');
    expect(text).not.toContain('· N/A');
    expect(text).not.toContain('· -');
    expect(text).not.toContain('· —');
  });

  it('shows category empty notice when a selected filter has zero matching plans and allows resetting', async () => {
    mockHomeApi([
      {
        id: 'vps-1',
        name: 'VS-Cloud-Starter',
        category: 'vps',
        provider: 'proxmox',
        price: '10.00',
        stock: 2,
        specs: { cpu: 2, ram: 4, storage: 40 },
      },
    ]);

    const { Home } = await import('./Home');
    render(
      <MemoryRouter initialEntries={['/#catalog']}>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('VS-Cloud-Starter').length).toBeGreaterThan(0);
    });

    const user = userEvent.setup();
    const dedicatedTab = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.includes('Dedicated'));
    expect(dedicatedTab).toBeDefined();

    await user.click(dedicatedTab!);

    expect(
      screen.getByText(/No public self-service plans currently published in this category/i),
    ).toBeDefined();

    const showAllBtn = screen.getByRole('button', { name: /Show All Plans/i });
    await user.click(showAllBtn);

    expect(screen.getAllByText('VS-Cloud-Starter').length).toBeGreaterThan(0);
  });

  it('renders German (/de/) empty-state notice and category filter reset button accurately', async () => {
    mockHomeApi([]);

    const { Home } = await import('./Home');
    render(
      <MemoryRouter initialEntries={['/de/#catalog']}>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(
          /Keine öffentlichen Selbstbedienungs-Tarife im Live-Katalog freigeschaltet/i,
        ),
      ).toBeDefined();
    });

    const user = userEvent.setup();
    const storageTab = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.trim() === 'Speicher');
    expect(storageTab).toBeDefined();

    await user.click(storageTab!);

    expect(
      screen.getByText(/Keine Tarife in dieser Kategorie freigeschaltet/i),
    ).toBeDefined();

    const resetBtn = screen.getByRole('button', { name: /Alle Tarife anzeigen/i });
    await user.click(resetBtn);

    expect(
      screen.getByText(
        /Keine öffentlichen Selbstbedienungs-Tarife im Live-Katalog freigeschaltet/i,
      ),
    ).toBeDefined();
  });

  it('fetches from /storefront/catalog, shows disk & GPU, derives hero prices, and treats stock: -1 as Available', async () => {
    mockHomeApi(
      [
        {
          id: '01a13705-90f5-7a90-bde7-02686af823d1',
          name: 'SFTP - Basic',
          category: 'Storage',
          provider: 'sftpgo',
          price: '8.40',
          stock: -1,
          hidden: false,
          specs: {
            location: 'Helsinki, FI',
            protocols: 'SFTP, SCP, FTPS, WebDAV',
            storage: '150 GB SFTP Storage',
            traffic: 'Unmetered / Fair Use',
          },
        },
        {
          id: 'ds-gpu-1',
          name: 'RDS-4545P GPU (NL)',
          category: 'dedicated',
          provider: 'vaultscope_dedicated',
          price: '1057.39',
          stock: 1,
          hidden: false,
          specs: {
            cpu: 'AMD Epyc 4545P',
            ram: '128 GB DDR5 RAM',
            disk: '1TB NVMe',
            gpu: 'NVIDIA RTX PRO 4500 Blackwell GPU',
            location: 'Amsterdam, NL',
          },
        },
      ],
      [
        { slug: 'nextcloud', allow_managed_commercial: true, allow_byo_vps: true },
        { slug: 'n8n', allow_managed_commercial: false, allow_byo_vps: true },
      ],
    );

    const { Home } = await import('./Home');
    const { container } = render(
      <MemoryRouter initialEntries={['/#catalog']}>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('SFTP - Basic').length).toBeGreaterThan(0);
    });

    expect(api.get).toHaveBeenCalledWith('/storefront/catalog');
    const text = document.body.textContent ?? '';
    expect(text).toContain('Available');
    expect(text).toContain('150 GB SFTP Storage');
    expect(text).toContain('SFTP, SCP, FTPS, WebDAV');
    expect(text).toContain('Helsinki, FI');
    expect(text).toContain('1TB NVMe');
    expect(text).toContain('NVIDIA RTX PRO 4500 Blackwell GPU');
    expect(text).toMatch(/from\s+€8\.40/);
    expect(text).toMatch(/from\s+€1057\.39/);
    expect(text).toContain('2 catalog apps (1 managed hosting, all BYO VPS)');
    expect(text).not.toContain('150 GB SFTP Storage GB NVMe');
    expect(text).toContain('Dedicated Servers');
    expect(text).not.toContain('Dedicated (soon)');
    expect(text).toContain('up to 7 business days');
  });

  it('hides data-derived prices, locations, and availability when catalog request fails', async () => {
    mockHomeApi(new Error('Catalog API offline'));
    const { Home } = await import('./Home');
    const { container } = render(
      <MemoryRouter initialEntries={['/#catalog']}>
        <LanguageProvider>
          <Home />
        </LanguageProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Retry|Try again/i })).toBeDefined();
    });

    // Products are presented once, in the overview section; without catalog data it shows no prices.
    const overview = container.querySelector('#ecosystem');
    const heroText = overview?.textContent ?? '';
    expect(heroText).toContain('SFTP Storage');
    expect(heroText).toContain('Dedicated Servers');
    expect(heroText).not.toMatch(/€\d/);
    expect(heroText).not.toMatch(/Frankfurt|Helsinki|Amsterdam/);
  });
});
