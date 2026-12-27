import { useLayoutEffect, useMemo, useState, type CSSProperties } from 'react';

/** The size of a pixel and the space between two, in CSS px. */
const CELL = 5;

/** A column of a chart: shares of its height, from the bottom up. Null where nothing was measured. */
export type Column = readonly number[] | null;

interface Grid {
  cols: number;
  rows: number;
  /** One pixel and its space. A whole number of pixels of the screen, at every zoom. */
  size: number;
  gap: number;
}

function gridOf(width: number, height: number, cell: number): Grid {
  const ratio = window.devicePixelRatio || 1;
  const size = Math.max(2, Math.round(cell * ratio)) / ratio;
  const gap = Math.max(1, Math.round(ratio)) / ratio;
  return { cols: Math.max(0, Math.floor((width + gap) / size)), rows: Math.max(1, Math.floor((height + gap) / size)), size, gap };
}

/** How many pixels fit into an element. Nothing is known until it is on the page. */
export function useGrid<T extends HTMLElement>(cell = CELL) {
  // Kept as state, because the element may come and go.
  const [el, ref] = useState<T | null>(null);
  const [grid, setGrid] = useState<Grid>({ cols: 0, rows: 1, size: cell, gap: 1 });
  useLayoutEffect(() => {
    if (!el) return;
    const measure = () =>
      setGrid((old) => {
        const now = gridOf(el.clientWidth, el.clientHeight, cell);
        return now.cols === old.cols && now.rows === old.rows && now.size === old.size ? old : now;
      });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [el, cell]);
  return [ref, grid] as const;
}

/** How many pixels of a column are lit for each of its parts. What was measured lights at least one, in the colour of the larger part. */
export function lit(column: readonly number[], rows: number): number[] {
  const sum = column.reduce((all, part) => all + part, 0);
  const height = Math.max(1, Math.min(rows, Math.round(sum * rows)));
  let so = 0;
  let below = 0;
  return column.map((part, i) => {
    so += part;
    const top = i === column.length - 1 ? height : Math.round(sum ? (height * so) / sum : height);
    const own = top - below;
    below = top;
    return own;
  });
}

/** Columns of square pixels. The drawing is one path for each part; the grid is laid over it. */
export function Pixels({ grid, columns, chosen }: { grid: Grid; columns: Column[]; chosen?: number }) {
  const { cols, rows, size, gap } = grid;
  const paths = useMemo(() => {
    const found: string[] = [];
    columns.forEach((column, x) => {
      if (!column) return;
      let y = rows;
      lit(column, rows).forEach((height, part) => {
        y -= height;
        if (height) found[part] = `${found[part] ?? ''}M${x} ${y}h1v${height}h-1z`;
      });
    });
    return found;
  }, [columns, rows]);
  if (!cols) return null;
  return (
    <div className="px" style={{ '--c': `${size}px`, '--g': `${gap}px`, width: cols * size, height: rows * size } as CSSProperties} aria-hidden="true">
      <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" shapeRendering="crispEdges">
        {chosen !== undefined && <rect className="at" x={chosen} y={0} width={1} height={rows} />}
        {paths.map((d, part) => <path key={part} data-part={part} d={d} />)}
      </svg>
    </div>
  );
}
