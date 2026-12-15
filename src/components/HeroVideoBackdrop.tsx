import { useEffect, useRef, useState } from 'react';
import { canPlayHeroVideo, type HeroVideoMedia } from '../lib/heroVideo';

/** Runs `fn` once the page has loaded and the browser is idle, so the video never competes with it. */
function whenPageIsIdle(fn: () => void): () => void {
  let idleId: number | undefined;
  let timer: number | undefined;
  const schedule = () => {
    if (typeof window.requestIdleCallback === 'function') idleId = window.requestIdleCallback(fn, { timeout: 2500 });
    else timer = window.setTimeout(fn, 300);
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
  return () => {
    window.removeEventListener('load', schedule);
    if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
    if (timer !== undefined) window.clearTimeout(timer);
  };
}

/** Starts playback; a blocked or failed play leaves the poster showing, with no message. */
function tryPlay(video: HTMLVideoElement) {
  try {
    const result = video.play();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch {
    // Playback isn't possible here; the poster stays.
  }
}

/**
 * Looping background video for a hero, with no cost to the first paint. The poster (the
 * video's first frame) shows immediately at high priority. The video sits on top of it,
 * invisible, and only gets its sources after the page has loaded and the browser is idle. It
 * fades in once it is actually playing, so the switch from poster to video can't be seen. It
 * pauses while the hero is off screen. Fills its positioned parent; put content above it
 * with `relative`.
 */
export function HeroVideoBackdrop({ media, scrimClassName }: { media: HeroVideoMedia; scrimClassName?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  // Decided after mount, so the first render (and any pre-rendered HTML) is the poster alone.
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const inView = useRef(true);

  useEffect(() => {
    if (!canPlayHeroVideo()) return;
    setAllowed(true);
    return whenPageIsIdle(() => setLoading(true));
  }, []);

  // Sources are attached: load and start, if the hero is on screen.
  useEffect(() => {
    const video = videoRef.current;
    if (!loading || !video) return;
    // React doesn't always set the muted attribute, and browsers only autoplay muted video.
    video.muted = true;
    video.defaultMuted = true;
    video.load();
    if (inView.current) tryPlay(video);
  }, [loading]);

  // Pause while the hero is scrolled out of view; resume when it comes back.
  useEffect(() => {
    const root = rootRef.current;
    if (!allowed || !root || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      inView.current = entry.isIntersecting;
      const video = videoRef.current;
      if (!video || !loading) return;
      if (entry.isIntersecting) tryPlay(video);
      else video.pause();
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [allowed, loading]);

  return (
    <div ref={rootRef} aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <picture>
        <source srcSet={media.poster.avif} type="image/avif" />
        <img
          src={media.poster.webp}
          alt=""
          width={media.width}
          height={media.height}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </picture>

      {allowed && (
        <video
          ref={videoRef}
          aria-hidden="true"
          tabIndex={-1}
          autoPlay
          muted
          loop
          playsInline
          disablePictureInPicture
          preload={loading ? 'auto' : 'none'}
          width={media.width}
          height={media.height}
          onPlaying={() => setPlaying(true)}
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-500 ease-out ${
            playing ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {loading && (
            <>
              <source src={media.sources.webm} type='video/webm; codecs="vp9"' />
              <source src={media.sources.mp4} type="video/mp4" />
            </>
          )}
        </video>
      )}

      {scrimClassName && <div className={`absolute inset-0 ${scrimClassName}`} />}
    </div>
  );
}
