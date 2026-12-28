import { useState } from 'react';
import { t } from '../i18n/pair';
import { useData } from './live';
import type { Tone } from './services';

/** The machine behind a VPS or a dedicated server, as its data centre knows it. */

/** What can be done from here. That depends on where the server stands and what it is doing right now. */
export type Can =
  | 'start' | 'stop' | 'restart' | 'kill' | 'console' | 'reinstall' | 'rescue' | 'root_password' | 'reverse_dns'
  | 'iso' | 'usage' | 'traffic' | 'snapshots' | 'remote_access' | 'firewall';

export interface Task {
  what: 'start' | 'stop' | 'restart' | 'kill' | 'reinstall';
  state: 'waiting' | 'running' | 'done' | 'failed';
  at: string;
}

/** `GET /storefront/services/{id}/server`. What isn't known is null. */
export interface Server {
  state: 'running' | 'off' | 'starting' | 'stopping' | 'installing' | 'moving' | 'unknown';
  /** It runs the rescue system instead of its own. */
  rescue: boolean;
  /** The ISO image in its drive. */
  iso: string | null;
  system: string | null;
  cores: number | null;
  memory_bytes: number | null;
  disk_bytes: number | null;
  city: string | null;
  country: string | null;
  /** Single addresses, and IPv6 networks such as `2001:db8::/64`. `names` are the ones they lead back to. */
  addresses: { address: string; names: { address: string; name: string }[] }[];
  /** Since the start of the month. Only what is sent counts. */
  traffic: { received_bytes: number; sent_bytes: number; included_bytes: number | null } | null;
  can: Can[];
  /** What was asked of it last, if that is less than half an hour ago. */
  task: Task | null;
  unavailable: 'not_connected' | 'unreachable' | null;
}

export const serverPath = (id: string) => `/storefront/services/${encodeURIComponent(id)}/server`;

const underWay = (s?: Server) =>
  !!s && (s.task?.state === 'waiting' || s.task?.state === 'running' || ['starting', 'stopping', 'installing', 'moving'].includes(s.state));

/** How a server is doing. While something is being done to it, that is asked every few seconds. */
export function useServer(id: string | null, every: number) {
  const [quick, setQuick] = useState(false);
  const found = useData<Server>(id && serverPath(id), { every: quick ? 3000 : every });
  const busy = underWay(found.data);
  if (busy !== quick) setQuick(busy);
  return { ...found, busy };
}

type Words = [tone: Tone, en: string, de: string];

const STATE: Record<Server['state'], Words | null> = {
  running: ['ok', 'Running', 'Läuft'],
  off: ['off', 'Stopped', 'Gestoppt'],
  starting: ['busy', 'Starting', 'Startet'],
  stopping: ['busy', 'Stopping', 'Wird gestoppt'],
  installing: ['busy', 'Installing the system', 'System wird installiert'],
  moving: ['busy', 'Moving to other hardware', 'Zieht auf andere Hardware um'],
  unknown: null,
};
const DOING: Record<Task['what'], Words> = {
  start: ['busy', 'Starting', 'Startet'],
  stop: ['busy', 'Stopping', 'Wird gestoppt'],
  restart: ['busy', 'Restarting', 'Startet neu'],
  kill: ['busy', 'Restarting', 'Startet neu'],
  reinstall: ['busy', 'Installing the system', 'System wird installiert'],
};

/** That in words, or null where nobody can tell. */
export function serverState(s?: Server): { tone: Tone; text: string } | null {
  if (!s) return null;
  const doing = s.task && (s.task.state === 'waiting' || s.task.state === 'running') ? DOING[s.task.what] : null;
  const words: Words | null = doing ?? (s.rescue && s.state === 'running' ? ['wait', 'In the rescue system', 'Im Rescue-System'] : STATE[s.state] ?? null);
  return words && { tone: words[0], text: t(words[1], words[2]) };
}

/** The address that people connect to first: IPv4 if there is one. */
export const mainAddress = (s?: Server) => {
  const all = s?.addresses.map((a) => a.address) ?? [];
  return all.find((a) => a.includes('.')) ?? all.find((a) => !a.includes('/'));
};

/** "2001:db8:1::/64" -> "2001:db8:1::": where an address in that network begins. */
export const prefixOf = (network: string) => network.replace(/\/\d+$/, '');

const COUNTRY: Record<string, [en: string, de: string]> = {
  DE: ['Germany', 'Deutschland'],
  FI: ['Finland', 'Finnland'],
  NL: ['Netherlands', 'Niederlande'],
  US: ['USA', 'USA'],
  SG: ['Singapore', 'Singapur'],
};

/** The short names that the catalogue has for some places. */
const SITE: Record<string, [city: string, country: string]> = {
  fsn1: ['Falkenstein', 'DE'],
  nbg1: ['Nuremberg', 'DE'],
  hel1: ['Helsinki', 'FI'],
  ash: ['Ashburn', 'US'],
  hil: ['Hillsboro', 'US'],
  sin: ['Singapore', 'SG'],
};
const IN_GERMAN: Record<string, string> = { Nuremberg: 'Nürnberg', Singapore: 'Singapur' };

/** "Falkenstein, Germany", from a data centre's answer or from the catalogue ("Amsterdam, NL", "fsn1"). */
export function placeOf(s?: Server, stated?: string | null): string | null {
  const [city, code] = s?.city ? [s.city, s.country] : (SITE[stated ?? ''] ?? (stated ?? '').split(/\s*,\s*/));
  if (!city) return null;
  const [en, de] = COUNTRY[code ?? ''] ?? [code, code];
  return [...new Set([t(city, IN_GERMAN[city] ?? city), t(en ?? '', de ?? '')])].filter(Boolean).join(', ');
}
