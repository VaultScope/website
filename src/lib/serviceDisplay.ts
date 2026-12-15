/** Display helpers shared by the service list and detail pages. */

export type ServiceTone = 'ok' | 'busy' | 'warn' | 'off';

const BUSY = new Set(['pending', 'provisioning', 'installing', 'starting', 'stopping', 'reinstalling', 'restarting']);
const OFF = new Set(['terminated', 'stopped', 'offline', 'cancelled']);

/** Colour of a service's status: green running, amber busy, red suspended, grey off. */
export function serviceTone(status?: string | null): ServiceTone {
  const s = String(status || '').toLowerCase();
  if (s === 'running' || s === 'active') return 'ok';
  if (BUSY.has(s)) return 'busy';
  if (OFF.has(s)) return 'off';
  return 'warn';
}

/** "€12.00 / mo" for a monthly price, or "—" when there is none. */
export function formatMonthly(price?: string | number | null, cycle?: string | null): string {
  const n = Number(price ?? 0);
  if (!n || Number.isNaN(n)) return '—';
  return `€${n.toFixed(2)} / ${cycle === 'yearly' || cycle === 'annual' ? 'yr' : 'mo'}`;
}

/** Local date for an ISO timestamp, or "—". */
export function formatDate(iso?: string | null): string {
  return iso ? new Date(iso).toLocaleDateString() : '—';
}
