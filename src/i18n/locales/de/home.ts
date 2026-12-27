/**
 * Landing page copy. One idea carries the page: a line between what the customer controls (`yours`)
 * and what VaultScope takes care of (`ours`), drawn at a different height for every product. Headings
 * name the category they open; details belong on the product pages and in the docs.
 */
export const home = {
  seo: {
    title: 'VaultScope | Dedizierte Server, App-Hosting und Speicher',
    description:
      'Dedizierte Server, App-Hosting, Gameserver und SFTP-Speicher zur Monatsmiete, dazu Managed Infrastructure für Unternehmen. Bei jedem Produkt sehen Sie, was in Ihrer Hand liegt und was wir übernehmen.',
  },
  hero: {
    yours: 'Selbst betreiben.',
    ours: 'Oder betreiben lassen.',
    intro: 'Hosting für Homelabs, Entwickler und Unternehmen. Wie viel davon Sie selbst betreiben, entscheiden Sie.',
    plans: 'Tarife und Preise ansehen',
    contact: 'Mit uns sprechen',
  },
  line: {
    title: 'Produkte und Preise',
    groups: ['Server', 'Apps und Spiele', 'Speicher', 'Managed'],
    yours: 'In Ihrer Hand',
    ours: 'In unserer',
  },
  products: {
    dedicated: {
      name: 'Dedizierte Server',
      short: 'Dedizierte Server',
      lead: 'Ein physischer Server nur für Sie, bis hinunter ins BIOS.',
      yours: 'BIOS, Betriebssystem, Software, Daten',
      ours: 'Strom, Kühlung, Netzwerk',
    },
    vps: {
      name: 'Cloud VPS',
      short: 'Cloud VPS',
      lead: 'Ein virtueller Server mit Root-Zugriff. Er ist noch nicht bestellbar.',
      yours: 'Betriebssystem, Software, Daten',
      ours: 'Host, Netzwerk',
    },
    apps: {
      name: 'Apps',
      short: 'Apps',
      lead: 'Fertige Software oder Ihr eigener Code, jeweils im eigenen Container.',
      yours: 'App-Einstellungen, Daten',
      ours: 'HTTPS, Betriebssystem, Server',
    },
    games: {
      name: 'Gameserver',
      short: 'Gameserver',
      lead: 'Ein privater Server mit Konsole, Mods und Backups.',
      yours: 'Welt, Mods, Einstellungen',
      ours: 'Adresse, Betriebssystem, Server',
    },
    storage: {
      name: 'SFTP-Speicher',
      short: 'SFTP-Speicher',
      lead: 'Platz für Backups und Dateien, per SFTP oder im Browser.',
      yours: 'Dateien',
      ours: 'Server, Laufwerke, Zugang',
    },
    managed: {
      name: 'Managed Infrastructure',
      short: 'Infrastructure',
      lead: 'Wir planen, bauen und betreiben Ihre Infrastruktur.',
      yours: 'Daten',
      ours: 'Architektur, Aufbau, Betrieb',
    },
  },
  buy: {
    from: 'ab {price}',
    soon: 'in Vorbereitung',
    onRequest: 'auf Anfrage',
    perMonth: 'im Monat',
    smallest: 'Kleinste Größe: {cpu}\u00a0vCPU, {memory}\u00a0RAM, {disk}\u00a0Platz',
    taxFree: 'Keine Umsatzsteuer (§ 19 UStG). Monatlich kündbar.',
    taxIncluded: 'Inklusive {rate} % MwSt. Monatlich kündbar.',
    loading: 'Tarife werden geladen…',
    failed: 'Die aktuellen Tarife konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
    empty: 'Hier ist gerade nichts gelistet.',
    more: 'Alle Details',
  },
  dedicated: {
    choose: 'Server',
    order: 'Server konfigurieren',
    ready: 'bereit in bis zu 7\u00a0Werktagen',
    preorder: 'Vorbestellung, bereit in bis zu 2\u00a0Wochen',
  },
  vps: {
    detail: 'Größen und Preise veröffentlichen wir zum Start.',
    news: 'Den Start kündigen wir im Newsletter an.',
  },
  apps: {
    choose: 'App',
    order: '{app} bereitstellen',
    all: 'Alle {count} Apps',
    shelves: ['Entwicklung', 'Datenbanken', 'Eigener Code', 'Monitoring und Web'],
  },
  games: {
    choose: 'Spiel',
    order: '{game}-Server bestellen',
  },
  storage: {
    choose: 'Größe',
    order: '{size} bestellen',
    per100: '{price} pro 100\u00a0GB',
  },
  managed: {
    detail: 'Umfang und Preis vereinbaren wir pro Projekt.',
    order: 'Projekt beschreiben',
    more: 'Das ist enthalten',
    steps: [
      ['Bedarf', 'Was Sie brauchen'],
      ['Architektur', 'Wie es aufgebaut ist'],
      ['Aufbau', 'Eingerichtet und gehärtet'],
      ['Betrieb', 'Rund um die Uhr überwacht'],
    ],
  },
  developers: {
    title: 'Für Homelabs und Entwickler',
    text: 'Betreiben Sie alles selbst: im Browser, per Skript oder mit einem KI-Assistenten.',
    tabs: 'Wege zur Verwaltung Ihrer Dienste',
    dashboard: 'Dashboard',
    dashboardAlt: 'Übersichtsseite des Kunden-Dashboards mit Diensten, ihrem Status und den monatlichen Kosten',
    dashboardLink: 'Apps für Android und iOS (Alpha)',
    api: 'API',
    apiLink: 'API-Schnellstart',
    list: 'Dienste auflisten',
    restart: 'Einen davon neu starten',
    invoices: 'Rechnungen auflisten',
    ai: 'KI-Assistenten',
    aiLink: 'Assistenten einrichten',
    ask: 'Fragen Sie danach zum Beispiel:',
    question: 'Welche meiner Dienste verlängern sich diese Woche, und was kosten sie?',
    copy: 'Kopieren',
    copied: 'Kopiert',
  },
  companies: {
    title: 'Für Unternehmen',
    text: 'Sie betreiben es selbst, oder wir planen, bauen und betreiben es für Sie.',
    items: [
      ['Recht', 'Vertrag zur Auftragsverarbeitung nach Art.\u00a028 DSGVO, vollständig veröffentlicht.'],
      ['Finanzen', 'Rechnungen als PDF an jede bestätigte Adresse, zahlbar in 14\u00a0Tagen.'],
      ['IT', 'Zwei-Faktor-Anmeldung, Aktivitätsprotokoll und öffentliche Statusseite.'],
    ],
    contact: 'Mit uns sprechen',
    dpa: 'AVV lesen',
  },
  faq: {
    title: 'Vor der Bestellung',
    topics: [
      {
        name: 'Bestellung',
        items: [
          ['Wer kann bestellen?', 'Privatkunden und Unternehmen in den 27 EU-Mitgliedstaaten. Unternehmen können ihre USt-IdNr. bei der Registrierung oder später eintragen.'],
          ['Wie lange dauert die Einrichtung?', 'Apps und Gameserver sind meist nach wenigen Minuten bereit, große Modpacks und Rust nach 10 bis 20. Dedizierte Server brauchen bis zu 7 Werktage, Vorbestellungen bis zu 2 Wochen.'],
        ],
      },
      {
        name: 'Bezahlung',
        items: [
          ['Wie bezahle ich den nächsten Monat?', 'Sie erhalten eine Rechnung mit 14 Tagen Zahlungsziel und bezahlen sie im Dashboard. Es wird nichts automatisch abgebucht.'],
          ['Kann ich jederzeit kündigen?', 'Ja, im Dashboard. Der Dienst läuft bis zum Ende des bezahlten Zeitraums weiter, und bis dahin können Sie die Kündigung zurücknehmen.'],
        ],
      },
      {
        name: 'Ihre Daten',
        items: [
          ['Sind Backups enthalten?', 'Gameserver haben 3 Backup-Plätze. Für alles andere planen Sie eigene Backups ein, zum Beispiel auf unserem Speicher.'],
          ['Kann ich mit meiner App umziehen?', 'Ja. Laden Sie sie als Compose-Projekt mit Variablen und Restore-Skript herunter und kopieren Sie ihre Dateien per SFTP. Ein Ticket brauchen Sie dafür nicht.'],
        ],
      },
    ],
    more: 'Mehr Antworten in der Wissensdatenbank',
  },
  partners: {
    title: 'Partner',
    all: 'Alle Partner',
  },
  waitlist: {
    headline: 'Newsletter',
    subtext: 'Neue Funktionen, Server-Verfügbarkeit und Releases per E-Mail.',
  },
};
