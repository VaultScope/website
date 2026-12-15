// Dashboard screenshots for the public product pages, cut with sharp from full-size PNG captures
// (kept out of the repo, so they don't ship with the site). Each view has a desktop capture (2560px
// window at 1x, cropped to the page content below the top bar) and a phone capture (440px screen at
// 3x). Width and height are in CSS pixels at natural size, so the pages can show them 1:1 and
// reserve their space before they load.
import overview from './overview.webp';
import overview1280 from './overview-1280.webp';
import overviewPhone from './overview-phone.webp';
import overviewPhone720 from './overview-phone-720.webp';
import vps from './vps.webp';
import vps1280 from './vps-1280.webp';
import vpsPhone from './vps-phone.webp';
import vpsPhone720 from './vps-phone-720.webp';
import dedicatedServers from './dedicated-servers.webp';
import dedicatedServers1280 from './dedicated-servers-1280.webp';
import dedicatedServersPhone from './dedicated-servers-phone.webp';
import dedicatedServersPhone720 from './dedicated-servers-phone-720.webp';
import dedicatedControls from './dedicated-controls.webp';
import dedicatedControls1280 from './dedicated-controls-1280.webp';
import dedicatedControlsPhone from './dedicated-controls-phone.webp';
import dedicatedControlsPhone720 from './dedicated-controls-phone-720.webp';
import ocdApps from './ocd-apps.webp';
import ocdApps1280 from './ocd-apps-1280.webp';
import ocdAppsPhone from './ocd-apps-phone.webp';
import ocdAppsPhone720 from './ocd-apps-phone-720.webp';
import ocdRuntime from './ocd-runtime.webp';
import ocdRuntime1280 from './ocd-runtime-1280.webp';
import ocdRuntimePhone from './ocd-runtime-phone.webp';
import ocdRuntimePhone720 from './ocd-runtime-phone-720.webp';
import ocdAddresses from './ocd-addresses.webp';
import ocdAddresses1280 from './ocd-addresses-1280.webp';
import ocdAddressesPhone from './ocd-addresses-phone.webp';
import ocdAddressesPhone720 from './ocd-addresses-phone-720.webp';
import ocdCompose from './ocd-compose.webp';
import ocdCompose1280 from './ocd-compose-1280.webp';
import ocdComposePhone from './ocd-compose-phone.webp';
import ocdComposePhone720 from './ocd-compose-phone-720.webp';
import gamesServers from './games-servers.webp';
import gamesServers1280 from './games-servers-1280.webp';
import gamesServersPhone from './games-servers-phone.webp';
import gamesServersPhone720 from './games-servers-phone-720.webp';
import gamesRuntime from './games-runtime.webp';
import gamesRuntime1280 from './games-runtime-1280.webp';
import gamesRuntimePhone from './games-runtime-phone.webp';
import gamesRuntimePhone720 from './games-runtime-phone-720.webp';
import sftp from './sftp.webp';
import sftp1280 from './sftp-1280.webp';
import sftpPhone from './sftp-phone.webp';
import sftpPhone720 from './sftp-phone-720.webp';
import sftpPresets from './sftp-presets.webp';

export interface ShotImage {
  src: string;
  srcSet: string;
  width: number;
  height: number;
}

export interface Screenshot {
  desktop: ShotImage;
  phone: ShotImage;
}

export const SCREENSHOTS = {
  "overview": {
    desktop: { src: overview, srcSet: `${overview1280} 1280w, ${overview} 1925w`, width: 1925, height: 1044 },
    phone: { src: overviewPhone, srcSet: `${overviewPhone720} 720w, ${overviewPhone} 1080w`, width: 440, height: 880 },
  },
  "vps": {
    desktop: { src: vps, srcSet: `${vps1280} 1280w, ${vps} 1925w`, width: 1925, height: 484 },
    phone: { src: vpsPhone, srcSet: `${vpsPhone720} 720w, ${vpsPhone} 1080w`, width: 440, height: 880 },
  },
  "dedicated-servers": {
    desktop: { src: dedicatedServers, srcSet: `${dedicatedServers1280} 1280w, ${dedicatedServers} 1925w`, width: 1925, height: 374 },
    phone: { src: dedicatedServersPhone, srcSet: `${dedicatedServersPhone720} 720w, ${dedicatedServersPhone} 1080w`, width: 440, height: 880 },
  },
  "dedicated-controls": {
    desktop: { src: dedicatedControls, srcSet: `${dedicatedControls1280} 1280w, ${dedicatedControls} 1925w`, width: 1925, height: 564 },
    phone: { src: dedicatedControlsPhone, srcSet: `${dedicatedControlsPhone720} 720w, ${dedicatedControlsPhone} 1080w`, width: 440, height: 880 },
  },
  "ocd-apps": {
    desktop: { src: ocdApps, srcSet: `${ocdApps1280} 1280w, ${ocdApps} 1925w`, width: 1925, height: 1054 },
    phone: { src: ocdAppsPhone, srcSet: `${ocdAppsPhone720} 720w, ${ocdAppsPhone} 1080w`, width: 440, height: 880 },
  },
  "ocd-runtime": {
    desktop: { src: ocdRuntime, srcSet: `${ocdRuntime1280} 1280w, ${ocdRuntime} 1925w`, width: 1925, height: 654 },
    phone: { src: ocdRuntimePhone, srcSet: `${ocdRuntimePhone720} 720w, ${ocdRuntimePhone} 1080w`, width: 440, height: 826 },
  },
  "ocd-addresses": {
    desktop: { src: ocdAddresses, srcSet: `${ocdAddresses1280} 1280w, ${ocdAddresses} 1925w`, width: 1925, height: 704 },
    phone: { src: ocdAddressesPhone, srcSet: `${ocdAddressesPhone720} 720w, ${ocdAddressesPhone} 1080w`, width: 440, height: 880 },
  },
  "ocd-compose": {
    desktop: { src: ocdCompose, srcSet: `${ocdCompose1280} 1280w, ${ocdCompose} 1925w`, width: 1925, height: 834 },
    phone: { src: ocdComposePhone, srcSet: `${ocdComposePhone720} 720w, ${ocdComposePhone} 1080w`, width: 440, height: 880 },
  },
  "games-servers": {
    desktop: { src: gamesServers, srcSet: `${gamesServers1280} 1280w, ${gamesServers} 1925w`, width: 1925, height: 504 },
    phone: { src: gamesServersPhone, srcSet: `${gamesServersPhone720} 720w, ${gamesServersPhone} 1080w`, width: 440, height: 880 },
  },
  "games-runtime": {
    desktop: { src: gamesRuntime, srcSet: `${gamesRuntime1280} 1280w, ${gamesRuntime} 1925w`, width: 1925, height: 529 },
    phone: { src: gamesRuntimePhone, srcSet: `${gamesRuntimePhone720} 720w, ${gamesRuntimePhone} 1080w`, width: 440, height: 880 },
  },
  "sftp": {
    desktop: { src: sftp, srcSet: `${sftp1280} 1280w, ${sftp} 1925w`, width: 1925, height: 454 },
    phone: { src: sftpPhone, srcSet: `${sftpPhone720} 720w, ${sftpPhone} 1080w`, width: 440, height: 880 },
  },
} satisfies Record<string, Screenshot>;

export type ScreenshotId = keyof typeof SCREENSHOTS;

/** Close-up of the SFTP "Configurations" menu with the FTHR client preset, at 1x (480x351). */
export const SFTP_PRESETS_CLOSE_UP = { src: sftpPresets, width: 480, height: 351 };
