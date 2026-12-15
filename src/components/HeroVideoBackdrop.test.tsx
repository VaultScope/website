import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroVideoBackdrop } from './HeroVideoBackdrop';
import { canPlayHeroVideo, type HeroVideoMedia } from '../lib/heroVideo';

const MEDIA: HeroVideoMedia = {
  poster: { avif: '/p.avif', webp: '/p.webp' },
  sources: { webm: '/v.webm', mp4: '/v.mp4' },
  width: 1280,
  height: 720,
};

/** Desktop by default; pass the media queries that should match. */
function setMedia(matching: string[]) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: matching.includes(query),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function setConnection(connection: { saveData?: boolean; effectiveType?: string } | undefined) {
  Object.defineProperty(navigator, 'connection', { value: connection, configurable: true });
}

describe('canPlayHeroVideo', () => {
  afterEach(() => setConnection(undefined));

  it('allows a desktop visitor on a normal connection', () => {
    setMedia(['(min-width: 768px)']);
    expect(canPlayHeroVideo()).toBe(true);
  });

  it('keeps the poster for reduced motion, narrow screens, data saver and 2G', () => {
    setMedia(['(min-width: 768px)', '(prefers-reduced-motion: reduce)']);
    expect(canPlayHeroVideo()).toBe(false);

    setMedia([]);
    expect(canPlayHeroVideo()).toBe(false);

    setMedia(['(min-width: 768px)']);
    setConnection({ saveData: true });
    expect(canPlayHeroVideo()).toBe(false);
    setConnection({ effectiveType: '2g' });
    expect(canPlayHeroVideo()).toBe(false);
    setConnection({ effectiveType: 'slow-2g' });
    expect(canPlayHeroVideo()).toBe(false);
    setConnection({ effectiveType: '4g' });
    expect(canPlayHeroVideo()).toBe(true);
  });
});

describe('HeroVideoBackdrop', () => {
  let play: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    play = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play as unknown as () => Promise<void>);
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows the poster at high priority straight away', () => {
    setMedia([]);
    const { container } = render(<HeroVideoBackdrop media={MEDIA} />);
    const img = container.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/p.webp');
    expect(img.getAttribute('fetchpriority')).toBe('high');
    expect(img.getAttribute('loading')).toBe('eager');
    expect(container.querySelector('source[type="image/avif"]')?.getAttribute('srcset')).toBe('/p.avif');
  });

  it('never mounts the video when the visitor should keep the poster', () => {
    setMedia(['(min-width: 768px)', '(prefers-reduced-motion: reduce)']);
    const { container } = render(<HeroVideoBackdrop media={MEDIA} />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(container.querySelector('video')).toBeNull();
  });

  it('attaches the sources only once the page is idle, and fades in when playing', () => {
    setMedia(['(min-width: 768px)']);
    const { container } = render(<HeroVideoBackdrop media={MEDIA} />);
    const video = container.querySelector('video')!;
    expect(video).not.toBeNull();
    expect(video.getAttribute('preload')).toBe('none');
    expect(video.querySelectorAll('source')).toHaveLength(0);
    expect(video.className).toContain('opacity-0');

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(Array.from(video.querySelectorAll('source')).map((s) => s.getAttribute('src'))).toEqual(['/v.webm', '/v.mp4']);
    expect(video.getAttribute('preload')).toBe('auto');
    expect(video.muted).toBe(true);
    expect(play).toHaveBeenCalled();

    fireEvent.playing(video);
    expect(video.className).toContain('opacity-100');
  });

  it('keeps the poster quietly when autoplay is blocked', () => {
    setMedia(['(min-width: 768px)']);
    play.mockRejectedValue(new DOMException('blocked', 'NotAllowedError'));
    const { container } = render(<HeroVideoBackdrop media={MEDIA} />);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    const video = container.querySelector('video')!;
    expect(video.className).toContain('opacity-0');
    expect(container.querySelector('button')).toBeNull();
  });
});
