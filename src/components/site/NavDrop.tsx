import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/** Height of the navigation links, in px. */
const HEIGHT = 42;

/** A value that swings to its goal. */
interface Spring {
  at: number;
  speed: number;
  to: number;
}
const spring = (at = 0): Spring => ({ at, speed: 0, to: at });

/** The menu below, measured from the top left of the navigation. */
interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The edge in front hurries, the one behind follows: that stretches the drop. */
const FRONT = [420, 34];
const BACK = [190, 25];
/** Running down into the menu, and spreading to its sides. */
const DOWN = [330, 34];
const WIDE = [240, 29];

const n = (v: number) => v.toFixed(2);

/** The drop around a name: round at both ends, thinner where it is still being pulled along. */
function ends(left: Spring, right: Spring) {
  const thin = (pull: number) => (HEIGHT / 2) * (1 - 0.62 * Math.min(1, Math.max(0, pull) / 1100));
  const [a, b] = [thin(left.speed), thin(-right.speed)];
  const fit = Math.min(1, Math.max(0, right.at - left.at) / (a + b));
  return [a * fit, b * fit];
}

export function dropPath(left: Spring, right: Spring): string {
  const [a, b] = ends(left, right);
  const [x1, x2, y] = [left.at + a, right.at - b, HEIGHT / 2];
  const mid = (x1 + x2) / 2;
  return (
    `M${n(left.at)} ${y}A${n(a)} ${n(a)} 0 0 1 ${n(x1)} ${n(y - a)}C${n(mid)} ${n(y - a)} ${n(mid)} ${n(y - b)} ${n(x2)} ${n(y - b)}A${n(b)} ${n(b)} 0 0 1 ${n(right.at)} ${y}` +
    `A${n(b)} ${n(b)} 0 0 1 ${n(x2)} ${n(y + b)}C${n(mid)} ${n(y + b)} ${n(mid)} ${n(y + a)} ${n(x1)} ${n(y + a)}A${n(a)} ${n(a)} 0 0 1 ${n(left.at)} ${y}Z`
  );
}

const HIDDEN = 'inset(0px 50% 100%)';

/**
 * What joins the drop to the menu: the neck from the drop down to the menu, with a soft shoulder on
 * both sides, and the part of the menu that shows so far. First the neck runs down to `bottom`, then
 * the menu spreads from below it to both sides (`wide`, 0 to 1). The menu has its own violet ground,
 * so its content can never stand on the page without it.
 */
export function menuShape(left: Spring, right: Spring, bottom: number, wide: number, box: Box): { neck: string; clip: string } {
  const [l, r, y] = [left.at, right.at, HEIGHT / 2];
  const below = bottom - box.top;
  if (below <= 0) {
    const end = Math.max(0, Math.min(y, (r - l) / 2, bottom - y));
    return { neck: `M${n(l)} ${y}H${n(r)}V${n(bottom - end)}A${n(end)} ${n(end)} 0 0 1 ${n(r - end)} ${n(bottom)}H${n(l + end)}A${n(end)} ${n(end)} 0 0 1 ${n(l)} ${n(bottom - end)}Z`, clip: HIDDEN };
  }
  const spread = Math.min(1, Math.max(0, wide)) * Math.min(1, below / 60);
  const [x1, x2] = [l - (l - box.left) * spread, r + (box.right - r) * spread];
  const round = Math.min(HEIGHT / 2 + 19 * spread, (x2 - x1) / 2, below);
  const corner = (room: number) => {
    const flare = Math.max(0, Math.min(28, room / 2, box.top - y));
    return [flare, Math.max(0, Math.min(40, room - flare, below - round))];
  };
  const [[fr, cr], [fl, cl]] = [corner(x2 - r), corner(l - x1)];
  const top = box.top;
  return {
    // One pixel into the menu, so that no seam shows between the two.
    neck: `M${n(l)} ${y}H${n(r)}V${n(top - fr)}Q${n(r)} ${n(top)} ${n(r + fr)} ${n(top)}V${n(top + 1)}H${n(l - fl)}V${n(top)}Q${n(l)} ${n(top)} ${n(l)} ${n(top - fl)}Z`,
    clip: `inset(0px ${n(box.right - x2)}px ${n(box.bottom - bottom)}px ${n(x1 - box.left)}px round ${n(cl)}px ${n(cr)}px ${n(round)}px ${n(round)}px)`,
  };
}

interface Props {
  labels: string[];
  /** Index of the label the drop covers, or -1 for none. */
  active: number;
  /** The open menu, or null. */
  open: string | null;
  /** The panel of that menu: it is uncovered from the drop to its full size. */
  menu: RefObject<HTMLElement | null>;
}

/**
 * The violet drop behind the navigation, which runs down into the open menu. On top lies a second,
 * white copy of the labels, cut to the drop, so each letter changes exactly at the edge.
 */
export function NavDrop({ labels, active, open, menu }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const drop = useRef<SVGPathElement>(null);
  const neck = useRef<SVGPathElement>(null);
  /** The menu that has grown so far. A new one starts again at the drop. */
  const grown = useRef<HTMLElement | null>(null);
  const left = useRef(spring());
  const right = useRef(spring());
  const bottom = useRef(spring(HEIGHT));
  const wide = useRef(spring());
  const box = useRef<Box>({ left: 0, right: 0, top: HEIGHT, bottom: HEIGHT });
  const frame = useRef(0);
  const now = useRef({ active, open });
  const placed = useRef(false);
  const names = labels.join('|');

  const move = useRef((jump: boolean) => {
    window.cancelAnimationFrame(frame.current);
    if (now.current.open && !menu.current) {
      // A menu that opens from nothing is only in the page once this render is through.
      frame.current = window.requestAnimationFrame(() => {
        if (menu.current) move.current(jump);
      });
      return;
    }
    const [l, r, down, side] = [left.current, right.current, bottom.current, wide.current];
    const all = [l, r, down, side];
    const content = now.current.open ? menu.current : null;
    const draw = () => {
      const path = dropPath(l, r);
      if (row.current) row.current.style.clipPath = `path('${path}')`;
      drop.current?.setAttribute('d', path);
      if (!content) return;
      const shape = menuShape(l, r, down.at, side.at, box.current);
      neck.current?.setAttribute('d', shape.neck);
      content.style.clipPath = shape.clip;
    };
    // Without a menu the neck fades where it is, together with the menu, and only the drop moves on.
    neck.current?.toggleAttribute('data-off', !content);
    const label = row.current?.children[now.current.active] as HTMLElement | undefined;
    const fresh = r.at - l.at < HEIGHT;
    if (label) {
      // Coming from nothing, it grows out of the middle of the label.
      if (r.at - l.at < 1) l.at = r.at = label.offsetLeft + label.offsetWidth / 2;
      [l.to, r.to] = [label.offsetLeft, label.offsetLeft + label.offsetWidth];
    } else {
      l.to = r.to = (l.to + r.to) / 2;
    }
    if (content && row.current) {
      if (grown.current !== content) {
        grown.current = content;
        Object.assign(down, { at: HEIGHT, speed: 0 });
        Object.assign(side, { at: 0, speed: 0 });
      }
      const [from, to] = [row.current.getBoundingClientRect(), content.getBoundingClientRect()];
      box.current = { left: to.left - from.left, right: to.right - from.left, top: to.top - from.top, bottom: to.bottom - from.top };
      [down.to, side.to] = [box.current.bottom, 1];
    } else {
      [down.to, side.to] = [down.at, side.at];
    }
    const settle = () => all.forEach((s) => Object.assign(s, { at: s.to, speed: 0 }));
    if (jump || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      settle();
      draw();
      return;
    }
    const forward = l.to + r.to > l.at + r.at;
    const same = Math.abs(l.to + r.to - l.at - r.at) < 2;
    const pace = [same || !forward ? FRONT : BACK, same || forward ? FRONT : BACK, DOWN, WIDE];
    let waiting = down.at <= HEIGHT;
    let last = performance.now();
    const step = (time: number) => {
      // Small steps keep the movement the same on every screen, also after a dropped frame.
      let rest = Math.min(0.05, Math.max(0, time - last) / 1000);
      last = time;
      for (; rest > 0; rest -= 0.004) {
        const dt = Math.min(0.004, rest);
        // The neck only starts once the drop has reached its name.
        waiting &&= Math.max(Math.abs(l.to - l.at), Math.abs(r.to - r.at)) > 16;
        all.forEach((s, i) => {
          if (waiting && i > 1) return;
          s.speed += (pace[i][0] * (s.to - s.at) - pace[i][1] * s.speed) * dt;
          s.at += s.speed * dt;
        });
        // Turning round in the middle, the ends must not pass each other.
        if (label && r.at - l.at < HEIGHT) {
          const [mid, speed] = [(l.at + r.at) / 2, (l.speed + r.speed) / 2];
          if (r.to - l.to >= HEIGHT && !fresh) {
            Object.assign(l, { at: mid - HEIGHT / 2, speed });
            Object.assign(r, { at: mid + HEIGHT / 2, speed });
          }
        }
      }
      const still = [l, r, down].every((s) => Math.abs(s.to - s.at) < 0.1 && Math.abs(s.speed) < 2) && Math.abs(side.to - side.at) < 0.001;
      if (still) settle();
      else frame.current = window.requestAnimationFrame(step);
      draw();
    };
    frame.current = window.requestAnimationFrame(step);
  });

  useLayoutEffect(() => {
    now.current = { active, open };
    move.current(!placed.current);
    placed.current = true;
  }, [active, open]);

  // Other widths: another language, the web font, the window.
  useEffect(() => {
    const place = () => move.current(true);
    place();
    void document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place);
      window.cancelAnimationFrame(frame.current);
    };
  }, [names]);

  return (
    <>
      <svg className="s-drop-shape" aria-hidden="true">
        <path ref={neck} className="neck" />
        <path ref={drop} />
      </svg>
      <div ref={row} className="s-drop" aria-hidden="true">
        {labels.map((label) => <span key={label} className="s-nav-link" data-label={label} />)}
      </div>
    </>
  );
}
