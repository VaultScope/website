import type { ComponentType } from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { GettingStarted } from './customer/GettingStarted';
import { OcdGuide } from './customer/OcdGuide';
import { SftpGuide } from './customer/SftpGuide';
import { VpsGuide } from './customer/VpsGuide';
import { DedicatedGuide } from './customer/DedicatedGuide';
import { BillingGuide } from './customer/BillingGuide';
import { OrderingGuide } from './customer/OrderingGuide';
import { SupportGuide } from './customer/SupportGuide';
import { TroubleshootingGuide } from './customer/TroubleshootingGuide';
import { McpGuide } from './customer/McpGuide';

type Case = {
  name: string;
  Page: ComponentType;
  route: string;
  en: string;
  de: string;
  anchors: string[];
  facts: RegExp[];
};

const CASES: Case[] = [
  {
    name: 'GettingStarted',
    Page: GettingStarted,
    route: 'customer/getting-started',
    en: 'Get started',
    de: 'Loslegen',
    anchors: ['choose-service', 'create-account', 'verify-email', 'sign-in', 'two-factor-auth', 'account-settings'],
    facts: [/two-factor/i, /invoice recipients/i],
  },
  {
    name: 'OrderingGuide',
    Page: OrderingGuide,
    route: 'customer/ordering',
    en: 'Order a service',
    de: 'Dienst bestellen',
    anchors: ['deploy-flow', 'billing-cycles-promo', 'partner-campaigns', 'checkout-and-tracking'],
    facts: [/Deploy Infrastructure/, /Provisioning/],
  },
  {
    name: 'OcdGuide',
    Page: OcdGuide,
    route: 'customer/ocd',
    en: 'Deploy apps with OCD',
    de: 'Apps mit OCD bereitstellen',
    anchors: ['what-is-ocd', 'apps-compose-partners', 'instance-management', 'domains-addon', 'groups-nodes-migration', 'dns-and-security-guardrails'],
    facts: [/€1\.99/, /_vaultscope-challenge/, /docker-compose\.yml/, /176\.9\.0\.167/],
  },
  {
    name: 'SftpGuide',
    Page: SftpGuide,
    route: 'customer/sftp',
    en: 'Store backups with SFTP Storage',
    de: 'Backups mit SFTP-Speicher',
    anchors: ['connection-details', 'web-file-manager', 'fthr-integration', 'sftp-clients'],
    facts: [/2022/, /sftp\.vaultscope\.de\/web\/client/],
  },
  {
    name: 'VpsGuide',
    Page: VpsGuide,
    route: 'customer/vps',
    en: 'Cloud VPS',
    de: 'Cloud VPS',
    anchors: ['connecting-ssh', 'power-management', 'networking-rdns'],
    facts: [/ed25519/i, /dig \+short -x/],
  },
  {
    name: 'DedicatedGuide',
    Page: DedicatedGuide,
    route: 'customer/dedicated',
    en: 'Dedicated servers',
    de: 'Dedizierte Server',
    anchors: ['hardware-specs', 'ipmi-kvm', 'power-reinstall', 'hardware-diagnostics', 'network-uplinks'],
    facts: [/IPMI/, /smartctl/],
  },
  {
    name: 'BillingGuide',
    Page: BillingGuide,
    route: 'customer/billing',
    en: 'Billing & invoices',
    de: 'Abrechnung & Rechnungen',
    anchors: ['gobd-compliance', 'vat-taxation', 'pdf-and-payment', 'invoice-recipients', 'renewals-and-cancellations'],
    facts: [/14 days/, /Invoice Recipients/],
  },
  {
    name: 'SupportGuide',
    Page: SupportGuide,
    route: 'customer/support',
    en: 'Support tickets',
    de: 'Support-Tickets',
    anchors: ['submitting-tickets', 'priority-slas', 'ticket-lifecycle-attachments', 'outage-escalation'],
    facts: [/Open Ticket/, /support@vaultscope\.de/],
  },
  {
    name: 'TroubleshootingGuide',
    Page: TroubleshootingGuide,
    route: 'customer/troubleshooting',
    en: 'Troubleshooting',
    de: 'Fehlerbehebung',
    anchors: ['account-recovery', 'ocd-domain-troubleshooting', 'sftp-vps-ds-troubleshooting', 'abuse-dmca-reports'],
    facts: [/_vaultscope-challenge/, /recovery codes/i],
  },
  {
    name: 'McpGuide',
    Page: McpGuide,
    route: 'customer/mcp',
    en: 'Connect an AI assistant (MCP)',
    de: 'KI-Assistenten verbinden (MCP)',
    anchors: ['endpoints', 'client-setup', 'available-tools'],
    facts: [/mcp\.vaultscope\.dev/, /vaultscope_list_products/, /AGPL-3\.0/],
  },
];

const renderAt = (Page: ComponentType, path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Page />
    </MemoryRouter>
  );

describe('Customer guides', () => {
  it.each(CASES)('$name: English heading, key facts, and every legacy anchor', ({ Page, route, en, anchors, facts }) => {
    const { container } = renderAt(Page, `/docs/${route}`);
    expect(screen.getByRole('heading', { level: 1, name: en })).toBeDefined();
    const text = container.textContent ?? '';
    for (const fact of facts) expect(text).toMatch(fact);
    for (const id of anchors) expect(container.querySelector(`#${id}`), `#${id}`).not.toBeNull();
  });

  it.each(CASES)('$name: German heading and the same anchors under /de', ({ Page, route, de, anchors }) => {
    const { container } = renderAt(Page, `/de/docs/${route}`);
    expect(screen.getByRole('heading', { level: 1, name: de })).toBeDefined();
    for (const id of anchors) expect(container.querySelector(`#${id}`), `#${id}`).not.toBeNull();
    // Internal docs links stay in German
    const docsLinks = Array.from(container.querySelectorAll('a[href^="/docs"]'));
    expect(docsLinks.map((a) => a.getAttribute('href'))).toEqual([]);
    cleanup();
  });

  it('troubleshooting links to the report forms', () => {
    const { container } = renderAt(TroubleshootingGuide, '/docs/customer/troubleshooting');
    const hrefs = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(expect.arrayContaining(['/report/abuse', '/report/dmca', '/report/other']));
  });

  it('support guide recommends only ticket values the backend accepts', () => {
    const { container } = renderAt(SupportGuide, '/docs/customer/support');
    const text = container.textContent ?? '';
    expect(text).toContain('Technical Support');
    expect(text).not.toMatch(/Network \/ BGP/);
  });
});
