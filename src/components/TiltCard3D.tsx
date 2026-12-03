import React, { useRef, useCallback } from 'react';

interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
  featured?: boolean;
}

/**
 * Lightweight 3D perspective tilt + cursor-tracking radial spotlight card.
 * Uses CSS variables & direct DOM transform updates to avoid React re-renders on mousemove.
 */
export function TiltCard3D({ children, className = '', featured = false }: TiltCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width - 0.5;
    const py = y / rect.height - 0.5;
    const rotateY = px * 7;
    const rotateX = -py * 7;

    el.style.setProperty('--mx', `${x.toFixed(1)}px`);
    el.style.setProperty('--my', `${y.toFixed(1)}px`);
    el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(4px)`;
  }, []);

  const handleMouseLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms ease, box-shadow 220ms ease',
        transformStyle: 'preserve-3d',
      }}
      className={`group relative overflow-hidden backdrop-blur-md transition-colors ${
        featured
          ? 'border-[#B07BFF]/45 bg-[linear-gradient(155deg,rgba(124,58,237,0.14)_0%,rgba(17,11,29,0.78)_62%)] shadow-[0_18px_44px_-18px_rgba(124,58,237,0.52),inset_0_1px_0_rgba(220,208,255,0.22)]'
          : 'bg-[linear-gradient(160deg,rgba(255,255,255,0.03)_0%,rgba(17,11,29,0.72)_58%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]'
      } ${className}`}
    >
      {/* Cursor-tracking purple-lavender optical spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(176, 123, 255, 0.16), rgba(56, 189, 248, 0.04) 45%, transparent 72%)',
        }}
      />
      <div className="relative z-10 h-full flex flex-col justify-between gap-4">{children}</div>
    </div>
  );
}
