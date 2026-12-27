import { t } from '../i18n/pair';
import { api } from './api';

export interface DiscordRoleState {
  ocd: number;
  vps: number;
  dedicated: number;
  sftp: number;
  game_servers: number;
  verified_customer: boolean;
  partner: boolean;
}

export interface DiscordStatus {
  available: boolean;
  link: {
    discord_username: string;
    linked_at: string;
    last_synced_at: string | null;
    last_error: string | null;
    synced: DiscordRoleState | null;
  } | null;
}

/** Our server. */
export const DISCORD_INVITE = 'https://discord.gg/aP64jMRbeh';

/** What someone's roles there are called, in the reader's language. */
export function roleNames(state: DiscordRoleState | null | undefined): string[] {
  const names: Record<keyof DiscordRoleState, string> = {
    verified_customer: t('Verified customer', 'Verifizierter Kunde'),
    partner: 'Partner',
    ocd: 'OCD',
    vps: 'VPS',
    dedicated: t('Dedicated servers', 'Dedizierte Server'),
    sftp: t('SFTP storage', 'SFTP-Speicher'),
    game_servers: t('Game servers', 'Gameserver'),
  };
  return (Object.keys(names) as (keyof DiscordRoleState)[]).filter((role) => state?.[role]).map((role) => names[role]);
}

const DISCORD_AUTHORIZE = 'https://discord.com/oauth2/authorize?';

/** Only ever send the browser to Discord's own authorization page. */
export function isDiscordAuthorizeUrl(url: unknown): url is string {
  return typeof url === 'string' && url.startsWith(DISCORD_AUTHORIZE);
}

/** Asks for the authorization page and goes there, unless the visitor has moved on meanwhile. */
export async function startDiscordLink(waiting = () => true): Promise<void> {
  const res = await api.post<{ url: string }>('/storefront/discord/link', {});
  if (!isDiscordAuthorizeUrl(res?.url)) throw new Error('Unexpected link');
  if (waiting()) window.location.assign(res.url);
}
