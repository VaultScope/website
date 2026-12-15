import { SCREENSHOTS, SFTP_PRESETS_CLOSE_UP, type Screenshot } from '../assets/screenshots';

/** English and German copy. */
export interface Copy {
  en: string;
  de: string;
}

export interface ShowcaseView {
  id: string;
  /** Tab label; only shown when a showcase has more than one view. */
  tab?: Copy;
  /** Headline and one line for this view; leave out when the section heading says it all. */
  title?: Copy;
  body?: Copy;
  /** What the screenshot shows, for screen readers. */
  alt: Copy;
  shot: Screenshot;
  /** A detail shown at 1:1 next to the desktop screenshot (desktop only). */
  callout?: { src: string; width: number; height: number; caption: Copy; alt: Copy };
}

export interface Showcase {
  eyebrow: Copy;
  title: Copy;
  intro: Copy;
  views: ShowcaseView[];
}

const IN_DASHBOARD: Copy = { en: 'In your dashboard', de: 'Im Dashboard' };

/** Landing page: the dashboard overview. */
export const OVERVIEW_SHOWCASE: Showcase = {
  eyebrow: { en: 'Your dashboard', de: 'Ihr Dashboard' },
  title: { en: 'Everything you run, on one screen.', de: 'Alles, was Sie betreiben, auf einem Bildschirm.' },
  intro: {
    en: 'Servers, apps, game servers and storage share one list, with live status, monthly cost and the next renewal date. Same on your phone.',
    de: 'Server, Apps, Gameserver und Speicher stehen in einer Liste – mit Live-Status, monatlichen Kosten und dem nächsten Verlängerungsdatum. Auf dem Handy genauso.',
  },
  views: [
    {
      id: 'overview',
      alt: {
        en: 'VaultScope dashboard overview listing servers, apps, game servers and storage with status, price and renewal date',
        de: 'VaultScope-Dashboard-Übersicht mit Servern, Apps, Gameservern und Speicher samt Status, Preis und Verlängerungsdatum',
      },
      shot: SCREENSHOTS.overview,
    },
  ],
};

export const VPS_SHOWCASE: Showcase = {
  eyebrow: IN_DASHBOARD,
  title: { en: 'Every server at a glance.', de: 'Alle Server auf einen Blick.' },
  intro: {
    en: 'IP address, vCPUs, memory, operating system and next renewal for each VPS, with the controls one click away.',
    de: 'IP-Adresse, vCPUs, Arbeitsspeicher, Betriebssystem und nächste Verlängerung für jeden VPS – die Steuerung ist nur einen Klick entfernt.',
  },
  views: [
    {
      id: 'vps',
      alt: {
        en: 'Cloud VPS list in the VaultScope dashboard with IPv4, vCPU, memory, OS, price and renewal for each server',
        de: 'Cloud-VPS-Liste im VaultScope-Dashboard mit IPv4, vCPU, Arbeitsspeicher, Betriebssystem, Preis und Verlängerung je Server',
      },
      shot: SCREENSHOTS.vps,
    },
  ],
};

export const DEDICATED_SHOWCASE: Showcase = {
  eyebrow: IN_DASHBOARD,
  title: { en: 'Bare metal you can actually reach.', de: 'Bare Metal, an das Sie wirklich herankommen.' },
  intro: {
    en: 'See every machine and its hardware in one table, then manage each one from its own page.',
    de: 'Alle Maschinen samt Hardware in einer Tabelle – verwaltet wird jede auf ihrer eigenen Seite.',
  },
  views: [
    {
      id: 'servers',
      tab: { en: 'Your servers', de: 'Ihre Server' },
      title: { en: 'Hardware, location and billing per machine.', de: 'Hardware, Standort und Abrechnung pro Maschine.' },
      body: {
        en: 'Processor, memory, storage and location for each server, plus when it renews or whether it is set to cancel.',
        de: 'Prozessor, Arbeitsspeicher, Speicher und Standort jedes Servers – dazu, wann er sich verlängert oder ob er zum Laufzeitende gekündigt ist.',
      },
      alt: {
        en: 'Dedicated server list with processor, memory, storage, location and renewal',
        de: 'Liste dedizierter Server mit Prozessor, Arbeitsspeicher, Speicher, Standort und Verlängerung',
      },
      shot: SCREENSHOTS['dedicated-servers'],
    },
    {
      id: 'controls',
      tab: { en: 'Server controls', de: 'Serversteuerung' },
      title: { en: 'Reboot, power and console without a ticket.', de: 'Neustart, Strom und Konsole ohne Ticket.' },
      body: {
        en: 'Hardware reboot, power off, the IPMI/KVM console and an OS reinstall, right on the server’s page.',
        de: 'Hardware-Neustart, Ausschalten, die IPMI/KVM-Konsole und eine Neuinstallation des Betriebssystems – direkt auf der Seite des Servers.',
      },
      alt: {
        en: 'Dedicated server page with hardware reboot, power off, IPMI/KVM and OS reinstall buttons',
        de: 'Seite eines dedizierten Servers mit Schaltflächen für Hardware-Neustart, Ausschalten, IPMI/KVM und Neuinstallation',
      },
      shot: SCREENSHOTS['dedicated-controls'],
    },
  ],
};

export const OCD_SHOWCASE: Showcase = {
  eyebrow: IN_DASHBOARD,
  title: { en: 'Your apps, from first deploy to migration.', de: 'Ihre Apps – vom ersten Deploy bis zur Migration.' },
  intro: {
    en: 'Group apps into stacks, give them addresses, and take the Compose file with you whenever you like.',
    de: 'Fassen Sie Apps zu Stacks zusammen, geben Sie ihnen Adressen und nehmen Sie die Compose-Datei mit, wann immer Sie wollen.',
  },
  views: [
    {
      id: 'apps',
      tab: { en: 'Apps & stacks', de: 'Apps & Stacks' },
      title: { en: 'Every app with its address, location and plan.', de: 'Jede App mit Adresse, Standort und Tarif.' },
      body: {
        en: 'Group related apps into a stack and start, restart or stop them together.',
        de: 'Fassen Sie zusammengehörige Apps zu einem Stack zusammen und starten, starten neu oder stoppen Sie sie gemeinsam.',
      },
      alt: {
        en: 'OCD app list grouped into stacks, with each app’s address, location, plan and price',
        de: 'OCD-App-Liste, nach Stacks gruppiert, mit Adresse, Standort, Tarif und Preis jeder App',
      },
      shot: SCREENSHOTS['ocd-apps'],
    },
    {
      id: 'runtime',
      tab: { en: 'Runtime', de: 'Laufzeit' },
      title: { en: 'Run it like your own server.', de: 'Betreiben Sie sie wie Ihren eigenen Server.' },
      body: {
        en: 'Restart, stop or reinstall an app, open it in the OCD panel, and see where it runs and on what resources.',
        de: 'Starten Sie eine App neu, stoppen oder installieren Sie sie neu, öffnen Sie sie im OCD-Panel und sehen Sie, wo und mit welchen Ressourcen sie läuft.',
      },
      alt: {
        en: 'OCD app page with restart, stop and reinstall controls, endpoint details and runtime environment',
        de: 'OCD-App-Seite mit Neustart, Stopp und Neuinstallation, Endpunkt-Details und Laufzeitumgebung',
      },
      shot: SCREENSHOTS['ocd-runtime'],
    },
    {
      id: 'addresses',
      tab: { en: 'Addresses', de: 'Adressen' },
      title: { en: 'A vaultscope.dev address for every app.', de: 'Eine vaultscope.dev-Adresse für jede App.' },
      body: {
        en: 'Each app gets its own subdomain with HTTPS. With the Domain Add-On you add your own domain and check its DNS in the same tab.',
        de: 'Jede App bekommt eine eigene Subdomain mit HTTPS. Mit dem Domain-Add-On fügen Sie Ihre eigene Domain hinzu und prüfen ihr DNS im selben Tab.',
      },
      alt: {
        en: 'Addresses tab of an OCD app showing its HTTPS address and the account’s subdomain allowance',
        de: 'Adressen-Tab einer OCD-App mit HTTPS-Adresse und dem Subdomain-Kontingent des Kontos',
      },
      shot: SCREENSHOTS['ocd-addresses'],
    },
    {
      id: 'compose',
      tab: { en: 'Compose', de: 'Compose' },
      title: { en: 'No lock-in: the Compose file is yours.', de: 'Kein Lock-in: Die Compose-Datei gehört Ihnen.' },
      body: {
        en: 'Edit the Docker Compose file, let it detect variables for you, and export the stack to run on any VPS.',
        de: 'Bearbeiten Sie die Docker-Compose-Datei, lassen Sie Variablen automatisch erkennen und exportieren Sie den Stack für jeden beliebigen VPS.',
      },
      alt: {
        en: 'Docker Compose editor for an OCD app with variable detection, save and migrate options',
        de: 'Docker-Compose-Editor einer OCD-App mit Variablenerkennung, Speichern und Migration',
      },
      shot: SCREENSHOTS['ocd-compose'],
    },
  ],
};

export const GAMES_SHOWCASE: Showcase = {
  eyebrow: IN_DASHBOARD,
  title: { en: 'Your game servers, ready to share.', de: 'Ihre Gameserver, bereit zum Teilen.' },
  intro: {
    en: 'Each server shows its game, the address your players join and when it renews.',
    de: 'Jeder Server zeigt sein Spiel, die Adresse, über die Ihre Spieler beitreten, und wann er sich verlängert.',
  },
  views: [
    {
      id: 'servers',
      tab: { en: 'Your servers', de: 'Ihre Server' },
      title: { en: 'All your worlds in one list.', de: 'Alle Ihre Welten in einer Liste.' },
      body: {
        en: 'Start, restart or stop each server straight from the list.',
        de: 'Starten, starten Sie neu oder stoppen Sie jeden Server direkt aus der Liste.',
      },
      alt: {
        en: 'Game server list with each server’s game, join address, price and renewal',
        de: 'Gameserver-Liste mit Spiel, Beitrittsadresse, Preis und Verlängerung je Server',
      },
      shot: SCREENSHOTS['games-servers'],
    },
    {
      id: 'server',
      tab: { en: 'Server page', de: 'Serverseite' },
      title: { en: 'One address to share with your players.', de: 'Eine Adresse für Ihre Spieler.' },
      body: {
        en: 'Copy the address players type, see the ports reserved for your server, and restart or stop it in a click.',
        de: 'Kopieren Sie die Adresse, die Ihre Spieler eingeben, sehen Sie die für Ihren Server reservierten Ports und starten Sie ihn mit einem Klick neu oder stoppen Sie ihn.',
      },
      alt: {
        en: 'Minecraft server page with the join address, reserved port and restart and stop controls',
        de: 'Seite eines Minecraft-Servers mit Beitrittsadresse, reserviertem Port sowie Neustart und Stopp',
      },
      shot: SCREENSHOTS['games-runtime'],
    },
  ],
};

export const SFTP_SHOWCASE: Showcase = {
  eyebrow: IN_DASHBOARD,
  title: { en: 'Connect in seconds.', de: 'In Sekunden verbunden.' },
  intro: {
    en: 'Host, port, username and a ready-to-copy command for each storage vault, with quota and renewal right next to them.',
    de: 'Host, Port, Benutzername und ein fertiger Befehl zum Kopieren für jeden Speicher – Kontingent und Verlängerung direkt daneben.',
  },
  views: [
    {
      id: 'sftp',
      alt: {
        en: 'SFTP storage list with host, port, username, quota, renewal and a copyable connect command',
        de: 'SFTP-Speicherliste mit Host, Port, Benutzername, Kontingent, Verlängerung und kopierbarem Verbindungsbefehl',
      },
      shot: SCREENSHOTS.sftp,
      callout: {
        ...SFTP_PRESETS_CLOSE_UP,
        caption: {
          en: 'Client presets: copy a ready-made setup for FTHR.',
          de: 'Client-Vorlagen: fertige Einstellungen für FTHR kopieren.',
        },
        alt: {
          en: 'Configurations menu with the FTHR client preset and a copy button',
          de: 'Konfigurationsmenü mit der FTHR-Client-Vorlage und einer Kopieren-Schaltfläche',
        },
      },
    },
  ],
};

/** Landing page: the overview plus one screen per main product, as tabs. */
export const LANDING_SHOWCASE: Showcase = {
  ...OVERVIEW_SHOWCASE,
  views: [
    {
      ...OVERVIEW_SHOWCASE.views[0],
      tab: { en: 'Overview', de: 'Übersicht' },
      title: { en: 'All your services in one list.', de: 'Alle Ihre Services in einer Liste.' },
      body: {
        en: 'Status, monthly cost and next renewal for every server, app, game server and storage vault.',
        de: 'Status, monatliche Kosten und nächste Verlängerung für jeden Server, jede App, jeden Gameserver und jeden Speicher.',
      },
    },
    { ...GAMES_SHOWCASE.views[1], id: 'game-server', tab: { en: 'Game server', de: 'Gameserver' } },
    { ...OCD_SHOWCASE.views[0], id: 'ocd-apps', tab: { en: 'OCD apps', de: 'OCD-Apps' } },
    {
      ...SFTP_SHOWCASE.views[0],
      tab: { en: 'Storage', de: 'Speicher' },
      title: SFTP_SHOWCASE.title,
      body: SFTP_SHOWCASE.intro,
    },
  ],
};
