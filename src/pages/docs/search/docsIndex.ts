/**
 * Client-side search index for every documentation route.
 * Article titles, sections and summaries come from the shared navigation;
 * section ids must match the `id` attributes rendered by each page so a result
 * can deep-link to the exact section. Every entry is bilingual.
 */
import { DOCS_NAV } from '../docsNav';

type Bi = { en: string; de?: string };

interface IndexSection {
  id: string;
  title: Bi;
  content: Bi;
}

interface IndexArticle {
  id: string;
  title: Bi;
  category: Bi;
  path: string;
  description: Bi;
  keywords: string[];
  sections: IndexSection[];
}

export interface DocSection {
  id: string;
  title: string;
  content: string;
}

export interface DocArticle {
  id: string;
  title: string;
  category: string;
  path: string;
  description: string;
  keywords: string[];
  sections: DocSection[];
}

const s = (id: string, en: string, de: string, contentEn: string, contentDe: string): IndexSection => ({
  id,
  title: { en, de },
  content: { en: contentEn, de: contentDe },
});

/** Per-page keywords and sections. Pages without an entry are still indexed by title and summary. */
const DETAILS: Record<string, { keywords: string[]; sections: IndexSection[] }> = {
  '/docs': {
    keywords: ['overview', 'überblick', 'hostname', 'port', 'sftp.vaultscope.de', 'ocd.vaultscope.de', 'mcp.vaultscope.dev', 'api.vaultscope.de', 'status'],
    sections: [
      s('common-tasks', 'Common tasks', 'Häufige Aufgaben', 'Create an account, deploy an app, connect SFTP, create an API key, connect an assistant.', 'Konto anlegen, App bereitstellen, SFTP verbinden, API-Schlüssel erstellen, Assistenten verbinden.'),
      s('connection-details', 'Connection details', 'Verbindungsdaten', 'SFTP sftp.vaultscope.de:2022, OCD panel, *.vaultscope.dev, SSH 22, REST API, MCP server, status page.', 'SFTP sftp.vaultscope.de:2022, OCD-Panel, *.vaultscope.dev, SSH 22, REST-API, MCP-Server, Statusseite.'),
    ],
  },
  '/docs/getting-started': {
    keywords: ['start', 'begin', 'first steps', 'erste schritte', 'loslegen'],
    sections: [s('steps', 'The four steps', 'Die vier Schritte', 'Create an account, secure it, choose a service, order it.', 'Konto anlegen, absichern, Dienst wählen, bestellen.')],
  },
  '/docs/getting-started/account': {
    keywords: ['register', 'registrieren', 'sign up', 'login', 'anmelden', 'email', 'verify', 'vat', 'ust-idnr', 'profile', 'close account', 'konto'],
    sections: [
      s('create-account', 'Register', 'Registrieren', 'Open /register; EU customers; password at least 8 characters; optional company and VAT ID.', '/register öffnen; EU-Kunden; Passwort mindestens 8 Zeichen; optional Firma und USt-IdNr.'),
      s('verify-email', 'Confirm your email', 'E-Mail bestätigen', 'Time-limited link; request a new one under Dashboard → Account.', 'Befristeter Link; neuen unter Dashboard → Account anfordern.'),
      s('sign-in', 'Sign in', 'Anmelden', 'Sign in at /login with email, password and 2FA code.', 'Anmeldung unter /login mit E-Mail, Passwort und 2FA-Code.'),
      s('account-settings', 'Account settings', 'Kontoeinstellungen', 'Profile pages Account, Security, Billing, Preferences, Activity, Privacy & data. Close Account.', 'Profilseiten Account, Security, Billing, Preferences, Activity, Privacy & data. Close Account.'),
    ],
  },
  '/docs/getting-started/security': {
    keywords: ['2fa', 'mfa', 'totp', 'passkey', 'webauthn', 'fingerprint', 'face id', 'windows hello', 'two-factor', 'zwei-faktor', 'recovery code', 'wiederherstellungscode', 'authenticator', 'activity'],
    sections: [
      s('two-factor-auth', 'Turn on two-factor authentication', 'Zwei-Faktor-Authentifizierung einschalten', 'Dashboard → Account → Security, scan the QR code, save recovery codes.', 'Dashboard → Account → Security, QR-Code scannen, Wiederherstellungscodes speichern.'),
      s('passkeys', 'Sign in with a passkey', 'Mit Passkey anmelden', 'Dashboard → Account → Security → Passkeys: fingerprint, face or PIN instead of password and 2FA code; works in the OCD Panel too.', 'Dashboard → Account → Security → Passkeys: Fingerabdruck, Gesicht oder PIN statt Passwort und 2FA-Code; auch im OCD Panel.'),
      s('recovery', 'Lost your phone', 'Telefon verloren', 'Sign in with a recovery code, turn 2FA off and on again.', 'Mit Wiederherstellungscode anmelden, 2FA aus- und wieder einschalten.'),
      s('api-keys', 'API keys and assistants', 'API-Schlüssel und Assistenten', 'Keys bypass 2FA; give them only the permissions they need.', 'Schlüssel umgehen 2FA; nur nötige Berechtigungen vergeben.'),
      s('activity', 'Review activity', 'Aktivität prüfen', 'Sign-ins, billing, service and API key changes.', 'Anmeldungen, Abrechnung, Dienst- und Schlüsseländerungen.'),
    ],
  },
  '/docs/getting-started/choose-service': {
    keywords: ['compare', 'vergleich', 'which service', 'availability', 'verfügbarkeit', 'ocd', 'sftp', 'dedicated', 'vps'],
    sections: [
      s('choose-service', 'Services', 'Dienste', 'OCD, SFTP storage, dedicated servers, Cloud VPS with live availability.', 'OCD, SFTP-Speicher, dedizierte Server, Cloud VPS mit Live-Verfügbarkeit.'),
      s('compare', 'Who manages what', 'Wer verwaltet was', 'Responsibilities for OS, configuration, backups and certificates.', 'Zuständigkeiten für Betriebssystem, Konfiguration, Backups und Zertifikate.'),
    ],
  },
  '/docs/getting-started/first-order': {
    keywords: ['order', 'bestellen', 'checkout', 'promo', 'gutschein', 'trial', 'test', 'partner', 'billing cycle', 'laufzeit', 'status', 'provisioning'],
    sections: [
      s('deploy-flow', 'Start an order', 'Bestellung beginnen', 'Deploy Infrastructure at /dashboard/new.', 'Deploy Infrastructure unter /dashboard/new.'),
      s('billing-cycles-promo', 'Billing terms and promo codes', 'Laufzeiten und Gutscheincodes', 'Monthly to triennial terms; promo codes are checked before payment.', 'Monatlich bis dreijährlich; Gutscheincodes werden vor der Zahlung geprüft.'),
      s('partner-campaigns', 'Partner links', 'Partner-Links', 'Partner pages /ps/:slug apply trials and bundled add-ons.', 'Partnerseiten /ps/:slug wenden Testzeiträume und Add-ons an.'),
      s('checkout-and-tracking', 'Pay and track the order', 'Bezahlen und Bestellung verfolgen', 'Stripe payment, order statuses from Payment Received to Active.', 'Stripe-Zahlung, Bestellstatus von Payment Received bis Active.'),
    ],
  },
  '/docs/ocd': {
    keywords: ['ocd', 'one-click deploy', 'ocd panel', 'container', 'tier', 'tarif', 'starter', 'standard', 'pro'],
    sections: [
      s('what-is-ocd', 'The model', 'Das Modell', 'Containers on managed nodes or your own server, exportable as Docker Compose.', 'Container auf verwalteten Nodes oder eigenem Server, als Docker Compose exportierbar.'),
      s('tiers', 'Tiers', 'Tarife', 'Starter, Standard and Pro with CPU, RAM and disk.', 'Starter, Standard und Pro mit CPU, RAM und Speicher.'),
    ],
  },
  '/docs/ocd/deploy': {
    keywords: ['deploy', 'bereitstellen', 'catalog', 'katalog', 'compose', 'docker-compose', 'yaml', 'custom'],
    sections: [
      s('catalog', 'From the catalog', 'Aus dem Katalog', 'Choose an app, a tier and its variables.', 'App, Tarif und Variablen wählen.'),
      s('compose', 'Your own Docker Compose file', 'Eigene Docker-Compose-Datei', 'Up to 256 KB, only on My Nodes.', 'Bis 256 KB, nur auf My Nodes.'),
      s('automate', 'With the API or an assistant', 'Per API oder Assistent', 'orders:ocd keys order OCD apps; paid orders return a checkout link.', 'Schlüssel mit orders:ocd bestellen OCD-Apps; bezahlte Bestellungen liefern einen Checkout-Link.'),
    ],
  },
  '/docs/ocd/manage': {
    keywords: ['environment', 'umgebungsvariablen', 'env', '.env', 'restart', 'logs', 'reinstall', 'blocked', 'reserved', 'reserviert'],
    sections: [
      s('instance-management', 'The app page', 'Die App-Seite', 'Tabs: Overview & Runtime, Domains, Compose, Environment, Databases, Logs.', 'Reiter: Overview & Runtime, Domains, Compose, Environment, Databases, Logs.'),
      s('environment', 'Change environment variables', 'Umgebungsvariablen ändern', 'Save up to 64 variables, then restart.', 'Bis zu 64 Variablen speichern, dann neu starten.'),
      s('blocked-variables', 'Reserved variable names', 'Reservierte Variablennamen', 'PATH, HOME, LD_PRELOAD, PELICAN_, SERVER_ and others are rejected.', 'PATH, HOME, LD_PRELOAD, PELICAN_, SERVER_ und weitere werden abgelehnt.'),
      s('logs', 'When an app does not start', 'Wenn eine App nicht startet', 'Read Container Logs, fix, restart.', 'Container Logs lesen, beheben, neu starten.'),
    ],
  },
  '/docs/ocd/domains': {
    keywords: ['domain', 'dns', 'cname', 'txt', 'https', 'tls', 'certificate', 'zertifikat', 'vaultscope.dev', 'add-on', 'fsn1'],
    sections: [
      s('domains-addon', 'What is included', 'Was enthalten ist', 'One free *.vaultscope.dev per app; Domain Add-On €1.99/month.', 'Eine kostenlose *.vaultscope.dev pro App; Domain-Add-on 1,99 €/Monat.'),
      s('add-domain', 'Add a domain', 'Domain hinzufügen', 'Domains & Routing → Add Domain Setup → Verify & Activate Route.', 'Domains & Routing → Add Domain Setup → Verify & Activate Route.'),
      s('dns-records', 'DNS records for your own domain', 'DNS-Einträge für eigene Domains', '_vaultscope-challenge TXT, CNAME fsn1.vaultscope.dev, apex A 176.9.0.167.', '_vaultscope-challenge TXT, CNAME fsn1.vaultscope.dev, Apex A 176.9.0.167.'),
    ],
  },
  '/docs/ocd/databases': {
    keywords: ['database', 'datenbank', 'mysql', 'mariadb', 'password', 'mysqldump'],
    sections: [
      s('create', 'Create a database', 'Datenbank anlegen', 'Databases tab; copy credentials into variables.', 'Reiter Databases; Zugangsdaten in Variablen übernehmen.'),
      s('rotate', 'Rotate or delete', 'Rotieren oder löschen', 'Reset Password needs a browser login.', 'Reset Password braucht eine Browser-Anmeldung.'),
      s('backup', 'Back up a database', 'Datenbank sichern', 'mysqldump and rclone to SFTP.', 'mysqldump und rclone auf SFTP.'),
    ],
  },
  '/docs/ocd/panel': {
    keywords: ['ocd panel', 'panel', 'sftp', 'console', 'konsole', 'files', 'dateien', 'schedule', 'zeitplan', 'login', '2fa', 'view in ocd'],
    sections: [
      s('sign-in', 'Sign in', 'Anmelden', 'View in OCD signs you in with your VaultScope account and 2FA.', '„View in OCD“ meldet Sie mit Ihrem VaultScope-Konto und 2FA an.'),
      s('account-sync', 'One account, managed by VaultScope', 'Ein Konto, verwaltet von VaultScope', 'Username, email and password follow your VaultScope account.', 'Benutzername, E-Mail und Passwort folgen Ihrem VaultScope-Konto.'),
      s('sftp', 'Files over SFTP', 'Dateien per SFTP', 'fsn1.ocd.vaultscope.de port 2022, username.serverid, SFTP password from Account → Security.', 'fsn1.ocd.vaultscope.de Port 2022, benutzername.serverid, SFTP-Passwort aus Konto → Security.'),
      s('console-files-schedules', 'Console, files and schedules', 'Konsole, Dateien und Zeitpläne', 'Commands, file manager, scheduled restarts, startup settings.', 'Befehle, Dateimanager, geplante Neustarts, Starteinstellungen.'),
    ],
  },
  '/docs/game-servers': {
    keywords: ['game', 'gameserver', 'minecraft', 'paper', 'fabric', 'forge', 'modpack', 'rust', 'palworld', 'satisfactory', 'fivem', 'port'],
    sections: [
      s('games', 'Available games', 'Verfügbare Spiele', 'Minecraft (Paper, Vanilla, mod loaders, modpacks), Rust, Satisfactory, Palworld, FiveM.', 'Minecraft (Paper, Vanilla, Mod-Loader, Modpacks), Rust, Satisfactory, Palworld, FiveM.'),
      s('order', 'Order a game server', 'Gameserver bestellen', 'Plan, game, settings, EULA, checkout.', 'Tarif, Spiel, Einstellungen, EULA, Bestellung.'),
      s('connect', 'Connect', 'Verbinden', 'Copy the address and port from the Connect card.', 'Adresse und Port aus der Karte „Connect“ kopieren.'),
    ],
  },
  '/docs/game-servers/manage': {
    keywords: ['mods', 'plugins', 'world', 'welt', 'reinstall', 'version', 'backup', 'cancel', 'kündigen'],
    sections: [
      s('settings', 'Change version and settings', 'Version und Einstellungen ändern', 'Startup tab in the OCD Panel, then Reinstall or restart.', 'Reiter „Startup“ im OCD Panel, dann Reinstall oder Neustart.'),
      s('mods', 'Plugins, mods and worlds', 'Plugins, Mods und Welten', 'plugins/ and mods/ folders, upload a world.', 'Ordner plugins/ und mods/, Welt hochladen.'),
      s('cancel', 'Cancel or delete', 'Kündigen oder löschen', 'Files are removed and ports released.', 'Dateien werden entfernt und Ports freigegeben.'),
    ],
  },
  '/docs/ocd/own-server': {
    keywords: ['group', 'gruppe', 'node', 'my nodes', 'migration', 'export', 'restore.sh', 'byo'],
    sections: [
      s('groups', 'Groups', 'Gruppen', 'Apps in a group share a private network.', 'Apps einer Gruppe teilen ein privates Netzwerk.'),
      s('my-nodes', 'Your own server (My Nodes)', 'Eigener Server (My Nodes)', 'Register a Linux server with the setup script.', 'Linux-Server mit dem Einrichtungsskript registrieren.'),
      s('groups-nodes-migration', 'Migrate or export', 'Migrieren oder exportieren', 'Export bundle with docker-compose.yml, .env and restore.sh.', 'Export-Paket mit docker-compose.yml, .env und restore.sh.'),
    ],
  },
  '/docs/storage': {
    keywords: ['sftp', 'storage', 'speicher', '2022', 'rclone', 'sshfs', 'filezilla', 'winscp', 'fthr', 'web client'],
    sections: [
      s('connection-details', 'Connection details', 'Verbindungsdaten', 'sftp.vaultscope.de port 2022.', 'sftp.vaultscope.de Port 2022.'),
      s('sftp-clients', 'Connect', 'Verbinden', 'sftp, rclone, SSHFS and desktop clients.', 'sftp, rclone, SSHFS und Desktop-Clients.'),
      s('web-file-manager', 'In the browser', 'Im Browser', 'sftp.vaultscope.de/web/client.', 'sftp.vaultscope.de/web/client.'),
      s('fthr-integration', 'FTHR preset', 'FTHR-Vorlage', 'Copy the FTHR configuration from the storage card.', 'FTHR-Konfiguration von der Speicherkarte kopieren.'),
    ],
  },
  '/docs/storage/backups': {
    keywords: ['backup', 'sicherung', 'rclone sync', 'cron', 'systemd', 'restore', 'wiederherstellen'],
    sections: [
      s('sync', 'Sync a folder', 'Ordner synchronisieren', 'rclone sync and rclone check.', 'rclone sync und rclone check.'),
      s('schedule', 'Run it every night', 'Jede Nacht ausführen', 'cron or a systemd timer.', 'cron oder ein systemd-Timer.'),
      s('restore', 'Restore', 'Wiederherstellen', 'rclone copy back and test restores.', 'Mit rclone copy zurückholen und Wiederherstellung testen.'),
    ],
  },
  '/docs/dedicated': {
    keywords: ['dedicated', 'dediziert', 'bare metal', 'ipmi', 'kvm', 'root', 'ssh'],
    sections: [
      s('hardware-specs', 'Your server page', 'Ihre Serverseite', 'IP, credentials, first SSH login.', 'IP, Zugangsdaten, erste SSH-Anmeldung.'),
      s('ipmi-kvm', 'IPMI / KVM console', 'IPMI/KVM-Konsole', 'Out-of-band access, BIOS, ISO virtual media.', 'Out-of-Band-Zugriff, BIOS, ISO als virtuelles Medium.'),
    ],
  },
  '/docs/dedicated/maintenance': {
    keywords: ['reinstall', 'neuinstallation', 'smartctl', 'sensors', 'dmesg', 'rdns', 'reverse dns', 'ptr'],
    sections: [
      s('power-reinstall', 'Power and reinstall', 'Power und Neuinstallation', 'Reinstall Bare-Metal OS erases all disks.', 'Reinstall Bare-Metal OS löscht alle Festplatten.'),
      s('hardware-diagnostics', 'Hardware diagnostics', 'Hardware-Diagnose', 'smartctl, sensors, dmesg.', 'smartctl, sensors, dmesg.'),
      s('network-uplinks', 'Network and reverse DNS', 'Netzwerk und Reverse DNS', 'PTR records by ticket after the A record.', 'PTR-Einträge per Ticket nach dem A-Eintrag.'),
    ],
  },
  '/docs/vps': {
    keywords: ['vps', 'cloud', 'ssh', 'ed25519', 'console', 'konsole', 'waitlist', 'warteliste'],
    sections: [
      s('connecting-ssh', 'Connect over SSH', 'Per SSH verbinden', 'ssh-keygen -t ed25519 and ~/.ssh/config.', 'ssh-keygen -t ed25519 und ~/.ssh/config.'),
      s('power-management', 'Power, console and reinstall', 'Power, Konsole und Neuinstallation', 'Start, stop, console, reinstall, cancel.', 'Start, Stopp, Konsole, Neuinstallation, Kündigung.'),
      s('networking-rdns', 'Reverse DNS', 'Reverse DNS', 'A record first, then a ticket.', 'Zuerst A-Eintrag, dann Ticket.'),
    ],
  },
  '/docs/billing': {
    keywords: ['invoice', 'rechnung', 'pay', 'bezahlen', 'pdf', 'overdue', 'suspended', 'gesperrt', 'cancel', 'kündigen', 'vat', 'vies', 'gobd'],
    sections: [
      s('pdf-and-payment', 'Pay and download', 'Bezahlen und herunterladen', 'Pay Open Invoice, Pay Now, PDF download.', 'Pay Open Invoice, Pay Now, PDF-Download.'),
      s('renewals-and-cancellations', 'Due dates, suspension and cancelling', 'Fälligkeit, Sperrung und Kündigung', 'Due in 14 days; suspended after 7 days overdue.', 'Fällig in 14 Tagen; Sperrung nach 7 Tagen Verzug.'),
      s('invoice-recipients', 'Invoice recipients', 'Rechnungsempfänger', 'Extra addresses confirmed by email.', 'Zusätzliche Adressen per E-Mail bestätigt.'),
      s('vat-taxation', 'VAT', 'Umsatzsteuer', 'VAT ID checked via VIES.', 'USt-IdNr. per VIES geprüft.'),
      s('gobd-compliance', 'Invoice records', 'Rechnungsaufbewahrung', 'INV- numbering, SHA-256 checksum.', 'INV-Nummerierung, SHA-256-Prüfsumme.'),
    ],
  },
  '/docs/support': {
    keywords: ['ticket', 'support', 'priority', 'priorität', 'attachment', 'anhang', 'status page', 'outage', 'ausfall'],
    sections: [
      s('submitting-tickets', 'Open a ticket', 'Ticket eröffnen', 'Dashboard → Support → Open Ticket.', 'Dashboard → Support → Open Ticket.'),
      s('priority-slas', 'Priority', 'Priorität', 'Low, Normal, High.', 'Low, Normal, High.'),
      s('ticket-lifecycle-attachments', 'Ticket status', 'Ticketstatus', 'Open, In Progress, Waiting Customer, Closed.', 'Open, In Progress, Waiting Customer, Closed.'),
      s('outage-escalation', 'Outages', 'Ausfälle', 'Check status.vaultscope.de, then open a High ticket.', 'status.vaultscope.de prüfen, dann High-Ticket eröffnen.'),
    ],
  },
  '/docs/troubleshooting': {
    keywords: ['problem', 'fehler', 'error', 'not working', 'funktioniert nicht', '401', '403', '402', 'abuse', 'dmca'],
    sections: [
      s('account-recovery', 'Sign-in and 2FA', 'Anmeldung und 2FA', 'Lost phone, no recovery codes, expired link.', 'Telefon verloren, keine Codes, abgelaufener Link.'),
      s('ocd-domain-troubleshooting', 'OCD apps and domains', 'OCD-Apps und Domains', 'Domain will not verify, rejected variables, app stops.', 'Domain lässt sich nicht bestätigen, abgelehnte Variablen, App stoppt.'),
      s('sftp-vps-ds-troubleshooting', 'SFTP and server access', 'SFTP und Serverzugriff', 'Port 2022, firewall lockout, server does not boot.', 'Port 2022, Firewall-Sperre, Server startet nicht.'),
      s('api-mcp-troubleshooting', 'API keys and assistants', 'API-Schlüssel und Assistenten', '401, 403 permission or channel, 402 checkout.', '401, 403 Berechtigung oder Kanal, 402 Checkout.'),
      s('abuse-dmca-reports', 'Report abuse or copyright', 'Missbrauch oder Urheberrecht melden', 'Public forms for abuse, DMCA and other reports.', 'Öffentliche Formulare für Missbrauch, DMCA und Sonstiges.'),
    ],
  },
  '/docs/api': {
    keywords: ['api', 'rest', 'http', 'json', 'curl', 'bearer', 'vs_live', 'quickstart', 'schnellstart', 'rate limit'],
    sections: [
      s('first-request', 'Your first request', 'Ihre erste Anfrage', 'GET /api-keys/self with Authorization: Bearer.', 'GET /api-keys/self mit Authorization: Bearer.'),
      s('conventions', 'Conventions', 'Konventionen', 'Base URL api.vaultscope.de/api/storefront, JSON, 120 requests per minute.', 'Basis-URL api.vaultscope.de/api/storefront, JSON, 120 Anfragen pro Minute.'),
    ],
  },
  '/docs/api/keys': {
    keywords: ['api key', 'api-schlüssel', 'token', 'rotate', 'rotieren', 'revoke', 'widerrufen', 'expiry', 'ablauf'],
    sections: [
      s('create-key', 'Create a key', 'Schlüssel erstellen', 'Dashboard → API; up to 25 active keys; shown once.', 'Dashboard → API; bis zu 25 aktive Schlüssel; nur einmal angezeigt.'),
      s('store-key', 'Store it safely', 'Sicher aufbewahren', 'Environment variables or a secret manager.', 'Umgebungsvariablen oder Secret-Manager.'),
      s('rotate-revoke', 'Rotate and revoke', 'Rotieren und widerrufen', 'Create new, deploy, revoke old.', 'Neu erstellen, einsetzen, alten widerrufen.'),
    ],
  },
  '/docs/api/permissions': {
    keywords: ['rbac', 'permission', 'berechtigung', 'scope', 'role', 'rolle', 'channel', 'kanal', 'mcp only', 'api only', 'preset', 'vorlage', 'orders:ocd', 'full access'],
    sections: [
      s('permissions', 'Permissions', 'Berechtigungen', 'account, services, ocd, orders, billing and tickets permissions.', 'Berechtigungen für Konto, Dienste, OCD, Bestellungen, Abrechnung und Tickets.'),
      s('presets', 'Presets', 'Vorlagen', 'Read only, Order OCD apps, Operate, Support, MCP only, API only, Full access.', 'Nur lesen, OCD bestellen, Betreiben, Support, Nur MCP, Nur API, Vollzugriff.'),
      s('channels', 'Channels: REST API, MCP, or both', 'Kanäle: REST-API, MCP oder beides', 'MCP-only keys are refused for direct calls.', 'Nur-MCP-Schlüssel werden bei direkten Aufrufen abgelehnt.'),
      s('examples', 'Examples', 'Beispiele', 'Example keys for assistants, pipelines and dashboards.', 'Beispielschlüssel für Assistenten, Pipelines und Dashboards.'),
      s('legacy-scopes', 'Older keys', 'Ältere Schlüssel', 'read, services, support and full bundles.', 'Bündel read, services, support und full.'),
    ],
  },
  '/docs/api/orders': {
    keywords: ['order', 'bestellung', 'checkout', '402', 'payment required', 'checkout_url', 'orders:create'],
    sections: [
      s('flow', 'How it works', 'Ablauf', 'Free orders start immediately; paid orders return a checkout link.', 'Kostenlose Bestellungen starten sofort; bezahlte liefern einen Checkout-Link.'),
      s('request', 'Request', 'Anfrage', 'POST /orders with product_id, billing_cycle, config.', 'POST /orders mit product_id, billing_cycle, config.'),
      s('payment-required', 'The 402 response', 'Die 402-Antwort', 'checkout_url valid 24 hours.', 'checkout_url 24 Stunden gültig.'),
      s('narrowing', 'orders:ocd vs orders:create', 'orders:ocd vs. orders:create', 'orders:ocd is limited to OCD products.', 'orders:ocd ist auf OCD-Produkte beschränkt.'),
    ],
  },
  '/docs/api/reference': {
    keywords: ['endpoint', 'endpunkt', 'reference', 'referenz', 'get', 'post', 'put', 'delete', '/services', '/ocd', '/tickets', '/invoices', 'openapi', 'swagger', 'postman', 'spec'],
    sections: [
      s('key', 'Key and account', 'Schlüssel und Konto', '/api-keys/self, /profile, /activity.', '/api-keys/self, /profile, /activity.'),
      s('catalog', 'Catalog (any key)', 'Katalog (jeder Schlüssel)', '/catalog, /ocd/apps, /ocd/games.', '/catalog, /ocd/apps, /ocd/games.'),
      s('services', 'Services', 'Dienste', '/services and power actions.', '/services und Power-Aktionen.'),
      s('ocd', 'OCD', 'OCD', 'Logs, env, databases, groups, nodes, domains, export.', 'Logs, Env, Datenbanken, Gruppen, Nodes, Domains, Export.'),
      s('orders', 'Orders', 'Bestellungen', 'POST /orders, dedicated quotes.', 'POST /orders, dedizierte Angebote.'),
      s('billing', 'Billing', 'Abrechnung', '/billing, /invoices, invoice payments.', '/billing, /invoices, Rechnungszahlungen.'),
      s('tickets', 'Support tickets', 'Support-Tickets', '/tickets and messages.', '/tickets und Nachrichten.'),
      s('browser-only', 'Browser login only', 'Nur per Browser-Anmeldung', 'Endpoints that refuse API keys.', 'Endpunkte, die API-Schlüssel ablehnen.'),
    ],
  },
  '/docs/api/errors': {
    keywords: ['error', 'fehler', '400', '401', '402', '403', '404', '429', 'retry', 'backoff'],
    sections: [
      s('format', 'Error format', 'Fehlerformat', '{"error": "..."}', '{"error": "..."}'),
      s('status-codes', 'Status codes', 'Statuscodes', '400, 401, 402, 403, 404, 429, 5xx.', '400, 401, 402, 403, 404, 429, 5xx.'),
      s('forbidden-messages', '403 messages', '403-Meldungen', 'Permission, channel and order restriction messages.', 'Meldungen zu Berechtigung, Kanal und Bestellbeschränkung.'),
      s('retries', 'Retries', 'Wiederholungen', 'Exponential backoff; orders are not idempotent.', 'Exponentieller Backoff; Bestellungen sind nicht idempotent.'),
    ],
  },
  '/docs/mcp': {
    keywords: ['mcp', 'model context protocol', 'ai', 'ki', 'assistant', 'assistent', 'claude', 'cursor', 'agent', 'llm'],
    sections: [
      s('how-it-works', 'How it works', 'So funktioniert es', 'mcp.vaultscope.dev/mcp over Streamable HTTP; key optional.', 'mcp.vaultscope.dev/mcp über Streamable HTTP; Schlüssel optional.'),
      s('start', 'Start here', 'Hier beginnen', 'Create an MCP-only key, connect, ask who am I.', 'Nur-MCP-Schlüssel erstellen, verbinden, „Wer bin ich“ fragen.'),
    ],
  },
  '/docs/mcp/connect': {
    keywords: ['claude code', 'claude desktop', 'cursor', 'vs code', 'mcp.json', 'mcp-remote', 'stdio', 'self-host'],
    sections: [
      s('client-setup', 'Client configuration', 'Client-Konfiguration', 'Claude Code, Claude Desktop, Cursor, VS Code.', 'Claude Code, Claude Desktop, Cursor, VS Code.'),
      s('endpoints', 'Self-hosting (stdio)', 'Selbst betreiben (stdio)', 'VAULTSCOPE_TOKEN needs the api channel.', 'VAULTSCOPE_TOKEN braucht den Kanal api.'),
    ],
  },
  '/docs/mcp/tools': {
    keywords: ['tool', 'vaultscope_', 'whoami', 'order_ocd_app', 'service_power', 'get_ocd_logs', 'create_ticket', 'confirm', 'reinstall_service', 'quote_dedicated'],
    sections: [
      s('public', 'Catalog and platform', 'Katalog und Plattform', 'list_products, search_ocd_apps, check_tier_compatibility.', 'list_products, search_ocd_apps, check_tier_compatibility.'),
      s('services', 'Services', 'Dienste', 'list_services, get_service, service_power, cancel_service.', 'list_services, get_service, service_power, cancel_service.'),
      s('ocd', 'OCD apps and domains', 'OCD-Apps und Domains', 'Logs, env, groups, nodes, domains.', 'Logs, Env, Gruppen, Nodes, Domains.'),
      s('orders', 'Orders', 'Bestellungen', 'order_ocd_app and order_product return checkout links.', 'order_ocd_app und order_product liefern Checkout-Links.'),
      s('support', 'Support', 'Support', 'list_tickets, create_ticket, reply_ticket.', 'list_tickets, create_ticket, reply_ticket.'),
      s('available-tools', 'Confirmation and safety', 'Bestätigung und Sicherheit', 'confirm: true for stop, kill, cancel and env changes.', 'confirm: true für Stopp, Kill, Kündigung und Env-Änderungen.'),
    ],
  },
  '/docs/mcp/resources-prompts': {
    keywords: ['resource', 'ressource', 'prompt', 'vaultscope://', 'recommend-ocd-stack', 'troubleshoot-service', 'monthly-cost-review'],
    sections: [
      s('resources', 'Resources', 'Ressourcen', 'Catalog, templates, overview, account services.', 'Katalog, Vorlagen, Überblick, Kontodienste.'),
      s('prompts', 'Prompts', 'Prompts', 'recommend-ocd-stack, troubleshoot-service, monthly-cost-review.', 'recommend-ocd-stack, troubleshoot-service, monthly-cost-review.'),
    ],
  },
  '/docs/mcp/security': {
    keywords: ['security', 'sicherheit', 'prompt injection', 'least privilege', 'redaction'],
    sections: [
      s('layers', 'Layers of protection', 'Schutzebenen', 'Permissions, channels, confirmation, checkout links, redaction.', 'Berechtigungen, Kanäle, Bestätigung, Checkout-Links, Schwärzung.'),
      s('prompt-injection', 'Untrusted content', 'Nicht vertrauenswürdige Inhalte', 'Keep keys narrow.', 'Schlüssel eng halten.'),
      s('checklist', 'Checklist', 'Checkliste', 'One key per assistant, MCP only, expiry.', 'Ein Schlüssel pro Assistent, nur MCP, Ablaufdatum.'),
    ],
  },
  '/docs/mcp/examples': {
    keywords: ['example', 'beispiel', 'prompt', 'deploy', 'troubleshoot', 'costs', 'kosten'],
    sections: [
      s('deploy', 'Deploy an app', 'App bereitstellen', 'Uptime Kuma on the smallest tier.', 'Uptime Kuma im kleinsten Tarif.'),
      s('troubleshoot', 'Find out why an app is down', 'Herausfinden, warum eine App ausgefallen ist', 'Logs and state.', 'Logs und Status.'),
      s('env', 'Change a setting and restart', 'Einstellung ändern und neu starten', 'update_ocd_env then restart.', 'update_ocd_env, dann Neustart.'),
      s('domain', 'Connect a domain', 'Domain verbinden', 'add_ocd_domain and verify_ocd_domain.', 'add_ocd_domain und verify_ocd_domain.'),
      s('costs', 'Review costs', 'Kosten prüfen', 'billing_overview and list_invoices.', 'billing_overview und list_invoices.'),
      s('ticket', 'File a ticket with evidence', 'Ticket mit Belegen anlegen', 'get_ocd_logs and create_ticket.', 'get_ocd_logs und create_ticket.'),
    ],
  },
};

const INDEX: IndexArticle[] = DOCS_NAV.flatMap((group) =>
  group.items.map((item) => ({
    id: item.path.replace(/^\/docs\/?/, '').replace(/\//g, '-') || 'overview',
    title: item.label,
    category: group.label,
    path: item.path,
    description: item.summary ?? item.label,
    keywords: DETAILS[item.path]?.keywords ?? [],
    sections: DETAILS[item.path]?.sections ?? [],
  })),
);

export const DOCS_INDEX: IndexArticle[] = INDEX;

/**
 * The index as published at /docs-index.json (written by the build, see vite.config.ts).
 * Vi, the Discord bot, downloads it for its /docs command and ranks results with a port of
 * `searchDocs` below, so keep the raw bilingual fields and change both together.
 */
export function docsIndexPayload(generatedAt = new Date().toISOString()) {
  return { version: 1, generated_at: generatedAt, articles: DOCS_INDEX };
}

export interface SearchMatch {
  article: DocArticle;
  matchedSection?: DocSection;
  matchedField: 'title' | 'description' | 'section-title' | 'section-content' | 'keyword';
  matchSnippet: string;
  score: number;
}

const pick = (b: Bi, lang: 'en' | 'de') => (lang === 'de' && b.de ? b.de : b.en);

function resolve(a: IndexArticle, lang: 'en' | 'de'): DocArticle {
  return {
    id: a.id,
    title: pick(a.title, lang),
    category: pick(a.category, lang),
    path: a.path,
    description: pick(a.description, lang),
    keywords: a.keywords,
    sections: a.sections.map((s) => ({ id: s.id, title: pick(s.title, lang), content: pick(s.content, lang) })),
  };
}

/** Searches titles, descriptions, keywords, and sections in both languages; results use `lang`. */
export function searchDocs(query: string, lang: 'en' | 'de' = 'en'): SearchMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const has = (b: Bi, t: string) => b.en.toLowerCase().includes(t) || (b.de ?? '').toLowerCase().includes(t);
  const results: SearchMatch[] = [];

  for (const raw of INDEX) {
    const article = resolve(raw, lang);
    let score = 0;
    let matchedField: SearchMatch['matchedField'] = 'description';
    let snippet = article.description;
    let bestSection: DocSection | undefined;

    if (terms.every((t) => has(raw.title, t))) score += 100;
    else if (terms.some((t) => has(raw.title, t))) score += 50;
    if (score > 0) matchedField = 'title';

    const kw = raw.keywords.filter((k) => terms.some((t) => k.includes(t)));
    if (raw.keywords.some((k) => k === q || (terms.length > 1 && k.includes(q)))) score += 80;
    if (kw.length) {
      score += 30 * kw.length;
      if (matchedField !== 'title') matchedField = 'keyword';
    }

    if (terms.some((t) => has(raw.description, t))) score += 25;

    raw.sections.forEach((sec, i) => {
      const resolved = article.sections[i];
      if (terms.some((t) => has(sec.title, t))) {
        score += 40;
        if (!bestSection || matchedField !== 'section-title') {
          bestSection = resolved;
          matchedField = 'section-title';
          snippet = resolved.content;
        }
      } else if (terms.some((t) => has(sec.content, t))) {
        score += 20;
        if (!bestSection) {
          bestSection = resolved;
          if (matchedField !== 'title') matchedField = 'section-content';
          snippet = resolved.content;
        }
      }
    });

    if (score > 0) results.push({ article, matchedSection: bestSection, matchedField, matchSnippet: snippet, score });
  }

  return results.sort((a, b) => b.score - a.score);
}
