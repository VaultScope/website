import type { ShotName } from '../components/DashShot';

/** English and German copy. */
export interface Copy {
  en: string;
  de: string;
}

export interface ShowcaseView {
  shot: ShotName;
  /** The same page in the example account, below /dashboard. */
  path: string;
  /** Only shown when a showcase has more than one view. */
  tab: Copy;
  title: Copy;
  body: Copy;
  /** What the picture shows, for screen readers. */
  alt: Copy;
}

export interface Showcase {
  title: Copy;
  intro: Copy;
  views: ShowcaseView[];
}

/* Services of the example account (`src/demo/account.json`) */
const FORGEJO = '/odp/d10f5f0f-538f-42bd-a52e-7f547bd59722';
const SURVIVAL = '/games/69a08ff2-3d60-48e8-a41e-fc64e31fb345';
const WEB = '/vps/74588db4-ee1a-4d54-a5bd-704739956326';
const DB = '/ds/a3224c8a-7ffa-470d-a1de-792c638f410e';
const NIGHTLY = '/sftp/7ecc17fb-8790-46ff-a383-4c975fd9eb9d';

const OVERVIEW: Copy = { en: 'Overview', de: 'Übersicht' };
const TITLE: Copy = { en: 'In your dashboard', de: 'In Ihrem Dashboard' };

export const VPS_SHOWCASE: Showcase = {
  title: TITLE,
  intro: { en: 'Everything about a server is on one page.', de: 'Alles zu einem Server steht auf einer Seite.' },
  views: [
    {
      shot: 'vps',
      path: WEB,
      tab: OVERVIEW,
      title: { en: 'See how your server is doing', de: 'Sehen, wie es dem Server geht' },
      body: {
        en: 'CPU, bandwidth and drive over the last 30 days, and how much traffic is left this month. Restart it, open its screen in the browser, set up a firewall or take a snapshot.',
        de: 'CPU, Bandbreite und Laufwerk der letzten 30 Tage und wie viel Traffic diesen Monat noch übrig ist. Starten Sie ihn neu, öffnen Sie seinen Bildschirm im Browser, richten Sie eine Firewall ein oder erstellen Sie einen Snapshot.',
      },
      alt: { en: 'Page of a cloud VPS with charts for CPU, bandwidth and drive, and its addresses', de: 'Seite eines Cloud VPS mit Diagrammen zu CPU, Bandbreite und Laufwerk sowie seinen Adressen' },
    },
  ],
};

export const DEDICATED_SHOWCASE: Showcase = {
  title: TITLE,
  intro: { en: 'Everything about a server is on one page.', de: 'Alles zu einem Server steht auf einer Seite.' },
  views: [
    {
      shot: 'dedicated',
      path: DB,
      tab: OVERVIEW,
      title: { en: 'Your hardware and how to reach it', de: 'Ihre Hardware und der Weg dorthin' },
      body: {
        en: 'The parts in your server, its addresses and the first password. The credentials for its remote console are there, too. It works even when the system doesn’t start.',
        de: 'Die Teile in Ihrem Server, seine Adressen und das erste Passwort. Auch die Zugangsdaten für die Fernkonsole stehen dort. Sie funktioniert selbst dann, wenn das System nicht startet.',
      },
      alt: { en: 'Page of a dedicated server with its hardware, SSH access and remote console', de: 'Seite eines dedizierten Servers mit Hardware, SSH-Zugang und Fernkonsole' },
    },
  ],
};

export const OCD_SHOWCASE: Showcase = {
  title: TITLE,
  intro: { en: 'Look after your apps without a terminal.', de: 'Ihre Apps verwalten, ganz ohne Terminal.' },
  views: [
    {
      shot: 'app',
      path: FORGEJO,
      tab: { en: 'App', de: 'App' },
      title: { en: 'Everything about an app', de: 'Alles zu einer App' },
      body: {
        en: 'Usage, log, files, backups and settings. When a new version is out, you update with one click, or let it happen at night.',
        de: 'Auslastung, Log, Dateien, Backups und Einstellungen. Gibt es eine neue Version, aktualisieren Sie mit einem Klick oder lassen es nachts von selbst geschehen.',
      },
      alt: { en: 'Page of an app with charts for CPU, RAM, bandwidth and storage, and its log', de: 'Seite einer App mit Diagrammen zu CPU, RAM, Bandbreite und Speicherplatz sowie dem Log' },
    },
    {
      shot: 'apps',
      path: '/odp',
      tab: { en: 'All apps', de: 'Alle Apps' },
      title: { en: 'Apps that belong together', de: 'Apps, die zusammengehören' },
      body: {
        en: 'Put them into a group and start, restart or stop all of them at once.',
        de: 'Fassen Sie sie in einer Gruppe zusammen und starten oder stoppen Sie alle auf einmal.',
      },
      alt: { en: 'List of apps with their status and address, sorted into groups', de: 'Liste der Apps mit Status und Adresse, in Gruppen sortiert' },
    },
    {
      shot: 'domains',
      path: `${FORGEJO}?tab=domains`,
      tab: { en: 'Domains', de: 'Domains' },
      title: { en: 'Your address, with HTTPS', de: 'Ihre Adresse, mit HTTPS' },
      body: {
        en: 'Every app comes with an address ending in vaultscope.dev. Add your own domain, or put a password in front of the app.',
        de: 'Jede App hat eine Adresse, die auf vaultscope.dev endet. Verbinden Sie Ihre eigene Domain oder schützen Sie die App mit einem Passwort.',
      },
      alt: { en: 'Domains of an app: a vaultscope.dev address and a domain of one’s own', de: 'Domains einer App: eine Adresse unter vaultscope.dev und eine eigene Domain' },
    },
    {
      shot: 'move',
      path: `/move?app=${FORGEJO.slice(5)}`,
      tab: { en: 'Moving out', de: 'Umziehen' },
      title: { en: 'Take it with you', de: 'Alles mitnehmen' },
      body: {
        en: 'One command moves an app with its data to your own server, in the same container and with the same settings. The Docker Compose files are there, too.',
        de: 'Ein Befehl zieht eine App mitsamt Daten auf Ihren eigenen Server um, im selben Container und mit denselben Einstellungen. Die Dateien für Docker Compose gibt es auch.',
      },
      alt: { en: 'Page for moving apps to one’s own server', de: 'Seite zum Umziehen von Apps auf einen eigenen Server' },
    },
  ],
};

export const GAMES_SHOWCASE: Showcase = {
  title: TITLE,
  intro: { en: 'Run your server without extra tools.', de: 'Den Server ohne zusätzliche Programme verwalten.' },
  views: [
    {
      shot: 'game',
      path: SURVIVAL,
      tab: OVERVIEW,
      title: { en: 'One address for your players', de: 'Eine Adresse für Ihre Mitspieler' },
      body: {
        en: 'Copy it and share it. Next to it you see how much CPU and RAM the server uses, and whether it is time for a bigger plan.',
        de: 'Kopieren Sie sie und schicken Sie sie herum. Daneben sehen Sie, wie viel CPU und RAM der Server braucht und ob es Zeit für einen größeren Tarif ist.',
      },
      alt: { en: 'Page of a Minecraft server with its address and charts for CPU, RAM and bandwidth', de: 'Seite eines Minecraft-Servers mit Adresse und Diagrammen zu CPU, RAM und Bandbreite' },
    },
    {
      shot: 'console',
      path: `${SURVIVAL}?tab=logs`,
      tab: { en: 'Console', de: 'Konsole' },
      title: { en: 'Commands and chat', de: 'Befehle und Chat' },
      body: {
        en: 'Read along live, search the log and type commands. Friends can get access of their own, only to what you allow.',
        de: 'Lesen Sie live mit, durchsuchen Sie das Log und geben Sie Befehle ein. Freunde können einen eigenen Zugang bekommen, nur zu dem, was Sie erlauben.',
      },
      alt: { en: 'Console of a Minecraft server with messages and a field for commands', de: 'Konsole eines Minecraft-Servers mit Meldungen und einem Feld für Befehle' },
    },
  ],
};

export const SFTP_SHOWCASE: Showcase = {
  title: TITLE,
  intro: { en: 'Connect with your own program, or use the browser.', de: 'Verbinden Sie sich mit Ihrem Programm oder nutzen Sie den Browser.' },
  views: [
    {
      shot: 'storage',
      path: NIGHTLY,
      tab: OVERVIEW,
      title: { en: 'Ready to connect', de: 'Bereit zum Verbinden' },
      body: {
        en: 'Copy the access data, or the finished setup for rclone, SSHFS and FTHR. In the browser you see your files and share them through a link.',
        de: 'Kopieren Sie die Zugangsdaten oder die fertigen Einstellungen für rclone, SSHFS und FTHR. Im Browser sehen Sie Ihre Dateien und teilen sie über einen Link.',
      },
      alt: { en: 'Page of an SFTP storage with access data and used space', de: 'Seite eines SFTP-Speichers mit Zugangsdaten und belegtem Platz' },
    },
  ],
};
