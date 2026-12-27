import { useMemo } from 'react';
import { t } from '../../i18n/pair';
import { bytes, num, percent, rate, speed, time } from '../../lib/format';
import { useData } from '../../lib/live';
import { serverPath, type Server } from '../../lib/server';
import { LoadError } from '../LoadError';
import { near, roundTop, type Point } from './Chart';
import { Panel, Table, Wait } from './index';
import { highest, Metrics, pointsOf, then, useKept, type Metric } from './Metrics';

export type ServerRange = 'hour' | 'day' | 'week' | 'month';

interface Measured {
  at: string;
  /** Of the whole server. */
  cpu_percent: number | null;
  /** The rest are bytes per second. Null where nothing was measured. */
  disk_read: number | null;
  disk_write: number | null;
  network_received: number | null;
  network_sent: number | null;
}

interface History {
  range: ServerRange;
  step_seconds: number;
  points: Measured[];
}

const HOUR = 3_600_000;
const LENGTH: Record<ServerRange, number> = { hour: HOUR, day: 24 * HOUR, week: 168 * HOUR, month: 720 * HOUR };

/** What a cloud server does: CPU, bandwidth and drive over an hour up to 30 days, and the traffic of this month. */
export function ServerUsage({ id, server, range, table }: { id: string; server?: Server; range: ServerRange; table: boolean }) {
  const { data, error, reload } = useData<History>(`${serverPath(id)}/usage?range=${range}`, { every: range === 'hour' ? 60_000 : 300_000 });
  const shown = useKept(data);

  const drawn = useMemo(() => {
    if (!shown) return null;
    const list = shown.points.map((p) => ({ ...p, time: Date.parse(p.at) }));
    const both = (a: number | null, b: number | null) => (a === null && b === null ? null : (a ?? 0) + (b ?? 0));
    const to = Date.now();
    return {
      from: to - LENGTH[shown.range],
      to,
      step: shown.step_seconds * 1000,
      list,
      cpu: pointsOf(list, (p) => p.cpu_percent),
      flow: pointsOf(list, (p) => both(p.network_received, p.network_sent)),
      drive: pointsOf(list, (p) => both(p.disk_read, p.disk_write)),
    };
  }, [shown]);

  if (!drawn) return error ? <LoadError what={t('the measurements', 'die Messwerte')} onRetry={reload} /> : <Wait rows={1} height={222} what={t('Loading the measurements', 'Die Messwerte werden geladen')} />;

  if (table) {
    const minutes = drawn.step / 60_000;
    const step = minutes < 60 ? (minutes === 1 ? t('one minute', 'eine Minute') : t(`${minutes} minutes`, `${minutes} Minuten`)) : minutes === 60 ? t('one hour', 'eine Stunde') : t(`${minutes / 60} hours`, `${minutes / 60} Stunden`);
    return (
      <Panel title={t('Measurements', 'Messwerte')} text={t(`Each line stands for ${step}.`, `Jede Zeile steht für ${step}.`)}>
        <Table
          label={t('Measurements', 'Messwerte')}
          rows={drawn.list.toReversed()}
          id={(p) => p.at}
          columns={[
            { name: t('Time', 'Zeit'), cell: (p) => time(p.at) },
            { name: 'CPU', end: true, cell: (p) => (p.cpu_percent === null ? '–' : percent(p.cpu_percent, 1)) },
            { name: t('Received', 'Empfangen'), end: true, cell: (p) => rate(p.network_received) },
            { name: t('Sent', 'Gesendet'), end: true, cell: (p) => rate(p.network_sent) },
            { name: t('Read', 'Gelesen'), end: true, cell: (p) => speed(p.disk_read) },
            { name: t('Written', 'Geschrieben'), end: true, cell: (p) => speed(p.disk_write) },
          ]}
        />
      </Panel>
    );
  }

  const cores = server?.cores;
  /** Two directions in one line. Pointing at it tells them apart. */
  const pair = (name: string, points: Point[], top: number, format: typeof rate, ways: (p: Measured) => [number | null, number | null], more: string): Metric => ({
    name,
    points,
    top,
    format,
    read: (at) => {
      const point = at === null ? undefined : near(points, at);
      const p = point && drawn.list.find((one) => one.time === point.at);
      if (!p) return { value: format(points.at(-1)?.value), more };
      const [one, other] = ways(p);
      return { value: format(point.value), more: '', both: [format(one ?? 0, point.value), format(other ?? 0, point.value)] };
    },
  });
  const metrics: Metric[] = [
    {
      name: 'CPU',
      points: drawn.cpu,
      top: roundTop(highest(drawn.cpu), 10),
      format: (v) => percent(v),
      read: (at) => {
        const v = then(drawn.cpu, at) ?? drawn.cpu.at(-1)?.value;
        return { value: v === undefined ? '–' : percent(v, v < 10 ? 1 : 0), more: cores ? t(`of ${num(cores)} vCPU`, `von ${num(cores)} vCPU`) : '' };
      },
    },
    pair(t('Bandwidth', 'Bandbreite'), drawn.flow, roundTop(highest(drawn.flow) * 8, 10_000) / 8, rate, (p) => [p.network_received, p.network_sent], t('in and out', 'rein und raus')),
    pair(t('Drive', 'Laufwerk'), drawn.drive, roundTop(highest(drawn.drive), 100_000), speed, (p) => [p.disk_write, p.disk_read], t('read and written', 'insgesamt')),
  ];
  return (
    <Metrics metrics={metrics} from={drawn.from} to={drawn.to} step={drawn.step} stale={!data}>
      {server?.traffic && <Month traffic={server.traffic} />}
    </Metrics>
  );
}

/** How much of the traffic that the plan includes is used up. Only what the server sends counts. */
function Month({ traffic: { sent_bytes, received_bytes, included_bytes } }: { traffic: NonNullable<Server['traffic']> }) {
  const share = included_bytes ? (sent_bytes / included_bytes) * 100 : null;
  return (
    <section className="d-panel d-metric" aria-label={t('Traffic this month', 'Traffic in diesem Monat')}>
      <header><h2>{t('Traffic this month', 'Traffic in diesem Monat')}</h2></header>
      <p>
        <b>{bytes(sent_bytes)}</b> <span>{included_bytes ? t(`of ${bytes(included_bytes)}`, `von ${bytes(included_bytes)}`) : t('sent', 'gesendet')}</span>
      </p>
      <div className="d-chart d-month">
        {share !== null && <Meter value={share} label={t(`${percent(share, 1)} used`, `${percent(share, 1)} verbraucht`)} />}
        <p className="s-note">{share !== null && <>{t(`${percent(share, share < 10 ? 1 : 0)} used. `, `${percent(share, share < 10 ? 1 : 0)} verbraucht. `)}</>}{t(`Only what the server sends counts. It received ${bytes(received_bytes)}.`, `Nur was der Server sendet, zählt. Empfangen hat er ${bytes(received_bytes)}.`)}</p>
      </div>
    </section>
  );
}

/** A share of a whole. Above 90 % it warns. */
export const Meter = ({ value, label }: { value: number; label: string }) => (
  <div className="d-meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(100, value))} aria-valuetext={label} aria-label={label} data-full={value > 90 || undefined}>
    <i style={{ width: `${Math.max(value > 0 ? 1.5 : 0, Math.min(100, value))}%` }} />
  </div>
);
