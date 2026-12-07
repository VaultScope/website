export const CHUNK_RELOAD_TRIGGERED_KEY = 'chunk_reload_triggered';
export const CHUNK_RELOAD_BOUNDARY_KEY = 'chunk_reload_boundary';
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

const CHUNK_ERROR_PATTERNS = [
  'Failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'Importing a module script failed',
  "reading 'default'",
];

/** Returns true when an error matches a stale/missing dynamic chunk import after deploy. */
export function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return CHUNK_ERROR_PATTERNS.some((pattern) => msg.includes(pattern));
}

/** Clears both chunk-reload session cooldown markers. */
export function clearChunkReloadGuards(): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(CHUNK_RELOAD_TRIGGERED_KEY);
    sessionStorage.removeItem(CHUNK_RELOAD_BOUNDARY_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

/**
 * Checks whether a reload for `storageKey` was already attempted within the cooldown window.
 * Legacy `'1'` markers expire immediately so tabs recover across multiple deployments.
 */
export function hasRecentChunkReload(storageKey: string, now = Date.now()): boolean {
  if (typeof sessionStorage === 'undefined') return false;
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp) || timestamp <= 1) return false;
    return now - timestamp >= 0 && now - timestamp < CHUNK_RELOAD_COOLDOWN_MS;
  } catch {
    return false;
  }
}

/**
 * Reloads the page once per cooldown window if `/api/health` confirms the backend/origin is up.
 * Returns true if a reload was initiated.
 */
export async function tryChunkReload(storageKey: string): Promise<boolean> {
  if (typeof window === 'undefined' || hasRecentChunkReload(storageKey)) {
    return false;
  }

  try {
    sessionStorage.setItem(storageKey, String(Date.now()));
  } catch {
    // Ignore storage restrictions and still verify reachability before reload
  }

  try {
    const res = await fetch('/api/health', { method: 'HEAD', cache: 'no-store' });
    if (res.ok) {
      window.location.reload();
      return true;
    }
  } catch {
    // Server momentarily unreachable; let ErrorBoundary handle without forcing browser error screen
  }

  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // Ignore storage restrictions
  }
  return false;
}
