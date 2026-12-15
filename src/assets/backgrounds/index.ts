// Hero background photos for the product pages. Each has a full-size copy (2720px) and a
// 1280px copy for phones; the browser picks the one that fits the screen. The 720px copies are
// for small cards (the landing page's product cards), via BACKDROP_CARDS.
import overview from './infra-overview.webp';
import overviewSmall from './infra-overview-1280.webp';
import dedicated from './rack-close-up.webp';
import dedicatedSmall from './rack-close-up-1280.webp';
import ocd from './ocd-server-3u.webp';
import ocdSmall from './ocd-server-3u-1280.webp';
import games from './game-server-close-up.webp';
import gamesSmall from './game-server-close-up-1280.webp';
import vps from './vps-server-inside.webp';
import vpsSmall from './vps-server-inside-1280.webp';
import sftp from './sftp-storage-close-up.webp';
import sftpSmall from './sftp-storage-close-up-1280.webp';
import overviewCard from './infra-overview-720.webp';
import dedicatedCard from './rack-close-up-720.webp';
import ocdCard from './ocd-server-3u-720.webp';
import gamesCard from './game-server-close-up-720.webp';
import vpsCard from './vps-server-inside-720.webp';
import sftpCard from './sftp-storage-close-up-720.webp';

export interface Backdrop {
  src: string;
  srcSet: string;
}

const backdrop = (full: string, small: string): Backdrop => ({
  src: full,
  srcSet: `${small} 1280w, ${full} 2720w`,
});

export const BACKDROPS = {
  overview: backdrop(overview, overviewSmall),
  dedicated: backdrop(dedicated, dedicatedSmall),
  ocd: backdrop(ocd, ocdSmall),
  games: backdrop(games, gamesSmall),
  vps: backdrop(vps, vpsSmall),
  sftp: backdrop(sftp, sftpSmall),
} as const;

/** The same photos sized for cards up to about 640px wide (720px and 1280px copies). */
export const BACKDROP_CARDS: Record<keyof typeof BACKDROPS, Backdrop> = {
  overview: { src: overviewCard, srcSet: `${overviewCard} 720w, ${overviewSmall} 1280w` },
  dedicated: { src: dedicatedCard, srcSet: `${dedicatedCard} 720w, ${dedicatedSmall} 1280w` },
  ocd: { src: ocdCard, srcSet: `${ocdCard} 720w, ${ocdSmall} 1280w` },
  games: { src: gamesCard, srcSet: `${gamesCard} 720w, ${gamesSmall} 1280w` },
  vps: { src: vpsCard, srcSet: `${vpsCard} 720w, ${vpsSmall} 1280w` },
  sftp: { src: sftpCard, srcSet: `${sftpCard} 720w, ${sftpSmall} 1280w` },
};
