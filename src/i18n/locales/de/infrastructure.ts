export const infrastructureOverview = {
  title: 'Hosting: Server, Apps, Gameserver und Speicher',
  description: 'Alle VaultScope-Produkte mit ihrem niedrigsten aktuellen Preis und einem Vergleich, was Sie jeweils bekommen: dedizierte Server, One-Click Deploy, Gameserver, SFTP-Speicher, Cloud VPS und Managed Infrastructure.',
  name: 'Hosting',
  lead: 'Sechs Produkte, von der einzelnen App bis zum ganzen Server. Die Preise sind aktuell und gelten pro Monat.',
  compare: 'Vergleich',
  table: {
    heads: ['Produkt', 'Was Ihnen allein gehört', 'Speicher', 'Ihr Zugang', 'Status'],
    rows: {
      odp: ['Ein Container pro App', 'Volumes, die Neustarts überstehen', 'Dashboard, HTTPS-Adresse, Compose-Export'],
      dedicated: ['Der ganze physische Server', 'Eigene Laufwerke', 'Root-SSH, Fernkonsole mit BIOS'],
      game: ['Ein Container pro Server', 'Welt und Mods, 3 Backup-Plätze', 'Dashboard, Spieladresse und Ports'],
      storage: ['Ein abgeschlossenes Verzeichnis pro Konto', 'ZFS-Pools mit Prüfsummen', 'SFTP, SCP, FTPS, WebDAV'],
      vps: ['Eine virtuelle KVM-Maschine', 'Ein virtuelles Laufwerk', 'Root-SSH, VNC, IPv4 und ein /64-IPv6-Netz'],
      managed: ['Nach Absprache pro Projekt', 'Mit Offsite-Backups', 'Direkter Kontakt zu den Technikern'],
    },
    available: 'verfügbar',
    soldOut: 'ausverkauft',
    soon: 'in Vorbereitung',
    onRequest: 'auf Anfrage',
  },
  technology: {
    title: 'Worauf es läuft',
    description: 'Größtenteils Open Source, sodass Sie nachsehen können, wie es funktioniert.',
    cta: 'Die gesamte Software im Einsatz',
    stack: [
      { title: 'Proxmox VE', text: 'Virtuelle Maschinen und Cluster' },
      { title: 'Debian', text: 'Betriebssystem unserer Hosts' },
      { title: 'OpenZFS', text: 'Speicher mit Prüfsummen und Replikation' },
      { title: 'Pelican und Docker', text: 'Container für Apps und Gameserver' },
      { title: 'Uptime Kuma und Beszel', text: 'Überwachung und öffentliche Statusseite' },
      { title: 'VAMOS und CAMOS', text: 'Unsere eigene API und Verwaltung, quelloffen' },
    ],
  },
};

export const sftp = {
  lead: 'Platz für Backups und Dateien, per SFTP oder im Browser. Er funktioniert mit den Werkzeugen, die Sie schon nutzen.',
  choose: 'Größe wählen',
  order: 'Bestellen',
  trial: '{days} Tage testen',
  empty: 'Aktuell sind keine Speichertarife verfügbar. Fragen Sie uns nach einer individuellen Größe.',
  connect: 'Verbinden',
  connectText: 'Eine Adresse für jedes Konto: sftp.vaultscope.de, Port 2022. Benutzername und Passwort stehen direkt nach der Bestellung im Dashboard.',
  browse: 'Speicher öffnen',
  restic: 'Verschlüsselte Backups mit restic',
  rclone: 'Ordner mit rclone abgleichen',
  facts: [
    { title: 'Ihre Werkzeuge', text: 'rsync, BorgBackup, Restic, Duplicacy, rclone, FileZilla, WinSCP und jeder OpenSSH-Client.' },
    { title: 'Abgeschlossen', text: 'Jedes Konto sieht nur sein eigenes Verzeichnis. Nichts wird mit anderen Kunden geteilt.' },
    { title: 'Geprüfter Speicher', text: 'Redundante ZFS-Pools, die jeden Block mit seiner Prüfsumme vergleichen.' },
    { title: 'SSH-Schlüssel', text: 'Hinterlegen Sie einen Ed25519- oder RSA-Schlüssel, damit sich Cron-Jobs ohne Passwort anmelden.' },
  ],
  uses: 'Was hier gespeichert wird',
  useCases: [
    { title: 'Server-Backups', text: 'Proxmox-Snapshots, Datenbank-Dumps und Konfiguration, jede Nacht per Cron-Job.' },
    { title: 'Verschlüsselte Archive', text: 'Verschlüsseln Sie zuerst bei sich und bewahren Sie eine Kopie in Europa außerhalb Ihres Netzwerks auf.' },
    { title: 'Build-Dateien', text: 'Release-Archive, große Datensätze und Assets, die mehrere Maschinen brauchen.' },
  ],
  larger: 'Brauchen Sie mehr Platz?',
  largerText: 'Für mehrere Terabyte oder einen eigenen Speicherserver sagen Sie uns, wie viel und wie lange.',
  contact: 'Mit uns sprechen',
};

export const infrastructureCloud = {
  title: 'Cloud VPS — VaultScope',
  metaDescription: 'VaultScope Cloud VPS – flexible virtuelle Infrastruktur auf Basis von Proxmox und Debian in europäischen Rechenzentren mit vollem Root-Zugriff.',
  breadcrumb: 'Cloud VPS',
  lead: 'Ein virtueller Server mit Root-Zugriff auf Basis von Proxmox und KVM.',
  notYet: 'Er ist noch nicht bestellbar.',
  useCases: {
    title: 'Wofür er gedacht ist',
    items: [
      { title: 'Anwendungen', desc: 'Webanwendungen, APIs und Hintergrunddienste.' },
      { title: 'Entwicklung', desc: 'Ein Test- oder Staging-System, das der Produktion entspricht.' },
      { title: 'Datenbanken', desc: 'Datenbanken, die Sie selbst verwalten, auf einer eigenen Maschine.' },
      { title: 'Websites', desc: 'Websites und Content-Management-Systeme mit voller Kontrolle.' },
    ],
  },
  architecture: {
    title: 'Was Sie bekommen werden',
    description: 'Volle Kontrolle über Ihren Server, betrieben in der EU und rund um die Uhr überwacht.',
    items: [
      { title: 'Root-Zugriff', desc: 'Installieren, ändern und verwalten Sie, was Sie möchten.' },
      { title: 'In der EU', desc: 'Betrieb in europäischen Partner-Rechenzentren nach DSGVO.' },
      { title: 'Überwachung', desc: 'Wir überwachen die Hosts mit Uptime Kuma und Beszel und veröffentlichen ihren Status.' },
    ],
  },
  pricing: 'Größen und Preise veröffentlichen wir zum Start.',
  waitlist: {
    title: 'Zum Start informiert werden',
    description: 'Cloud VPS ist in Vorbereitung. Hinterlassen Sie Ihre E-Mail-Adresse, und wir schreiben Ihnen, sobald Sie bestellen können.',
  },
};

export const infrastructureDedicated = {
  title: 'Dedizierte Server in Amsterdam: EPYC & Ryzen — VaultScope',
  metaDescription: 'VaultScope Dedizierte Server – exklusive physische Hardware mit voller Ressourcenhoheit in europäischen Rechenzentren.',
  breadcrumb: 'Dedizierte Server',
  facts: [
    { title: 'BIOS', text: 'Ändern Sie es selbst über die Fernkonsole.' },
    { title: 'Eigene ISO', text: 'Starten Sie jedes System Ihrer Wahl oder installieren Sie eines von uns neu.' },
    { title: 'Netzwerk', text: '1 Gbit/s, ohne Traffic-Limit.' },
    { title: 'Keine Einrichtungsgebühr', text: 'Monatliche Abrechnung, monatlich kündbar.' },
  ],
  faq: [
    ['Wann ist mein Server bereit?', 'In bis zu 7 Werktagen nach der Zahlung. Vorbestellungen dauern bis zu 2 Wochen.'],
    ['Was, wenn ich mich aussperre?', 'Öffnen Sie die Fernkonsole des Servers im Dashboard. Sie funktioniert auch, wenn das Betriebssystem nicht startet.'],
    ['Sind Backups enthalten?', 'Nein. Planen Sie eigene Backups ein, zum Beispiel auf SFTP-Speicher.'],
    ['Wie bezahle ich den nächsten Monat?', 'Sie erhalten eine Rechnung mit 14 Tagen Zahlungsziel und bezahlen sie im Dashboard. Es wird nichts automatisch abgebucht.'],
    ['Bekomme ich eine Konfiguration, die nicht gelistet ist?', 'Fragen Sie uns. Nennen Sie Prozessor, Arbeitsspeicher und Laufwerke, die Sie brauchen, und den gewünschten Standort.'],
  ],
};

export const infrastructureManaged = {
  title: 'Managed Infrastructure — VaultScope',
  metaDescription: 'VaultScope Managed Infrastructure – individuell geplante, bereitgestellte und rund um die Uhr betreute Server-Infrastruktur in Europa.',
  breadcrumb: 'Managed',
  lead: 'Wir planen, bauen und betreiben Ihre Infrastruktur. Sie sprechen direkt mit den Technikern, die daran arbeiten.',
  included: 'Was enthalten ist',
  capabilities: {
    items: [
      { title: 'Architektur', desc: 'Ein Konzept für das, was Sie heute betreiben und noch vorhaben.' },
      { title: 'Einrichtung', desc: 'Server, installiert, konfiguriert und gehärtet nach diesem Konzept.' },
      { title: 'Deployment', desc: 'Pipelines, die Ihre Anwendung ohne Ausfallzeit online bringen.' },
      { title: 'Überwachung', desc: 'Rund um die Uhr mit Uptime Kuma und Beszel. Sie sehen dieselben Daten.' },
      { title: 'Störungen', desc: 'Unsere Techniker finden und beheben sie und informieren Sie direkt.' },
      { title: 'Wartung', desc: 'Sicherheits-Patches, Systemupdates und regelmäßige Arbeiten.' },
    ],
  },
  process: {
    title: 'So läuft es ab',
    steps: [
      { title: 'Bedarf', desc: 'Sie sagen uns, was Sie betreiben und was Sie brauchen.' },
      { title: 'Architektur', desc: 'Wir schlagen ein Konzept und einen Preis vor.' },
      { title: 'Aufbau', desc: 'Wir richten alles ein, konfigurieren und testen es.' },
      { title: 'Betrieb', desc: 'Wir überwachen, warten und reparieren es.' },
    ],
  },
  whoItsFor: {
    title: 'Für wen es gedacht ist',
    items: [
      'Teams ohne eigene Infrastruktur-Techniker',
      'Projekte, die am ersten Tag in Produktion gehen',
      'Organisationen, deren Daten in der EU bleiben müssen',
      'Anwendungen, für die Shared Hosting zu klein geworden ist',
    ],
  },
  pricing: {
    title: 'Preis',
    description: 'Wir vereinbaren einen Preis pro Projekt, je nachdem, was betrieben wird und wie viel davon wir übernehmen.',
    cta: 'Projekt beschreiben',
  },
};
