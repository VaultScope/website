import { common } from './common';
import { nav } from './nav';
import { footer } from './footer';
import { gameServers } from './gameServers';
import { hardware } from './hardware';
import { home } from './home';
import { oneClick } from './oneClick';
import { about, aboutPage } from './about';
import { contact, contactPage } from './contact';
import { infrastructureOverview, infrastructureCloud, infrastructureDedicated, infrastructureManaged, sftp } from './infrastructure';
import { deploy } from './deploy';
import { pricing } from './pricing';
import { openSource, openSourcePage } from './openSource';
import { hosting } from './hosting';
import { waitlistForm } from './waitlistForm';

export const en = {
  common,
  nav,
  footer,
  hardware,
  home,
  oneClick,
  about,
  aboutPage,
  contact,
  contactPage,
  gameServers,
  infrastructureOverview,
  infrastructureCloud,
  infrastructureDedicated,
  infrastructureManaged,
  sftp,
  deploy,
  pricing,
  openSource,
  openSourcePage,
  hosting,
  waitlistForm,
};

export type Translations = typeof en;
