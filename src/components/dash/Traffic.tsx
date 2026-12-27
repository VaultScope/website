import { Table2, ChartNoAxesColumn } from 'lucide-react';
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { t } from '../../i18n/pair';
import { bytes, day, shortDay } from '../../lib/format';
import { useData } from '../../lib/live';
import { serverPath } from '../../lib/server';
import { LoadError } from '../LoadError';
import { roundTop } from './Chart';
import { Panel, Table, Wait } from './index';
import { Both } from './Metrics';
import { Pixels, useGrid, type Column } from './Pixels';

interface Day {
  /** Such as `2026-12-27`. */
  day: string;
  received_bytes: number;
  sent_bytes: number;
}

const DAYS = 30;
const iso = (at: Date) => `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;

/** What went through a dedicated server on each of the last 30 days. */
export function Traffic({ id }: { id: string }) {
  const { data, error, reload } = useData<{ days: Day[] }>(`${serverPath(id)}/traffic`, { every: 600_000 });
  const [table, setTable] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const [ref, grid] = useGrid<HTMLDivElement>();
  const title = 'Traffic';

  const days = useMemo(() => {
    if (!data) return null;
    const known = new Map((data.days ?? []).map((d) => [d.day, d]));
    // A day is counted once it is over, so the last one is usually yesterday.
    const last = new Date();
    if (!known.has(iso(last))) last.setDate(last.getDate() - 1);
    return Array.from({ length: DAYS }, (_, i) => {
      const at = new Date(last);
      at.setDate(at.getDate() - (DAYS - 1 - i));
      const key = iso(at);
      return known.get(key) ?? { day: key, received_bytes: 0, sent_bytes: 0 };
    });
  }, [data]);

  const all = (d: Day) => d.received_bytes + d.sent_bytes;
  const top = days ? roundTop(Math.max(...days.map(all)), 1024 * 1024, 1024) : 1;
  const { cols } = grid;
  /** The day that a column belongs to. */
  const dayAt = (col: number) => Math.max(0, Math.min(DAYS - 1, Math.floor((col * DAYS) / cols)));
  // Between two days one column stays dark, unless there is no room for that.
  const columns: Column[] = Array.from({ length: days ? cols : 0 }, (_, col) => {
    const d = days![dayAt(col)];
    return cols >= 2 * DAYS && dayAt(col + 1) !== dayAt(col) || !all(d) ? null : [d.received_bytes / top, d.sent_bytes / top];
  });

  if (!days) return <Panel title={title}>{error ? <LoadError one what={t('the traffic', 'der Traffic')} onRetry={reload} /> : <Wait rows={1} height={150} what={t('Loading the traffic', 'Der Traffic wird geladen')} />}</Panel>;

  const of = chosen === null ? undefined : days[chosen];
  const received = of?.received_bytes ?? days.reduce((sum, d) => sum + d.received_bytes, 0);
  const sent = of?.sent_bytes ?? days.reduce((sum, d) => sum + d.sent_bytes, 0);
  const other = table ? t('Show as a chart', 'Als Diagramm anzeigen') : t('Show as a table', 'Als Tabelle anzeigen');

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setChosen(dayAt(Math.floor((e.clientX - box.left) / grid.size)));
  };
  const key = (e: KeyboardEvent) => {
    const now = chosen ?? DAYS;
    const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: DAYS - 1 }[e.key];
    if (e.key === 'Escape') setChosen(null);
    if (next === undefined) return;
    e.preventDefault();
    setChosen(Math.max(0, Math.min(DAYS - 1, next)));
  };

  return (
    <Panel
      title={title}
      text={of ? day(`${of.day}T12:00`) : t(`Last ${DAYS} days`, `Letzte ${DAYS} Tage`)}
      side={<button type="button" className="s-icon" aria-pressed={table} onClick={() => setTable(!table)} aria-label={other} title={other}>{table ? <ChartNoAxesColumn aria-hidden="true" /> : <Table2 aria-hidden="true" />}</button>}
    >
      {table ? (
        <Table
          label={title}
          rows={days.toReversed()}
          id={(d) => d.day}
          columns={[
            { name: t('Day', 'Tag'), cell: (d) => day(`${d.day}T12:00`) },
            { name: t('Received', 'Empfangen'), end: true, cell: (d) => bytes(d.received_bytes) },
            { name: t('Sent', 'Gesendet'), end: true, cell: (d) => bytes(d.sent_bytes) },
          ]}
        />
      ) : (
        <div className="d-metric d-days-chart">
          <p>
            <b>{bytes(received + sent)}</b> <Both values={[bytes(received), bytes(sent)]} />
          </p>
          <div className="d-chart">
            <span className="d-top">{bytes(top)}</span>
            <div ref={ref} className="d-plot" tabIndex={0} role="img" aria-label={t(`Traffic of the last ${DAYS} days: ${bytes(received)} received, ${bytes(sent)} sent`, `Traffic der letzten ${DAYS} Tage: ${bytes(received)} empfangen, ${bytes(sent)} gesendet`)} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setChosen(null)} onKeyDown={key} onBlur={() => setChosen(null)}>
              <Pixels grid={grid} columns={columns} chosen={chosen === null ? undefined : Math.floor((chosen * cols) / DAYS)} />
            </div>
            <div className="d-hours" aria-hidden="true">
              {days.map((d, i) => (i % 7 === 3 ? <span key={d.day} style={{ left: `${((i + 0.5) / DAYS) * 100}%` }}>{shortDay(`${d.day}T12:00`)}</span> : null))}
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
