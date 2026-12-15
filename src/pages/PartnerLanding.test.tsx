import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n';

describe('PartnerLanding', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders loading state initially', async () => {
    // Hang fetch so it stays loading
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => new Promise(() => {})));

    const { PartnerLanding } = await import('./PartnerLanding');
    render(
      <MemoryRouter initialEntries={['/ps/testpartner']}>
        <LanguageProvider>
          <Routes>
            <Route path="/ps/:partner" element={<PartnerLanding />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Loading partner offer/)).toBeDefined();
  });

  it('renders partner details and product trial on success', async () => {
    const mockPayload = {
      partner: {
        id: 'p-1',
        slug: 'techcorp',
        name: 'TechCorp',
        headline: 'Exclusive Free Cloud Trial',
        description: 'Special trial offer for TechCorp members.',
        badge_text: 'Community Special',
        trial_days: 30,
      },
      product: {
        id: 'prod-1',
        name: 'CX22 Cloud Server',
        slug: 'cx22',
        category: 'vps',
        provider: 'hetzner',
        target: 'cx22',
        specs: { cpu: '2 vCPU', ram: '4 GB RAM' },
        price: '4.50',
        billing_cycle: 'monthly',
        trial_days: 14,
      },
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockPayload,
      })
    );

    const { PartnerLanding } = await import('./PartnerLanding');
    render(
      <MemoryRouter initialEntries={['/ps/techcorp']}>
        <LanguageProvider>
          <Routes>
            <Route path="/ps/:partner" element={<PartnerLanding />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    const partnerElements = await screen.findAllByText(/TechCorp/);
    expect(partnerElements.length).toBeGreaterThan(0);
    expect(await screen.findByText('CX22 Cloud Server')).toBeDefined();
    expect(await screen.findByText(/30-Day Free Trial/)).toBeDefined();
    expect(screen.getAllByText(/After trial: €4\.50 \/ mo/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Regular price after 30-day trial/i)).toBeDefined();

    const ctaPricingSummary = screen.getByTestId('partner-cta-pricing-summary');
    expect(ctaPricingSummary).toHaveTextContent(/Due today:/i);
    expect(ctaPricingSummary).toHaveTextContent('€0.00');
    expect(ctaPricingSummary).toHaveTextContent(/After 30-day trial:/i);
    expect(ctaPricingSummary).toHaveTextContent('€4.50 / mo');
  });

  it('filters out raw HTML detail strings and machine keys on OCD partner pages', async () => {
    const ocdPayload = {
      partner: {
        id: 'p-ocd',
        slug: 'nodvard-launch',
        name: 'Nodvard',
        badge_text: 'Partner Offer',
        trial_days: 31,
        ocd_template_slug: 'nodvard-deck',
      },
      product: {
        id: 'prod-ocd',
        name: 'OCD Container Standard',
        slug: 'ocd-standard',
        category: 'odp',
        provider: 'ocd_engine',
        target: 'ocd-standard',
        specs: {
          backups: 'Automated Persistent Volume Snapshots',
          cpu: '2 vCPU (Shared)',
          cpu_cores: 2,
          detail: '2 vCPU (Shared)<br />4 GB RAM (Shared)<br />40 GB Enterprise HDD Persistent Volume',
          disk: '40 GB Enterprise HDD Persistent Volume',
          disk_gb: 40,
          location: 'Falkenstein, DE (DE-FSN1)',
          ram: '4 GB RAM (Shared)',
          ram_mb: 4096,
          runtime: 'Pelican Panel (ocd.vaultscope.de)',
          subdomains: '1 *.vaultscope.dev Slot Included',
          tier_key: 'standard',
          traffic: 'Unmetered / Fair Use',
          uplink: '1 Gbps Shared',
        },
        price: '5.99',
        billing_cycle: 'monthly',
        trial_days: 31,
      },
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ocdPayload,
      }),
    );

    const { PartnerLanding } = await import('./PartnerLanding');
    render(
      <MemoryRouter initialEntries={['/ps/nodvard-launch']}>
        <LanguageProvider>
          <Routes>
            <Route path="/ps/:partner" element={<PartnerLanding />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('OCD Container Standard')).toBeDefined();
    expect(document.body.textContent).not.toContain('<br />');
    expect(screen.queryByText(/cpu cores/i)).toBeNull();
    expect(screen.queryByText(/ram mb/i)).toBeNull();
    expect(screen.queryByText(/disk gb/i)).toBeNull();
    expect(screen.queryByText(/tier key/i)).toBeNull();
    expect(screen.getByText('Pre-configured App')).toBeDefined();
    expect(screen.getByText('nodvard-deck')).toBeDefined();
    expect(screen.getByText('Compute')).toBeDefined();
    expect(screen.getByText('Memory')).toBeDefined();
    expect(screen.getByText('Storage')).toBeDefined();
    expect(screen.getAllByText('€5.99 / mo').length).toBeGreaterThanOrEqual(2);
  });

  it('shows the full price including a bundled Domain Add-On', async () => {
    const payload = {
      partner: {
        id: 'p-n',
        slug: 'nodvard-deck',
        name: 'Nodvard',
        trial_days: 31,
        ocd_template_slug: 'nodvard-deck',
        addon_grant_type: 'ocd_domain',
        addon_grant_months: 1,
      },
      product: {
        id: 'prod-n',
        name: 'OCD Container Starter',
        slug: 'ocd-starter',
        category: 'ocd',
        provider: 'ocd_engine',
        target: 'starter',
        specs: {},
        price: '2.49',
        billing_cycle: 'monthly',
      },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => payload }));

    const { PartnerLanding } = await import('./PartnerLanding');
    render(
      <MemoryRouter initialEntries={['/ps/nodvard-deck']}>
        <LanguageProvider>
          <Routes>
            <Route path="/ps/:partner" element={<PartnerLanding />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    const full = await screen.findByTestId('partner-full-price');
    expect(full.textContent).toContain('€2.49 / mo');
    expect(full.textContent).toContain('Domain Add-On (free for 1 month)');
    expect(full.textContent).toContain('€1.99 / mo');
    expect(full.textContent).toContain('Full price€4.48 / mo');
    expect(full.textContent).toContain('never charged automatically');
    const cta = screen.getByTestId('partner-cta-pricing-summary');
    expect(cta.textContent).toContain('€0.00 for 1 month');
    expect(cta.textContent).toContain('€4.48 / mo');
  });

  it('shows no add-on price when the partner bundles none', async () => {
    const payload = {
      partner: { id: 'p-f', slug: 'fthr', name: 'FTHR', trial_days: 31 },
      product: {
        id: 'prod-f', name: 'SFTP - Basic', slug: 'sftp', category: 'Storage', provider: 'sftpgo',
        target: 'sftp-150', specs: {}, price: '2.99', billing_cycle: 'monthly',
      },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => payload }));

    const { PartnerLanding } = await import('./PartnerLanding');
    render(
      <MemoryRouter initialEntries={['/ps/fthr']}>
        <LanguageProvider>
          <Routes>
            <Route path="/ps/:partner" element={<PartnerLanding />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('SFTP - Basic')).toBeDefined();
    expect(screen.queryByTestId('partner-full-price')).toBeNull();
    expect(screen.queryByText(/^Free$/)).toBeNull();
  });

  it('explicitly renders German after-trial renewal pricing incl. VAT on /de/ps/:partner', async () => {
    const mockPayload = {
      partner: {
        id: 'p-2',
        slug: 'fthr',
        name: 'FTHR Clips',
        badge_text: 'Community Special',
        trial_days: 60,
        trial_quota_gb: 25,
      },
      product: {
        id: 'prod-2',
        name: 'SFTP Vault 150',
        slug: 'sftp-150',
        category: 'storage',
        provider: 'sftpgo',
        target: 'sftp-150',
        specs: { storage: '150 GB ZFS' },
        price: '5.00',
        billing_cycle: 'monthly',
        trial_days: 60,
        quota_gb: 150,
      },
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (url.includes('/storefront/config')) {
          return {
            ok: true,
            json: async () => ({ tax_rate_percent: 19, small_business_exempt: false }),
          };
        }
        return {
          ok: true,
          json: async () => mockPayload,
        };
      }),
    );

    const { PartnerLanding } = await import('./PartnerLanding');
    render(
      <MemoryRouter initialEntries={['/de/ps/fthr']}>
        <LanguageProvider>
          <Routes>
            <Route path="/de/ps/:partner" element={<PartnerLanding />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('SFTP Vault 150')).toBeDefined();
    expect(screen.getByText(/Danach regulär €5\.95 \/ Monat/i)).toBeDefined();
    expect(screen.getByText(/Regulärer Preis nach 60-Tage-Test/i)).toBeDefined();

    const ctaPricingSummary = screen.getByTestId('partner-cta-pricing-summary');
    expect(ctaPricingSummary).toHaveTextContent(/Nach 60-Tage-Test:/i);
    expect(ctaPricingSummary).toHaveTextContent('€5.95 / Monat');
    expect(ctaPricingSummary).toHaveTextContent(/inkl\. 19% MwSt\./i);
  });
});
