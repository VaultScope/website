import { useMemo, type KeyboardEvent, type PointerEvent } from 'react';
import { t } from '../../i18n/pair';
import { clock, shortDay, weekday } from '../../lib/format';
import { Pixels, useGrid, type Column } from './Pixels';

export interface Point {
  /** When it was measured, in ms. */
  at: number;
  value: number;
  /** What of it came in, or was written. It stands at the bottom in its own colour, the rest above. */
  first?: number;
}

interface ChartProps {
  /** What is measured and how it is doing, read out instead of the drawing. */
  label: string;
  points: Point[];
  /** The time it shows, in ms. */
  from: number;
  to: number;
  /** The time between two points. Where one is missing, the columns stay dark. */
  step: number;
  /** The top of the scale. */
  top: number;
  format: (value: number) => string;
  /** The time that is pointed at. The charts beside it show the same one. */
  at: number | null;
  onPoint: (at: number | null) => void;
}

const HOUR = 3_600_000;

const MARKS: [upTo: number, minutes: number, falls: (at: Date) => boolean, name: (at: Date) => string][] = [
  [2 * HOUR, 15, () => true, clock],
  [2 * 24 * HOUR, 60, (at) => at.getHours() % 6 === 0, clock],
  [10 * 24 * HOUR, 60, (at) => at.getHours() === 0, weekday],
  [Infinity, 60, (at) => at.getHours() === 0 && at.getDate() % 5 === 0, shortDay],
];

/** The times to write below the chart, as shares of its width: quarters of an hour, hours, weekdays or dates. */
function marks(from: number, to: number): { at: number; text: string }[] {
  const [, minutes, falls, name] = MARKS.find(([upTo]) => to - from <= upTo)!;
  const found = [];
  const next = new Date(from);
  next.setMinutes(Math.floor(next.getMinutes() / minutes) * minutes, 0, 0);
  for (next.setMinutes(next.getMinutes() + minutes); next.getTime() < to; next.setMinutes(next.getMinutes() + minutes)) {
    if (!falls(next)) continue;
    const at = (next.getTime() - from) / (to - from);
    if (at > 0.05 && at < 0.95) found.push({ at, text: name(next) });
  }
  return found;
}

/** Two points can stand a little further apart than usual before a gap shows. */
const LOOSE = 0.95;

/** What each column shows: the highest point of its time, or the closest one if there is none in it. */
export function columnsOf(points: Point[], from: number, to: number, step: number, cols: number): (Point | null)[] {
  const found: (Point | null)[] = Array(cols).fill(null);
  if (!cols) return found;
  const wide = (to - from) / cols;
  for (const p of points) {
    const i = Math.min(cols - 1, Math.floor((p.at - from) / wide));
    if (i >= 0 && (!found[i] || p.value > found[i].value)) found[i] = p;
  }
  let next = 0;
  return found.map((p, i) => {
    if (p) return p;
    const middle = from + (i + 0.5) * wide;
    while (next < points.length - 1 && points[next + 1].at <= middle) next++;
    const close = [points[next], points[next + 1]].filter((one) => one && Math.abs(one.at - middle) < step * LOOSE);
    return close.sort((one, other) => Math.abs(one.at - middle) - Math.abs(other.at - middle))[0] ?? null;
  });
}

/**
 * One value over time, as columns of pixels up to `top`. Pointing at it, touching it or the arrow
 * keys choose a time; what was measured then is written above the chart by whoever shows it.
 */
export function Chart({ label, points, from, to, step, top, format, at, onPoint }: ChartProps) {
  const [ref, grid] = useGrid<HTMLDivElement>();
  const { cols } = grid;
  const shown = useMemo(() => columnsOf(points, from, to, step, cols), [points, from, to, step, cols]);
  const columns = useMemo(
    () => shown.map((p): Column => p && (p.first === undefined ? [p.value / (top || 1)] : [p.first / (top || 1), (p.value - p.first) / (top || 1)])),
    [shown, top],
  );
  // Several columns show the same point if there are fewer points than columns.
  const stops = useMemo(() => [...new Set(shown.filter((p): p is Point => !!p))], [shown]);

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.max(0, Math.min(cols - 1, Math.floor((e.clientX - box.left) / grid.size)));
    onPoint((shown[i] ?? near(points, from + ((i + 0.5) / cols) * (to - from)))?.at ?? null);
  };
  const key = (e: KeyboardEvent) => {
    const now = at === null ? stops.length : stops.indexOf(near(stops, at)!);
    const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: stops.length - 1 }[e.key];
    if (e.key === 'Escape') onPoint(null);
    if (next === undefined) return;
    e.preventDefault();
    onPoint(stops[Math.max(0, Math.min(stops.length - 1, next))]?.at ?? null);
  };

  const chosen = at === null ? undefined : near(points, at);
  return (
    <div className="d-chart">
      <span className="d-top">{format(top)}</span>
      <div ref={ref} className="d-plot" tabIndex={0} role="img" aria-label={label} onPointerMove={point} onPointerDown={point} onPointerLeave={() => onPoint(null)} onKeyDown={key} onBlur={() => onPoint(null)}>
        <Pixels grid={grid} columns={columns} chosen={chosen && Math.max(0, Math.min(cols - 1, Math.floor(((chosen.at - from) / (to - from)) * cols)))} />
      </div>
      <div className="d-hours" aria-hidden="true">
        {marks(from, to).map((m) => <span key={m.at} style={{ left: `${m.at * 100}%` }}>{m.text}</span>)}
      </div>
    </div>
  );
}

/** The point that was measured closest to a time. */
export function near(points: Point[], at: number): Point | undefined {
  let best: Point | undefined;
  for (const p of points) if (!best || Math.abs(p.at - at) <= Math.abs(best.at - at)) best = p;
  return best;
}

const STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** A round top for a scale without a natural one, a little above the highest value. */
export function roundTop(highest: number, least: number, base: 10 | 1024 = 10): number {
  const v = Math.max(highest * 1.05, least);
  let size = 1;
  if (base === 1024) while (v / size >= 1000) size *= 1024;
  while (v / size >= 10) size *= 10;
  return (STEPS.find((s) => s * size >= v) ?? 10) * size;
}

/** What stands in place of a chart that has nothing to show yet. */
export const NoData = () => <p className="d-chart d-empty">{t('The first measurements show up here in a few minutes.', 'Die ersten Messwerte erscheinen hier in wenigen Minuten.')}</p>;
