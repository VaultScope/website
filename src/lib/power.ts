import { useSyncExternalStore } from 'react';
import { api } from './api';
import { changed, useData } from './live';
import type { Glance } from './services';

/** Starting and stopping services, and whether they run. */

export type Power = 'start' | 'stop' | 'restart' | 'kill';

/** What was seen of a service here. What the API measured is up to five minutes old. */
let seen: Record<string, { running: boolean; at: number }> = {};
const watchers = new Set<() => void>();

/** Lists show this from now on, until the API has measured again. */
export function tellRunning(id: string, running: boolean) {
  if (seen[id]?.running === running && Date.now() - seen[id].at < 5000) return;
  seen = { ...seen, [id]: { running, at: Date.now() } };
  watchers.forEach((tell) => tell());
}

export async function power<T>(id: string, action: Power): Promise<T> {
  const answer = await api.post<T>(`/storefront/services/${id}/${action}`);
  tellRunning(id, action === 'start' || action === 'restart');
  changed('/storefront/ocd/glances');
  return answer;
}

/** The last day of every app and game server, by the id of its service. */
export function useGlances(any: boolean): Map<string, Glance> {
  const { data } = useData<Glance[]>(any ? '/storefront/ocd/glances' : null, { every: 60_000 });
  const here = useSyncExternalStore((tell) => (watchers.add(tell), () => watchers.delete(tell)), () => seen);
  return new Map(
    (Array.isArray(data) ? data : []).map((g) => {
      const mine = here[g.service_id];
      return [g.service_id, mine && mine.at > (g.measured_at ? Date.parse(g.measured_at) : 0) ? { ...g, running: mine.running } : g];
    }),
  );
}
