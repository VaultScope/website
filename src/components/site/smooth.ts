import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/** Movements that answer a change of the layout. Without them, it jumps. */

type Element = RefObject<HTMLElement | null>;

export const spring = { type: 'spring', stiffness: 380, damping: 36 } as const;

/** For rows, and what lies below them: they glide when the list changes, but not when a row opens its specs. */
export const glide = (list: string) => ({ layout: 'position', layoutDependency: list, transition: { ...spring, opacity: { duration: 0.25 } } }) as const;

const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function grow(box: HTMLElement, from: number, to: number) {
  if (Math.abs(from - to) < 2 || still()) return undefined;
  return box.animate([{ height: `${from}px`, overflow: 'clip' }, { height: `${to}px`, overflow: 'clip' }], { duration: 400, easing });
}

/** Whatever changes inside, the height of the outer element follows smoothly. */
export function useSmoothHeight(outer: Element, inner: Element) {
  useEffect(() => {
    const [box, content] = [outer.current, inner.current];
    if (!box?.animate || !content || typeof ResizeObserver === 'undefined') return;
    let [width, height] = [content.offsetWidth, content.offsetHeight];
    let run: Animation | undefined;
    // Runs before the changed content is painted for the first time.
    const watch = new ResizeObserver(() => {
      const from = run?.playState === 'running' ? box.offsetHeight : height;
      const resized = width !== content.offsetWidth;
      [width, height] = [content.offsetWidth, content.offsetHeight];
      if (resized) return;
      run?.cancel();
      run = grow(box, from, height);
    });
    watch.observe(content);
    return () => watch.disconnect();
  }, [outer, inner]);
}

/**
 * The same, but only for what changes along with `key`; everything else just fits. It starts before
 * framer-motion measures the new places, so rows further down can glide to theirs at the same time.
 */
export function useSmoothHeightOn(key: unknown, outer: Element, inner: Element) {
  const height = useRef(0);
  const run = useRef<Animation | undefined>(undefined);
  useEffect(() => {
    const content = inner.current;
    if (!content || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => { height.current = content.offsetHeight; });
    watch.observe(content);
    return () => watch.disconnect();
  }, [inner]);
  useLayoutEffect(() => {
    const [box, content] = [outer.current, inner.current];
    if (!box?.animate || !content || !height.current) return;
    const from = run.current?.playState === 'running' ? box.offsetHeight : height.current;
    height.current = content.offsetHeight;
    run.current?.cancel();
    run.current = grow(box, from, height.current);
  }, [key, outer, inner]);
}

/**
 * For children in lines that wrap. Call the result right before a change that moves them:
 * within their line they glide to the new place, and in another line they fade in.
 */
export function useGlide(parent: Element) {
  const before = useRef<[child: HTMLElement, x: number, y: number][]>([]);
  useLayoutEffect(() => {
    const moved = before.current.map(([child, x, y]) => [child, x - child.offsetLeft, y - child.offsetTop] as const).filter(([, x, y]) => x || y);
    before.current = [];
    if (!moved.length || still()) return;
    // Movements add up, so a new one never cuts off the one before.
    for (const [child, x, y] of moved) child.animate?.(y ? { opacity: [0, 1] } : { transform: [`translateX(${x}px)`, 'none'] }, { duration: 320, easing, composite: y ? 'replace' : 'add' });
  });
  return () => {
    before.current = [...(parent.current?.children ?? [])].map((child) => [child as HTMLElement, (child as HTMLElement).offsetLeft, (child as HTMLElement).offsetTop]);
  };
}
