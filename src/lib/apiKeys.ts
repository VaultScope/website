import { language, t } from '../i18n/pair';

/** API keys and connected apps, and what they may do. Mirrors `auth/permissions.rs` and `apps.rs` of the API. */

export const KEYS = '/storefront/api-keys';
/** Where an app that asks for access is answered. */
export const REQUEST = `${KEYS}/request`;
export const MCP_URL = 'https://mcp.vaultscope.dev/mcp';
export const MOST_KEYS = 25;

/**
 * In the order of the API: the place is the permission's bit in the number of a link such as
 * `/dashboard/api?action=new_key&permissions=262`. So only ever add at the end.
 */
export const PERMISSIONS = [
  'account:read', 'services:read', 'services:power', 'services:manage', 'ocd:read', 'ocd:manage',
  'orders:ocd', 'orders:create', 'billing:read', 'billing:pay', 'tickets:read', 'tickets:write',
] as const;
export type Permission = (typeof PERMISSIONS)[number];
export type Channel = 'api' | 'mcp';

export interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  channels?: Channel[];
  last_used_at: string | null;
  expires_at: string | null;
  created_at: string;
  /** An app that was let in: Vi (`bot`) or an MCP client. Without it, the key was made by hand. */
  app?: { kind: 'bot' | 'mcp'; user_name: string | null; device: string | null; described_by: string | null } | null;
  /** Programs that came with the key through the MCP server, the last one first. */
  clients?: { name: string; version: string | null; last_seen_at: string }[];
  /** The only services and groups it counts for. */
  /** What has consequences waits for a yes in the dashboard. */
  ask_first?: boolean;
  only?: { id: string; kind: 'service' | 'group'; name: string }[] | null;
}

/** What an app asks for. */
export interface Question {
  kind: 'bot' | 'mcp';
  name: string;
  /** The site that vouches for the name. Without it, the name is only what the app calls itself. */
  described_by: string | null;
  user_name: string | null;
  /** The customer's own Discord account, if another one asks. */
  linked_user_name: string | null;
  on_this_computer: boolean;
  host: string | null;
  permissions: string[];
  ends_at: string | null;
}

/** What a key for single services can be allowed to do. The rest is about the whole account. */
const FITTING: readonly Permission[] = ['services:read', 'services:power', 'services:manage', 'ocd:read', 'ocd:manage'];
export const fitting = (may: readonly Permission[]) => may.filter((p) => FITTING.includes(p));

/** Has something that a key can be told to ask about first. */
export const canAsk = (may: readonly Permission[]) => may.some((p) => p === 'ocd:manage' || p === 'orders:ocd' || isRisky([p]));

/** Can delete something, or cost money. The API asks for a code or the password before an app gets one of these. */
const RISKY: readonly string[] = ['services:manage', 'orders:create', 'billing:pay'];
export const isRisky = (may: readonly string[]) => may.some((p) => RISKY.includes(p));

interface Area {
  name: string;
  permissions: { id: Permission; name: string; text: string }[];
}

/** What a key can be allowed to do. */
export const areas = (part = false): Area[] => every().filter((a) => !part || a.permissions.some((p) => FITTING.includes(p.id)));
const every = (): Area[] => [
  {
    name: t('Services', 'Dienste'),
    permissions: [
      { id: 'services:read', name: t('View services', 'Dienste ansehen'), text: t('Their status, plan and addresses', 'Status, Tarif und Adressen') },
      { id: 'services:power', name: t('Start and stop', 'Starten und stoppen'), text: t('Restart them, too', 'Auch neu starten') },
      { id: 'services:manage', name: t('Reinstall and cancel', 'Neu installieren und kündigen'), text: t('Also rename them, and change reverse DNS, ISO images and snapshots', 'Auch umbenennen und Reverse-DNS, ISO-Images und Snapshots ändern') },
    ],
  },
  {
    name: t('Apps and game servers', 'Apps und Gameserver'),
    permissions: [
      { id: 'ocd:read', name: t('View logs and usage', 'Logs und Auslastung ansehen'), text: t('Also domains, backups, groups and the list of databases', 'Auch Domains, Backups, Gruppen und die Liste der Datenbanken') },
      { id: 'ocd:manage', name: t('Change settings', 'Einstellungen ändern'), text: t('Includes stored passwords, plus domains, backups, databases, groups and updates', 'Auch gespeicherte Passwörter sowie Domains, Backups, Datenbanken, Gruppen und Updates') },
    ],
  },
  {
    name: t('Orders', 'Bestellungen'),
    permissions: [
      { id: 'orders:ocd', name: t('Order apps and game servers', 'Apps und Gameserver bestellen'), text: t('You pay via a link', 'Sie bezahlen über einen Link') },
      { id: 'orders:create', name: t('Order everything', 'Alles bestellen'), text: t('Also servers and storage. You pay via a link.', 'Auch Server und Speicher. Sie bezahlen über einen Link.') },
    ],
  },
  {
    name: t('Billing', 'Abrechnung'),
    permissions: [
      { id: 'billing:read', name: t('View invoices', 'Rechnungen ansehen'), text: t('As PDFs, too', 'Auch als PDF') },
      { id: 'billing:pay', name: t('Prepare payments', 'Zahlungen vorbereiten'), text: t('Nothing is charged without your approval', 'Ohne Ihre Zustimmung wird nichts abgebucht') },
    ],
  },
  {
    name: 'Support',
    permissions: [
      { id: 'tickets:read', name: t('Read tickets', 'Tickets lesen'), text: t('With all messages', 'Mit allen Nachrichten') },
      { id: 'tickets:write', name: t('Write tickets', 'Tickets schreiben'), text: t('Opens and replies to them on your behalf', 'Eröffnet und beantwortet sie in Ihrem Namen') },
    ],
  },
  {
    name: t('Account', 'Konto'),
    permissions: [
      { id: 'account:read', name: t('View account data', 'Kontodaten ansehen'), text: t('Name, address, activity and the list of keys', 'Name, Anschrift, Aktivitäten und die Liste der Schlüssel') },
    ],
  },
];

interface Preset {
  id: string;
  name: string;
  text: string;
  may: readonly Permission[];
}

const LOOK: Permission[] = ['account:read', 'services:read', 'ocd:read', 'billing:read', 'tickets:read'];

/** The usual choices, so that nobody has to go through every permission. */
export const presets = (): Preset[] => [
  { id: 'look', name: t('Read only', 'Nur lesen'), text: t('Services, logs, invoices and tickets', 'Dienste, Logs, Rechnungen und Tickets'), may: LOOK },
  { id: 'run', name: t('Control services', 'Dienste steuern'), text: t('Start, stop, change settings and domains. Can view passwords in settings', 'Starten, stoppen, Einstellungen und Domains ändern. Kann Passwörter in den Einstellungen einsehen'), may: ['services:read', 'services:power', 'ocd:read', 'ocd:manage'] },
  { id: 'order', name: t('Order apps', 'Apps bestellen'), text: t('And game servers. Can also view your services and their logs', 'Und Gameserver. Kann auch Ihre Dienste und deren Logs ansehen'), may: ['services:read', 'ocd:read', 'orders:ocd'] },
  { id: 'tickets', name: t('Manage tickets', 'Tickets bearbeiten'), text: t('And view the services they relate to', 'Und die Dienste ansehen, um die es geht'), may: ['services:read', 'tickets:read', 'tickets:write'] },
  { id: 'all', name: t('Everything', 'Alles'), text: t('Except passwords for your account, servers and storage', 'Aber nicht die Passwörter von Konto, Servern und Speicher'), may: PERMISSIONS },
];

/** The ones for single services. */
export const partPresets = (): Preset[] => {
  const [look, run] = presets();
  return [
    { ...look, text: t('Status, addresses, logs and usage', 'Status, Adressen, Logs und Auslastung'), may: fitting(look.may) },
    run,
    { id: 'all', name: t('Everything', 'Alles'), text: t('Also reinstall and cancel them', 'Auch neu installieren und kündigen'), may: FITTING },
  ];
};

/** Names for several permissions at once, which older keys still have. */
const BUNDLES: Record<string, readonly Permission[]> = {
  full: PERMISSIONS,
  read: LOOK,
  services: [...LOOK, 'services:power', 'services:manage', 'ocd:manage'],
  support: ['tickets:read', 'tickets:write', 'services:read'],
};

/** The single permissions, in the order of the API. */
export function permissionsOf(scopes: readonly string[]): Permission[] {
  const all = new Set<string>(scopes.flatMap((s) => BUNDLES[s] ?? [s]));
  return PERMISSIONS.filter((p) => all.has(p));
}

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((p) => b.includes(p));

export const presetOf = (may: readonly string[]) => presets().find((p) => same(p.may, may));

/** "Read only", or the names of the permissions. All that only read are one of them. */
export function namesOf(scopes: readonly string[]): string[] {
  const may = permissionsOf(scopes);
  const preset = presetOf(may);
  if (preset) return [preset.name];
  const looks = LOOK.every((p) => may.includes(p));
  const single = areas().flatMap((a) => a.permissions).filter((p) => may.includes(p.id) && !(looks && LOOK.includes(p.id)));
  return [...(looks ? [t('View everything', 'Alles ansehen')] : []), ...single.map((p) => p.name)].map((name, i) => (i ? inside(name) : name));
}
export const inWords = (scopes: readonly string[]) => namesOf(scopes).join(', ');

/** A name as it is written after a comma. German nouns keep their capital letter. */
const inside = (name: string) => (language() === 'de' && !/^(Starten|Neu|Alles) /.test(name) ? name : name[0].toLowerCase() + name.slice(1));

/** The permissions behind the number in a link. Bits that mean nothing here are left out. */
export function fromNumber(raw: string | null): Permission[] {
  const bits = /^\d{1,9}$/.test(raw ?? '') ? Number(raw) : 0;
  return PERMISSIONS.filter((_, bit) => bits & (1 << bit));
}
export const toNumber = (may: readonly Permission[]) => may.reduce((sum, p) => sum | (1 << PERMISSIONS.indexOf(p)), 0);

/** `full` also covers what is added later. That is only right for someone who wants everything. */
export const toScopes = (may: readonly Permission[]): string[] => (may.length === PERMISSIONS.length ? ['full'] : PERMISSIONS.filter((p) => may.includes(p)));

export const channelsOf = (key: Pick<ApiKey, 'channels'>): Channel[] => (key.channels?.length ? key.channels : ['api', 'mcp']);

/** What MCP clients call themselves, and what people call them. */
const CLIENTS: Record<string, string> = {
  'claude-code': 'Claude Code',
  'claude-ai': 'Claude',
  'codex-mcp-client': 'Codex',
  'cursor-vscode': 'Cursor',
  'visual studio code': 'VS Code',
};
export const clientName = (raw: string) => CLIENTS[raw.toLowerCase()] ?? raw;

/** Which logo of `assets/clients.svg` goes with a program. It names itself, so the logo is no proof of who it is. */
const MARKS: [RegExp, string][] = [
  [/claude/i, 'claude'],
  [/codex|chatgpt|openai/i, 'codex'],
  [/cursor/i, 'cursor'],
  [/copilot/i, 'copilot'],
  [/visual studio code|vs ?code/i, 'vscode'],
  [/gemini/i, 'gemini'],
  [/windsurf/i, 'windsurf'],
  [/^zed\b/i, 'zed'],
  [/jetbrains|intellij|webstorm|pycharm/i, 'jetbrains'],
];
export const clientMark = (name: string) => MARKS.find(([words]) => words.test(name))?.[1];

/** Until when a key or an access counts. */
export const PERIODS = [30, 90, 365, 0] as const;
