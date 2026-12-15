import { useEffect, useRef, type ReactNode } from 'react';
import type { Backdrop } from '../assets/backgrounds';

/**
 * A background picture that moves slower than the page: while the reader scrolls by `d`, the
 * picture moves by `d * (1 - speed)`. The movement eases towards its target each frame, so it
 * trails the scroll slightly instead of snapping. Readers who ask for reduced motion get a
 * still picture. Fills its positioned parent; put content above it with `relative`.
 */
export function ParallaxBackdrop({
  src,
  srcSet,
  speed = 0.4,
  overlayClassName = '',
}: {
  src: string;
  /** Smaller copies for narrow screens, as `url width` pairs (e.g. `/a-1280.webp 1280w`). */
  srcSet?: string;
  /** Share of the scroll the picture lags behind: 0 scrolls with the page, 1 stands still. */
  speed?: number;
  /** Classes for a tint over the picture, so text on top stays readable. */
  overlayClassName?: string;
}) {
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (!img || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const host = img.parentElement;
    let current = 0;
    let frame = 0;

    const target = () => {
      const rect = host?.getBoundingClientRect();
      // Only how far the backdrop has scrolled past the top of the viewport counts.
      return rect ? Math.max(0, -rect.top) * speed : 0;
    };

    const tick = () => {
      const goal = target();
      current += (goal - current) * 0.14;
      if (Math.abs(goal - current) < 0.1) current = goal;
      img.style.transform = `translate3d(0, ${current.toFixed(2)}px, 0)`;
      frame = current === goal ? 0 : requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [speed]);

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        // The picture spans the full width; the browser picks the smallest copy that is sharp enough.
        sizes={srcSet ? '100vw' : undefined}
        alt=""
        decoding="async"
        // Taller than the box, so the slower picture never shows a gap at the bottom.
        className="absolute inset-x-0 top-0 w-full h-[140%] object-cover object-center will-change-transform"
      />
      {overlayClassName && <div className={`absolute inset-0 ${overlayClassName}`} />}
    </div>
  );
}

/**
 * A brand hero band with a photo behind it that scrolls slower than the page. The photo is
 * tinted dark on the text side and fades into the page at the bottom.
 */
export function BackdropHeroSection({ backdrop, id, children }: { backdrop: Backdrop; id?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className="vs-band-brand relative isolate overflow-hidden py-20 md:py-32 md:min-h-[560px] flex items-center"
    >
      <ParallaxBackdrop
        src={backdrop.src}
        srcSet={backdrop.srcSet}
        overlayClassName="bg-[linear-gradient(90deg,rgba(9,5,24,0.92)_0%,rgba(9,5,24,0.72)_45%,rgba(9,5,24,0.25)_100%)] after:absolute after:inset-x-0 after:bottom-0 after:h-24 after:bg-[linear-gradient(to_bottom,transparent,var(--bg))]"
      />
      <div className="vs-container relative w-full">{children}</div>
    </section>
  );
}
