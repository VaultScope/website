/**
 * Client-side search index for every documentation route.
 * Section ids must match the `id` attributes rendered by each page so a result
 * can deep-link to the exact section. Customer guides carry German strings;
 * Systems & API pages are English-only reference.
 */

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

const GUIDES: Bi = { en: 'Guides', de: 'Anleitungen' };
const SYSTEMS: Bi = { en: 'Systems & API' };

const INDEX: IndexArticle[] = [
  {
    id: 'overview',
    title: { en: 'VaultScope Documentation', de: 'VaultScope-Dokumentation' },
    category: GUIDES,
    path: '/docs',
    description: {
      en: 'Map of the customer guides and the hostnames, ports, and dashboard locations you need most.',
      de: 'Übersicht der Kundenanleitungen sowie Hostnamen, Ports und Dashboard-Bereiche, die Sie am häufigsten brauchen.',
    },
    keywords: ['overview', 'überblick', 'documentation', 'dokumentation', 'hostname', 'port', 'endpoint', 'sftp.vaultscope.de', 'ocd.vaultscope.de', 'mcp.vaultscope.dev'],
    sections: [
      {
        id: 'connection-details',
        title: { en: 'Connection details', de: 'Verbindungsdaten' },
        content: {
          en: 'SFTP on sftp.vaultscope.de port 2022, OCD panel at ocd.vaultscope.de, SSH port 22 for servers, MCP at https://mcp.vaultscope.dev/mcp.',
          de: 'SFTP auf sftp.vaultscope.de Port 2022, OCD-Panel unter ocd.vaultscope.de, SSH Port 22 für Server, MCP unter https://mcp.vaultscope.dev/mcp.',
        },
      },
    ],
  },
  {
    id: 'customer-getting-started',
    title: { en: 'Get started', de: 'Loslegen' },
    category: GUIDES,
    path: '/docs/customer/getting-started',
    description: {
      en: 'Choose a service you can order today, create an EU customer account, verify your email, sign in, and enable 2FA.',
      de: 'Einen aktuell bestellbaren Dienst wählen, ein EU-Kundenkonto anlegen, E-Mail bestätigen, anmelden und 2FA aktivieren.',
    },
    keywords: ['login', 'sign in', 'anmelden', 'register', 'registrieren', 'account', 'konto', 'eu', 'vat id', 'ust-idnr', '2fa', 'mfa', 'totp', 'recovery codes', 'wiederherstellungscodes', 'close account', 'konto schließen', 'availability', 'verfügbar'],
    sections: [
      { id: 'choose-service', title: { en: 'Choose a service', de: 'Dienst wählen' }, content: { en: 'Which services have plans you can order right now, live from the catalog.', de: 'Welche Dienste aktuell bestellbare Tarife haben, live aus dem Katalog.' } },
      { id: 'create-account', title: { en: 'Create an account', de: 'Konto anlegen' }, content: { en: 'Register at /register from any of the 27 EU member states; password at least 8 characters; optional company and EU VAT ID.', de: 'Registrierung unter /register aus allen 27 EU-Mitgliedstaaten; Passwort mindestens 8 Zeichen; optional Firma und USt-IdNr.' } },
      { id: 'verify-email', title: { en: 'Verify your email', de: 'E-Mail bestätigen' }, content: { en: 'Open the time-limited link or request a new one under Dashboard → Account.', de: 'Den befristeten Link öffnen oder unter Dashboard → Konto einen neuen anfordern.' } },
      { id: 'sign-in', title: { en: 'Sign in', de: 'Anmelden' }, content: { en: 'Sign in at /login with email, password, and a 6-digit code or recovery code if 2FA is on.', de: 'Anmeldung unter /login mit E-Mail, Passwort und 6-stelligem Code oder Wiederherstellungscode bei aktivierter 2FA.' } },
      { id: 'two-factor-auth', title: { en: 'Turn on two-factor authentication', de: 'Zwei-Faktor-Authentifizierung aktivieren' }, content: { en: 'Set up 2FA under /dashboard/profile/mfa and store the recovery codes offline.', de: '2FA unter /dashboard/profile/mfa einrichten und Wiederherstellungscodes offline aufbewahren.' } },
      { id: 'account-settings', title: { en: 'Account settings', de: 'Kontoeinstellungen' }, content: { en: 'Profile, Security, Billing, and Activity tabs; invoice recipients; Quick Navigation; closing your account.', de: 'Reiter Konto, Sicherheit, Abrechnung und Aktivität; Rechnungsempfänger; Schnellnavigation; Konto schließen.' } },
    ],
  },
  {
    id: 'customer-ordering',
    title: { en: 'Order a service', de: 'Dienst bestellen' },
    category: GUIDES,
    path: '/docs/customer/ordering',
    description: {
      en: 'Order from Dashboard → Deploy New Service, choose a billing term, apply a promo code, claim a partner link, and track the order.',
      de: 'Über Dashboard → Neuen Dienst bereitstellen bestellen, Laufzeit wählen, Gutscheincode einlösen, Partner-Link nutzen, Bestellung verfolgen.',
    },
    keywords: ['order', 'bestellen', 'checkout', 'promo code', 'gutschein', 'trial', 'testzeitraum', 'partner', '/ps/', 'quarterly', 'annually', 'jährlich', 'stripe', 'orders', 'setup fee'],
    sections: [
      { id: 'deploy-flow', title: { en: 'Start an order', de: 'Bestellung starten' }, content: { en: 'Open /dashboard/new and pick a category with a listed plan.', de: '/dashboard/new öffnen und eine Kategorie mit gelistetem Tarif wählen.' } },
      { id: 'billing-cycles-promo', title: { en: 'Billing terms and promo codes', de: 'Laufzeiten und Gutscheincodes' }, content: { en: 'Monthly, quarterly, semiannual, annual, or triennial terms for dedicated servers; setup fees; server-side promo validation.', de: 'Monatlich, vierteljährlich, halbjährlich, jährlich oder dreijährlich bei dedizierten Servern; Einrichtungsgebühren; Gutscheinprüfung.' } },
      { id: 'partner-campaigns', title: { en: 'Partner links', de: 'Partner-Links' }, content: { en: 'Partner pages at /ps/:slug can set trial length, lock an app, limit one claim per account, and include a Domain Add-On grant.', de: 'Partnerseiten unter /ps/:slug können Testdauer setzen, eine App festlegen, eine Einlösung pro Konto erlauben und das Domain-Add-on enthalten.' } },
      { id: 'checkout-and-tracking', title: { en: 'Pay and track the order', de: 'Bezahlen und Bestellung verfolgen' }, content: { en: 'Confirm the legal checkboxes, pay with Stripe, and follow provisioning under /dashboard/orders.', de: 'Rechtliche Bestätigungen setzen, mit Stripe bezahlen, Bereitstellung unter /dashboard/orders verfolgen.' } },
    ],
  },
  {
    id: 'customer-ocd',
    title: { en: 'Deploy apps (OCD)', de: 'Apps bereitstellen (OCD)' },
    category: GUIDES,
    path: '/docs/customer/ocd',
    description: {
      en: 'Run catalog apps or your own Docker Compose on One-Click Deploy, manage env vars and databases, add *.vaultscope.dev or custom domains, and export your stack.',
      de: 'Katalog-Apps oder eigenes Docker Compose mit One-Click Deploy betreiben, Variablen und Datenbanken verwalten, Domains verbinden, Stack exportieren.',
    },
    keywords: ['ocd', 'odp', 'one-click deploy', 'pelican', 'docker', 'compose', 'subdomain', 'vaultscope.dev', 'custom domain', 'eigene domain', 'domain add-on', '1.99', 'database', 'datenbank', 'env', 'umgebungsvariablen', 'byo', 'node', 'migration', 'export', 'restore.sh', 'cname', 'txt'],
    sections: [
      { id: 'what-is-ocd', title: { en: 'How OCD works', de: 'So funktioniert OCD' }, content: { en: 'Containers on the Pelican panel at ocd.vaultscope.de or on your own Linux server, managed from /dashboard/odp.', de: 'Container auf dem Pelican-Panel unter ocd.vaultscope.de oder auf Ihrem eigenen Linux-Server, verwaltet unter /dashboard/odp.' } },
      { id: 'apps-compose-partners', title: { en: 'Deploy an app', de: 'App bereitstellen' }, content: { en: 'Catalog templates with tier minimums and SPDX license checks, custom Docker Compose, partner presets.', de: 'Katalogvorlagen mit Mindesttarif und SPDX-Lizenzprüfung, eigenes Docker Compose, Partner-Vorgaben.' } },
      { id: 'instance-management', title: { en: 'Manage a running app', de: 'Laufende App verwalten' }, content: { en: 'Start, Restart, Stop, Kill, Reinstall; .env variables; Pelican databases; container logs.', de: 'Start, Neustart, Stopp, Kill, Neuinstallation; .env-Variablen; Pelican-Datenbanken; Container-Logs.' } },
      { id: 'domains-addon', title: { en: 'Add a domain', de: 'Domain hinzufügen' }, content: { en: 'One free *.vaultscope.dev subdomain per OCD instance; the €1.99/mo account Domain Add-On adds 5 subdomains and unlimited custom domains.', de: 'Eine kostenlose *.vaultscope.dev-Subdomain pro OCD-Instanz; das Domain-Add-on für 1,99 €/Monat pro Konto bringt 5 Subdomains und unbegrenzt eigene Domains.' } },
      { id: 'dns-and-security-guardrails', title: { en: 'Custom domain DNS and blocked variables', de: 'DNS für eigene Domains und gesperrte Variablen' }, content: { en: 'TXT _vaultscope-challenge.<domain> plus CNAME to fsn1.vaultscope.dev; reserved env keys such as PATH, HOME, LD_PRELOAD, DOCKER_HOST, PELICAN_*, SERVER_*.', de: 'TXT _vaultscope-challenge.<domain> plus CNAME auf fsn1.vaultscope.dev; reservierte Variablen wie PATH, HOME, LD_PRELOAD, DOCKER_HOST, PELICAN_*, SERVER_*.' } },
      { id: 'groups-nodes-migration', title: { en: 'Groups, your own server, and export', de: 'Gruppen, eigener Server und Export' }, content: { en: 'OCD groups share a private network; register a server under My Nodes; export docker-compose.yml, .env.example, restore.sh.', de: 'OCD-Gruppen teilen ein privates Netzwerk; Server unter My Nodes registrieren; docker-compose.yml, .env.example, restore.sh exportieren.' } },
    ],
  },
  {
    id: 'customer-sftp',
    title: { en: 'Store backups (SFTP)', de: 'Backups speichern (SFTP)' },
    category: GUIDES,
    path: '/docs/customer/sftp',
    description: {
      en: 'Connect to sftp.vaultscope.de on port 2022 with sftp, rclone, SSHFS, a desktop client, the browser web client, or the FTHR preset.',
      de: 'Verbindung zu sftp.vaultscope.de auf Port 2022 mit sftp, rclone, SSHFS, Desktop-Client, Web-Client im Browser oder FTHR-Vorlage.',
    },
    keywords: ['sftp', 'storage', 'speicher', 'backup', 'port 2022', 'sftp.vaultscope.de', 'web client', '/web/client', 'fthr', 'sshfs', 'rclone', 'rsync', 'filezilla', 'winscp', 'cyberduck', 'zfs'],
    sections: [
      { id: 'connection-details', title: { en: 'Connection details', de: 'Verbindungsdaten' }, content: { en: 'Host sftp.vaultscope.de, port 2022, username and password from /dashboard/sftp.', de: 'Host sftp.vaultscope.de, Port 2022, Benutzername und Passwort aus /dashboard/sftp.' } },
      { id: 'sftp-clients', title: { en: 'Connect from a terminal or desktop client', de: 'Per Terminal oder Desktop-Client verbinden' }, content: { en: 'sftp -P 2022, rsync -e "ssh -p 2022", sshfs -p 2022, rclone, FileZilla, WinSCP, Cyberduck.', de: 'sftp -P 2022, rsync -e "ssh -p 2022", sshfs -p 2022, rclone, FileZilla, WinSCP, Cyberduck.' } },
      { id: 'web-file-manager', title: { en: 'Use the browser', de: 'Im Browser arbeiten' }, content: { en: 'Web client at https://sftp.vaultscope.de/web/client.', de: 'Web-Client unter https://sftp.vaultscope.de/web/client.' } },
      { id: 'fthr-integration', title: { en: 'FTHR preset', de: 'FTHR-Vorlage' }, content: { en: 'CONFIGURATIONS → FTHR copies a JSON config with your credentials.', de: 'CONFIGURATIONS → FTHR kopiert eine JSON-Konfiguration mit Ihren Zugangsdaten.' } },
    ],
  },
  {
    id: 'customer-vps',
    title: { en: 'Cloud VPS', de: 'Cloud VPS' },
    category: GUIDES,
    path: '/docs/customer/vps',
    description: {
      en: 'Ed25519 SSH keys, power actions, the browser console, reinstalling the OS, cancelling, and reverse DNS for a Cloud VPS.',
      de: 'Ed25519-SSH-Schlüssel, Power-Aktionen, Browser-Konsole, Neuinstallation, Kündigung und Reverse DNS für einen Cloud VPS.',
    },
    keywords: ['vps', 'cloud', 'ssh', 'ed25519', 'console', 'konsole', 'reinstall', 'neuinstallation', 'power', 'ptr', 'rdns', 'reverse dns', 'cancel', 'kündigen', 'waitlist', 'warteliste'],
    sections: [
      { id: 'connecting-ssh', title: { en: 'Connect with SSH', de: 'Per SSH verbinden' }, content: { en: 'Generate an Ed25519 key with ssh-keygen and connect to the IP shown in /dashboard/vps.', de: 'Ed25519-Schlüssel mit ssh-keygen erzeugen und mit der IP aus /dashboard/vps verbinden.' } },
      { id: 'power-management', title: { en: 'Power, console, reinstall, cancel', de: 'Power, Konsole, Neuinstallation, Kündigung' }, content: { en: 'Start, Restart, Stop, Console in a new tab, Reinstall Operating System, Cancel at Period End or Immediate.', de: 'Start, Neustart, Stopp, Konsole im neuen Tab, Betriebssystem neu installieren, Kündigung zum Laufzeitende oder sofort.' } },
      { id: 'networking-rdns', title: { en: 'OCD node and reverse DNS', de: 'OCD-Node und Reverse DNS' }, content: { en: 'Register the VPS under OCD → My Nodes; request PTR records by support ticket.', de: 'VPS unter OCD → My Nodes registrieren; PTR-Einträge per Support-Ticket anfragen.' } },
    ],
  },
  {
    id: 'customer-dedicated',
    title: { en: 'Dedicated servers', de: 'Dedizierte Server' },
    category: GUIDES,
    path: '/docs/customer/dedicated',
    description: {
      en: 'Track delivery, open an IPMI/KVM session, power and reinstall, collect SMART and kernel diagnostics, and request reverse DNS.',
      de: 'Bereitstellung verfolgen, IPMI/KVM-Sitzung öffnen, Power und Neuinstallation, SMART- und Kernel-Diagnose sammeln, Reverse DNS anfragen.',
    },
    keywords: ['dedicated', 'dediziert', 'bare-metal', 'ipmi', 'kvm', 'virtual media', 'iso', 'smartctl', 'diagnostics', 'diagnose', 'orders', '/dashboard/ds', 'pre-order', 'vorbestellung'],
    sections: [
      { id: 'hardware-specs', title: { en: 'Delivery and where to manage it', de: 'Bereitstellung und Verwaltung' }, content: { en: 'Follow the order under /dashboard/orders; standard builds up to 7 business days, pre-order systems up to 2 weeks.', de: 'Bestellung unter /dashboard/orders verfolgen; Standardkonfigurationen bis zu 7 Werktage, Vorbestellungen bis zu 2 Wochen.' } },
      { id: 'ipmi-kvm', title: { en: 'Open the IPMI/KVM console', de: 'IPMI/KVM-Konsole öffnen' }, content: { en: 'IPMI / KVM on /dashboard/ds/:id shows a console URL, username, and password.', de: 'IPMI / KVM auf /dashboard/ds/:id zeigt Konsolen-URL, Benutzername und Passwort.' } },
      { id: 'power-reinstall', title: { en: 'Power and reinstall', de: 'Power und Neuinstallation' }, content: { en: 'Start, Restart, Stop, Reinstall Bare-Metal OS.', de: 'Start, Neustart, Stopp, Bare-Metal-Betriebssystem neu installieren.' } },
      { id: 'hardware-diagnostics', title: { en: 'Collect diagnostics', de: 'Diagnose sammeln' }, content: { en: 'smartctl, sensors, and dmesg output for a support ticket.', de: 'Ausgaben von smartctl, sensors und dmesg für ein Support-Ticket.' } },
      { id: 'network-uplinks', title: { en: 'IP addresses and reverse DNS', de: 'IP-Adressen und Reverse DNS' }, content: { en: 'Primary IPv4 in the server panel; PTR and extra IPs by ticket.', de: 'Primäre IPv4 im Server-Bereich; PTR und weitere IPs per Ticket.' } },
    ],
  },
  {
    id: 'customer-billing',
    title: { en: 'Billing & invoices', de: 'Abrechnung & Rechnungen' },
    category: GUIDES,
    path: '/docs/customer/billing',
    description: {
      en: 'Pay open invoices, download PDFs, understand due dates and suspension, add invoice recipients, verify a VAT ID, and cancel a service.',
      de: 'Offene Rechnungen bezahlen, PDFs laden, Fälligkeit und Sperrung verstehen, Rechnungsempfänger hinzufügen, USt-IdNr. prüfen, Dienst kündigen.',
    },
    keywords: ['billing', 'abrechnung', 'invoice', 'rechnung', 'pdf', 'gobd', 'din 5008', 'sha-256', 'vat', 'vies', 'ust', '19 ustg', 'stripe', 'overdue', 'überfällig', 'suspended', 'gesperrt', 'cancel', 'kündigen', 'recipients', 'empfänger'],
    sections: [
      { id: 'pdf-and-payment', title: { en: 'Pay an invoice and download the PDF', de: 'Rechnung bezahlen und PDF laden' }, content: { en: 'Open /dashboard/profile/billing, pay pending or overdue invoices with Stripe, download PDFs.', de: '/dashboard/profile/billing öffnen, offene oder überfällige Rechnungen mit Stripe bezahlen, PDFs laden.' } },
      { id: 'renewals-and-cancellations', title: { en: 'Due dates, renewals, and cancelling', de: 'Fälligkeit, Verlängerung und Kündigung' }, content: { en: 'Renewal invoices are due 14 days after issue; overdue more than 7 days suspends the service; cancel at period end or immediately.', de: 'Verlängerungsrechnungen sind 14 Tage nach Ausstellung fällig; mehr als 7 Tage überfällig sperrt den Dienst; Kündigung zum Laufzeitende oder sofort.' } },
      { id: 'invoice-recipients', title: { en: 'Invoice recipients', de: 'Rechnungsempfänger' }, content: { en: 'Add verified extra email addresses for invoices under Dashboard → Account.', de: 'Bestätigte zusätzliche E-Mail-Adressen für Rechnungen unter Dashboard → Konto hinzufügen.' } },
      { id: 'vat-taxation', title: { en: 'VAT and VAT ID', de: 'Umsatzsteuer und USt-IdNr.' }, content: { en: 'Tax follows the storefront tax setting, including the § 19 UStG notice; verify an EU VAT ID via VIES.', de: 'Steuer folgt der Shop-Einstellung, inklusive Hinweis nach § 19 UStG; EU-USt-IdNr. über VIES prüfen.' } },
      { id: 'gobd-compliance', title: { en: 'What an invoice contains', de: 'Was eine Rechnung enthält' }, content: { en: 'Sequential INV- numbers, DIN 5008 layout, SHA-256 checksum in the PDF footer.', de: 'Fortlaufende INV-Nummern, Layout nach DIN 5008, SHA-256-Prüfsumme in der PDF-Fußzeile.' } },
    ],
  },
  {
    id: 'customer-support',
    title: { en: 'Support tickets', de: 'Support-Tickets' },
    category: GUIDES,
    path: '/docs/customer/support',
    description: {
      en: 'Open a ticket from the dashboard, add useful context, attach PNG, JPEG, or WebP screenshots up to 10 MB, and check service status.',
      de: 'Ticket im Dashboard eröffnen, hilfreichen Kontext ergänzen, PNG-, JPEG- oder WebP-Screenshots bis 10 MB anhängen, Dienststatus prüfen.',
    },
    keywords: ['support', 'ticket', 'hilfe', 'attachment', 'anhang', 'screenshot', '10 mb', 'png', 'jpeg', 'webp', 'status', 'status.vaultscope.de', 'support@vaultscope.de', 'priority', 'priorität'],
    sections: [
      { id: 'submitting-tickets', title: { en: 'Open a ticket', de: 'Ticket eröffnen' }, content: { en: 'Open Ticket under /dashboard/support with subject, description, category, and priority.', de: 'Open Ticket unter /dashboard/support mit Betreff, Beschreibung, Kategorie und Priorität.' } },
      { id: 'priority-slas', title: { en: 'Category and priority', de: 'Kategorie und Priorität' }, content: { en: 'What the choices mean; no contractual response times.', de: 'Was die Auswahl bedeutet; keine vertraglichen Reaktionszeiten.' } },
      { id: 'ticket-lifecycle-attachments', title: { en: 'Replies, status, and attachments', de: 'Antworten, Status und Anhänge' }, content: { en: 'Open, In Progress, Waiting Customer, Closed; email on staff reply; PNG, JPEG, WebP up to 10 MB.', de: 'Offen, In Bearbeitung, Warten auf Kunde, Geschlossen; E-Mail bei Antwort; PNG, JPEG, WebP bis 10 MB.' } },
      { id: 'outage-escalation', title: { en: 'Outages', de: 'Störungen' }, content: { en: 'Check status.vaultscope.de, then ticket or email support@vaultscope.de.', de: 'status.vaultscope.de prüfen, dann Ticket oder E-Mail an support@vaultscope.de.' } },
    ],
  },
  {
    id: 'customer-troubleshooting',
    title: { en: 'Troubleshooting', de: 'Fehlerbehebung' },
    category: GUIDES,
    path: '/docs/customer/troubleshooting',
    description: {
      en: 'Recover from a lost 2FA device, fix custom domain verification and rejected env keys, solve SFTP connection errors, reach a locked-out server, and report abuse.',
      de: 'Nach Verlust des 2FA-Geräts wieder anmelden, Domain-Prüfung und abgelehnte Variablen beheben, SFTP-Fehler lösen, ausgesperrten Server erreichen, Missbrauch melden.',
    },
    keywords: ['troubleshooting', 'fehlerbehebung', 'recovery code', '2fa lost', 'dns', 'txt', 'cname', 'dig', 'env', 'ld_preload', 'port 2022', 'connection refused', 'console', 'ipmi', 'abuse', 'missbrauch', 'dmca'],
    sections: [
      { id: 'account-recovery', title: { en: 'Sign-in and 2FA', de: 'Anmeldung und 2FA' }, content: { en: 'Use a recovery code, then re-enroll 2FA; request a new verification link.', de: 'Wiederherstellungscode nutzen, dann 2FA neu einrichten; neuen Bestätigungslink anfordern.' } },
      { id: 'ocd-domain-troubleshooting', title: { en: 'OCD apps and domains', de: 'OCD-Apps und Domains' }, content: { en: 'Verify TXT and CNAME with dig, check rejected env keys, read container logs.', de: 'TXT und CNAME mit dig prüfen, abgelehnte Variablen prüfen, Container-Logs lesen.' } },
      { id: 'sftp-vps-ds-troubleshooting', title: { en: 'SFTP and server access', de: 'SFTP und Serverzugriff' }, content: { en: 'Port 2022 for SFTP; use the VPS console or IPMI/KVM when SSH is blocked.', de: 'Port 2022 für SFTP; bei gesperrtem SSH VPS-Konsole oder IPMI/KVM nutzen.' } },
      { id: 'abuse-dmca-reports', title: { en: 'Report abuse or copyright', de: 'Missbrauch oder Urheberrecht melden' }, content: { en: 'Forms at /report/abuse, /report/dmca, and /report/other.', de: 'Formulare unter /report/abuse, /report/dmca und /report/other.' } },
    ],
  },
  {
    id: 'customer-mcp',
    title: { en: 'MCP server', de: 'MCP-Server' },
    category: GUIDES,
    path: '/docs/customer/mcp',
    description: {
      en: 'Connect AI assistants to https://mcp.vaultscope.dev/mcp or run VaultScope/mcp locally over stdio; tools, resources, and authentication.',
      de: 'KI-Assistenten mit https://mcp.vaultscope.dev/mcp verbinden oder VaultScope/mcp lokal über stdio betreiben; Tools, Ressourcen und Authentifizierung.',
    },
    keywords: ['mcp', 'mcp.vaultscope.dev', 'model context protocol', 'streamable http', 'stdio', 'agpl', 'bearer', 'jwt', 'vaultscope_list_products', 'vaultscope_search_ocd_apps', 'vaultscope_manage_ocd_power', 'claude', 'cursor'],
    sections: [
      { id: 'endpoints', title: { en: 'Endpoints', de: 'Endpunkte' }, content: { en: 'https://mcp.vaultscope.dev/mcp, /.well-known/mcp.json, github.com/VaultScope/mcp.', de: 'https://mcp.vaultscope.dev/mcp, /.well-known/mcp.json, github.com/VaultScope/mcp.' } },
      { id: 'client-setup', title: { en: 'Configure your client', de: 'Client konfigurieren' }, content: { en: 'mcpServers.vaultscope with an optional Authorization: Bearer header, or node dist/cli.js over stdio.', de: 'mcpServers.vaultscope mit optionalem Authorization-Bearer-Header oder node dist/cli.js über stdio.' } },
      { id: 'available-tools', title: { en: 'Tools and resources', de: 'Tools und Ressourcen' }, content: { en: 'Four public tools, three tools that need a token, three resources, one prompt.', de: 'Vier öffentliche Tools, drei Tools mit Token, drei Ressourcen, ein Prompt.' } },
    ],
  },

  // ─── Systems & API (English reference) ──────────────────────────────────
  {
    id: 'systems-overview',
    title: { en: 'Systems overview' },
    category: SYSTEMS,
    path: '/docs/systems',
    description: { en: 'The four VaultScope systems, how they talk to each other, and their build and test commands.' },
    keywords: ['systems', 'storefront', 'vamos', 'camos', 'mcp', 'repository', 'npm run dev', 'cargo run', 'data flow'],
    sections: [
      { id: 'systems-list', title: { en: 'The systems' }, content: { en: 'Storefront, VAMOS, CAMOS, MCP: role, stack, ports, repositories.' } },
      { id: 'architecture-flow', title: { en: 'Data flow' }, content: { en: 'All clients go through VAMOS with separate storefront and admin JWT audiences.' } },
      { id: 'lifecycle-summary', title: { en: 'Build and test commands' }, content: { en: 'npm run dev, npm run build, npx vitest run, cargo run -p vaultscope-api, cargo test --workspace.' } },
    ],
  },
  {
    id: 'architecture',
    title: { en: 'Architecture' },
    category: SYSTEMS,
    path: '/docs/architecture',
    description: { en: 'Components, ports, the order-to-provisioning flow, job queue, and security boundaries.' },
    keywords: ['architecture', 'postgres', 'redis', 'jobrunner', 'billingrunner', 'job queue', 'skip locked', 'aes-256-gcm', 'provisioning'],
    sections: [
      { id: 'components', title: { en: 'Components' }, content: { en: 'Storefront, CAMOS, VAMOS API and workers, PostgreSQL 16, optional Redis.' } },
      { id: 'data-flow', title: { en: 'From order to running service' }, content: { en: 'PaymentIntent, order, service row, job row, JobRunner, connector.' } },
      { id: 'security-boundaries', title: { en: 'Security boundaries' }, content: { en: 'JWT audiences, auth_version revocation, CSRF, encrypted secrets.' } },
    ],
  },
  {
    id: 'api-reference',
    title: { en: 'REST API reference' },
    category: SYSTEMS,
    path: '/docs/api',
    description: { en: 'Base URL, authentication with JWTs and vs_live_ API keys, CSRF, rate limits, errors, and storefront endpoints.' },
    keywords: ['api', 'rest', 'endpoint', 'curl', 'bearer', 'api key', 'vs_live_', 'scope', 'csrf', 'x-csrf-token', 'rate limit', '429', 'error', '/api/storefront', '/api/admin', 'openapi', 'health', '/api/health', 'health check'],
    sections: [
      { id: 'overview', title: { en: 'Conventions' }, content: { en: 'https://api.vaultscope.de/api, JSON, decimal-string money. Health check: GET /api/health returns {"status":"ok"}.' } },
      { id: 'auth-headers', title: { en: 'Authentication' }, content: { en: 'Authorization: Bearer with a session JWT or a vs_live_ API key; scopes read, services, support, full.' } },
      { id: 'rate-limits', title: { en: 'Rate limits' }, content: { en: '120 requests per 60 s on storefront routes, 20 per minute on login and register; 429 with JSON error.' } },
      { id: 'storefront-api', title: { en: 'Storefront endpoints' }, content: { en: 'catalog, config, services, orders, invoices, tickets, profile, api-keys, ocd.' } },
      { id: 'admin-api', title: { en: 'Admin endpoints' }, content: { en: '/api/admin/* for CAMOS with RBAC permissions.' } },
      { id: 'errors', title: { en: 'Errors' }, content: { en: 'JSON body {"error": "message"} with the HTTP status.' } },
    ],
  },
  {
    id: 'authentication',
    title: { en: 'Authentication' },
    category: SYSTEMS,
    path: '/docs/authentik',
    description: { en: 'Native email and password login with JWT audiences, TOTP, session revocation, and the status of the legacy Authentik settings.' },
    keywords: ['authentication', 'login', 'jwt', 'audience', 'totp', 'mfa', 'auth_version', 'authentik', 'oidc', 'sso', 'csrf', 'sse ticket'],
    sections: [
      { id: 'overview', title: { en: 'How sign-in works' }, content: { en: 'POST /api/auth/login with audience storefront or admin returns a JWT.' } },
      { id: 'backend-config', title: { en: 'Legacy Authentik settings' }, content: { en: 'AUTHENTIK_* variables are read but not used for login.' } },
      { id: 'troubleshooting', title: { en: 'Troubleshooting' }, content: { en: '403 on audience mismatch, 401 after logout or password change.' } },
    ],
  },
  {
    id: 'runbooks',
    title: { en: 'Operations runbooks' },
    category: SYSTEMS,
    path: '/docs/runbooks',
    description: { en: 'Database backups, failed job triage, TLS checks, container logs, and an outage checklist.' },
    keywords: ['runbook', 'backup', 'pg_dump', 'jobs', 'failed', 'retry', 'tls', 'caddy', 'logs', 'docker logs', 'incident', 'outage'],
    sections: [
      { id: 'cron-backups', title: { en: 'Database backups' }, content: { en: 'pg_dump -Fc script and nightly cron.' } },
      { id: 'job-triage', title: { en: 'Failed jobs' }, content: { en: 'Retry in CAMOS Job Queue or POST /api/admin/jobs/{id}/retry; SQL to inspect jobs.' } },
      { id: 'log-inspection', title: { en: 'Logs' }, content: { en: 'docker logs vaultscope-api, RUST_LOG.' } },
      { id: 'incident-checklist', title: { en: 'Outage checklist' }, content: { en: 'Health endpoint, containers, database connections, disk.' } },
    ],
  },
  ...(['storefront', 'vamos', 'camos'] as const).flatMap((key): IndexArticle[] => {
    const name = key === 'storefront' ? 'Storefront' : key === 'vamos' ? 'VAMOS' : 'CAMOS';
    return [
      {
        id: `systems-${key}`,
        title: { en: `${name} overview` },
        category: SYSTEMS,
        path: `/docs/systems/${key}`,
        description: { en: `What ${name} does, its main capabilities, and its stack.` },
        keywords: [key, name.toLowerCase(), 'overview'],
        sections: [],
      },
      {
        id: `systems-${key}-install`,
        title: { en: `Install ${name}` },
        category: SYSTEMS,
        path: `/docs/systems/${key}/install`,
        description: { en: `Install ${name} with the full-stack installer, Docker, or from source, and verify it.` },
        keywords: [key, 'install', 'installer.sh', 'docker', 'docker compose', 'health'],
        sections: [],
      },
      {
        id: `systems-${key}-config`,
        title: { en: `Configure ${name}` },
        category: SYSTEMS,
        path: `/docs/systems/${key}/config`,
        description: { en: `Environment variables and settings for ${name}.` },
        keywords: [key, 'config', 'environment', 'env', '.env', 'variables'],
        sections: [],
      },
      {
        id: `systems-${key}-lifecycle`,
        title: { en: `Upgrade and maintain ${name}` },
        category: SYSTEMS,
        path: `/docs/systems/${key}/lifecycle`,
        description: { en: `Upgrades, backups, rollback, and removal for ${name}.` },
        keywords: [key, 'upgrade', 'backup', 'rollback', 'uninstall', 'migrations'],
        sections: [],
      },
    ];
  }),
  {
    id: 'systems-mcp',
    title: { en: 'MCP architecture' },
    category: SYSTEMS,
    path: '/docs/systems/mcp',
    description: { en: 'Stateless Streamable HTTP and stdio MCP server, request isolation, and production network path.' },
    keywords: ['mcp', 'architecture', 'docker', 'caddy', 'streamable http', 'stdio', 'agpl-3.0', 'vaultscope-mcp'],
    sections: [
      { id: 'overview', title: { en: 'Design and request isolation' }, content: { en: 'One McpServer per request, Bearer token forwarded, nothing stored.' } },
      { id: 'network-topology', title: { en: 'Production network path' }, content: { en: 'mcp.vaultscope.dev → Caddy → vaultscope-mcp :3002 → VAMOS.' } },
    ],
  },
];

export const DOCS_INDEX: IndexArticle[] = INDEX;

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
