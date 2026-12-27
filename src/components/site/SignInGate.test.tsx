import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider, useLanguage } from '../../i18n';
import { api } from '../../lib/api';
import { fetchStorefrontTaxConfig, SAFE_DEFAULT_TAX_CONFIG } from '../../lib/catalog';
import { serve } from '../../test/landingCatalog';
import { SignInGate } from './SignInGate';

vi.mock('../../lib/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('../../lib/catalog', async (original) => ({ ...(await original<typeof import('../../lib/catalog')>()), fetchStorefrontTaxConfig: vi.fn() }));

/** Like the cookie banner: next to the page, not in it. */
const Around = () => <output>{useLanguage().locale}</output>;
const open = (address: string, error?: string) =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <LanguageProvider>
        <Routes>
          <Route path="/de/*" element={<Link to="/dashboard/new?product=starter">Bestellen</Link>} />
          <Route path="*" element={<SignInGate error={error} />} />
        </Routes>
        <Around />
      </LanguageProvider>
    </MemoryRouter>,
  );
const selection = async () => {
  const region = await screen.findByRole('region', { name: 'Your selection' });
  await waitFor(() => expect(region).not.toHaveAttribute('aria-busy'));
  return region.textContent!.replaceAll('\u00a0', ' ');
};
const link = (name: string) => within(document.querySelector<HTMLElement>('.s-login-panel')!).getByRole('link', { name });

/** Every way to sign in or up on the page, also those in the navigation. */
const waysIn = () => [...new Set(screen.getAllByRole('link').map((a) => a.getAttribute('href')!).filter((href) => /^(\/de)?\/(login|register)/.test(href)))].sort();

describe('SignInGate', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset().mockImplementation(serve() as typeof api.get);
    vi.mocked(fetchStorefrontTaxConfig).mockResolvedValue(SAFE_DEFAULT_TAX_CONFIG);
  });

  it('shows what is about to be ordered and comes back to it after signing in', async () => {
    const address = '/dashboard/new?category=odp&product=starter&app=forgejo';
    open(address);
    expect(screen.getByRole('heading', { name: 'Sign in to order' })).toBeInTheDocument();
    expect(await selection()).toMatch(/^Forgejo GitOCD Container Starter€2\.49 a month/);
    expect(link('Sign in')).toHaveAttribute('href', `/login?redirect=${encodeURIComponent(address)}`);
    expect(link('Create an account')).toHaveAttribute('href', `/register?redirect=${encodeURIComponent(address)}`);
    expect(waysIn()).toEqual([`/login?redirect=${encodeURIComponent(address)}`, `/register?redirect=${encodeURIComponent(address)}`]);
    expect(screen.getByText('en', { selector: 'output' })).toBeInTheDocument();
  });

  it('names a server by its hardware', async () => {
    open('/dashboard/new?product=epyc');
    expect(await selection()).toMatch(/^AMD EPYC 4545P128 GB DDR5 RAM, 2 TB NVMe€321\.28 a month/);
  });

  it('never shows a name from the address', async () => {
    open('/dashboard/new?product=You+won&app=free-server');
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Your selection' })).not.toBeInTheDocument());
    expect(document.body).not.toHaveTextContent(/You won|free-server/);
    expect(link('Sign in')).toBeInTheDocument();
  });

  it('says what the page is for elsewhere, without asking for the catalogue', () => {
    open('/dashboard/support/12', 'This sign-in link has expired.');
    expect(screen.getByRole('heading', { name: 'Sign in to continue' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('This sign-in link has expired.');
    expect(link('Sign in')).toHaveAttribute('href', `/login?redirect=${encodeURIComponent('/dashboard/support/12')}`);
    expect(api.get).not.toHaveBeenCalled();
  });

  it('stays German when coming from a German page', async () => {
    open('/de/infrastructure/dedicated');
    await userEvent.click(screen.getByRole('link', { name: 'Bestellen' }));
    expect(screen.getByRole('heading', { name: 'Zum Bestellen anmelden' })).toBeInTheDocument();
    expect(link('Anmelden')).toHaveAttribute('href', `/de/login?redirect=${encodeURIComponent('/dashboard/new?product=starter')}`);
    expect(waysIn().every((href) => href.startsWith('/de/'))).toBe(true);
    expect(screen.getByText('de', { selector: 'output' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('de');
  });
});
