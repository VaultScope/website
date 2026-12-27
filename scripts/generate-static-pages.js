/**
 * Writes the crawler-facing files of the storefront: one HTML file per public page (metadata plus
 * the page's text inside <noscript>), sitemap.xml, llms.txt and the OpenGraph images.
 *
 * `npm run build` runs this file. In production scripts/refresh-pages.mjs reuses `createSite()` to
 * keep the same files current while the container runs.
 */
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { fillLiveBlocks } from './live-blocks.mjs';
import { formatRouteEyebrow, renderSeoCard, routeToSeoImagePath } from './render-seo-card.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const RENDER_SCRIPT = path.join(__dirname, 'render-pages.mjs');
export const RENDER_BUNDLE = path.join(ROOT_DIR, 'dist-ssr', 'prerender.js');
/** Hashes of the API data the build used, so a fresh container knows whether its pages are current. */
export const BUILD_STATE_PATH = path.join(ROOT_DIR, 'dist-ssr', 'state.json');
/** The page as Vite built it, without any page's metadata. Served for app-only and unknown addresses. */
export const APP_SHELL = 'app-shell.html';
const LLMS_FILES = ['llms.txt', 'llms-full.txt'];

const SEO_IMAGE_WIDTH = 1200;
const SEO_IMAGE_HEIGHT = 675;
export const DOMAIN = 'https://vaultscope.de';

/**
 * @typedef {Object} RouteMeta
 * @property {string} path
 * @property {string} title
 * @property {string} description
 * @property {string} [image]
 * @property {'website'|'article'} [type]
 * @property {string} [priority]
 * @property {string} [changefreq]
 * @property {string[]} [bodyParagraphs]
 * @property {false} [sitemap] Set to false to leave the page out of sitemap.xml.
 * @property {true} [noindex] The page has nothing for search engines (mirrored in the Caddyfile).
 * @property {true} [singleLocale] English only: the German URL points to the English one.
 * @property {string} [lastmod] Date of the last real change, if known.
 */

/** @type {RouteMeta[]} */
export const BASE_ROUTES = [
  // ─── English (Default) ──────────────────────────────────────────────────────
  {
    path: '/',
    title: 'VaultScope | Dedicated servers, app hosting and storage',
    description: 'Dedicated servers, app hosting, game servers and SFTP storage by the month, and managed infrastructure for companies. See for each product what you control and what we take care of.',
    priority: '1.0',
    changefreq: 'weekly',
  },
  {
    path: '/infrastructure',
    title: 'Infrastructure Overview — Cloud VPS, Dedicated & Storage',
    description: 'Enterprise Cloud VPS, bare-metal Dedicated Servers, and Enterprise HDD SFTP storage in premium European datacentres with unmetered bandwidth.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/infrastructure/storage',
    title: 'SFTP & Enterprise HDD Cloud Storage',
    description: 'High-performance SFTP storage for your backup, clipping software, and automated file workflows. European data sovereignty, unmetered bandwidth, and zero egress fees.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/infrastructure/gameservers',
    title: 'Game Server Hosting — Minecraft, FiveM, Rust, Palworld',
    description: 'Game servers in Falkenstein, Germany: Minecraft Java (Paper, Fabric, Forge, modpacks), FiveM, Rust, Palworld and Satisfactory. One plan for every game, from €1.50 per GB of RAM.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/infrastructure/cloud',
    title: 'Cloud VPS — Virtual Private Servers',
    description: 'Modern Cloud VPS powered by AMD EPYC processors, Enterprise storage, and 10 Gbps uplinks with automated DDoS protection.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/infrastructure/dedicated',
    title: 'Dedicated Root Servers — Bare-Metal Power',
    description: '100% unshared bare-metal performance. Dedicated servers engineered for high workloads, virtualization, and maximum throughput.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/infrastructure/managed',
    title: 'Managed Infrastructure — 24/7 Operations & Reliability',
    description: 'Fully managed infrastructure tailored to your business. Proactive monitoring, automated updates, backups, and guaranteed SLA.',
    priority: '0.7',
    changefreq: 'weekly',
  },
  {
    path: '/deploy',
    title: 'VaultScope OCD — One-Click Container Deploy (€2.49–€9.99/mo)',
    description: 'Deploy 102+ open-source apps and 32 verified Pelican runtimes on European Enterprise HDD containers in Falkenstein (DE-FSN1) or export portable docker-compose.yml stacks to your own VPS with automated *.vaultscope.dev TLS.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/apps',
    title: 'VaultScope Apps for iOS and Android',
    description: 'Manage your VaultScope services, support tickets and account with the apps for iPhone, iPad and Android. Currently in alpha.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/company/about',
    title: 'About VaultScope — Independent Cloud & Software Engineering',
    description: "Learn about VaultScope's mission: delivering transparent, high-performance infrastructure and open-source software engineered in Germany.",
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/company/team',
    title: 'Team & Engineering Philosophy',
    description: 'Meet the engineers and operators behind VaultScope building next-generation sovereign infrastructure.',
    priority: '0.5',
    changefreq: 'monthly',
  },
  {
    path: '/company/open-source',
    title: 'Open source and source-available software',
    description: 'Which VaultScope code is open source (AGPL-3.0), which is source-available (PolyForm Noncommercial), and what you may do with it.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/company/contact',
    title: 'Contact & Enterprise Support',
    description: 'Get in touch with the VaultScope engineering team for enterprise deployments, custom setups, or technical support.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/company/roadmap',
    title: 'Roadmap — VaultScope Infrastructure & Software Milestones',
    description: 'Explore the VaultScope engineering roadmap from Q4 2026 through Q3 2027 across SFTP storage, Cloud VPS, Dedicated Servers, iOS app, and platform automation.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/company/partners/new',
    sitemap: false,
    title: 'Become a VaultScope Partner',
    description: 'How VaultScope evaluates partnerships with content creators, developers, and projects. Up to 15% revenue share, no fixed promises.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/company/partners',
    title: 'Technology & Infrastructure Partners',
    description: 'Explore VaultScope infrastructure partnerships and ecosystem integrations across Europe.',
    priority: '0.5',
    changefreq: 'monthly',
  },
  {
    path: '/company/press-kit',
    title: 'Press Kit & Brand Assets',
    description: 'Official VaultScope logos, brand color tokens (#3A01A9 & #8152F5), typography, and downloadable media assets.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/resources/blog',
    title: 'Engineering Blog & Technical Insights',
    description: 'Deep dives into cloud architecture, Rust backend development, Linux storage systems, and infrastructure automation.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/resources/forum',
    sitemap: false,
    noindex: true, // threads exist only in each visitor's own browser
    title: 'Community & Developer Forum',
    description: 'Connect with developers, share feedback on new features, and discuss cloud infrastructure with the VaultScope team.',
    priority: '0.6',
    changefreq: 'weekly',
  },
  {
    path: '/guides',
    title: 'Technical Infrastructure Guides',
    description: 'Practical guides on EU Cloud VPS, GDPR-compliant hosting, encrypted SFTP backup storage, and dedicated bare-metal servers.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/guides/eu-cloud-vps-gdpr-hosting',
    title: 'GDPR-Compliant Cloud VPS Hosting in Germany & the EU',
    description: 'How sovereign European Cloud VPS infrastructure with AMD EPYC CPUs, Enterprise storage, and an Art. 28 GDPR DPA protects business workloads.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/encrypted-sftp-backup-storage-zfs',
    title: 'Encrypted SFTP Backup Storage on Redundant ZFS Nodes',
    description: 'Using chroot-isolated SFTP storage powered by SFTPGo and ZFS for automated Linux backups, BorgBackup, Restic, and media workflows.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/dedicated-bare-metal-ddos-protection',
    title: 'Dedicated Bare-Metal Root Servers: Single-Tenant Performance',
    description: 'When to choose dedicated bare-metal servers over VPS, how custom hardware configurations work, and what to expect during provisioning.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/one-click-self-hosted-apps-eu',
    title: 'One-Click Deploy (OCD): Self-Hosting Open-Source Apps in Europe',
    description: 'Deploy open-source applications and containers on sovereign EU infrastructure with automated orchestration via VaultScope OCD.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/vps-vs-dedicated-server-comparison',
    title: 'Cloud VPS vs. Dedicated Root Server: Architecture & Workload Guide',
    description: 'Technical comparison between Cloud VPS and Dedicated Bare-Metal Servers: CPU isolation, storage I/O, billing cycles, and provisioning times.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/sftp-storage-vs-s3-object-storage',
    title: 'SFTP Storage vs. S3 Object Storage: Egress Costs & Backup Workflows',
    description: 'Comparing chroot-isolated SFTP storage on ZFS against S3 object storage for Linux backups, video archives, and predictable European hosting.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/linux-vps-hardening-ssh-2fa-checklist',
    title: 'Hardening a Linux Cloud VPS: SSH Keys, Firewall & 2FA Checklist',
    description: 'Practical security checklist for new Linux VPS deployments: Ed25519 SSH keys, disabling password auth, firewalling, and portal 2FA.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/proxmox-kvm-virtualization-bare-metal',
    title: 'Running Proxmox VE & KVM Virtualization on Dedicated Bare Metal',
    description: 'Why dedicated bare-metal servers are ideal for Proxmox VE clusters, nested isolation, ZFS storage pools, and custom network bridges.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/borgbackup-restic-offsite-sftp-guide',
    title: 'Automated Offsite Backups with BorgBackup & Restic over SFTP',
    description: 'Step-by-step pattern for encrypted, deduplicated Linux server backups to VaultScope SFTP Storage using BorgBackup or Restic.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/guides/german-hosting-gdpr-dpa-compliance-guide',
    title: 'GDPR Hosting in Germany: Art. 28 DPA, Data Residency & EU Invoicing',
    description: 'What German and EU businesses need for compliant cloud hosting: Art. 28 GDPR Data Processing Agreement, EU sub-processors, and DIN 5008 PDF invoices.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/report/abuse',
    sitemap: false,
    title: 'Report Network or Service Abuse',
    description: 'Submit notice-and-action abuse complaints under Art. 16 DSA directly to the VaultScope Trust & Safety team.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/report/dmca',
    sitemap: false,
    title: 'Copyright & DMCA Takedown Notice',
    description: 'Submit formal intellectual property and copyright notices regarding hosted VaultScope services.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/report/other',
    sitemap: false,
    title: 'Security & Compliance Reporting',
    description: 'Report suspected security vulnerabilities, privacy requests, or legal inquiries directly to VaultScope.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/legal/privacy',
    title: 'Privacy Policy (Datenschutzerklärung)',
    description: 'VaultScope privacy policy and GDPR compliance details. Complete transparency on how your data is handled and protected in the EU.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/legal/terms',
    title: 'Terms of Service (AGB)',
    description: 'General terms and conditions for VaultScope cloud infrastructure, storage, and software services.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/legal/imprint',
    title: 'Imprint (Impressum)',
    description: 'Legal disclosure and corporate details for VaultScope pursuant to § 5 DDG and Art. 11/12 DSA.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/legal/hosting-terms',
    title: 'Special Hosting Terms',
    description: 'Specific contractual conditions for hosting, compute nodes, server provisioning, and network availability.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/legal/cancellation',
    title: 'Cancellation Policy (Widerrufsbelehrung)',
    description: 'Right of withdrawal and cancellation procedures for consumers purchasing digital infrastructure services.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/legal/aup',
    title: 'Acceptable Use Policy',
    description: 'Guidelines and network restrictions regarding acceptable activities on VaultScope cloud infrastructure.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/legal/dpa',
    title: 'Data Processing Agreement (AVV)',
    description: 'Data processing agreement pursuant to Article 28 of the GDPR.',
    priority: '0.3',
    changefreq: 'monthly',
  },

  // ─── German Localized Routes (/de/...) ───────────────────────────────────────
  {
    path: '/de',
    title: 'VaultScope | Dedizierte Server, App-Hosting und Speicher',
    description: 'Dedizierte Server, App-Hosting, Gameserver und SFTP-Speicher zur Monatsmiete, dazu Managed Infrastructure für Unternehmen. Bei jedem Produkt sehen Sie, was in Ihrer Hand liegt und was wir übernehmen.',
    priority: '1.0',
    changefreq: 'weekly',
  },
  {
    path: '/de/infrastructure',
    title: 'Infrastruktur-Übersicht — Cloud VPS, Dedicated & Storage',
    description: 'Enterprise Cloud VPS, Bare-Metal Dedicated Server und Enterprise-HDD SFTP-Speicher in europäischen Premium-Rechenzentren.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/de/infrastructure/storage',
    title: 'SFTP & Enterprise-HDD Cloud-Speicher',
    description: 'Hochleistungs-SFTP-Speicher für Backups, Clipping-Tools und automatisierte File-Workflows. DSGVO-konform, unlimitierte Bandbreite, keine Egress-Kosten.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/de/infrastructure/gameservers',
    title: 'Gameserver mieten — Minecraft, FiveM, Rust, Palworld',
    description: 'Gameserver in Falkenstein: Minecraft Java (Paper, Fabric, Forge, Modpacks), FiveM, Rust, Palworld und Satisfactory. Ein Tarif für jedes Spiel, ab €1,50 pro GB RAM.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/de/infrastructure/cloud',
    title: 'Cloud VPS — Virtual Private Server',
    description: 'Moderne Cloud VPS mit AMD EPYC Prozessoren, Enterprise-Speicher und 10 Gbps Uplinks mit automatisiertem DDoS-Schutz.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/de/infrastructure/dedicated',
    title: 'Dedizierte Root-Server — Pure Bare-Metal-Leistung',
    description: '100% ungeteilte Bare-Metal-Performance. Dedizierte Server für anspruchsvolle Workloads, Virtualisierung und maximalen Durchsatz.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/de/infrastructure/managed',
    title: 'Managed Infrastructure — 24/7 Betrieb & Zuverlässigkeit',
    description: 'Vollständig verwaltete Infrastruktur für Ihr Unternehmen. Proaktives Monitoring, automatische Updates, Backups und garantierte SLAs.',
    priority: '0.7',
    changefreq: 'weekly',
  },
  {
    path: '/de/deploy',
    title: 'VaultScope OCD — One-Click Container Deploy (€2.49–€9.99/Mo.)',
    description: 'Deploye über 102 Open-Source-Apps und 32 verifizierte Pelican-Runtimes auf europäischen Enterprise-HDD-Containern in Falkenstein (DE-FSN1) oder exportiere portierbare Compose-Stacks inklusive automatischem *.vaultscope.dev-TLS.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/de/apps',
    title: 'VaultScope Apps für iOS und Android',
    description: 'Verwalten Sie Ihre VaultScope-Dienste, Support-Tickets und Ihr Konto mit den Apps für iPhone, iPad und Android. Derzeit in der Alpha.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/company/about',
    title: 'Über VaultScope — Unabhängiges Cloud- & Software-Engineering',
    description: 'Erfahren Sie mehr über unsere Mission: Transparente Hochleistungs-Infrastruktur und Open-Source-Software aus Deutschland.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/company/team',
    title: 'Team & Philosophie',
    description: 'Lernen Sie das Team und die Entwickler hinter VaultScope kennen, die souveräne Cloud-Infrastruktur aufbauen.',
    priority: '0.5',
    changefreq: 'monthly',
  },
  {
    path: '/de/company/open-source',
    title: 'Open Source und quelloffene Software',
    description: 'Welcher VaultScope-Code Open Source (AGPL-3.0) ist, welcher quelloffen (PolyForm Noncommercial) und was Sie damit tun dürfen.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/company/contact',
    title: 'Kontakt & Enterprise-Support',
    description: 'Kontaktieren Sie das VaultScope-Team für Enterprise-Deployments, individuelle Setups oder technischen Support.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/company/roadmap',
    title: 'Roadmap — VaultScope Infrastruktur- & Software-Meilensteine',
    description: 'Entdecken Sie die VaultScope Engineering-Roadmap von Q4 2026 bis Q3 2027 für SFTP-Storage, Cloud VPS, Dedicated Server, iOS-App und Plattform-Automatisierung.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/company/partners/new',
    sitemap: false,
    title: 'Partner von VaultScope werden',
    description: 'Wie VaultScope Partnerschaften mit Content Creatorn, Entwicklern und Projekten bewertet. Bis zu 15 % Umsatzbeteiligung, keine festen Zusagen.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/de/company/partners',
    title: 'Technologie- & Infrastrukturpartner',
    description: 'Entdecken Sie die Infrastruktur-Partnerschaften und das Ökosystem von VaultScope in Europa.',
    priority: '0.5',
    changefreq: 'monthly',
  },
  {
    path: '/de/company/press-kit',
    title: 'Presse-Kit & Markenrichtlinien',
    description: 'Offizielle VaultScope-Logos, Markenfarben (#3A01A9 & #8152F5), Typografie und Medien-Assets zum Download.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/resources/blog',
    title: 'Engineering-Blog & Technische Einblicke',
    description: 'Detaillierte Artikel über Cloud-Architektur, Rust-Entwicklung, Linux-Storage-Systeme und Infrastruktur-Automatisierung.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/de/resources/forum',
    sitemap: false,
    noindex: true, // threads exist only in each visitor's own browser
    title: 'Community & Entwickler-Forum',
    description: 'Tauschen Sie sich mit Entwicklern und dem VaultScope-Team über Cloud-Infrastruktur, SFTP und Open Source aus.',
    priority: '0.6',
    changefreq: 'weekly',
  },
  {
    path: '/de/guides',
    title: 'Technische Infrastruktur-Guides',
    description: 'Praxisnahe Leitfäden zu EU Cloud VPS, DSGVO-konformem Hosting, verschlüsseltem SFTP-Storage und dedizierten Root-Servern.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/de/guides/eu-cloud-vps-gdpr-hosting',
    title: 'DSGVO-konformes Cloud-VPS-Hosting in Deutschland & der EU',
    description: 'Wie souveräne europäische Cloud-VPS-Infrastruktur mit AMD EPYC, Enterprise-Speicher und Art.-28-DSGVO-AVV produktive Workloads absichert.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/encrypted-sftp-backup-storage-zfs',
    title: 'Verschlüsselter SFTP-Backup-Speicher auf redundanten ZFS-Nodes',
    description: 'Chroot-isolierter SFTP-Storage auf Basis von SFTPGo und ZFS für automatisierte Linux-Backups mit BorgBackup, Restic oder rsync.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/dedicated-bare-metal-ddos-protection',
    title: 'Dedizierte Bare-Metal-Root-Server: Exklusive Hardware-Leistung',
    description: 'Wann sich dedizierte Root-Server statt eines VPS lohnen, wie Hardware-Konfigurationen ablaufen und wie die Bereitstellung funktioniert.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/one-click-self-hosted-apps-eu',
    title: 'One-Click Deploy (OCD): Open-Source-Apps DSGVO-konform selbst hosten',
    description: 'Open-Source-Anwendungen und Container automatisiert auf europäischer Infrastruktur bereitstellen – mit VaultScope One-Click Deploy.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/vps-vs-dedicated-server-comparison',
    title: 'Cloud VPS vs. Dedizierter Root-Server: Wann lohnt sich was?',
    description: 'Technischer Vergleich zwischen Cloud VPS und Dedizierten Bare-Metal-Servern: CPU-Isolation, Storage-I/O, Laufzeiten und Bereitstellung.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/sftp-storage-vs-s3-object-storage',
    title: 'SFTP Storage vs. S3 Object Storage: Kosten, Egress & Praxisvergleich',
    description: 'Chroot-isolierter SFTP-Speicher auf ZFS im Vergleich zu S3 Object Storage für Linux-Backups, Medienarchive und kalkulierbare Kosten.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/linux-vps-hardening-ssh-2fa-checklist',
    title: 'Linux Cloud VPS absichern: SSH-Keys, Firewall & 2FA-Checkliste',
    description: 'Praxisleitfaden zur Absicherung neuer Linux-Server: Ed25519-SSH-Keys, Passwort-Login deaktivieren, Firewall und Portal-2FA.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/proxmox-kvm-virtualization-bare-metal',
    title: 'Proxmox VE & KVM auf Dedizierten Bare-Metal-Servern betreiben',
    description: 'Warum sich dedizierte Root-Server ideal für Proxmox VE, ZFS-Pools, KVM-VMs und eigene Netzwerk-Bridges eignen.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/borgbackup-restic-offsite-sftp-guide',
    title: 'Automatisierte Offsite-Backups mit BorgBackup & Restic über SFTP',
    description: 'Clientseitig verschlüsselte, deduplizierte Linux-Server-Backups auf VaultScope SFTP-Storage mit BorgBackup oder Restic.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/guides/german-hosting-gdpr-dpa-compliance-guide',
    title: 'DSGVO-Hosting in Deutschland: AVV, Standortwahl & GoBD-Rechnungen',
    description: 'Was Unternehmen in Deutschland beim Cloud-Hosting beachten sollten: Art.-28-DSGVO-AVV, EU-Unterauftragsverarbeiter, VIES-Prüfung und PDF-Rechnungen.',
    type: 'article',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/de/report/abuse',
    sitemap: false,
    title: 'Missbrauch oder Störung melden',
    description: 'Reichen Sie Notice-and-Action-Beschwerden gemäß Art. 16 DSA direkt beim VaultScope Trust-&-Safety-Team ein.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/de/report/dmca',
    sitemap: false,
    title: 'Urheberrechts- & DMCA-Meldung',
    description: 'Formelle Hinweise zu Urheberrechtsverstößen bei gehosteten VaultScope-Diensten melden.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/de/report/other',
    sitemap: false,
    title: 'Sicherheits- & Compliance-Meldungen',
    description: 'Melden Sie Sicherheitslücken, Datenschutzanfragen oder rechtliche Hinweise direkt an VaultScope.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/de/legal/privacy',
    title: 'Datenschutzerklärung',
    description: 'Informationen zur Verarbeitung personenbezogener Daten und Ihren Rechten gemäß DSGVO, BDSG und TDDDG bei VaultScope.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/de/legal/terms',
    title: 'Nutzungsbedingungen (AGB)',
    description: 'Allgemeine Nutzungs- und Geschäftsbedingungen für Websites, Kundenportal und Infrastrukturdienste von VaultScope.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/de/legal/imprint',
    title: 'Impressum',
    description: 'Gesetzliche Anbieterkennzeichnung von VaultScope (Anton Schmidt, Einzelunternehmen) gemäß § 5 DDG.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/de/legal/hosting-terms',
    title: 'Besondere Hosting-Geschäftsbedingungen',
    description: 'Vertragsbedingungen für Cloud VPS, Dedizierte Server, SFTP-Speicher und One-Click Deploy bei VaultScope.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/de/legal/cancellation',
    title: 'Widerrufsbelehrung',
    description: 'Informationen zum gesetzlichen Widerrufsrecht für Verbraucher beim Abschluss von Hosting- und Infrastrukturverträgen.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/de/legal/aup',
    title: 'Nutzungsrichtlinie (Acceptable Use Policy)',
    description: 'Regeln zur zulässigen Nutzung der VaultScope-Infrastruktur sowie Notice-and-Action-Verfahren gemäß Art. 16 DSA.',
    priority: '0.3',
    changefreq: 'monthly',
  },
  {
    path: '/de/legal/dpa',
    title: 'Auftragsverarbeitungsvertrag (AVV)',
    description: 'Vertrag zur Auftragsverarbeitung personenbezogener Daten gemäß Art. 28 DSGVO.',
    priority: '0.3',
    changefreq: 'monthly',
  },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getLocaleUrls(routePath, singleLocale = false) {
  const enPath =
    routePath === '/de'
      ? '/'
      : routePath.startsWith('/de/')
        ? routePath.slice(3)
        : routePath;
  const dePath = enPath === '/' ? '/de' : `/de${enPath}`;
  return {
    isDe: routePath === '/de' || routePath.startsWith('/de/'),
    enUrl: `${DOMAIN}${enPath}`,
    deUrl: `${DOMAIN}${dePath}`,
    canonicalUrl: `${DOMAIN}${singleLocale ? enPath : routePath}`,
  };
}

function serializeSafeJsonLd(payload) {
  return JSON.stringify(payload).replace(/</g, '\\u003c');
}

function buildRouteJsonLd(route, fullTitle, canonicalUrl, isDe) {
  const { enUrl } = getLocaleUrls(route.path);
  const enCleanPath = new URL(enUrl).pathname;

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'VaultScope',
    url: DOMAIN,
    logo: `${DOMAIN}/logos/vaultscope-lockup-dark.png`,
    email: 'administration@vaultscope.de',
    address: { '@type': 'PostalAddress', addressCountry: 'DE' },
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'VaultScope',
    url: DOMAIN,
    inLanguage: ['en', 'de'],
  };

  const schemas = [orgSchema, websiteSchema];

  if (enCleanPath === '/deploy') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'VaultScope One-Click Deploy (OCD)',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Linux',
      url: canonicalUrl,
      description: route.description,
      provider: { '@type': 'Organization', name: 'VaultScope', url: DOMAIN },
      offers: {
        '@context': 'https://schema.org',
        '@type': 'AggregateOffer',
        priceCurrency: 'EUR',
        lowPrice: '2.49',
        highPrice: '9.99',
        offerCount: '3',
        offers: [
          { '@type': 'Offer', name: 'OCD Container Starter', price: '2.49', priceCurrency: 'EUR' },
          { '@type': 'Offer', name: 'OCD Container Standard', price: '5.99', priceCurrency: 'EUR' },
          { '@type': 'Offer', name: 'OCD Container Pro Stack', price: '9.99', priceCurrency: 'EUR' },
        ],
      },
    });
  } else if (enCleanPath.startsWith('/infrastructure') || enCleanPath === '/hosting') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: fullTitle,
      serviceType: isDe ? 'Cloud- und Server-Infrastruktur' : 'Cloud & Server Infrastructure',
      url: canonicalUrl,
      description: route.description,
      provider: { '@type': 'Organization', name: 'VaultScope', url: DOMAIN },
      areaServed: 'EU',
    });
  } else if (enCleanPath.startsWith('/software/')) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: fullTitle,
      applicationCategory: 'InfrastructureSoftware',
      operatingSystem: 'Linux',
      url: canonicalUrl,
      description: route.description,
      publisher: { '@type': 'Organization', name: 'VaultScope', url: DOMAIN },
    });
  } else if (route.type === 'article') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: fullTitle,
      description: route.description,
      url: canonicalUrl,
      inLanguage: isDe ? 'de' : 'en',
      publisher: { '@type': 'Organization', name: 'VaultScope', url: DOMAIN },
    });
  }

  return schemas;
}

function resolveStaticRouteImage(route) {
  if (route.image) {
    return route.image.startsWith('http')
      ? route.image
      : `${DOMAIN}${route.image.startsWith('/') ? '' : '/'}${route.image}`;
  }
  return `${DOMAIN}${routeToSeoImagePath(route.path)}`;
}

const withBrand = (title) => (title.includes('VaultScope') ? title : `${title} — VaultScope`);

/**
 * Metadata of a page. The rendered page wins, so the HTML source and the running app agree; the
 * texts above only cover pages that set none themselves.
 */
function resolveMeta(route, rendered) {
  return {
    ...route,
    title: withBrand(rendered?.title || route.title),
    description: rendered?.description || route.description,
    type: rendered?.type || route.type || 'website',
    publishedTime: rendered?.publishedTime,
    robots: route.noindex ? 'noindex, follow' : rendered?.robots || 'index, follow',
    lastmod: route.lastmod || rendered?.publishedTime,
  };
}

const jsonLdScript = (payload, attrs = '') =>
  payload.length ? `<script type="application/ld+json"${attrs}>${serializeSafeJsonLd(payload)}</script>` : '';

/**
 * Structured data the app adds itself goes into <noscript>, because in <head> it would appear twice
 * for everyone who runs JavaScript. Only what the app does not provide stays in <head>.
 */
function splitJsonLd(meta, rendered, canonicalUrl, isDe) {
  const fromApp = rendered?.jsonLd ?? [];
  const appTypes = new Set(fromApp.map((schema) => schema['@type']));
  const [organization, website, ...page] = buildRouteJsonLd(meta, meta.title, canonicalUrl, isDe);
  const siteWide = [organization, website].filter((schema) => !appTypes.has(schema['@type']));
  const appCoversPage = fromApp.some((schema) => !['Organization', 'WebSite'].includes(schema['@type']));
  return { head: appCoversPage ? siteWide : [...siteWide, ...page], noscript: fromApp };
}

function fallbackContent(meta, isDe) {
  const extraParagraphs = (meta.bodyParagraphs ?? []).map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  const navLinks = isDe
    ? `<nav aria-label="Primary"><a href="/de/">Startseite</a> · <a href="/de/deploy">OCD Deploy</a> · <a href="/de/infrastructure">Infrastruktur</a> · <a href="/de/infrastructure/cloud">Cloud VPS</a> · <a href="/de/infrastructure/dedicated">Dedizierte Server</a> · <a href="/de/infrastructure/storage">SFTP Storage</a> · <a href="/de/guides">Guides</a> · <a href="/de/legal/imprint">Impressum</a> · <a href="/de/legal/privacy">Datenschutz</a></nav>`
    : `<nav aria-label="Primary"><a href="/">Home</a> · <a href="/deploy">OCD Deploy</a> · <a href="/infrastructure">Infrastructure</a> · <a href="/infrastructure/cloud">Cloud VPS</a> · <a href="/infrastructure/dedicated">Dedicated Servers</a> · <a href="/infrastructure/storage">SFTP Storage</a> · <a href="/guides">Guides</a> · <a href="/legal/imprint">Imprint</a> · <a href="/legal/privacy">Privacy</a></nav>`;
  return `<main><h1>${escapeHtml(meta.title)}</h1><p>${escapeHtml(meta.description)}</p>${extraParagraphs}${navLinks}</main>`;
}

/** @param {import('./render-pages.mjs').RenderedPage} [rendered] Missing when the page could not be rendered. */
export function generateHtml(template, route, rendered) {
  const meta = resolveMeta(route, rendered);
  const { isDe, enUrl, deUrl, canonicalUrl } = getLocaleUrls(route.path, route.singleLocale);
  const image = resolveStaticRouteImage(route);
  const jsonLd = splitJsonLd(meta, rendered, canonicalUrl, isDe);
  const english = !isDe || route.singleLocale;

  let html = template;

  // Set <html lang="...">
  html = html.replace(/<html\s+lang="[^"]*"/i, () => `<html lang="${isDe ? 'de' : 'en'}"`);
  html = html.replace(/<meta\s+name="description"[^>]*\/?>\s*/i, '');
  html = html.replace(/<title>.*?<\/title>/s, () => `<title>${escapeHtml(meta.title)}</title>`);

  const headTags = [
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtml(meta.robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    ...(route.singleLocale
      ? []
      : [
          `<link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
          `<link rel="alternate" hreflang="de" href="${escapeHtml(deUrl)}" />`,
          `<link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}" />`,
        ]),
    `<meta property="og:site_name" content="VaultScope" />`,
    `<meta property="og:type" content="${escapeHtml(meta.type)}" />`,
    `<meta property="og:locale" content="${english ? 'en_US' : 'de_DE'}" />`,
    ...(route.singleLocale ? [] : [`<meta property="og:locale:alternate" content="${isDe ? 'en_US' : 'de_DE'}" />`]),
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta property="og:image:width" content="${SEO_IMAGE_WIDTH}" />`,
    `<meta property="og:image:height" content="${SEO_IMAGE_HEIGHT}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="@vaultscope" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    meta.publishedTime && `<meta property="article:published_time" content="${escapeHtml(meta.publishedTime)}" />`,
    jsonLdScript(jsonLd.head, ' data-vs-static-jsonld="true"'),
  ].filter(Boolean).join('\n    ');

  html = html.replace('</head>', () => `    ${headTags}\n  </head>`);

  // The page's own text for crawlers that do not run JavaScript (never display:none cloaking).
  const content = rendered
    ? `<main>${rendered.html}</main><footer>${rendered.footer}</footer>${jsonLdScript(jsonLd.noscript)}`
    : fallbackContent(meta, isDe);
  return html.replace('<div id="root"></div>', () => `<div id="root"><noscript>${content}</noscript></div>`);
}

/** @param {RouteMeta[]} routes Pages without a known date of change get no <lastmod>: a wrong one is worse than none. */
export function generateSitemapXml(routes) {
  const urls = routes
    // The German URL of an English-only page points elsewhere, so only the canonical one is listed.
    .filter((r) => r.sitemap !== false && !r.noindex && !(r.singleLocale && getLocaleUrls(r.path).isDe))
    .map((r) => {
      const { enUrl, deUrl, canonicalUrl } = getLocaleUrls(r.path);
      return [
        '  <url>',
        `    <loc>${escapeHtml(canonicalUrl)}</loc>`,
        r.lastmod && `    <lastmod>${escapeHtml(r.lastmod.slice(0, 10))}</lastmod>`,
        ...(r.singleLocale
          ? []
          : [
              `    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
              `    <xhtml:link rel="alternate" hreflang="de" href="${escapeHtml(deUrl)}" />`,
              `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}" />`,
            ]),
        `    <priority>${r.priority || '0.5'}</priority>`,
        `    <changefreq>${r.changefreq || 'monthly'}</changefreq>`,
        '  </url>',
      ].filter(Boolean).join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urls,
    '</urlset>',
    '',
  ].join('\n');
}

/** @param {unknown} posts Response of GET /storefront/blog. */
export function blogRoutes(posts) {
  if (!Array.isArray(posts)) return [];

  const dynamicRoutes = [];
  for (const post of posts) {
    if (typeof post?.slug !== 'string' || !/^[a-z0-9](?:[a-z0-9-]{0,126}[a-z0-9])?$/i.test(post.slug)) {
      continue;
    }
    const isGuide =
      post.visibility === 'unlisted' ||
      post.visibility === 'guide' ||
      post.is_unlisted === true ||
      post.seo_only === true;
    const basePath = isGuide
      ? `/guides/${encodeURIComponent(post.slug)}`
      : `/resources/blog/${encodeURIComponent(post.slug)}`;
    const desc =
      post.excerpt ||
      (typeof post.content === 'string'
        ? post.content.replace(/<[^>]+>/g, '').slice(0, 160)
        : 'VaultScope technical article');
    const bodyParagraphs =
      typeof post.content === 'string'
        ? [post.content.replace(/<[^>]+>/g, ' ').slice(0, 1200)]
        : [];

    dynamicRoutes.push({
      path: basePath,
      title: post.title || post.slug,
      description: desc,
      type: 'article',
      priority: '0.8',
      changefreq: 'monthly',
      singleLocale: true,
      lastmod: post.published_at,
      bodyParagraphs,
    });
    dynamicRoutes.push({
      path: `/de${basePath}`,
      title: post.title || post.slug,
      description: desc,
      type: 'article',
      priority: '0.8',
      changefreq: 'monthly',
      singleLocale: true,
      lastmod: post.published_at,
      bodyParagraphs,
    });
  }
  return dynamicRoutes;
}

async function generateSeoImages(routes, distDir) {
  const seoTemplatePath = path.join(ROOT_DIR, 'public/assets/seo/seo-template.png');
  if (process.env.SKIP_SEO_IMAGES === '1') {
    console.log('[generate-static-pages] Skipping SEO image generation (SKIP_SEO_IMAGES=1).');
    return 0;
  }
  if (!fs.existsSync(seoTemplatePath)) {
    throw new Error(`SEO template not found at ${seoTemplatePath}`);
  }

  const resolvedDistRoot = path.resolve(distDir);
  const batchSize = 8;
  let imageCount = 0;

  for (let i = 0; i < routes.length; i += batchSize) {
    const batch = routes.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (route) => {
        if (route.image) return;
        const relImagePath = routeToSeoImagePath(route.path).replace(/^\//, '');
        const targetImage = path.resolve(distDir, relImagePath);
        if (!targetImage.startsWith(resolvedDistRoot + path.sep)) {
          throw new Error(`Refusing to write SEO image outside distDir: ${route.path}`);
        }

        await renderSeoCard({
          eyebrow: formatRouteEyebrow(route.path),
          title: route.title,
          description: route.description,
          templatePath: seoTemplatePath,
          outPath: targetImage,
          width: SEO_IMAGE_WIDTH,
        });

        if (route.path === '/') {
          fs.copyFileSync(targetImage, path.join(distDir, 'og-image.png'));
        }
        imageCount++;
      }),
    );
  }

  return imageCount;
}

const sha1 = (text) => crypto.createHash('sha1').update(text).digest('hex');

/** Reads public API data. Returns null when it is unavailable; `hashes` records what was read. */
export async function readApi(apiBase, apiPath, hashes = {}) {
  try {
    const res = await fetch(`${apiBase}${apiPath}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const body = await res.text();
    const data = JSON.parse(body);
    hashes[apiPath] = sha1(body);
    return data;
  } catch {
    return null;
  }
}

/** Renders the routes in a child process, so its memory is gone when it ends. */
async function renderRoutes(routes, { apiBase, pauseRatio, timeoutMs }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-pages-'));
  try {
    const input = path.join(dir, 'in.json');
    const output = path.join(dir, 'out.json');
    fs.writeFileSync(input, JSON.stringify({ apiBase, pauseRatio, bundle: RENDER_BUNDLE, routes: routes.map((r) => r.path) }));
    await promisify(execFile)(process.execPath, ['--max-old-space-size=224', RENDER_SCRIPT, input, output], {
      env: { ...process.env, NODE_ENV: 'production' },
      timeout: timeoutMs,
    });
    return JSON.parse(fs.readFileSync(output, 'utf8'));
  } catch (err) {
    console.warn(`[generate-static-pages] Page texts could not be rendered: ${err.message}`);
    return { pages: {}, failures: Object.fromEntries(routes.map((r) => [r.path, 'renderer failed'])), hashes: {} };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Creates every file that depends on live data.
 * `files` maps relative paths to contents; `failures` lists pages without rendered text, whose file
 * is only a short stub; `data` holds the hashes of all API data that was used.
 */
export async function createSite({ template, llms, apiBase, pauseRatio = 0, timeoutMs = 10 * 60_000 }) {
  const data = {};
  const [posts, catalog, apps, games] = apiBase
    ? await Promise.all(['/storefront/blog', '/storefront/catalog', '/storefront/ocd/apps', '/storefront/ocd/games'].map((p) => readApi(apiBase, p, data)))
    : [];

  const seen = new Set();
  const routes = [...BASE_ROUTES, ...blogRoutes(posts)].filter((r) => !seen.has(r.path) && seen.add(r.path));
  const { pages, failures, hashes } = apiBase
    ? await renderRoutes(routes, { apiBase, pauseRatio, timeoutMs })
    : { pages: {}, failures: Object.fromEntries(routes.map((r) => [r.path, 'built offline'])), hashes: {} };

  const resolved = routes.map((route) => resolveMeta(route, pages[route.path]));
  const files = { 'sitemap.xml': generateSitemapXml(resolved) };
  for (const route of routes) files[pageFile(route.path)] = generateHtml(template, route, pages[route.path]);
  for (const [name, text] of Object.entries(llms)) files[name] = fillLiveBlocks(text, { catalog, apps, games });

  // Data read earlier wins: if it changed in between, the next refresh notices the difference.
  return { routes: resolved, files, failures, data: { ...hashes, ...data } };
}

export const pageFile = (routePath) => path.posix.join(routePath.slice(1), 'index.html');

export function readLlmsTemplates() {
  return Object.fromEntries(LLMS_FILES.map((name) => [name, fs.readFileSync(path.join(ROOT_DIR, 'public', name), 'utf8')]));
}

/** Writes through a temporary file so the web server never reads a half-written page. */
export function writeFileInside(rootDir, relPath, contents) {
  const target = path.resolve(rootDir, relPath);
  if (!target.startsWith(path.resolve(rootDir) + path.sep)) throw new Error(`Refusing to write outside ${rootDir}: ${relPath}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(`${target}.tmp`, contents, 'utf8');
  fs.renameSync(`${target}.tmp`, target);
}

/** Pages are rendered with live data by default; SKIP_SITEMAP_FETCH=1 builds offline with short stubs. */
function buildApiBase() {
  if (process.env.SKIP_SITEMAP_FETCH === '1') return null;
  const configured = (process.env.VITE_API_URL || '').trim();
  return (/^https?:\/\//.test(configured) ? configured : 'https://api.vaultscope.de/api').replace(/\/$/, '');
}

async function main() {
  const distDir = path.join(ROOT_DIR, 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    console.error(`[generate-static-pages] index.html not found at ${indexHtmlPath}. Run vite build first.`);
    process.exit(1);
  }
  const shellPath = path.join(distDir, APP_SHELL);
  // On a second run index.html is already the generated homepage; the shell is still pristine.
  if (!fs.existsSync(shellPath)) fs.copyFileSync(indexHtmlPath, shellPath);

  console.log('[generate-static-pages] Rendering public pages for crawlers...');
  const { routes, files, failures, data } = await createSite({
    template: fs.readFileSync(shellPath, 'utf8'),
    llms: readLlmsTemplates(),
    apiBase: buildApiBase(),
  });
  for (const [file, contents] of Object.entries(files)) writeFileInside(distDir, file, contents);
  const stubs = Object.entries(failures);
  if (stubs.length === routes.length) console.warn(`[generate-static-pages] All pages are short stubs: ${stubs[0][1]}.`);
  else for (const [route, reason] of stubs) console.warn(`[generate-static-pages] Short stub for ${route}: ${reason}`);

  const imageCount = await generateSeoImages(routes, distDir);

  const manifest = Object.fromEntries(routes.map(({ path: p, title, description, type }) => [p, { title, description, type }]));
  fs.writeFileSync(path.join(distDir, 'seo-routes.json'), JSON.stringify(manifest, null, 2), 'utf8');
  // Without complete pages there is no valid state, so a fresh container renders them itself.
  if (stubs.length === 0) fs.writeFileSync(BUILD_STATE_PATH, JSON.stringify({ data }), 'utf8');
  else fs.rmSync(BUILD_STATE_PATH, { force: true });

  console.log(
    `[generate-static-pages] Wrote ${routes.length} HTML pages (${stubs.length} as short stubs), ${imageCount} SEO PNG cards, seo-routes.json and sitemap.xml.`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) await main();
