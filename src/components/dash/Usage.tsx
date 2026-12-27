import { useMemo } from 'react';
import { t } from '../../i18n/pair';
import { bytes, num, percent, rate, time } from '../../lib/format';
import { useData } from '../../lib/live';
import { LoadError } from '../LoadError';
import { near, roundTop, type Point } from './Chart';
import { Panel, Table, Wait } from './index';
import { highest, Metrics, pointsOf, then, useKept, type Metric } from './Metrics';

/** How an app or a game server is doing at this moment. A limit of 0 means there is none. */
export interface Stats {
  live: {
    state: 'running' | 'starting' | 'stopping' | 'offline';
    uptime_seconds: number | null;
    /** 100 is one core. */
    cpu_percent: number;
    cpu_limit_percent: number;
    memory_bytes: number;
    memory_limit_bytes: number;
    disk_bytes: number;
    disk_limit_bytes: number;
    network_rx_bytes: number;
    network_tx_bytes: number;
    measured_at: string;
  } | null;
  unavailable: 'own_server' | 'unreachable' | null;
}

export type Range = 'day' | 'week';

interface History {
  range: Range;
  step_seconds: number;
  points: {
    at: string;
    cpu_percent: number | null;
    memory_bytes: number | null;
    disk_bytes: number | null;
    /** What came in and went out since the point before. */
    network_rx_bytes: number | null;
    network_tx_bytes: number | null;
    /** How long that took. 0 where nothing was measured before. */
    network_seconds?: number;
  }[];
}

const DAY = 86_400_000;

/**
 * What an app or a game server uses: CPU, memory, bandwidth and storage, now and over the last day
 * or week. Pointing at one chart reads all four at that time.
 */
export function Usage({ id, stats, range, table }: { id: string; stats?: Stats; range: Range; table: boolean }) {
  const { data, error, reload } = useData<History>(`/storefront/ocd/instances/${id}/usage?range=${range}`, { every: 300_000 });
  const shown = useKept(data);
  const live = stats?.live;
  const cores = live?.cpu_limit_percent || 0;
  const memory = live?.memory_limit_bytes || 0;
  const disk = live?.disk_limit_bytes || 0;

  const drawn = useMemo(() => {
    if (!shown) return null;
    const to = Date.now();
    const list = shown.points.map((p) => ({ ...p, time: Date.parse(p.at) }));
    return {
      from: to - (shown.range === 'week' ? 7 * DAY : DAY),
      to,
      step: shown.step_seconds * 1000,
      list,
      cpu: pointsOf(list, (p) => p.cpu_percent && (p.cpu_percent / (cores || 100)) * 100),
      memory: pointsOf(list, (p) => p.memory_bytes),
      disk: pointsOf(list, (p) => p.disk_bytes),
      flow: pointsOf(list, (p) => (p.network_seconds === 0 ? null : ((p.network_rx_bytes ?? 0) + (p.network_tx_bytes ?? 0)) / (p.network_seconds ?? shown.step_seconds))),
    };
  }, [shown, cores]);

  if (!drawn) return error ? <LoadError what={t('the measurements', 'die Messwerte')} onRetry={reload} /> : <Wait rows={1} height={222} what={t('Loading the measurements', 'Die Messwerte werden geladen')} />;

  const sent = drawn.list.reduce((all, p) => all + (p.network_rx_bytes ?? 0) + (p.network_tx_bytes ?? 0), 0);
  const period = shown!.range === 'week' ? t('in 7 days', 'in 7 Tagen') : 'in 24 h';
  const cpuNow = live ? (live.cpu_percent / (cores || 100)) * 100 : drawn.cpu.at(-1)?.value;
  const amount = (name: string, points: Point[], now: number | undefined, limit: number): Metric => ({
    name,
    points,
    top: limit || roundTop(highest(points), 1024 * 1024, 1024),
    format: bytes,
    read: (at) => ({ value: bytes(then(points, at) ?? now), more: limit ? t(`of ${bytes(limit)}`, `von ${bytes(limit)}`) : '' }),
  });

  const metrics: Metric[] = [
    {
      name: 'CPU',
      points: drawn.cpu,
      top: roundTop(highest(drawn.cpu), 10),
      format: (v) => percent(v),
      read: (at) => {
        const v = then(drawn.cpu, at) ?? cpuNow;
        return { value: v === undefined ? '–' : percent(v, v < 10 ? 1 : 0), more: cores ? t(`of ${num(cores / 100, 1)} vCPU`, `von ${num(cores / 100, 1)} vCPU`) : t('of one core', 'eines Kerns') };
      },
    },
    amount('RAM', drawn.memory, live?.memory_bytes ?? drawn.memory.at(-1)?.value, memory),
    {
      name: t('Bandwidth', 'Bandbreite'),
      points: drawn.flow,
      // In bytes per second, with a round number of bits at the top.
      top: roundTop(highest(drawn.flow) * 8, 10_000) / 8,
      format: rate,
      read: (at) => {
        const point = at === null ? undefined : near(drawn.flow, at);
        const p = point && drawn.list.find((one) => one.time === point.at);
        if (!p) return { value: rate(drawn.flow.at(-1)?.value), more: `${bytes(sent)} ${period}` };
        const each = (amount: number | null) => rate((amount ?? 0) / (p.network_seconds || shown!.step_seconds), point.value);
        return { value: rate(point.value), more: '', both: [each(p.network_rx_bytes), each(p.network_tx_bytes)] };
      },
    },
    amount(t('Storage', 'Speicherplatz'), drawn.disk, live?.disk_bytes ?? drawn.disk.at(-1)?.value, disk),
  ];

  if (table) {
    const step = drawn.step < 3_600_000 ? t(`${drawn.step / 60_000} minutes`, `${drawn.step / 60_000} Minuten`) : t('one hour', 'eine Stunde');
    return (
      <Panel title={t('Measurements', 'Messwerte')} text={t(`Each line stands for ${step}.`, `Jede Zeile steht für ${step}.`)}>
        <Table
          label={t('Measurements', 'Messwerte')}
          rows={drawn.list.toReversed()}
          id={(p) => p.at}
          columns={[
            { name: t('Time', 'Zeit'), cell: (p) => time(p.at) },
            { name: 'CPU', end: true, cell: (p) => (p.cpu_percent === null ? '–' : percent((p.cpu_percent / (cores || 100)) * 100, 1)) },
            { name: 'RAM', end: true, cell: (p) => bytes(p.memory_bytes) },
            { name: t('Received', 'Empfangen'), end: true, cell: (p) => bytes(p.network_rx_bytes) },
            { name: t('Sent', 'Gesendet'), end: true, cell: (p) => bytes(p.network_tx_bytes) },
            { name: t('Storage', 'Speicherplatz'), end: true, cell: (p) => bytes(p.disk_bytes) },
          ]}
        />
      </Panel>
    );
  }

  return <Metrics metrics={metrics} from={drawn.from} to={drawn.to} step={drawn.step} stale={!data} />;
}
