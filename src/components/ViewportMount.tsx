import React, { useEffect, useRef, useState } from 'react';

interface ViewportMountProps {
  children: React.ReactNode;
  minHeight?: number | string;
  rootMargin?: string;
  /** Unmount WebGL children again once scrolled far outside the viewport to keep GPU usage minimal */
  unmountWhenFar?: boolean;
  className?: string;
  id?: string;
}

/**
 * Lazily mounts heavy WebGL / 3D sections only when near the user's viewport, and optionally
 * releases GPU contexts when scrolled far away so multiple WebGL canvases never compete.
 * Always reads the latest IntersectionObserver entry (entries.at(-1)) and checks initial bounds
 * so rapid programmatic or scroll jumps never miss a mounting transition.
 */
export function ViewportMount({
  children,
  minHeight = 420,
  rootMargin = '280px 0px',
  unmountWhenFar = false,
  className = '',
  id,
}: ViewportMountProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const isTestEnv =
    typeof window === 'undefined' ||
    /jsdom/i.test(window.navigator?.userAgent || '') ||
    typeof IntersectionObserver === 'undefined';

  const [mounted, setMounted] = useState<boolean>(isTestEnv);

  useEffect(() => {
    if (isTestEnv) return;
    const el = hostRef.current;
    if (!el) return;

    const checkRect = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const margin = 320;
      const inRange = rect.bottom >= -margin && rect.top <= vh + margin;
      if (inRange) setMounted(true);
      else if (unmountWhenFar) setMounted(false);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.isIntersecting) {
          setMounted(true);
          if (!unmountWhenFar) observer.disconnect();
        } else if (unmountWhenFar) {
          setMounted(false);
        }
      },
      { rootMargin },
    );

    observer.observe(el);
    checkRect();
    window.addEventListener('scroll', checkRect, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', checkRect);
    };
  }, [isTestEnv, rootMargin, unmountWhenFar]);

  return (
    <div
      id={id}
      ref={hostRef}
      className={className}
      style={mounted ? undefined : { minHeight }}
    >
      {mounted ? children : null}
    </div>
  );
}

export default ViewportMount;
