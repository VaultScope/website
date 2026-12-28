import { language, t } from '../i18n/pair';

/** What a server does by itself at set times. The panel runs it; the times are cron fields. */

export interface Times {
  minute: string;
  hour: string;
  day_of_month: string;
  month: string;
  day_of_week: string;
}

export type Action = 'start' | 'stop' | 'restart' | 'backup' | 'command' | 'other';

export interface Step {
  action: Action;
  command?: string | null;
  /** How long it waits after the step before. */
  wait_seconds: number;
}

export interface Schedule {
  id: number;
  name: string;
  on: boolean;
  running: boolean;
  only_when_online: boolean;
  times: Times;
  timezone: string;
  steps: Step[];
  last_at?: string | null;
  next_at?: string | null;
}

export interface ScheduleList {
  schedules: Schedule[];
  limit: number;
  backups: boolean;
  unavailable?: 'own_server' | 'not_set_up' | 'unreachable' | null;
}

export const schedulePath = (id: string) => `/storefront/ocd/instances/${id}/schedules`;

/** The rhythms the form knows by name. Everything else is `own`: the five fields themselves. */
export type Rhythm = 'hours' | 'daily' | 'weekly' | 'monthly' | 'own';

export interface When {
  rhythm: Rhythm;
  /** Every so many hours. */
  every: number;
  /** "04:00" */
  at: string;
  /** 1 is Monday, 7 is Sunday. */
  days: string[];
  day: number;
  own: Times;
}

export const HOURS = [1, 2, 3, 4, 6, 8, 12];
const FIRST: Times = { minute: '0', hour: '4', day_of_month: '*', month: '*', day_of_week: '*' };
export const START: When = { rhythm: 'daily', every: 6, at: '04:00', days: ['1'], day: 1, own: FIRST };

const two = (n: string | number) => String(n).padStart(2, '0');
const isNumber = (s: string) => /^\d{1,2}$/.test(s);

/** "1-5" and "0,6" as single days, Sunday as 7. `null` for anything the form can't show. */
function daysOf(field: string): string[] | null {
  const days = new Set<number>();
  for (const part of field.split(',')) {
    const [, a, b = a] = part.match(/^([0-7])(?:-([0-7]))?$/) ?? [];
    if (a === undefined || a > b) return null;
    for (let d = Number(a); d <= Number(b); d++) days.add(d || 7);
  }
  return [...days].sort().map(String);
}

export function whenOf(times: Times): When {
  const { minute, hour, day_of_month: day, month, day_of_week: week } = times;
  const own: When = { ...START, rhythm: 'own', own: times };
  if (!isNumber(minute) || month !== '*') return own;
  const every = hour === '*' ? 1 : Number(hour.match(/^\*\/(\d+)$/)?.[1]);
  if (HOURS.includes(every) && day === '*' && week === '*') return { ...own, rhythm: 'hours', every, at: `00:${two(minute)}` };
  if (!isNumber(hour)) return own;
  const at = `${two(hour)}:${two(minute)}`;
  if (day === '*' && week === '*') return { ...own, rhythm: 'daily', at };
  const days = daysOf(week);
  if (day === '*' && days) return { ...own, rhythm: 'weekly', at, days };
  if (isNumber(day) && week === '*') return { ...own, rhythm: 'monthly', at, day: Number(day) };
  return own;
}

export function timesOf(when: When): Times {
  if (when.rhythm === 'own') return when.own;
  const [hour, minute] = when.at.split(':').map((n) => String(Number(n)));
  const times: Times = { ...FIRST, minute, hour };
  if (when.rhythm === 'hours') return { ...times, hour: when.every === 1 ? '*' : `*/${when.every}` };
  // The panel counts Sunday as 0.
  if (when.rhythm === 'weekly') return { ...times, day_of_week: when.days.map((d) => (d === '7' ? '0' : d)).sort().join(',') };
  if (when.rhythm === 'monthly') return { ...times, day_of_month: String(when.day) };
  return times;
}

/** "Mon" for 1. The 1st of January 2024 was a Monday. */
export const dayName = (d: string, long = false) => new Intl.DateTimeFormat(language() === 'de' ? 'de-DE' : 'en-GB', { weekday: long ? 'long' : 'short', timeZone: 'UTC' }).format(Date.UTC(2024, 0, Number(d)));

export function timesText(times: Times): string {
  const w = whenOf(times);
  const at = t(`at ${w.at}`, `um ${w.at} Uhr`);
  switch (w.rhythm) {
    case 'hours': {
      const minute = Number(w.at.slice(3));
      const past = minute ? t(` at ${minute} minutes past`, ` zur Minute ${minute}`) : '';
      return (w.every === 1 ? t('Every hour', 'Jede Stunde') : t(`Every ${w.every} hours`, `Alle ${w.every} Stunden`)) + past;
    }
    case 'daily':
      return t(`Daily ${at}`, `Täglich ${at}`);
    case 'weekly':
      return w.days.join() === '1,2,3,4,5' ? t(`Monday to Friday ${at}`, `Montag bis Freitag ${at}`) : `${w.days.map((d) => dayName(d, w.days.length === 1)).join(', ')} ${at}`;
    case 'monthly':
      return t(`Monthly on day ${w.day} ${at}`, `Monatlich am ${w.day}. ${at}`);
    default:
      return `Cron ${[times.minute, times.hour, times.day_of_month, times.month, times.day_of_week].join(' ')}`;
  }
}

export const actionName = (a: Action): string =>
  ({ restart: t('Restart', 'Neu starten'), start: t('Start', 'Starten'), stop: t('Stop', 'Stoppen'), backup: t('Create a backup', 'Backup erstellen'), command: t('Send a command', 'Befehl senden'), other: t('Another task from the panel', 'Andere Aufgabe aus dem Panel') })[a];

const waitText = (seconds: number) => (seconds % 60 ? `${seconds} s` : `${seconds / 60} min`);

/** "say Restart soon, after 5 min restart" */
export const stepsText = (steps: Step[]) =>
  steps.map((s, i) => `${i && s.wait_seconds ? t(`after ${waitText(s.wait_seconds)}: `, `nach ${waitText(s.wait_seconds)}: `) : ''}${s.action === 'command' ? `„${s.command}“`.replace(/^„(.*)“$/s, t('“$1”', '„$1“')) : actionName(s.action)}`).join(', ');
