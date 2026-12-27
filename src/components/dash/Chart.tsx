import { useMemo, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { t } from '../../i18n/pair';
import { clock, shortDay, weekday } from '../../lib/format';

export interface Point {
  /** When it was measured, in ms. */
  at: number;
  value: number;
}

interface ChartProps {
  /** What is measured and how it is doing, read out instead of the drawing. */
  label: string;
  points: Point[];
  /** The time it shows, in ms. */
  from: number;
  to: number;
  /** The time between two points. Where one is missing, the line ends. */
  step: number;
  /** The top of the scale. */
  top: number;
  format: (value: number) => string;
  /** The time that is pointed at. The charts beside it show the same one. */
  at: number | null;
  onPoint: (at: number | null) => void;
}

const HOUR = 3_600_000;
const [W, H] = [1000, 100];

const MARKS: [upTo: number, minutes: number, falls: (at: Date) => boolean, name: (at: Date) => string][] = [
  [2 * HOUR, 15, () => true, clock],
  [2 * 24 * HOUR, 60, (at) => at.getHours() % 6 === 0, clock],
  [10 * 24 * HOUR, 60, (at) => at.getHours() === 0, weekday],
  [Infinity, 60, (at) => at.getHours() === 0 && at.getDate() % 5 === 0, shortDay],
];

/** The times to write below the line, as shares of its width: quarters of an hour, hours, weekdays or dates. */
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

/**
 * One value over time: a line over a light ground, up to `top`. Pointing at it, touching it or the
 * arrow keys choose a time; what was measured then is written above the chart by whoever shows it.
 */
export function Chart({ label, points, from, to, step, top, format, at, onPoint }: ChartProps) {
  const x = (time: number) => ((time - from) / (to - from)) * W;
  const y = (value: number) => H - (Math.min(value, top) / (top || 1)) * H;

  const { line, ground } = useMemo(() => {
    let line = '';
    let ground = '';
    let start = 0;
    points.forEach((p, i) => {
      const here = `${x(p.at).toFixed(1)} ${y(p.value).toFixed(2)}`;
      const first = !i || p.at - points[i - 1].at > step * 1.9;
      if (first) start = p.at;
      line += `${first ? 'M' : 'L'}${here}`;
      ground += `${first ? 'M' : 'L'}${here}`;
      const next = points[i + 1];
      if (!next || next.at - p.at > step * 1.9) ground += `L${x(p.at).toFixed(1)} ${H}L${x(start).toFixed(1)} ${H}Z`;
    });
    return { line, ground };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, from, to, step, top]);

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onPoint(near(points, from + ((e.clientX - box.left) / box.width) * (to - from))?.at ?? null);
  };
  const key = (e: KeyboardEvent) => {
    const now = at === null ? points.length : points.indexOf(near(points, at)!);
    const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: points.length - 1 }[e.key];
    if (e.key === 'Escape') onPoint(null);
    if (next === undefined) return;
    e.preventDefault();
    onPoint(points[Math.max(0, Math.min(points.length - 1, next))]?.at ?? null);
  };

  const chosen = at === null ? undefined : near(points, at);
  const last = points.at(-1);
  const dot = chosen ?? (last && to - last.at < step * 2 ? last : undefined);
  const share = (p: Point) => ({ '--x': `${x(p.at) / (W / 100)}%`, '--y': `${y(p.value)}%` }) as CSSProperties;
  return (
    <div className="d-chart">
      <div className="d-plot" tabIndex={0} role="img" aria-label={label} onPointerMove={point} onPointerDown={point} onPointerLeave={() => onPoint(null)} onKeyDown={key} onBlur={() => onPoint(null)}>
        <span className="d-top">{format(top)}</span>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <path className="fill" d={ground} />
          <path d={line} />
        </svg>
        {chosen && <i className="d-hair" style={share(chosen)} />}
        {dot && <i className="d-dot" style={share(dot)} />}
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
