import { language, t } from '../i18n/pair';

/** How the dashboard writes dates, numbers, sizes and prices: the same everywhere, in the reader's language. */

function made(tag: string) {
  return {
    day: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }),
    time: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    clock: new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit' }),
    long: new Intl.DateTimeFormat(tag, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    near: new Intl.DateTimeFormat(tag, { weekday: 'long', day: 'numeric', month: 'long' }),
    weekday: new Intl.DateTimeFormat(tag, { weekday: 'short' }),
    short: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' }),
    eur: new Intl.NumberFormat(tag, { style: 'currency', currency: 'EUR' }),
    num: [0, 1, 2].map((digits) => new Intl.NumberFormat(tag, { maximumFractionDigits: digits })),
  };
}
const known: Record<string, ReturnType<typeof made>> = {};
const as = () => (known[language()] ??= made(t('en-GB', 'de-DE')));

type When = string | number | Date | null;

const date = (iso?: When) => {
  const at = iso ? new Date(iso) : null;
  return at && !Number.isNaN(at.getTime()) ? at : null;
};

/** "4 Jan 2027", or "–" when there is no date. */
export const day = (iso?: When) => {
  const at = date(iso);
  return at ? as().day.format(at) : '–';
};

/** "4 Jan, 14:05" */
export const time = (iso?: When) => {
  const at = date(iso);
  return at ? as().time.format(at) : '–';
};

/** "14:05" */
export const clock = (iso?: When) => {
  const at = date(iso);
  return at ? as().clock.format(at) : '–';
};

/** "Today", "Yesterday", "Monday, 4 January", with the year once that is another one. */
export function longDay(iso?: When, now = new Date()): string {
  const at = date(iso);
  if (!at) return '–';
  const days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(at.getFullYear(), at.getMonth(), at.getDate())) / 86_400_000);
  if (days === 0) return t('Today', 'Heute');
  if (days === 1) return t('Yesterday', 'Gestern');
  return (at.getFullYear() === now.getFullYear() ? as().near : as().long).format(at);
}

/** "Mon" */
export const weekday = (iso?: When) => {
  const at = date(iso);
  return at ? as().weekday.format(at) : '–';
};

/** "4 Jan" */
export const shortDay = (iso?: When) => {
  const at = date(iso);
  return at ? as().short.format(at) : '–';
};

/** "1,204" or "0.5". At most two digits after the point. */
export const num = (n: number, digits: 0 | 1 | 2 = 0) => as().num[digits].format(n);

/** "12%" */
export const percent = (n: number, digits: 0 | 1 = 0) => `${num(n, digits)}${t('%', '\u00a0%')}`;

/** "just now", "5 minutes ago", "in 3 days"; a date once that says more. */
export function ago(iso?: When, now = Date.now()): string {
  const at = date(iso);
  if (!at) return '–';
  const s = Math.round((now - at.getTime()) / 1000);
  const far = Math.abs(s);
  if (far < 45) return s >= 0 ? t('just now', 'gerade eben') : t('in a moment', 'gleich');
  const [n, one, many] =
    far < 3600
      ? [Math.round(far / 60), t('minute', 'Minute'), t('minutes', 'Minuten')]
      : far < 86_400
        ? [Math.round(far / 3600), t('hour', 'Stunde'), t('hours', 'Stunden')]
        : [Math.round(far / 86_400), t('day', 'Tag'), t('days', 'Tagen')];
  if (far >= 86_400 && n > 13) return day(at);
  const words = `${n} ${n === 1 ? one : many}`;
  return s >= 0 ? t(`${words} ago`, `vor ${words}`) : `in ${words}`;
}

/** Whole days until a date, counted by the calendar: 0 is today, negative is over. */
export function daysUntil(iso?: string | null, now = new Date()): number | null {
  const at = date(iso);
  if (!at) return null;
  const midnight = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((midnight(at) - midnight(now)) / 86_400_000);
}

/** "€12.00", in German "12,00 €". What isn't a number is "–". */
export const euro = (amount?: string | number | null) => {
  const n = amount === null || amount === undefined || amount === '' ? NaN : Number(amount);
  return Number.isFinite(n) ? as().eur.format(n) : '–';
};

/** The same for an amount that the API wrote out itself, such as "€643.80". */
export const euroOf = (written?: string | null) => euro(written?.replace(/[^\d.-]/g, ''));

/** "1.2 GB", in steps of 1024 as servers count them. */
export function bytes(n?: number | null): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '–';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let at = 0;
  let v = Math.max(0, n);
  while (v >= 1000 && at < units.length - 1) {
    v /= 1024;
    at += 1;
  }
  return `${num(v, at === 0 || v >= 100 ? 0 : v >= 10 ? 1 : 2)}\u00a0${units[at]}`;
}

/**
 * "1.2 Mbit/s", from bytes per second: how lines are measured, in steps of 1000. A part of a rate
 * that stands beside it is written in the same unit, without repeating it: `rate(part, whole)`.
 */
export function rate(perSecond?: number | null, whole?: number): string {
  if (perSecond === null || perSecond === undefined || !Number.isFinite(perSecond)) return '–';
  const units = ['kbit/s', 'Mbit/s', 'Gbit/s'];
  const kilobits = (Math.max(0, whole ?? perSecond) * 8) / 1000;
  const at = kilobits < 1000 ? 0 : kilobits < 1e6 ? 1 : 2;
  const v = (Math.max(0, perSecond) * 8) / 1000 ** (at + 1);
  const n = num(v, v >= 100 ? 0 : v >= 10 ? 1 : 2);
  return whole === undefined ? `${n}\u00a0${units[at]}` : n;
}

/** "1.2 MB/s", from bytes per second: how drives are measured. A part of it works as in `rate`. */
export function speed(perSecond?: number | null, whole?: number): string {
  if (perSecond === null || perSecond === undefined || !Number.isFinite(perSecond)) return '–';
  const units = ['KB/s', 'MB/s', 'GB/s'];
  const all = Math.max(0, whole ?? perSecond) / 1000;
  const at = all < 1000 ? 0 : all < 1e6 ? 1 : 2;
  const v = Math.max(0, perSecond) / 1000 ** (at + 1);
  const n = num(v, v >= 100 ? 0 : v >= 10 ? 1 : 2);
  return whole === undefined ? `${n}\u00a0${units[at]}` : n;
}

/** "3 days, 4 hours" for a running time in seconds. */
export function span(seconds?: number | null): string {
  if (!seconds || seconds < 0) return '–';
  const parts: [n: number, one: string, many: string][] = [
    [Math.floor(seconds / 86_400), t('day', 'Tag'), t('days', 'Tage')],
    [Math.floor((seconds % 86_400) / 3600), t('hour', 'Stunde'), t('hours', 'Stunden')],
    [Math.floor((seconds % 3600) / 60), t('minute', 'Minute'), t('minutes', 'Minuten')],
  ];
  const from = parts.findIndex(([n]) => n > 0);
  if (from < 0) return t('less than a minute', 'weniger als eine Minute');
  return parts
    .slice(from, from + 2)
    .filter(([n]) => n > 0)
    .map(([n, one, many]) => count(n, one, many))
    .join(', ');
}

/** "1 service", "3 services" */
export const count = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
