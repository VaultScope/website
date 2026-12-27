import { ArrowDown, ArrowUp } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { day, time } from '../../lib/format';
import { Chart, near, NoData, type Point } from './Chart';

export interface Metric {
  name: string;
  points: Point[];
  top: number;
  format: (value: number) => string;
  /** What stands above the chart, now or at the time that is pointed at. `both` are its two parts, in and out. */
  read: (at: number | null) => { value: string; more: string; both?: [string, string] };
  /** Beside its name, while no time is pointed at. */
  aside?: string;
  /** What its two parts are called, if not received and sent. */
  ways?: [string, string];
}

export const highest = (points: Point[]) => points.reduce((most, p) => Math.max(most, p.value), 0);
export const readAt = (points: Point[], time: number | null) => (time === null ? undefined : near(points, time)?.value);

/** The measured values of a list, without the gaps. */
export function pointsOf<T extends { time: number }>(list: T[], value: (p: T) => number | null | undefined, first?: (p: T) => number): Point[] {
  return list.flatMap((p) => {
    const v = value(p);
    return v === null || v === undefined || !Number.isFinite(v) ? [] : [{ at: p.time, value: v, ...(first && { first: first(p) }) }];
  });
}

/** What was loaded before stays, a little paler, until the other period is there. */
export function useKept<T>(data: T | undefined): T | undefined {
  const before = useRef<T | undefined>(undefined);
  if (data) before.current = data;
  return data ?? before.current;
}

/** Received and sent, with arrows in the colours of the chart. */
export const Both = ({ values: [received, sent], in: arrived = t('received', 'empfangen'), out = t('sent', 'gesendet') }: { values: [string, string]; in?: string; out?: string }) => (
  <span className="d-both">
    <ArrowDown role="img" aria-hidden={undefined} aria-label={arrived} />{received}
    <ArrowUp role="img" aria-hidden={undefined} aria-label={out} />{sent}
  </span>
);

interface Props {
  metrics: Metric[];
  /** The time all of them show, in ms, and that between two points. */
  from: number;
  to: number;
  step: number;
  stale?: boolean;
  /** More cards in the same row. */
  children?: ReactNode;
}

/** Charts side by side. Pointing at one of them reads all of them at that time. */
export function Metrics({ metrics, from, to, step, stale, children }: Props) {
  const [at, setAt] = useState<number | null>(null);
  return (
    <div className="d-metrics" data-stale={stale || undefined}>
      {metrics.map((m) => {
        const now = m.read(at);
        const point = at === null ? undefined : near(m.points, at);
        return (
          <section key={m.name} className="d-panel d-metric" aria-label={m.name}>
            <header>
              <h2>{m.name}</h2>
              {point ? <span>{step >= 86_400_000 ? day(point.at) : time(point.at)}</span> : m.aside && <span>{m.aside}</span>}
            </header>
            <p>
              <b>{now.value}</b>{' '}
              {now.both ? <Both values={now.both} in={m.ways?.[0]} out={m.ways?.[1]} /> : <span title={now.more}>{now.more}</span>}
            </p>
            {m.points.length > 1 ? (
              <Chart label={`${m.name}: ${m.read(null).value} ${m.read(null).more}`} points={m.points} from={from} to={to} step={step} top={m.top} format={m.format} at={at} onPoint={setAt} />
            ) : (
              <NoData />
            )}
          </section>
        );
      })}
      {children}
    </div>
  );
}
