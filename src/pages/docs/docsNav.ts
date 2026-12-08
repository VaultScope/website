/**
 * Single source of truth for documentation navigation.
 * Sidebar, mobile drawer, previous/next pagination, and the overview map all read
 * from here so labels and order never drift apart.
 *
 * Customer guides are written in English and German. Systems & API pages are
 * English-only technical reference; their German labels stay English on purpose.
 */

export interface DocsNavItem {
  path: string;
  label: { en: string; de: string };
  /** One-line purpose shown on the overview map and in search. */
  summary?: { en: string; de: string };
}

export interface DocsNavGroup {
  id: string;
  label: { en: string; de: string };
  items: DocsNavItem[];
}

export const CUSTOMER_NAV: DocsNavGroup[] = [
  {
    id: 'start',
    label: { en: 'Start here', de: 'Erste Schritte' },
    items: [
      {
        path: '/docs',
        label: { en: 'Overview', de: 'Überblick' },
      },
      {
        path: '/docs/customer/getting-started',
        label: { en: 'Get started', de: 'Loslegen' },
        summary: {
          en: 'Pick a service you can order today, create your account, and secure it with 2FA.',
          de: 'Einen aktuell bestellbaren Dienst wählen, Konto anlegen und mit 2FA absichern.',
        },
      },
      {
        path: '/docs/customer/ordering',
        label: { en: 'Order a service', de: 'Dienst bestellen' },
        summary: {
          en: 'Checkout, billing terms, promo codes, partner links, and tracking an order.',
          de: 'Bestellvorgang, Laufzeiten, Gutscheincodes, Partner-Links und Bestellstatus.',
        },
      },
    ],
  },
  {
    id: 'services',
    label: { en: 'Services', de: 'Dienste' },
    items: [
      {
        path: '/docs/customer/ocd',
        label: { en: 'Deploy apps (OCD)', de: 'Apps bereitstellen (OCD)' },
        summary: {
          en: 'Run catalog apps or your own Docker Compose, add domains, and export your stack.',
          de: 'Katalog-Apps oder eigenes Docker Compose betreiben, Domains verbinden, Stack exportieren.',
        },
      },
      {
        path: '/docs/customer/sftp',
        label: { en: 'Store backups (SFTP)', de: 'Backups speichern (SFTP)' },
        summary: {
          en: 'Connect on port 2022 with sftp, rclone, SSHFS, a desktop client, or the browser.',
          de: 'Über Port 2022 mit sftp, rclone, SSHFS, Desktop-Client oder Browser verbinden.',
        },
      },
      {
        path: '/docs/customer/dedicated',
        label: { en: 'Dedicated servers', de: 'Dedizierte Server' },
        summary: {
          en: 'Track delivery, open the IPMI/KVM console, reinstall, and collect diagnostics.',
          de: 'Bereitstellung verfolgen, IPMI/KVM-Konsole öffnen, neu installieren, Diagnose sammeln.',
        },
      },
      {
        path: '/docs/customer/vps',
        label: { en: 'Cloud VPS', de: 'Cloud VPS' },
        summary: {
          en: 'SSH keys, power actions, the web console, reinstalling, and reverse DNS.',
          de: 'SSH-Schlüssel, Power-Aktionen, Web-Konsole, Neuinstallation und Reverse DNS.',
        },
      },
    ],
  },
  {
    id: 'account',
    label: { en: 'Account & help', de: 'Konto & Hilfe' },
    items: [
      {
        path: '/docs/customer/billing',
        label: { en: 'Billing & invoices', de: 'Abrechnung & Rechnungen' },
        summary: {
          en: 'Pay invoices, download PDFs, verify a VAT ID, add recipients, and cancel.',
          de: 'Rechnungen bezahlen, PDFs laden, USt-IdNr. prüfen, Empfänger hinzufügen, kündigen.',
        },
      },
      {
        path: '/docs/customer/support',
        label: { en: 'Support tickets', de: 'Support-Tickets' },
        summary: {
          en: 'Open a ticket, attach screenshots, follow replies, and check service status.',
          de: 'Ticket eröffnen, Screenshots anhängen, Antworten verfolgen, Dienststatus prüfen.',
        },
      },
      {
        path: '/docs/customer/troubleshooting',
        label: { en: 'Troubleshooting', de: 'Fehlerbehebung' },
        summary: {
          en: 'Lost 2FA device, domain verification, blocked env keys, SFTP and console recovery.',
          de: '2FA-Gerät verloren, Domain-Prüfung, gesperrte Variablen, SFTP- und Konsolen-Hilfe.',
        },
      },
    ],
  },
  {
    id: 'developers',
    label: { en: 'Developers', de: 'Entwickler' },
    items: [
      {
        path: '/docs/customer/mcp',
        label: { en: 'MCP server', de: 'MCP-Server' },
        summary: {
          en: 'Connect AI assistants to the catalog and your OCD instances.',
          de: 'KI-Assistenten mit dem Katalog und Ihren OCD-Instanzen verbinden.',
        },
      },
    ],
  },
];

const en = (label: string) => ({ en: label, de: label });

export const SYSTEMS_NAV: DocsNavGroup[] = [
  {
    id: 'platform',
    label: { en: 'Platform', de: 'Plattform' },
    items: [
      { path: '/docs/systems', label: en('Systems overview') },
      { path: '/docs/architecture', label: en('Architecture') },
      { path: '/docs/api', label: en('REST API reference') },
      { path: '/docs/authentik', label: en('Authentication') },
      { path: '/docs/runbooks', label: en('Operations runbooks') },
    ],
  },
  {
    id: 'storefront',
    label: en('Storefront'),
    items: [
      { path: '/docs/systems/storefront', label: en('Storefront overview') },
      { path: '/docs/systems/storefront/install', label: en('Install') },
      { path: '/docs/systems/storefront/config', label: en('Configure') },
      { path: '/docs/systems/storefront/lifecycle', label: en('Upgrade & maintain') },
    ],
  },
  {
    id: 'vamos',
    label: en('VAMOS (API)'),
    items: [
      { path: '/docs/systems/vamos', label: en('VAMOS overview') },
      { path: '/docs/systems/vamos/install', label: en('Install') },
      { path: '/docs/systems/vamos/config', label: en('Configure') },
      { path: '/docs/systems/vamos/lifecycle', label: en('Upgrade & maintain') },
    ],
  },
  {
    id: 'camos',
    label: en('CAMOS (admin)'),
    items: [
      { path: '/docs/systems/camos', label: en('CAMOS overview') },
      { path: '/docs/systems/camos/install', label: en('Install') },
      { path: '/docs/systems/camos/config', label: en('Configure') },
      { path: '/docs/systems/camos/lifecycle', label: en('Upgrade & maintain') },
    ],
  },
  {
    id: 'mcp',
    label: en('MCP server'),
    items: [{ path: '/docs/systems/mcp', label: en('MCP architecture') }],
  },
];

/** Normalizes `/de` prefixes, trailing slashes, and `/docs/projects` aliases. */
export function normalizeDocsPath(pathname: string): string {
  const isGerman = pathname === '/de' || pathname.startsWith('/de/');
  const raw = isGerman ? pathname.slice(3) || '/' : pathname;
  const trimmed = raw.endsWith('/') && raw.length > 1 ? raw.slice(0, -1) : raw;
  return trimmed.replace(/^\/docs\/projects(?=\/|$)/, '/docs/systems');
}

export function isSystemsPath(normalized: string): boolean {
  return (
    normalized.startsWith('/docs/systems') ||
    normalized.startsWith('/docs/architecture') ||
    normalized.startsWith('/docs/authentik') ||
    normalized.startsWith('/docs/api') ||
    normalized.startsWith('/docs/runbooks')
  );
}

export function navFor(normalized: string): DocsNavGroup[] {
  return isSystemsPath(normalized) ? SYSTEMS_NAV : CUSTOMER_NAV;
}

export function findNavItem(normalized: string): DocsNavItem | undefined {
  for (const group of [...CUSTOMER_NAV, ...SYSTEMS_NAV]) {
    const hit = group.items.find((i) => i.path === normalized);
    if (hit) return hit;
  }
  return undefined;
}

/** Previous and next pages within the same documentation section (no wrap-around). */
export function neighbours(normalized: string): { prev?: DocsNavItem; next?: DocsNavItem } {
  const flat = navFor(normalized).flatMap((g) => g.items);
  const idx = flat.findIndex((i) => i.path === normalized);
  if (idx === -1) return {};
  return { prev: flat[idx - 1], next: flat[idx + 1] };
}
