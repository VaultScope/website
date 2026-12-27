import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type Lenis from 'lenis';

const NAV_HEIGHT = 72;
/** Space kept free below a section that was scrolled into view. */
const EDGE = 24;

let lenis: Lenis | null = null;

/** Smooth wheel scrolling while the landing page is mounted. Touch, keyboard and reduced-motion scrolling stay native. */
export function useSmoothScroll() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    let gone = false;
    import('lenis').then(({ default: LenisClass }) => {
      if (!gone) lenis = new LenisClass({ autoRaf: true, lerp: 0.12, allowNestedScroll: true });
    });
    return () => {
      gone = true;
      lenis?.destroy();
      lenis = null;
    };
  }, []);
}

/**
 * Scrolls to a section below the navbar and its `scroll-margin-top`. `nearest` moves only as far as
 * needed to see all of it and keeps the focus where it is; otherwise focus follows, like after
 * following a link.
 */
export function goTo(id: string, align: 'start' | 'nearest' = 'start') {
  const target = document.getElementById(id);
  if (!target) return;
  const box = target.getBoundingClientRect();
  const top = NAV_HEIGHT + (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
  const room = window.innerHeight - EDGE;
  let by = box.top - top;
  if (align === 'nearest') {
    if (box.top >= top && box.bottom <= room) return;
    if (box.top >= top) by = Math.min(by, box.bottom - room);
  } else {
    target.focus({ preventScroll: true });
  }
  if (lenis) {
    lenis.scrollTo(window.scrollY + by, { duration: 0.9, easing: (t) => 1 - (1 - t) ** 4 });
  } else {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: window.scrollY + by, behavior: calm ? 'instant' : 'smooth' });
  }
}

/**
 * Moves one shared highlight to the element marked `data-on` inside the container, by writing its
 * box to `--gx --gy --gw --gh`. The first position is set without a transition.
 */
export function useGlider<T extends HTMLElement>(active: unknown): RefObject<T | null> {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const place = () => {
      const on = box.querySelector<HTMLElement>('[data-on]');
      if (!on) return box.removeAttribute('data-glide');
      box.style.setProperty('--gx', `${on.offsetLeft}px`);
      box.style.setProperty('--gy', `${on.offsetTop}px`);
      box.style.setProperty('--gw', `${on.offsetWidth}px`);
      box.style.setProperty('--gh', `${on.offsetHeight}px`);
      if (!box.hasAttribute('data-glide')) {
        box.setAttribute('data-glide', 'set');
        requestAnimationFrame(() => requestAnimationFrame(() => box.getAttribute('data-glide') && box.setAttribute('data-glide', 'on')));
      }
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [active]);
  return ref;
}
