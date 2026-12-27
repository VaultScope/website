import type { CSSProperties, ReactNode } from 'react';

/** Pictures of 13 x 9 square pixels. */
const PICTURES = {
  mail: `
    #############
    ##.........##
    #.#.......#.#
    #..#.....#..#
    #...#...#...#
    #....#.#....#
    #.....#.....#
    #...........#
    #############`,
  check: `
    ...........##
    ..........###
    .........###.
    ##......###..
    ###....###...
    .###..###....
    ..######.....
    ...####......
    ....##.......`,
  expired: `
    #########....
    .#.....#.....
    .#######.....
    ..#####......
    ....#........
    ..#.#.#......
    .#..#..#.....
    .#.###.#.....
    #########....`,
  offline: `
    .............
    ..###...###..
    ..#####..##..
    ..###...###..
    #####...#####
    ..###...###..
    ..#####..##..
    ..###...###..
    .............`,
  lock: `
    ...#####.....
    ..##...##....
    ..#.....#....
    ..#.....#....
    ###########..
    #####.#####..
    #####.#####..
    ###########..
    ###########..`,
  key: `
    .............
    .#####.......
    ##...##......
    #.....#......
    #.....#######
    #.....#..#.##
    ##...##..#.##
    .#####.......
    .............`,
  /* A chain link, between two logos */
  open: `
    .............
    .............
    .####...####.
    #...........#
    #..#.#.#.#..#
    #...........#
    .####...####.
    .............
    .............`,
  linked: `
    .............
    .............
    .#####.#####.
    #...........#
    #..#######..#
    #...........#
    .#####.#####.
    .............
    .............`,
  broken: `
    .............
    .....#.......
    .###...#.###.
    #...........#
    #...........#
    #...........#
    .###.#...###.
    .......#.....
    .............`,
};
export type Picture = keyof typeof PICTURES;

/** Where a picture has its pixels, column by column: so they don't move far when the picture changes. */
const CELLS = Object.fromEntries(
  Object.entries(PICTURES).map(([name, rows]) => [
    name,
    rows.trim().split(/\s+/).flatMap((row, y) => [...row].flatMap((cell, x) => (cell === '#' ? [[x, y]] : []))).sort((a, b) => a[0] - b[0] || a[1] - b[1]),
  ]),
) as Record<Picture, number[][]>;
const COUNT = Math.max(...Object.values(CELLS).map((cells) => cells.length));

/**
 * The violet head of a panel, with a picture of square pixels. When the picture changes, the same pixels move to
 * their new places. While something is running, pixels rise behind it, as they do in the buttons.
 */
export function PixelMark({ picture, busy, before, after }: { picture: Picture; busy?: boolean; before?: ReactNode; after?: ReactNode }) {
  const cells = CELLS[picture];
  return (
    <div className="s-mark" data-busy={busy ? '' : undefined} aria-hidden="true">
      {before}
      <svg viewBox="0 0 13 9" shapeRendering="crispEdges">
        {Array.from({ length: COUNT }, (_, i) => {
          const [x, y] = cells[Math.floor((i * cells.length) / COUNT)];
          return <rect key={i} width="1" height="1" style={{ transform: `translate(${x}px, ${y}px)`, '--i': i } as CSSProperties} />;
        })}
      </svg>
      {after}
    </div>
  );
}
