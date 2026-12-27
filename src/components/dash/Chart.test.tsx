import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Chart, columnsOf, type Point } from './Chart';
import { lit } from './Pixels';

describe('Columns of pixels', () => {
  it('light at least one pixel, and never more than there are', () => {
    expect(lit([0], 20)).toEqual([1]);
    expect(lit([0.5], 20)).toEqual([10]);
    expect(lit([1.4], 20)).toEqual([20]);
  });

  it('share the height between what came in and what went out', () => {
    expect(lit([0.25, 0.5], 20)).toEqual([5, 10]);
    // Too little for two pixels: the one shows the larger part.
    expect(lit([0.001, 0.009], 20)).toEqual([0, 1]);
    expect(lit([0.009, 0.001], 20)).toEqual([1, 0]);
  });

  it('show the highest point of their time, so that no peak is lost', () => {
    const points = [1, 9, 2, 3].map((value, i) => ({ at: i * 10, value }));
    expect(columnsOf(points, 0, 40, 10, 2).map((p) => p?.value)).toEqual([9, 3]);
  });

  it('repeat a point where there are more columns than points, and stay dark in a gap', () => {
    const points = [{ at: 0, value: 1 }, { at: 10, value: 2 }, { at: 60, value: 3 }];
    expect(columnsOf(points, 0, 70, 10, 14).map((p) => p?.value ?? null)).toEqual([1, 2, 2, 2, null, null, null, null, null, null, 3, 3, 3, 3]);
  });
});

describe('Chart', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reads the time that is pointed at, and by the arrow keys', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(50);
    const points: Point[] = Array.from({ length: 20 }, (_, i) => ({ at: i * 10, value: i, first: i / 2 }));
    const onPoint = vi.fn();
    const { container } = render(<Chart label="CPU" points={points} from={0} to={200} step={10} top={20} format={String} at={null} onPoint={onPoint} />);
    const plot = screen.getByRole('img', { name: 'CPU' });
    expect(container.querySelectorAll('path')).toHaveLength(2);
    fireEvent.pointerMove(plot, { clientX: 52 });
    expect(onPoint).toHaveBeenLastCalledWith(100);
    fireEvent.keyDown(plot, { key: 'ArrowLeft' });
    expect(onPoint).toHaveBeenLastCalledWith(190);
    fireEvent.keyDown(plot, { key: 'Escape' });
    expect(onPoint).toHaveBeenLastCalledWith(null);
  });
});
