import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const calls = vi.hoisted(() => ({ list: [] as unknown[][] }));
vi.mock('../lib/api', () => ({
  api: {
    post: (...args: unknown[]) => {
      calls.list.push(['post', ...args]);
      return Promise.resolve({ domain: 'play.vaultscope.dev', verified: true });
    },
    delete: (...args: unknown[]) => {
      calls.list.push(['delete', ...args]);
      return Promise.resolve({ ok: true });
    },
  },
}));
vi.mock('./Toast', () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock('./DomainAddonCheckoutModal', () => ({ DomainAddonCheckoutModal: () => null }));

import { DomainManager, type OcdDomainRow } from './DomainManager';

const base: Omit<OcdDomainRow, 'id' | 'domain'> = {
  domain_type: 'vaultscope_subdomain',
  target_port: 25570,
  routing_target: '203.0.113.5:25570',
  routing_mode: 'game',
  srv_service: '_minecraft._tcp',
  dns_verified: true,
  tls_status: 'active',
  verification_record_name: '',
  verification_record_value: '',
};

const quota = { subdomain_base: 'vaultscope.dev', free_subdomains_included: 2, total_subdomain_limit: 2, used_subdomains: 2, remaining_subdomains: 0 };

describe('DomainManager', () => {
  beforeEach(() => {
    calls.list = [];
  });

  it('shows a Minecraft name without port, the account allowance and the main address', () => {
    render(
      <DomainManager
        serviceId="svc"
        hostname="survival.vaultscope.dev"
        isGame
        srvService="_minecraft._tcp"
        domains={[
          { ...base, id: 'a', domain: 'survival.vaultscope.dev' },
          { ...base, id: 'b', domain: 'play.vaultscope.dev' },
        ]}
        quota={quota}
        addon={{ active: false }}
        onChanged={() => {}}
      />,
    );
    expect(screen.getByText('2 of 2 subdomains used')).toBeDefined();
    expect(screen.getByText(/2 included \(one per app or game server\)/)).toBeDefined();
    const rows = screen.getAllByRole('listitem');
    // The main address comes first and says so; the port is found through SRV.
    expect(within(rows[0]).getByText('survival.vaultscope.dev')).toBeDefined();
    expect(within(rows[0]).getByText('Main')).toBeDefined();
    expect(within(rows[1]).getByRole('button', { name: /Make main/ })).toBeDefined();
    // No slot left and no add-on: adding is blocked with the reason.
    expect(screen.getByText(/The Domain Add-On adds 5 more for the whole account/)).toBeDefined();
    expect((screen.getByRole('button', { name: 'Add' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('makes an address the main one and removes one after confirming', async () => {
    const onChanged = vi.fn();
    render(
      <DomainManager
        serviceId="svc"
        hostname="survival.vaultscope.dev"
        isGame={false}
        domains={[{ ...base, routing_mode: 'https', srv_service: null, id: 'b', domain: 'play.vaultscope.dev', target_port: 3000 }]}
        quota={{ ...quota, total_subdomain_limit: 7, remaining_subdomains: 5 }}
        addon={{ active: true, subscription: { cancel_at_period_end: false } }}
        onChanged={onChanged}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Make main/ }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(calls.list[0]).toEqual(['post', '/storefront/ocd/domains/b/primary', {}]);

    fireEvent.click(screen.getByRole('button', { name: 'Remove play.vaultscope.dev' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove play.vaultscope.dev' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(2));
    expect(calls.list[1]).toEqual(['delete', '/storefront/ocd/domains/b']);
  });

  it('lists the A and SRV records a game needs on an own domain', () => {
    render(
      <DomainManager
        serviceId="svc"
        hostname="203.0.113.5:25570"
        isGame
        gameIp="203.0.113.5"
        srvService="_minecraft._tcp"
        domains={[
          {
            ...base,
            id: 'c',
            domain: 'mc.example.org',
            domain_type: 'custom_domain',
            dns_verified: false,
            verification_record_name: '_vaultscope-challenge.mc.example.org',
            verification_record_value: 'vs-verify=abc',
          },
        ]}
        quota={quota}
        addon={{ active: true }}
        onChanged={() => {}}
      />,
    );
    expect(screen.getByText('Waiting for your DNS records')).toBeDefined();
    expect(screen.getByText('_minecraft._tcp.mc.example.org')).toBeDefined();
    expect(screen.getByText('0 5 25570 mc.example.org')).toBeDefined();
    expect(screen.getByText('203.0.113.5')).toBeDefined();
  });
});
