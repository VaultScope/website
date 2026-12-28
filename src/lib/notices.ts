import { Gift, Info, Megaphone, Server, ShieldCheck, Sparkles, TriangleAlert, Wrench, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { t } from '../i18n/pair';
import { api } from './api';
import { getStoredClaims } from './auth';
import { load, put, useData } from './live';

/** What our team tells customers in the dashboard. It is written in CAMOS. */
export interface Notice {
  id: string;
  title_en: string;
  title_de: string;
  text_en: string;
  text_de: string;
  link: string | null;
  link_en: string | null;
  link_de: string | null;
  icon: string;
  color: string;
  starts_at: string;
  ends_at: string | null;
  /** Applies now. */
  current: boolean;
  /** Not to be shown above the pages any more. */
  hidden: boolean;
}

export const NOTICES = '/storefront/notices';

interface Hit {
  service_id: string;
  notices: string[];
  /** The machine that it runs on hasn't answered since then. */
  down_since: string | null;
}

/** Maintenance and outages that concern this service right now. */
export function useAffected(service: string | null | undefined): { notices: Notice[]; down: string | null } {
  const { data: hits } = useData<Hit[]>(service ? `${NOTICES}/services` : null, { every: 60_000 });
  const { data: all } = useData<Notice[]>(service ? NOTICES : null, { every: 5 * 60_000 });
  return useMemo(() => {
    const hit = Array.isArray(hits) ? hits.find((h) => h.service_id === service) : undefined;
    return { notices: hit && Array.isArray(all) ? all.filter((n) => hit.notices.includes(n.id)) : [], down: hit?.down_since ?? null };
  }, [hits, all, service]);
}

/** How many of the customer's services are down or have maintenance right now. `null` until it is known. */
export function useTroubled(): number | null {
  const { data } = useData<Hit[]>(`${NOTICES}/services`, { every: 60_000 });
  return Array.isArray(data) ? data.length : null;
}

const ICONS: Record<string, LucideIcon> = { info: Info, megaphone: Megaphone, wrench: Wrench, alert: TriangleAlert, shield: ShieldCheck, server: Server, gift: Gift, sparkles: Sparkles };
export const iconOf = (notice: Notice) => ICONS[notice.icon] ?? Info;

export const words = (notice: Notice) => ({
  title: t(notice.title_en, notice.title_de),
  text: t(notice.text_en, notice.text_de),
  link: notice.link && { href: notice.link, label: t(notice.link_en, notice.link_de) || notice.link },
});

/** `for good`: never above the pages again, on any device. */
export async function setHidden(notice: Notice, hidden: boolean) {
  const path = `${NOTICES}/${notice.id}/hidden`;
  const mark = (to: boolean) => put<Notice[]>(NOTICES, (all) => all.map((n) => (n.id === notice.id ? { ...n, hidden: to } : n)));
  mark(hidden);
  try {
    await (hidden ? api.put(path) : api.delete(path));
  } catch (error) {
    mark(!hidden);
    void load(NOTICES).catch(() => {});
    throw error;
  }
}

/** Closed until the next sign-in. Kept in this browser; signing out removes it (`clearAuthStorage`). */
const CLOSED = 'vs_notices_closed';

function closedNow(): string[] {
  try {
    const kept = JSON.parse(localStorage.getItem(CLOSED) ?? '');
    return kept.account === getStoredClaims()?.sub && Array.isArray(kept.ids) ? kept.ids : [];
  } catch {
    return [];
  }
}

export function useClosed(): [string[], (id: string) => void] {
  const [closed, setClosed] = useState(closedNow);
  const close = (id: string) => {
    const ids = [...closedNow(), id];
    localStorage.setItem(CLOSED, JSON.stringify({ account: getStoredClaims()?.sub, ids }));
    setClosed(ids);
  };
  return [closed, close];
}
