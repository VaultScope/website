/** The customer documentation lives on its own site. Old /docs addresses forward to it. */
export const DOCS_URL = 'https://docs.vaultscope.de';
export const STATUS_PAGE = 'https://status.vaultscope.de/status/vs';
export const KB_URL = 'https://kb.vaultscope.de';

// Old page below /docs -> page on the docs site. The Caddyfile mirrors this table.
export const DOCS_MOVED: Record<string, string> = {
  'getting-started': 'getting-started/quickstart',
  'getting-started/account': 'account/account-and-security',
  'getting-started/security': 'account/account-and-security',
  'getting-started/choose-service': 'getting-started/quickstart',
  'getting-started/first-order': 'getting-started/ordering',
  ocd: 'ocd/overview',
  'ocd/deploy': 'ocd/overview',
  'ocd/manage': 'ocd/overview',
  'ocd/panel': 'ocd/panel',
  'ocd/domains': 'ocd/domains',
  'ocd/databases': 'ocd/databases',
  'ocd/own-server': 'ocd/export',
  'game-servers': 'game-servers/game-servers',
  'game-servers/manage': 'game-servers/game-servers',
  storage: 'storage/sftp-storage',
  'storage/backups': 'storage/sftp-storage',
  dedicated: 'servers/dedicated',
  'dedicated/maintenance': 'servers/dedicated',
  vps: 'servers/cloud-vps',
  billing: 'account/billing',
  support: 'help/support',
  troubleshooting: 'help/troubleshooting',
  api: 'api/quickstart',
  'api/keys': 'api/keys',
  'api/permissions': 'api/keys',
  'api/orders': 'api/orders',
  'api/reference': 'api/reference',
  'api/errors': 'api/errors',
  mcp: 'mcp/overview',
  'mcp/connect': 'mcp/setup',
  'mcp/tools': 'mcp/tools',
  'mcp/resources-prompts': 'mcp/tools',
  'mcp/security': 'mcp/overview',
  'mcp/examples': 'mcp/tutorial',
  authentik: 'api/keys',
  customer: 'getting-started/quickstart',
  'customer/getting-started': 'getting-started/quickstart',
  'customer/ordering': 'getting-started/ordering',
  'customer/ocd': 'ocd/overview',
  'customer/sftp': 'storage/sftp-storage',
  'customer/dedicated': 'servers/dedicated',
  'customer/vps': 'servers/cloud-vps',
  'customer/billing': 'account/billing',
  'customer/support': 'help/support',
  'customer/troubleshooting': 'help/troubleshooting',
  'customer/mcp': 'mcp/overview',
  'systems/mcp': 'mcp/overview',
};

/** Where an old docs path (with or without /de) lives now. Unknown pages go to the docs home page. */
export function docsTarget(pathname: string): string {
  const page = pathname.replace(/^\/de(?=\/)/, '').replace(/^\/docs\/?/, '').replace(/\/$/, '');
  return `${DOCS_URL}/${Object.hasOwn(DOCS_MOVED, page) ? DOCS_MOVED[page] : ''}`;
}
