/** Media for a hero background video (see HeroVideoBackdrop). */
export interface HeroVideoMedia {
  /** First frame of the video, shown at once and kept when the video doesn't play. */
  poster: { avif: string; webp: string };
  /** The loop, best format first. */
  sources: { webm: string; mp4: string };
  /** Size of the poster and video, so the browser knows the picture's shape before it loads. */
  width: number;
  height: number;
}

type NetworkInformationLike = { saveData?: boolean; effectiveType?: string };

/**
 * Whether this visitor should get the video at all. No for: reduced motion, data saver, a 2G
 * connection, or a screen under 768px wide. They keep the still poster.
 */
export function canPlayHeroVideo(): boolean {
  if (typeof window === 'undefined') return false;
  const media = (q: string) => window.matchMedia?.(q).matches ?? false;
  if (media('(prefers-reduced-motion: reduce)')) return false;
  if (!media('(min-width: 768px)')) return false;
  const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (connection?.saveData) return false;
  if (connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g') return false;
  return true;
}
