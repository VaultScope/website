import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { api } from './api';
import { demo } from './demo';

/**
 * What the API answered last, kept between the dashboard's pages. A page shows what is known at
 * once and refreshes it behind, so going back and forth never waits.
 */

export interface Live<T> {
  /** Undefined until the first answer. */
  data: T | undefined;
  /** Why the last request failed. What was known before stays in `data`. */
  error: Error | undefined;
}

interface Entry {
  state: Live<unknown>;
  /** When the last answer came, in ms. */
  at: number;
  running?: Promise<unknown>;
  watchers: Set<() => void>;
}

const NOTHING: Live<never> = { data: undefined, error: undefined };
/** Within this time an answer counts as current, and moving between pages asks for nothing. */
const CURRENT = 4000;

let entries = new Map<string, Entry>();
let owner: string | null = null;

const whose = () => (demo() ? '{"sub":"demo"}' : localStorage.getItem('vs_claims'));

/** Everything here belongs to one account. Another one starts with nothing. */
function entry(path: string): Entry {
  const claims = whose();
  if (claims !== owner) {
    if (account(claims) !== account(owner)) forget();
    owner = claims;
  }
  let found = entries.get(path);
  if (!found) entries.set(path, (found = { state: NOTHING, at: 0, watchers: new Set() }));
  return found;
}

function account(claims: string | null): string | null {
  try {
    return claims ? JSON.parse(claims).sub : null;
  } catch {
    return null;
  }
}

function set(it: Entry, state: Live<unknown>) {
  if (it.state.data === state.data && it.state.error === state.error) return;
  it.state = state;
  it.watchers.forEach((tell) => tell());
}

/** Asks the API. Requests for the same path at the same time are one. */
export function load<T>(path: string): Promise<T> {
  const it = entry(path);
  if (it.running) return it.running as Promise<T>;
  const mine = () => entries.get(path) === it;
  // `resolve` also catches a mock or a client that answers without a promise.
  const running = Promise.resolve(api.get<T>(path)).then(
    (data) => {
      it.at = Date.now();
      it.running = undefined;
      // The same answer keeps its identity, so nothing on the page renders again.
      const same = it.state.data !== undefined && JSON.stringify(it.state.data) === JSON.stringify(data);
      if (mine()) set(it, { data: same ? it.state.data : data, error: undefined });
      return data;
    },
    (error: Error) => {
      it.running = undefined;
      if (mine()) set(it, { data: it.state.data, error });
      throw error;
    },
  );
  it.running = running;
  return running;
}

/** Like `load`, for where the answer shows up through `useData`: a failure does too. */
export const refresh = (path: string) => void load(path).catch(() => {});

/** Loads what the page behind a link needs, unless it is known already. */
export function prefetch(path: string) {
  if (Date.now() - entry(path).at > 30_000) refresh(path);
}

/** What is known already, without asking for it. */
export const known = <T>(path: string) => entry(path).state.data as T | undefined;

/** Changes what is known, such as after saving. The function gets what was known. */
export function put<T>(path: string, change: (known: T) => T) {
  const it = entry(path);
  if (it.state.data !== undefined) set(it, { data: change(it.state.data as T), error: undefined });
}

/** Asks again for everything that starts like this: at once what is on the page, the rest when it is shown again. */
export function changed(start: string) {
  for (const [path, it] of entries) {
    if (!path.startsWith(start)) continue;
    it.at = 0;
    if (it.watchers.size) refresh(path);
  }
}

/** Everything known goes away: after signing out, and between tests. */
export function forget() {
  const old = entries;
  entries = new Map();
  owner = whose();
  old.forEach((it) => it.watchers.forEach((tell) => tell()));
}

/**
 * An answer of the API, kept up to date while the page is open. `every` asks again after so many
 * milliseconds, as long as the tab is in front. With `null` nothing is asked for.
 */
export function useData<T>(path: string | null, { every }: { every?: number } = {}): Live<T> & { loading: boolean; reload: () => void } {
  const watch = useCallback(
    (tell: () => void) => {
      if (!path) return () => {};
      const it = entry(path);
      it.watchers.add(tell);
      return () => it.watchers.delete(tell);
    },
    [path],
  );
  const state = useSyncExternalStore(watch, () => (path ? entry(path).state : NOTHING) as Live<T>);

  useEffect(() => {
    if (path && Date.now() - entry(path).at > CURRENT) refresh(path);
  }, [path]);

  useEffect(() => {
    if (!path || !every) return;
    const ask = () => {
      if (document.visibilityState === 'visible' && Date.now() - entry(path).at >= every * 0.9) refresh(path);
    };
    const timer = window.setInterval(ask, every);
    document.addEventListener('visibilitychange', ask);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', ask);
    };
  }, [path, every]);

  const reload = useCallback(() => {
    if (path) refresh(path);
  }, [path]);

  return { ...state, loading: !!path && state.data === undefined && !state.error, reload };
}
