import { t } from '../i18n/pair';
import type { ProductCategoryFilter } from './catalog';
import type { ServiceKind } from './serviceKind';

/** The rules of an order, apart from the page that asks for it. */

export type OrderType = 'odp' | 'game' | 'vps' | 'ds' | 'storage';

export interface Kind {
  /** Its name in the order page's address. */
  id: OrderType;
  kind: ServiceKind;
  filter: ProductCategoryFilter;
  /** Where the customer's own ones are listed. */
  path: string;
  name: string;
  /** Where there is little room. */
  short: string;
  one: string;
  /** On the button that orders one. */
  add: string;
  /** While there is none. */
  none: string;
  text: string;
}

/** What can be run here, in the order it is always shown. */
export const KINDS: Kind[] = [
  {
    id: 'odp', kind: 'ocd', filter: 'odp', path: '/dashboard/odp',
    get name() { return t('OCD apps', 'OCD-Apps'); },
    short: 'OCD',
    get one() { return t('OCD app', 'OCD-App'); },
    get add() { return t('New OCD app', 'Neue OCD-App'); },
    get none() { return t('No OCD apps yet', 'Noch keine OCD-Apps'); },
    get text() { return t('Your code, a database or a ready-made app, online with its own address.', 'Ihr Code, eine Datenbank oder eine fertige App, mit eigener Adresse im Netz.'); },
  },
  {
    id: 'game', kind: 'game', filter: 'game', path: '/dashboard/games',
    get name() { return t('Game servers', 'Gameserver'); },
    get short() { return t('Games', 'Spiele'); },
    get one() { return t('Game server', 'Gameserver'); },
    get add() { return t('New game server', 'Neuer Gameserver'); },
    get none() { return t('No game servers yet', 'Noch keine Gameserver'); },
    get text() { return t('Minecraft, Rust, Palworld, FiveM and Satisfactory.', 'Minecraft, Rust, Palworld, FiveM und Satisfactory.'); },
  },
  {
    id: 'vps', kind: 'vps', filter: 'vps', path: '/dashboard/vps',
    name: 'Cloud VPS',
    short: 'VPS',
    one: 'Cloud VPS',
    get add() { return t('New Cloud VPS', 'Neuer Cloud VPS'); },
    get none() { return t('No Cloud VPS yet', 'Noch kein Cloud VPS'); },
    get text() { return t('A virtual server with root access.', 'Ein virtueller Server mit Root-Zugriff.'); },
  },
  {
    id: 'ds', kind: 'dedicated', filter: 'dedicated', path: '/dashboard/ds',
    get name() { return t('Dedicated servers', 'Dedizierte Server'); },
    get short() { return t('Dedicated', 'Dediziert'); },
    get one() { return t('Dedicated server', 'Dedizierter Server'); },
    get add() { return t('New dedicated server', 'Neuer dedizierter Server'); },
    get none() { return t('No dedicated servers yet', 'Noch keine dedizierten Server'); },
    get text() { return t('Hardware that only you use, ready within 7 business days.', 'Hardware nur für Sie, bereit innerhalb von 7 Werktagen.'); },
  },
  {
    id: 'storage', kind: 'storage', filter: 'storage', path: '/dashboard/sftp',
    get name() { return t('SFTP storage', 'SFTP-Speicher'); },
    get short() { return t('Storage', 'Speicher'); },
    get one() { return t('SFTP storage', 'SFTP-Speicher'); },
    get add() { return t('New SFTP storage', 'Neuer SFTP-Speicher'); },
    get none() { return t('No SFTP storage yet', 'Noch kein SFTP-Speicher'); },
    get text() { return t('Space for backups and files, accessible over SFTP.', 'Platz für Backups und Dateien, erreichbar über SFTP.'); },
  },
];

export const KIND_OF = Object.fromEntries(KINDS.map((k) => [k.id, k.kind])) as Record<OrderType, ServiceKind>;

/** Links and the catalogue name the kinds of services in several ways. */
export function orderType(category?: string | null, provider?: string | null): OrderType {
  const c = (category ?? '').trim().toLowerCase();
  const p = (provider ?? '').toLowerCase();
  if (['ds', 'dedicated', 'dedicated servers', 'bare-metal'].includes(c) || ['vaultscope_dedicated', 'reliablesite'].includes(p)) return 'ds';
  if (['gameserver', 'game', 'games'].includes(c)) return 'game';
  if (['odp', 'ocd'].includes(c) || c.includes('one click')) return 'odp';
  if (['storage', 'sftp'].includes(c) || p === 'sftpgo') return 'storage';
  return 'vps';
}

/** Servers whose memory, system and so on can be chosen. */
export const isConfigurable = (plan: { provider?: string; specs?: Record<string, any> | null }) =>
  plan.specs?.configurable_options === true || ['vaultscope_dedicated', 'reliablesite'].includes(plan.provider ?? '');

/**
 * A name as a part of an address: "Müller's Shop" becomes "muellers-shop". Servers (`dots`) can
 * have a full host name.
 */
export function addressName(name: string, dots = false): string {
  const plain = name
    .toLowerCase()
    .replace(/[äöüß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[c]!)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '');
  const joined = dots ? plain.replace(/[^a-z0-9.]+/g, '-').replace(/-*\.[-.]*/g, '.') : plain.replace(/[^a-z0-9]+/g, '-');
  return joined.slice(0, dots ? 200 : 40).replace(/^[-.]+|[-.]+$/g, '');
}

/** What the first address of an app or a game server starts with, for one without a name. */
export const slugName = (slug: string) => slug.replace(/^game-/, '').split('-')[0];

const MONTHS: Record<string, number> = { monthly: 1, quarterly: 3, semiannually: 6, annually: 12, yearly: 12, biennially: 24, triennially: 36 };

/** How many months one payment covers. */
export const monthsOf = (cycle?: string | null) => MONTHS[String(cycle ?? '').toLowerCase()] ?? 1;

/** "month", "6 months", "year": what one payment covers. */
export const periodName = (months: number) => {
  if (months === 1) return t('month', 'Monat');
  if (months === 12) return t('year', 'Jahr');
  return months % 12 ? `${months} ${t('months', 'Monate')}` : `${months / 12} ${t('years', 'Jahre')}`;
};

/** "a month", "every 6 months", as it stands after a price. */
export const everyMonths = (months: number) => `${months === 1 || months === 12 ? t('a', 'pro') : t('every', 'alle')} ${periodName(months)}`;

/** "every month", "every 3 months": when it is paid. */
export const eachPeriod = (months: number) => {
  if (months === 1) return t('every month', 'jeden Monat');
  if (months === 12) return t('every year', 'jedes Jahr');
  return `${t('every', 'alle')} ${periodName(months)}`;
};

/** What an option of a dedicated server costs in a payment period. Without a valid price it can't be ordered in it. */
export function getDedicatedRateForCycle(item: Record<string, any> | null | undefined, cycle: string): { recurring: number; setupFee: number; available: boolean } {
  if (!item) return { recurring: 0, setupFee: 0, available: true };
  const months = monthsOf(cycle);
  const recurring = Number.parseFloat(String(item[`recurring_${months}_month`] ?? '0'));
  const setup = Number.parseFloat(String(item[`setup_${months}_month`] ?? '0'));
  if (!Number.isFinite(recurring) || recurring < 0) return { recurring: 0, setupFee: 0, available: false };
  return { recurring, setupFee: Number.isFinite(setup) && setup > 0 ? setup : 0, available: true };
}

/** The address of the order page for this choice. */
export const orderAddress = (choice: { category?: OrderType; app?: string; game?: string; product?: string }) =>
  `/dashboard/new?${new URLSearchParams(Object.entries(choice).filter(([, v]) => v) as [string, string][])}`;
