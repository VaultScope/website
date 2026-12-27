import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forget } from '../../lib/live';
import { ToastProvider } from '../Toast';
import { Domains } from './Domains';

const { api } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));
vi.mock('../../lib/api', () => ({ api, API_BASE: '/api' }));

const base = { domain_type: 'vaultscope_subdomain', target_port: 25570, routing_target: '203.0.113.5:25570', srv_service: '_minecraft._tcp', dns_verified: true, verification_record_name: '', verification_record_value: '' };
let answer: Record<string, unknown>;
const show = () =>
  render(
    <ToastProvider>
      <MemoryRouter>
        <Domains service={{ id: 'svc', hostname: 'survival.vaultscope.dev', ip: '203.0.113.5' }} game port={25570} srv="_minecraft._tcp" />
      </MemoryRouter>
    </ToastProvider>,
  );

beforeEach(() => {
  forget();
  vi.clearAllMocks();
  answer = {
    domains: [{ ...base, id: 'b', domain: 'play.vaultscope.dev' }, { ...base, id: 'a', domain: 'survival.vaultscope.dev' }],
    quota: { subdomain_base: 'vaultscope.dev', total_subdomain_limit: 2, remaining_subdomains: 0 },
    addon: { active: false },
  };
  api.get.mockImplementation((path: string) => Promise.resolve(path.startsWith('/storefront/ocd/domains') ? answer : null));
  api.post.mockResolvedValue({});
  api.delete.mockResolvedValue({});
});

describe('Domains', () => {
  it('names a game address without its port, and blocks adding when every place is used', async () => {
    show();
    expect(await screen.findByText('survival.vaultscope.dev')).toBeInTheDocument();
    expect(screen.queryByText('survival.vaultscope.dev:25570')).toBeNull();
    expect(screen.getByText('Main address')).toBeInTheDocument();
    expect(screen.getByText(/subscribe to the Domain Add-On for 5 more/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
  });

  it('makes an address the main one, and removes one after asking', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Actions for play.vaultscope.dev' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set as main address' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/storefront/ocd/domains/b/primary', {}));
    await screen.findByText(/is now the main address/);
    fireEvent.click(screen.getByRole('button', { name: 'Actions for play.vaultscope.dev' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
    expect(api.delete).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/storefront/ocd/domains/b'));
  });

  it('does not call an address ready before its certificate is there', async () => {
    answer.domains = [{ ...base, id: 'd', domain: 'app.example.org', domain_type: 'custom_domain', tls_status: 'issuing' }];
    show();
    expect(await screen.findByText('Certificate is being issued')).toBeInTheDocument();
    expect(screen.queryByText('Works')).toBeNull();
  });

  it('lists the A and SRV records that a game needs on an own domain', async () => {
    answer.domains = [{ ...base, id: 'c', domain: 'mc.example.org', domain_type: 'custom_domain', dns_verified: false, verification_record_name: '_vaultscope-challenge.mc.example.org', verification_record_value: 'vs-verify=abc' }];
    show();
    expect(await screen.findByText('DNS records missing')).toBeInTheDocument();
    expect(screen.getByText('_minecraft._tcp.mc.example.org')).toBeInTheDocument();
    expect(screen.getByText('0 5 25570 mc.example.org')).toBeInTheDocument();
    expect(screen.getByText('203.0.113.5')).toBeInTheDocument();
  });
});
