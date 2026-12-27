import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { dropPath, menuShape, NavDrop } from './NavDrop';

const edge = (at: number, speed = 0) => ({ at, speed, to: at });
/** Radius of the round ends in the order they are drawn: left, right, right, left. */
const ends = (path: string) => [...path.matchAll(/A([\d.]+)/g)].map((m) => Number(m[1]));

describe('NavDrop', () => {
  it('is a full pill at rest, thin at the end that is pulled along, and nothing without width', () => {
    expect(ends(dropPath(edge(10), edge(110)))).toEqual([21, 21, 21, 21]);
    const [back, front] = ends(dropPath(edge(10, 900), edge(150, 900)));
    expect(front).toBe(21);
    expect(back).toBeLessThan(15);
    expect(ends(dropPath(edge(60), edge(60)))).toEqual([0, 0, 0, 0]);
  });

  it('runs down first, then uncovers the menu from below the name to its full size', () => {
    const box = { left: -200, right: 900, top: 59, bottom: 400 };
    const at = (bottom: number, wide: number) => menuShape(edge(10), edge(110), bottom, wide, box);
    const inset = (clip: string) => [...clip.split('round')[0].matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1]));
    expect(at(50, 0).clip).toBe('inset(0px 50% 100%)');
    expect(inset(at(80, 0).clip)).toEqual([0, 790, 320, 210]);
    expect(at(400, 1).clip).toBe('inset(0px 0.00px 0.00px 0.00px round 40.00px 40.00px 40.00px 40.00px)');
    for (const { neck } of [at(50, 0), at(80, 0.3), at(400, 1)]) {
      expect(neck).toMatch(/^M10\.00 21H110\.00V/);
      expect(neck).not.toContain('NaN');
    }
  });

  it('keeps its copy of the labels away from screen readers and the page text', () => {
    const { container } = render(<NavDrop labels={['Hosting', 'Docs']} active={0} open={null} menu={{ current: null }} />);
    for (const part of container.children) expect(part).toHaveAttribute('aria-hidden', 'true');
    expect(container).toHaveTextContent(/^$/);
  });
});
