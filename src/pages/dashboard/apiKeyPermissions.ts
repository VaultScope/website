/**
 * Customer API key permissions (RBAC). Mirrors VaultScope-API
 * `crates/api/src/auth/permissions.rs`; keep both in sync.
 */

export type ApiKeyChannel = 'api' | 'mcp';

export interface PermissionDef {
  id: string;
  label: string;
  detail: string;
}

export interface PermissionGroup {
  id: string;
  label: string;
  permissions: PermissionDef[];
}

export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: 'services',
    label: 'Services',
    permissions: [
      { id: 'services:read', label: 'View services', detail: 'List services and read their status, plan and network details. OCD variable values stay hidden without Manage OCD.' },
      { id: 'services:power', label: 'Power actions', detail: 'Start, stop, restart and force-kill services.' },
      { id: 'services:manage', label: 'Manage lifecycle', detail: 'Reinstall, cancel, resume and delete services.' },
    ],
  },
  {
    id: 'ocd',
    label: 'OCD apps',
    permissions: [
      { id: 'ocd:read', label: 'View OCD', detail: 'Logs, groups, own nodes, the database list and domains.' },
      { id: 'ocd:manage', label: 'Manage OCD', detail: 'Environment variables, domains, groups, nodes, migrations and export.' },
    ],
  },
  {
    id: 'orders',
    label: 'Orders',
    permissions: [
      { id: 'orders:ocd', label: 'Order OCD apps', detail: 'Order OCD container apps only. Paid orders return a checkout link.' },
      { id: 'orders:create', label: 'Order any product', detail: 'Order every product, including dedicated servers and storage.' },
    ],
  },
  {
    id: 'billing',
    label: 'Billing',
    permissions: [
      { id: 'billing:read', label: 'View billing', detail: 'Invoices, invoice PDFs and the billing overview.' },
      { id: 'billing:pay', label: 'Pay and buy add-ons', detail: 'Start invoice payments and submit payments already confirmed in Stripe. Keys never charge a card.' },
    ],
  },
  {
    id: 'support',
    label: 'Support',
    permissions: [
      { id: 'tickets:read', label: 'Read tickets', detail: 'List tickets and read their messages.' },
      { id: 'tickets:write', label: 'Write tickets', detail: 'Open tickets, reply and upload attachments.' },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    permissions: [
      { id: 'account:read', label: 'View account', detail: 'Profile, activity log and the list of API keys (read only).' },
    ],
  },
];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.id));

/** Legacy bundle scopes that existing keys may still carry. */
export const LEGACY_SCOPE_EXPANSION: Record<string, string[]> = {
  full: ALL_PERMISSIONS,
  read: ['account:read', 'services:read', 'ocd:read', 'billing:read', 'tickets:read'],
  services: [
    'account:read',
    'services:read',
    'services:power',
    'services:manage',
    'ocd:read',
    'ocd:manage',
    'billing:read',
    'tickets:read',
  ],
  support: ['tickets:read', 'tickets:write', 'services:read'],
};

export function expandScopes(scopes: string[]): Set<string> {
  const out = new Set<string>();
  for (const s of scopes) {
    if (LEGACY_SCOPE_EXPANSION[s]) LEGACY_SCOPE_EXPANSION[s].forEach((p) => out.add(p));
    else out.add(s);
  }
  return out;
}

export interface ApiKeyPreset {
  id: string;
  label: string;
  detail: string;
  scopes: string[];
  channels: ApiKeyChannel[];
}

export const API_KEY_PRESETS: ApiKeyPreset[] = [
  {
    id: 'read-only',
    label: 'Read only',
    detail: 'See services, OCD apps, invoices and tickets. Cannot change anything.',
    scopes: ['account:read', 'billing:read', 'ocd:read', 'services:read', 'tickets:read'],
    channels: ['api', 'mcp'],
  },
  {
    id: 'order-ocd',
    label: 'Order OCD apps',
    detail: 'Browse the catalog and order OCD apps; sees its services. Paid orders return a checkout link.',
    scopes: ['ocd:read', 'orders:ocd', 'services:read'],
    channels: ['api', 'mcp'],
  },
  {
    id: 'operate',
    label: 'Operate services',
    detail: 'Power actions, OCD logs, environment and domains. No ordering or billing.',
    scopes: ['ocd:manage', 'ocd:read', 'services:power', 'services:read'],
    channels: ['api', 'mcp'],
  },
  {
    id: 'support',
    label: 'Support only',
    detail: 'Read and write support tickets; sees services to reference them.',
    scopes: ['services:read', 'tickets:read', 'tickets:write'],
    channels: ['api', 'mcp'],
  },
  {
    id: 'mcp-only',
    label: 'MCP only (full)',
    detail: 'Everything a key can do, but only through the hosted VaultScope MCP server.',
    scopes: ['full'],
    channels: ['mcp'],
  },
  {
    id: 'api-only',
    label: 'API only (full)',
    detail: 'Everything a key can do, but only for direct REST calls. Rejected by the MCP server.',
    scopes: ['full'],
    channels: ['api'],
  },
  {
    id: 'full',
    label: 'Full access',
    detail: 'Every permission on both the REST API and MCP.',
    scopes: ['full'],
    channels: ['api', 'mcp'],
  },
];

/** Normalizes a selection: all permissions selected collapses to `full`. */
export function toScopes(selected: Set<string>): string[] {
  if (ALL_PERMISSIONS.every((p) => selected.has(p))) return ['full'];
  return ALL_PERMISSIONS.filter((p) => selected.has(p));
}

export function describeScopes(scopes: string[]): string[] {
  if (scopes.includes('full')) return ['Full access'];
  const labels = new Map(PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => [p.id, p.label] as const)));
  return scopes.map((s) => labels.get(s) ?? s);
}
