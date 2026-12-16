/**
 * Single source of truth for documentation navigation.
 * Sidebar, mobile drawer, breadcrumbs, previous/next pagination, the overview
 * map and the search index all read from here so labels and order never drift.
 * Every page exists in English (`/docs/...`) and German (`/de/docs/...`).
 */

export type Bi = { en: string; de: string };

export interface DocsNavItem {
  path: string;
  label: Bi;
  /** One-line purpose shown on the overview map, section landing pages and in search. */
  summary?: Bi;
}

export interface DocsNavGroup {
  id: string;
  label: Bi;
  items: DocsNavItem[];
}

export const DOCS_NAV: DocsNavGroup[] = [
  {
    id: 'start',
    label: { en: 'Getting started', de: 'Erste Schritte' },
    items: [
      {
        path: '/docs',
        label: { en: 'Overview', de: 'Überblick' },
        summary: {
          en: 'Where everything is: common tasks, hostnames and ports, and a map of every docs section.',
          de: 'Wo alles steht: häufige Aufgaben, Hostnamen und Ports sowie eine Übersicht aller Docs-Bereiche.',
        },
      },
      {
        path: '/docs/getting-started',
        label: { en: 'Getting started', de: 'Loslegen' },
        summary: {
          en: 'The four steps from no account to a running service, and where each one is explained.',
          de: 'Die vier Schritte vom fehlenden Konto zum laufenden Dienst und wo jeder erklärt ist.',
        },
      },
      {
        path: '/docs/getting-started/account',
        label: { en: 'Create your account', de: 'Konto anlegen' },
        summary: {
          en: 'Register, verify your email, sign in, and fill in billing details.',
          de: 'Registrieren, E-Mail bestätigen, anmelden und Rechnungsdaten eintragen.',
        },
      },
      {
        path: '/docs/getting-started/security',
        label: { en: 'Secure your account', de: 'Konto absichern' },
        summary: {
          en: 'Turn on two-factor authentication, keep recovery codes, and review activity.',
          de: 'Zwei-Faktor-Authentifizierung einschalten, Wiederherstellungscodes sichern, Aktivität prüfen.',
        },
      },
      {
        path: '/docs/getting-started/choose-service',
        label: { en: 'Choose a service', de: 'Dienst wählen' },
        summary: {
          en: 'What each service is for and which ones you can order right now.',
          de: 'Wofür jeder Dienst gedacht ist und welche Sie gerade bestellen können.',
        },
      },
      {
        path: '/docs/getting-started/first-order',
        label: { en: 'Place your first order', de: 'Erste Bestellung' },
        summary: {
          en: 'Checkout, billing terms, promo codes, partner links, and order statuses.',
          de: 'Bestellvorgang, Laufzeiten, Gutscheincodes, Partner-Links und Bestellstatus.',
        },
      },
    ],
  },
  {
    id: 'ocd',
    label: { en: 'OCD apps', de: 'OCD-Apps' },
    items: [
      {
        path: '/docs/ocd',
        label: { en: 'How OCD works', de: 'So funktioniert OCD' },
        summary: {
          en: 'Containers on managed nodes or your own server, tiers, and what you can change.',
          de: 'Container auf verwalteten Nodes oder eigenem Server, Tarife und was Sie ändern können.',
        },
      },
      {
        path: '/docs/ocd/deploy',
        label: { en: 'Deploy an app', de: 'App bereitstellen' },
        summary: {
          en: 'From the catalog or your own Docker Compose file, with a check that it runs.',
          de: 'Aus dem Katalog oder mit eigener Docker-Compose-Datei, mit Prüfung, dass sie läuft.',
        },
      },
      {
        path: '/docs/ocd/manage',
        label: { en: 'Configure and run', de: 'Konfigurieren und betreiben' },
        summary: {
          en: 'Power actions, environment variables, logs, and reserved variable names.',
          de: 'Power-Aktionen, Umgebungsvariablen, Logs und reservierte Variablennamen.',
        },
      },
      {
        path: '/docs/ocd/panel',
        label: { en: 'The OCD Panel', de: 'Das OCD Panel' },
        summary: {
          en: 'Sign in with VaultScope, console, files, SFTP and schedules.',
          de: 'Anmeldung mit VaultScope, Konsole, Dateien, SFTP und Zeitpläne.',
        },
      },
      {
        path: '/docs/ocd/domains',
        label: { en: 'Domains and HTTPS', de: 'Domains und HTTPS' },
        summary: {
          en: 'Free *.vaultscope.dev subdomains, your own domains, DNS records, and the add-on.',
          de: 'Kostenlose *.vaultscope.dev-Subdomains, eigene Domains, DNS-Einträge und das Add-on.',
        },
      },
      {
        path: '/docs/ocd/databases',
        label: { en: 'Databases', de: 'Datenbanken' },
        summary: {
          en: 'Create a database for an app, connect to it, and rotate its password.',
          de: 'Datenbank für eine App anlegen, verbinden und Passwort rotieren.',
        },
      },
      {
        path: '/docs/ocd/own-server',
        label: { en: 'Groups, own servers, export', de: 'Gruppen, eigene Server, Export' },
        summary: {
          en: 'Group related apps, run OCD on your own Linux server, migrate, or export everything.',
          de: 'Zusammengehörige Apps gruppieren, OCD auf eigenem Linux-Server, migrieren oder alles exportieren.',
        },
      },
    ],
  },
  {
    id: 'games',
    label: { en: 'Game servers', de: 'Gameserver' },
    items: [
      {
        path: '/docs/game-servers',
        label: { en: 'Game servers', de: 'Gameserver' },
        summary: {
          en: 'Available games, ordering, and connecting with your server address.',
          de: 'Verfügbare Spiele, Bestellung und Verbinden mit Ihrer Serveradresse.',
        },
      },
      {
        path: '/docs/game-servers/manage',
        label: { en: 'Run and manage', de: 'Betreiben und verwalten' },
        summary: {
          en: 'Versions and settings, mods and plugins, worlds, backups, cancelling.',
          de: 'Versionen und Einstellungen, Mods und Plugins, Welten, Backups, Kündigung.',
        },
      },
    ],
  },
  {
    id: 'infra',
    label: { en: 'Servers and storage', de: 'Server und Speicher' },
    items: [
      {
        path: '/docs/storage',
        label: { en: 'SFTP storage', de: 'SFTP-Speicher' },
        summary: {
          en: 'Connect on port 2022 with sftp, rclone, SSHFS, a desktop client, or the browser.',
          de: 'Über Port 2022 mit sftp, rclone, SSHFS, Desktop-Client oder Browser verbinden.',
        },
      },
      {
        path: '/docs/storage/backups',
        label: { en: 'Automated backups', de: 'Automatische Backups' },
        summary: {
          en: 'Nightly rclone backups with systemd or cron, verification, and restores.',
          de: 'Nächtliche rclone-Backups mit systemd oder cron, Prüfung und Wiederherstellung.',
        },
      },
      {
        path: '/docs/dedicated',
        label: { en: 'Dedicated servers', de: 'Dedizierte Server' },
        summary: {
          en: 'Delivery, first login, and the IPMI/KVM console for out-of-band access.',
          de: 'Bereitstellung, erste Anmeldung und IPMI/KVM-Konsole für den Zugriff ohne Betriebssystem.',
        },
      },
      {
        path: '/docs/dedicated/maintenance',
        label: { en: 'Reinstall and diagnostics', de: 'Neuinstallation und Diagnose' },
        summary: {
          en: 'Power, reinstall, hardware diagnostics, extra IPs, and reverse DNS.',
          de: 'Power, Neuinstallation, Hardware-Diagnose, zusätzliche IPs und Reverse DNS.',
        },
      },
      {
        path: '/docs/vps',
        label: { en: 'Cloud VPS', de: 'Cloud VPS' },
        summary: {
          en: 'SSH keys, power actions, the browser console, reinstalling, and reverse DNS.',
          de: 'SSH-Schlüssel, Power-Aktionen, Browser-Konsole, Neuinstallation und Reverse DNS.',
        },
      },
    ],
  },
  {
    id: 'account',
    label: { en: 'Billing and help', de: 'Abrechnung und Hilfe' },
    items: [
      {
        path: '/docs/billing',
        label: { en: 'Billing and invoices', de: 'Abrechnung und Rechnungen' },
        summary: {
          en: 'Pay invoices, renewals and suspension, cancelling, VAT IDs, and invoice recipients.',
          de: 'Rechnungen bezahlen, Verlängerung und Sperre, Kündigung, USt-IdNr. und Rechnungsempfänger.',
        },
      },
      {
        path: '/docs/support',
        label: { en: 'Support tickets', de: 'Support-Tickets' },
        summary: {
          en: 'Write a ticket we can act on, priorities, statuses, attachments, and outages.',
          de: 'Ein bearbeitbares Ticket schreiben, Prioritäten, Status, Anhänge und Störungen.',
        },
      },
      {
        path: '/docs/troubleshooting',
        label: { en: 'Troubleshooting', de: 'Fehlerbehebung' },
        summary: {
          en: 'Fixes for sign-in, OCD apps and domains, SFTP, server access, and API keys.',
          de: 'Lösungen für Anmeldung, OCD-Apps und Domains, SFTP, Serverzugang und API-Schlüssel.',
        },
      },
    ],
  },
  {
    id: 'api',
    label: { en: 'REST API', de: 'REST-API' },
    items: [
      {
        path: '/docs/api',
        label: { en: 'API quickstart', de: 'API-Schnellstart' },
        summary: {
          en: 'Base URL, your first authenticated request, and how requests and responses look.',
          de: 'Basis-URL, erste authentifizierte Anfrage und Aufbau von Anfragen und Antworten.',
        },
      },
      {
        path: '/docs/api/keys',
        label: { en: 'API keys', de: 'API-Schlüssel' },
        summary: {
          en: 'Create, store, rotate, and revoke keys; what keys can never do.',
          de: 'Schlüssel erstellen, aufbewahren, rotieren und widerrufen; was Schlüssel nie dürfen.',
        },
      },
      {
        path: '/docs/api/permissions',
        label: { en: 'Permissions and channels', de: 'Berechtigungen und Kanäle' },
        summary: {
          en: 'The 12 permissions, presets, API-only and MCP-only keys, and legacy scopes.',
          de: 'Die 12 Berechtigungen, Vorlagen, Nur-API- und Nur-MCP-Schlüssel sowie alte Scopes.',
        },
      },
      {
        path: '/docs/api/orders',
        label: { en: 'Orders and checkout links', de: 'Bestellungen und Checkout-Links' },
        summary: {
          en: 'Order OCD apps and other products with a key; how paid orders become checkout links.',
          de: 'OCD-Apps und andere Produkte per Schlüssel bestellen; wie bezahlte Bestellungen zu Checkout-Links werden.',
        },
      },
      {
        path: '/docs/api/reference',
        label: { en: 'Endpoint reference', de: 'Endpunkt-Referenz' },
        summary: {
          en: 'Every endpoint a key can call, with the permission it needs.',
          de: 'Jeder Endpunkt, den ein Schlüssel aufrufen kann, mit der nötigen Berechtigung.',
        },
      },
      {
        path: '/docs/api/errors',
        label: { en: 'Errors and limits', de: 'Fehler und Limits' },
        summary: {
          en: 'Status codes, error bodies, retries, and request limits.',
          de: 'Statuscodes, Fehlerantworten, Wiederholungen und Anfragelimits.',
        },
      },
    ],
  },
  {
    id: 'mcp',
    label: { en: 'MCP server', de: 'MCP-Server' },
    items: [
      {
        path: '/docs/mcp',
        label: { en: 'MCP overview', de: 'MCP-Überblick' },
        summary: {
          en: 'What AI assistants can do with VaultScope through MCP, with and without a key.',
          de: 'Was KI-Assistenten über MCP mit VaultScope tun können, mit und ohne Schlüssel.',
        },
      },
      {
        path: '/docs/mcp/connect',
        label: { en: 'Connect a client', de: 'Client verbinden' },
        summary: {
          en: 'Claude, Claude Code, Cursor, VS Code, and any Streamable HTTP or stdio client.',
          de: 'Claude, Claude Code, Cursor, VS Code und jeder Streamable-HTTP- oder stdio-Client.',
        },
      },
      {
        path: '/docs/mcp/tools',
        label: { en: 'Tool reference', de: 'Tool-Referenz' },
        summary: {
          en: 'All 29 tools with inputs, the permission each needs, and confirmation rules.',
          de: 'Alle 29 Tools mit Eingaben, nötiger Berechtigung und Bestätigungsregeln.',
        },
      },
      {
        path: '/docs/mcp/resources-prompts',
        label: { en: 'Resources and prompts', de: 'Ressourcen und Prompts' },
        summary: {
          en: 'Read-only resources and the guided prompts for deploying, troubleshooting, and cost reviews.',
          de: 'Schreibgeschützte Ressourcen und geführte Prompts für Bereitstellung, Fehlersuche und Kostenprüfung.',
        },
      },
      {
        path: '/docs/mcp/security',
        label: { en: 'Security and permissions', de: 'Sicherheit und Berechtigungen' },
        summary: {
          en: 'Choosing a key for an assistant, MCP-only keys, confirmations, and what is never exposed.',
          de: 'Schlüssel für einen Assistenten wählen, Nur-MCP-Schlüssel, Bestätigungen und was nie preisgegeben wird.',
        },
      },
      {
        path: '/docs/mcp/examples',
        label: { en: 'Example workflows', de: 'Beispiel-Abläufe' },
        summary: {
          en: 'Deploy an app, fix a broken service, add a domain, and review costs with an assistant.',
          de: 'App bereitstellen, defekten Dienst reparieren, Domain hinzufügen und Kosten prüfen mit einem Assistenten.',
        },
      },
    ],
  },
];

/**
 * Old documentation URLs mapped to their new home. Paths are matched without the
 * `/de` prefix; the locale and any `#hash` are carried over by the redirect.
 * Hashes listed per entry map an old anchor to a new page when a page was split.
 */
export const LEGACY_REDIRECTS: Record<string, { to: string; hashes?: Record<string, string> }> = {
  '/docs/customer': { to: '/docs/getting-started' },
  '/docs/customer/getting-started': {
    to: '/docs/getting-started',
    hashes: {
      'choose-service': '/docs/getting-started/choose-service',
      'create-account': '/docs/getting-started/account#create-account',
      'verify-email': '/docs/getting-started/account#verify-email',
      'sign-in': '/docs/getting-started/account#sign-in',
      'two-factor-auth': '/docs/getting-started/security#two-factor-auth',
      'account-settings': '/docs/getting-started/account#account-settings',
    },
  },
  '/docs/customer/ordering': { to: '/docs/getting-started/first-order' },
  '/docs/customer/ocd': {
    to: '/docs/ocd',
    hashes: {
      'apps-compose-partners': '/docs/ocd/deploy',
      'instance-management': '/docs/ocd/manage',
      'domains-addon': '/docs/ocd/domains#domains-addon',
      'dns-and-security-guardrails': '/docs/ocd/domains#dns-records',
      'groups-nodes-migration': '/docs/ocd/own-server',
    },
  },
  '/docs/customer/sftp': { to: '/docs/storage' },
  '/docs/customer/dedicated': {
    to: '/docs/dedicated',
    hashes: {
      'power-reinstall': '/docs/dedicated/maintenance#power-reinstall',
      'hardware-diagnostics': '/docs/dedicated/maintenance#hardware-diagnostics',
      'network-uplinks': '/docs/dedicated/maintenance#network-uplinks',
    },
  },
  '/docs/customer/vps': { to: '/docs/vps' },
  '/docs/customer/billing': { to: '/docs/billing' },
  '/docs/customer/support': { to: '/docs/support' },
  '/docs/customer/troubleshooting': { to: '/docs/troubleshooting' },
  '/docs/customer/mcp': {
    to: '/docs/mcp',
    hashes: {
      endpoints: '/docs/mcp/connect',
      'client-setup': '/docs/mcp/connect',
      'available-tools': '/docs/mcp/tools',
    },
  },
  // Former internal systems documentation (removed).
  '/docs/architecture': { to: '/docs' },
  '/docs/authentik': { to: '/docs/api/keys' },
  '/docs/runbooks': { to: '/docs' },
  '/docs/systems': { to: '/docs' },
  '/docs/systems/mcp': { to: '/docs/mcp' },
  '/docs/projects': { to: '/docs' },
  '/docs/storefront': { to: '/docs' },
  '/docs/vamos': { to: '/docs/api' },
  '/docs/camos': { to: '/docs' },
};

/** Prefixes of removed sections whose every sub-page redirects to `to`. */
export const LEGACY_PREFIX_REDIRECTS: Array<{ prefix: string; to: string }> = [
  { prefix: '/docs/systems/vamos', to: '/docs/api' },
  { prefix: '/docs/projects/vamos', to: '/docs/api' },
  { prefix: '/docs/systems/', to: '/docs' },
  { prefix: '/docs/projects/', to: '/docs' },
];

/** Normalizes `/de` prefixes and trailing slashes. */
export function normalizeDocsPath(pathname: string): string {
  const isGerman = pathname === '/de' || pathname.startsWith('/de/');
  const raw = isGerman ? pathname.slice(3) || '/' : pathname;
  return raw.endsWith('/') && raw.length > 1 ? raw.slice(0, -1) : raw;
}

export const ALL_NAV_ITEMS: DocsNavItem[] = DOCS_NAV.flatMap((g) => g.items);

export function findNavItem(normalized: string): DocsNavItem | undefined {
  return ALL_NAV_ITEMS.find((i) => i.path === normalized);
}

export function findNavGroup(normalized: string): DocsNavGroup | undefined {
  return DOCS_NAV.find((g) => g.items.some((i) => i.path === normalized));
}

/** Previous and next pages across the whole documentation (no wrap-around). */
export function neighbours(normalized: string): { prev?: DocsNavItem; next?: DocsNavItem } {
  const idx = ALL_NAV_ITEMS.findIndex((i) => i.path === normalized);
  if (idx === -1) return {};
  return { prev: ALL_NAV_ITEMS[idx - 1], next: ALL_NAV_ITEMS[idx + 1] };
}
