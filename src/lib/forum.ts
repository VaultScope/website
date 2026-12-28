import { t } from '../i18n/pair';

/** What the forum's pages share. The API side is `routes/storefront/forum.rs`. */

export const FORUM = '/storefront/forum';
export const FORUM_PAGE = '/resources/forum';

/** As the API checks them. */
export const TITLE = { min: 5, max: 140 };
export const BODY_MAX = 10_000;
export const POSTS_PER_PAGE = 50;

export interface Author {
  /** `null` once the account is closed. */
  username: string | null;
  team: boolean;
}

export interface Thread {
  slug: string;
  category: string;
  title: string;
  author: Author;
  replies: number;
  solved: boolean;
  locked: boolean;
  created_at: string;
  last_activity_at: string;
}

export interface Overview {
  categories: { category: string; threads: number; replies: number }[];
  latest: Thread[];
}

export interface ThreadPage {
  items: Thread[];
  total: number;
  page: number;
  pages: number;
}

export interface Post {
  id: string;
  author: Author;
  body: string;
  /** The post that opened the discussion. */
  opening: boolean;
  solution: boolean;
  mine: boolean;
  created_at: string;
  edited_at: string | null;
}

export interface FullThread {
  slug: string;
  category: string;
  title: string;
  author: Author;
  locked: boolean;
  /** Opened by whoever reads it. */
  mine: boolean;
  solution_post_id: string | null;
  replies: number;
  people: number;
  created_at: string;
  last_activity_at: string;
  posts: Post[];
  page: number;
  pages: number;
}

export interface Category {
  slug: string;
  name: string;
  text: string;
}

/** The categories in the reader's language. The slugs are part of the addresses, and the API knows them. */
export const categories = (): Category[] => [
  { slug: 'infrastructure', name: t('Infrastructure', 'Infrastruktur'), text: t('VPS, dedicated servers, virtualisation and operating systems.', 'VPS, dedizierte Server, Virtualisierung und Betriebssysteme.') },
  { slug: 'storage', name: t('Storage', 'Speicher'), text: t('SFTP, ZFS, and backups with Borg or Restic.', 'SFTP, ZFS und Backups mit Borg oder Restic.') },
  { slug: 'networking', name: t('Networking', 'Netzwerk'), text: t('IPv4, IPv6, WireGuard, DNS and firewalls.', 'IPv4, IPv6, WireGuard, DNS und Firewalls.') },
  { slug: 'operations', name: t('Operations', 'Betrieb'), text: t('Running apps and game servers: updates, monitoring and tuning.', 'Apps und Gameserver betreiben: Updates, Monitoring und Tuning.') },
  { slug: 'security', name: t('Security', 'Sicherheit'), text: t('Sign-in, SSH keys, access rights and data protection.', 'Anmeldung, SSH-Schlüssel, Zugriffsrechte und Datenschutz.') },
  { slug: 'automation', name: t('API and automation', 'API und Automatisierung'), text: t('The VaultScope API, MCP, scripts and deployments.', 'Die VaultScope-API, MCP, Skripte und Deployments.') },
  { slug: 'feedback', name: t('Feedback and ideas', 'Feedback und Ideen'), text: t('What’s missing at VaultScope, and what we should build next.', 'Was Ihnen bei VaultScope fehlt und was wir als Nächstes bauen sollten.') },
];

export const categoryOf = (slug?: string) => categories().find((c) => c.slug === slug);

export const threadHref = (thread: { category: string; slug: string }) => `${FORUM_PAGE}/${thread.category}/${thread.slug}`;
