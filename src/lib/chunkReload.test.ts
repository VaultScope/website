import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHUNK_RELOAD_BOUNDARY_KEY,
  CHUNK_RELOAD_COOLDOWN_MS,
  CHUNK_RELOAD_TRIGGERED_KEY,
  clearChunkReloadGuards,
  hasRecentChunkReload,
  isChunkLoadError,
  tryChunkReload,
} from './chunkReload';

describe('chunkReload', () => {
  const originalFetch = globalThis.fetch;
  const originalLocation = window.location;

  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('detects dynamic import chunk load errors', () => {
    expect(
      isChunkLoadError(
        new TypeError(
          'Failed to fetch dynamically imported module: https://vaultscope.de/assets/Login-CmhMU-J1.js',
        ),
      ),
    ).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error("Cannot read properties of undefined (reading 'default')"))).toBe(
      true,
    );
    expect(isChunkLoadError(new Error('Network timeout'))).toBe(false);
  });

  it('tracks recent chunk reload attempts with a cooldown and expires legacy markers', () => {
    const now = 1_700_000_000_000;
    expect(hasRecentChunkReload(CHUNK_RELOAD_TRIGGERED_KEY, now)).toBe(false);

    sessionStorage.setItem(CHUNK_RELOAD_TRIGGERED_KEY, '1');
    expect(hasRecentChunkReload(CHUNK_RELOAD_TRIGGERED_KEY, now)).toBe(false);

    sessionStorage.setItem(CHUNK_RELOAD_TRIGGERED_KEY, String(now - 5_000));
    expect(hasRecentChunkReload(CHUNK_RELOAD_TRIGGERED_KEY, now)).toBe(true);

    sessionStorage.setItem(CHUNK_RELOAD_TRIGGERED_KEY, String(now - CHUNK_RELOAD_COOLDOWN_MS));
    expect(hasRecentChunkReload(CHUNK_RELOAD_TRIGGERED_KEY, now)).toBe(false);
  });

  it('reloads once per cooldown when /api/health responds ok', async () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload },
    });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    globalThis.fetch = fetchMock as typeof fetch;

    expect(await tryChunkReload(CHUNK_RELOAD_TRIGGERED_KEY)).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/api/health', { method: 'HEAD', cache: 'no-store' });
    expect(reload).toHaveBeenCalledTimes(1);

    // Second call within cooldown does not loop
    expect(await tryChunkReload(CHUNK_RELOAD_TRIGGERED_KEY)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    // Clearing guards re-enables reload
    clearChunkReloadGuards();
    expect(sessionStorage.getItem(CHUNK_RELOAD_TRIGGERED_KEY)).toBeNull();
    expect(sessionStorage.getItem(CHUNK_RELOAD_BOUNDARY_KEY)).toBeNull();
    expect(await tryChunkReload(CHUNK_RELOAD_TRIGGERED_KEY)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('does not reload and clears guard when /api/health is unreachable', async () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload },
    });
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as typeof fetch;

    expect(await tryChunkReload(CHUNK_RELOAD_BOUNDARY_KEY)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(CHUNK_RELOAD_BOUNDARY_KEY)).toBeNull();
  });
});
