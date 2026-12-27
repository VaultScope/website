import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import type Lenis from 'lenis';

/** Height of the sticky header plus some air. */
const HEADER = 76;

let lenis: Lenis | null = null;

/** Scrolls the page by some pixels, smoothly unless motion is reduced. */
export function scrollPage(by: number, duration = 0.6, done?: () => void) {
  // The start comes from the page itself: Lenis can lag behind the real position by a frame.
  const from = window.scrollY;
  const to = Math.max(0, from + by);
  if (lenis) {
    lenis.scrollTo(from, { immediate: true, force: true });
    lenis.scrollTo(to, { duration, easing: (t) => 1 - (1 - t) ** 4, onComplete: done });
  } else {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: to, behavior: calm ? 'instant' : 'smooth' });
    done?.();
  }
}

/** Scrolls to a part of the page, below the header. Focus follows, like after following a link. */
export function goTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return false;
  scrollPage(target.getBoundingClientRect().top - HEADER - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0), 1.1, () => {
    if (!target.matches('a, button, input, select, textarea, [tabindex]')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  });
  return true;
}

/**
 * Smooth wheel scrolling and links to a part of a page, for the public site. Touch, keyboard and
 * reduced-motion scrolling stay as the browser does them. `on` is false in the dashboard.
 */
export function useSmoothScroll(on: boolean) {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (!on) return;
    let gone = false;
    if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
      import('lenis').then(({ default: LenisClass }) => {
        if (!gone) lenis = new LenisClass({ autoRaf: true, lerp: 0.11, allowNestedScroll: true });
      });
    }
    // Plain links such as `#plans`: without this the browser would jump.
    const jump = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href^="#"]');
      if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const id = link.getAttribute('href')!.slice(1);
      if (!id || !goTo(id)) return;
      e.preventDefault();
      window.history.replaceState(window.history.state, '', `#${id}`);
    };
    document.addEventListener('click', jump);
    return () => {
      gone = true;
      document.removeEventListener('click', jump);
      lenis?.destroy();
      lenis = null;
    };
  }, [on]);

  // A new page starts at the top, or at the part its link names once that page is there.
  useEffect(() => {
    if (!on) return;
    lenis?.scrollTo(window.scrollY, { immediate: true, force: true });
    const id = decodeURIComponent(hash.slice(1));
    if (!id) return;
    let tries = 0;
    let timer = 0;
    const attempt = () => {
      if (!goTo(id) && ++tries < 30) timer = window.setTimeout(attempt, 60);
    };
    timer = window.setTimeout(attempt, 0);
    return () => window.clearTimeout(timer);
  }, [on, pathname, hash, key]);
}
