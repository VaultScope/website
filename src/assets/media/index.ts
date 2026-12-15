// Landing page hero loop. Re-encoded from the original clip without audio:
// VP9 WebM (preferred), H.264 MP4 (fallback), and its first frame as the poster.
import type { HeroVideoMedia } from '../../lib/heroVideo';
import posterAvif from './hero-poster.avif';
import posterWebp from './hero-poster.webp';
import loopWebm from './hero-loop.webm';
import loopMp4 from './hero-loop.mp4';

export const LANDING_HERO_VIDEO: HeroVideoMedia = {
  poster: { avif: posterAvif, webp: posterWebp },
  sources: { webm: loopWebm, mp4: loopMp4 },
  width: 1280,
  height: 720,
};
