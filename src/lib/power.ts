import { useEffect, useRef, useSyncExternalStore } from 'react';
import { api } from './api';
import { changed, refresh, useData } from './live';
import type { Glance } from './services';
import { useStream } from './stream';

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

/** What the API reports when something about a service changed, or, with `state`, how its container does now. */
interface ServiceEvent {
  service: string;
  state?: 'starting' | 'running' | 'stopping' | 'offline';
}

/** Keeps everything about services current, whoever changed it: the customer elsewhere, a job, billing or our team. */
export function useServiceEvents(on: boolean) {
  const waiting = useRef(new Set<string>());
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useStream<ServiceEvent>(
    on ? '/storefront/services/events' : null,
    ({ service, state }) => {
      if (state) {
        tellRunning(service, state === 'running' || state === 'starting');
        return changed(`/storefront/ocd/instances/${service}/stats`);
      }
      // One order or job changes a service several times in a moment.
      waiting.current.add(service);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        refresh('/storefront/services');
        waiting.current.forEach((id) => ['/storefront/services', '/storefront/ocd/instances'].forEach((path) => changed(`${path}/${id}`)));
        waiting.current.clear();
      }, 300);
    },
    () => changed('/storefront/services'),
  );
}
