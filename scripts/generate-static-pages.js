import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatRouteEyebrow, renderSeoCard, routeToSeoImagePath } from './render-seo-card.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');
const indexHtmlPath = path.join(distDir, 'index.html');
const seoTemplatePath = path.resolve(__dirname, '../public/assets/seo/seo-template.png');

const SEO_IMAGE_WIDTH = 1200;
const SEO_IMAGE_HEIGHT = 675;

if (!fs.existsSync(indexHtmlPath)) {
  console.error(`[generate-static-pages] index.html not found at ${indexHtmlPath}. Run vite build first.`);
  process.exit(1);
}

const template = fs.readFileSync(indexHtmlPath, 'utf8');
const DOMAIN = 'https://vaultscope.de';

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
 */

/** @type {RouteMeta[]} */
const BASE_ROUTES = [
  // ─── English (Default) ──────────────────────────────────────────────────────
  {
    path: '/',
    title: 'VaultScope — Infrastructure and Software, Engineered Together',
    description: 'VaultScope builds Cloud VPS, Dedicated Servers, and software on transparent, open-source infrastructure. German engineering. EU infrastructure.',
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
    path: '/software/camos',
    title: 'CAMOS — Cloud Administration & Management Operating System',
    description: 'The sovereign cloud control plane powering automated server provisioning, multi-tenant billing, job queues, and telemetry.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/software/vamos',
    title: 'VAMOS — High-Speed Open Source Storage & Backup',
    description: 'VaultScope Advanced Modular Object & Storage system. Distributed, encrypted, and designed for mission-critical backups.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/software/pegasus',
    title: 'Project Pegasus — Autonomous Cloud Ecosystem',
    description: 'Next-generation autonomous infrastructure orchestrator bridging bare-metal hardware and modern microservices.',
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
    title: 'Open Source Commitment',
    description: 'Explore our open-source repositories, architectural standards, and public code contributions.',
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
    path: '/docs',
    title: 'Documentation — VaultScope Infrastructure & Software',
    description: 'Technical guides, architecture references, customer onboarding, and API documentation for VaultScope.',
    priority: '0.8',
    changefreq: 'weekly',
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
    path: '/docs/customer/mcp',
    title: 'VaultScope MCP Server Guide — Connect AI Assistants',
    description: 'Connect AI assistants and IDE agents to VaultScope over Streamable HTTP or local stdio under GNU AGPL-3.0-only.',
    type: 'article',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/docs/systems/mcp',
    title: 'VaultScope MCP Server Architecture',
    description: 'Architecture reference for @vaultscope/mcp: stateless Streamable HTTP & stdio transports, VAMOS integration, and Caddy TLS proxying.',
    type: 'article',
    priority: '0.7',
    changefreq: 'weekly',
  },
  {
    path: '/docs/customer/getting-started',
    title: 'Getting Started — Customer Documentation',
    description: 'Set up your VaultScope account, configure security settings, and deploy your first cloud or container service.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/customer/ordering',
    title: 'Ordering, Trials & Partner Campaigns — Customer Documentation',
    description: 'Deploy new services, choose Dedicated terms, apply promo codes, claim partner campaigns (/ps/:slug), and track provisioning.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/customer/ocd',
    title: 'One-Click Deploy (OCD) Guide — Customer Documentation',
    description: 'Deploy Docker apps on Pelican Panel, configure free *.vaultscope.dev subdomains or custom domains, manage databases, and export stacks.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/customer/vps',
    title: 'Cloud VPS Guide — Customer Documentation',
    description: 'Provisioning, SSH key access, snapshots, networking, and management for VaultScope Cloud VPS.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/customer/sftp',
    title: 'Encrypted SFTP Storage Guide — Customer Documentation',
    description: 'Connect BorgBackup, Restic, SFTP clients, and FTHR integrations to redundant ZFS storage nodes.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/customer/dedicated',
    title: 'Dedicated Servers Guide — Customer Documentation',
    description: 'Hardware customization, out-of-band IPMI/KVM access, RAID layouts, and network management for bare-metal servers.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/customer/billing',
    title: 'Billing & Invoicing Guide — Customer Documentation',
    description: 'Understanding renewal cycles, Stripe checkout methods, VAT/VIES validation, and DIN 5008 PDF invoices.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/docs/customer/support',
    title: 'Support & SLA Guide — Customer Documentation',
    description: 'Opening engineering support tickets, SLA escalation paths, and reporting security issues to VaultScope.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/docs/customer/troubleshooting',
    title: 'Troubleshooting & Reports — Customer Documentation',
    description: 'Self-service diagnostics for 2FA recovery codes, DNS TXT/CNAME verification, port 2022 SFTP debugging, and Abuse/DMCA intake.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/docs/architecture',
    title: 'Platform Architecture — System Documentation',
    description: 'End-to-end architecture overview spanning Storefront, CAMOS Admin, VAMOS Rust API, SFTPGo, and Pelican runtime nodes.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/authentik',
    title: 'Authentik SSO & Identity Integration Guide',
    description: 'Single Sign-On, TOTP two-factor authentication, session lifecycle, and OIDC identity configuration.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/docs/api',
    title: 'VAMOS API Reference — Developer Documentation',
    description: 'HTTP endpoints, CSRF protection, JWT authentication, catalog discovery, and provisioning API contracts.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/runbooks',
    title: 'Operations & Incident Runbooks',
    description: 'Operational procedures for database migrations, TLS ingress recovery, container updates, and backups.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/docs/systems',
    title: 'Open-Source Systems Overview — VaultScope',
    description: 'Technical documentation for Storefront, VAMOS API, CAMOS Admin, and VaultScope MCP.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/docs/systems/storefront',
    title: 'Storefront System Architecture & Docs',
    description: 'React 19 + Tailwind customer storefront Architecture, SSR SEO generation, and Docker runtime guide.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/docs/systems/vamos',
    title: 'VAMOS Core System Architecture & Docs',
    description: 'Rust/Axum backend architecture powering multi-provider provisioning, billing, and encrypted storage orchestration.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/docs/systems/camos',
    title: 'CAMOS Control Plane Architecture & Docs',
    description: 'Operations control plane documentation covering fleet inventory, partner campaigns, and billing administration.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/report/abuse',
    title: 'Report Network or Service Abuse',
    description: 'Submit notice-and-action abuse complaints under Art. 16 DSA directly to the VaultScope Trust & Safety team.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/report/dmca',
    title: 'Copyright & DMCA Takedown Notice',
    description: 'Submit formal intellectual property and copyright notices regarding hosted VaultScope services.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/report/other',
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
    title: 'VaultScope — Infrastruktur und Software, gemeinsam entwickelt',
    description: 'VaultScope baut Cloud VPS, Dedizierte Server und Software auf transparenter Open-Source-Infrastruktur. Deutsche Ingenieurskunst. EU-Infrastruktur.',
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
    path: '/de/software/camos',
    title: 'CAMOS — Cloud Administration & Management Operating System',
    description: 'Das souveräne Cloud-Control-Plane für automatisierte Server-Provisionierung, Multi-Tenant-Billing und Telemetrie.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/software/vamos',
    title: 'VAMOS — High-Speed Open-Source Storage & Backup',
    description: 'VaultScope Advanced Modular Object & Storage System. Verteilt, verschlüsselt und optimiert für unternehmenskritische Backups.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/software/pegasus',
    title: 'Projekt Pegasus — Autonomes Cloud-Ökosystem',
    description: 'Der autonome Infrastruktur-Orchestrator der nächsten Generation, der Bare-Metal-Hardware mit modernen Microservices verbindet.',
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
    title: 'Open-Source-Engagement',
    description: 'Entdecken Sie unsere Open-Source-Repositories, Architektur-Standards und Beiträge zur Community.',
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
    path: '/de/docs',
    title: 'Dokumentation — VaultScope Infrastruktur & Software',
    description: 'Technische Anleitungen, Architektur-Referenzen und API-Dokumentation für VaultScope.',
    priority: '0.8',
    changefreq: 'weekly',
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
    path: '/de/docs/customer/mcp',
    title: 'VaultScope MCP Server Anleitung — KI-Assistenten verbinden',
    description: 'Verbinde KI-Assistenten und IDEs via Streamable HTTP oder lokalem stdio unter GNU AGPL-3.0-only mit VaultScope.',
    type: 'article',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/de/docs/systems/mcp',
    title: 'VaultScope MCP Server Architektur',
    description: 'Architektur-Referenz für @vaultscope/mcp: zustandsloses Streamable HTTP & stdio, VAMOS-Integration und Caddy TLS-Proxy.',
    type: 'article',
    priority: '0.7',
    changefreq: 'weekly',
  },
  {
    path: '/de/docs/customer/getting-started',
    title: 'Erste Schritte — Kundendokumentation',
    description: 'Konto einrichten, Sicherheitsfunktionen aktivieren und den ersten Cloud- oder Container-Dienst bereitstellen.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/customer/ordering',
    title: 'Bestellung & Partner-Kampagnen — Kundendokumentation',
    description: 'Neue Dienste bestellen, Laufzeiten und Promo-Codes nutzen, Partner-Kampagnen (/ps/:slug) einlösen und Bestellungen verfolgen.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/customer/ocd',
    title: 'One-Click Deploy (OCD) Anleitung — Kundendokumentation',
    description: 'Docker-Apps auf Pelican Panel bereitstellen, *.vaultscope.dev Subdomains oder eigene Domains einrichten und Stacks exportieren.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/customer/vps',
    title: 'Cloud VPS Anleitung — Kundendokumentation',
    description: 'Bereitstellung, SSH-Keys, Snapshots, Netzwerk und Verwaltung für VaultScope Cloud VPS.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/customer/sftp',
    title: 'Verschlüsselter SFTP-Speicher — Anleitung',
    description: 'BorgBackup, Restic, SFTP-Clients und FTHR-Integrationen mit redundanten ZFS-Speicherknoten verbinden.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/customer/dedicated',
    title: 'Dedizierte Server — Kundenanleitung',
    description: 'Hardware-Konfiguration, IPMI/KVM-Zugriff, RAID-Layouts und Netzwerkverwaltung für Bare-Metal-Server.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/customer/billing',
    title: 'Abrechnung & Rechnungen — Anleitung',
    description: 'Verlängerungszyklen, Stripe-Zahlungsarten, USt-IdNr.-Prüfung und GoBD-konforme PDF-Rechnungen.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/customer/support',
    title: 'Support & SLA — Kundenanleitung',
    description: 'Support-Tickets erstellen, SLA-Eskalationsstufen nutzen und Sicherheitsvorfälle direkt melden.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/customer/troubleshooting',
    title: 'Fehlerbehebung & Meldungen — Kundendokumentation',
    description: 'Diagnose bei 2FA-Wiederherstellung, DNS-TXT/CNAME-Prüfung, SFTP Port 2022, Konsolen-Zugriff und Abuse-/DMCA-Meldungen.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/architecture',
    title: 'Plattform-Architektur — Systemdokumentation',
    description: 'End-to-End-Architektur aus Storefront, CAMOS Admin, VAMOS Rust API, SFTPGo und Pelican-Container-Nodes.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/authentik',
    title: 'Authentik SSO & Identity Anleitung',
    description: 'Single Sign-On, TOTP-Zwei-Faktor-Authentifizierung, Session-Lebenszyklus und OIDC-Konfiguration.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/api',
    title: 'VAMOS API-Referenz — Entwicklerdokumentation',
    description: 'HTTP-Endpunkte, CSRF-Schutz, JWT-Authentifizierung, Katalog-Abfragen und Provisionierungs-Verträge.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/runbooks',
    title: 'Betriebs- & Incident-Runbooks',
    description: 'Betriebsprozesse für Datenbank-Migrationen, TLS-Ingress-Wiederherstellung, Updates und Backups.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/systems',
    title: 'Open-Source-Systeme — Übersicht',
    description: 'Technische Systemdokumentation für Storefront, VAMOS API, CAMOS Admin und VaultScope MCP.',
    type: 'article',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/systems/storefront',
    title: 'Storefront Systemarchitektur & Doku',
    description: 'React 19 Storefront-Architektur, dynamische OpenGraph-Generierung und Docker-Laufzeitumgebung.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/systems/vamos',
    title: 'VAMOS Systemarchitektur & Doku',
    description: 'Rust/Axum-Backend für Multi-Provider-Provisionierung, Abrechnung und verschlüsselten Speicherbetrieb.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/docs/systems/camos',
    title: 'CAMOS Control-Plane Architektur & Doku',
    description: 'Dokumentation der Administrationsplattform für Flottenverwaltung, Partnerkampagnen und Abrechnung.',
    type: 'article',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/de/report/abuse',
    title: 'Missbrauch oder Störung melden',
    description: 'Reichen Sie Notice-and-Action-Beschwerden gemäß Art. 16 DSA direkt beim VaultScope Trust-&-Safety-Team ein.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/de/report/dmca',
    title: 'Urheberrechts- & DMCA-Meldung',
    description: 'Formelle Hinweise zu Urheberrechtsverstößen bei gehosteten VaultScope-Diensten melden.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/de/report/other',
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

function getLocaleUrls(routePath) {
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
    canonicalUrl: `${DOMAIN}${routePath}`,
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

function generateHtml(route) {
  const fullTitle = route.title.includes('VaultScope')
    ? route.title
    : `${route.title} — VaultScope`;
  const { isDe, enUrl, deUrl, canonicalUrl } = getLocaleUrls(route.path);
  const image = resolveStaticRouteImage(route);
  const type = route.type || 'website';

  let html = template;

  // Set <html lang="...">
  html = html.replace(/<html\s+lang="[^"]*"/i, () => `<html lang="${isDe ? 'de' : 'en'}"`);

  // Strip any stale per-route SEO tags before injecting fresh metadata
  html = html
    .replace(/<link\s+rel="(canonical|alternate)"[^>]*\/?>\s*/gi, '')
    .replace(/<meta\s+(property="(og:|article:)[^"]*"|name="(description|robots|twitter:[^"]*)")\s+[^>]*\/?>\s*/gi, '')
    .replace(/<script\s+type="application\/ld\+json"[^>]*data-vs-static-jsonld="true"[^>]*>[\s\S]*?<\/script>\s*/gi, '');

  // Replace <title>
  html = html.replace(/<title>.*?<\/title>/s, () => `<title>${escapeHtml(fullTitle)}</title>`);

  const jsonLdPayload = buildRouteJsonLd(route, fullTitle, canonicalUrl, isDe);
  const headTags = [
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
    `<link rel="alternate" hreflang="de" href="${escapeHtml(deUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}" />`,
    `<meta property="og:site_name" content="VaultScope" />`,
    `<meta property="og:type" content="${escapeHtml(type)}" />`,
    `<meta property="og:locale" content="${isDe ? 'de_DE' : 'en_US'}" />`,
    `<meta property="og:locale:alternate" content="${isDe ? 'en_US' : 'de_DE'}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(fullTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta property="og:image:width" content="${SEO_IMAGE_WIDTH}" />`,
    `<meta property="og:image:height" content="${SEO_IMAGE_HEIGHT}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="@vaultscope" />`,
    `<meta name="twitter:title" content="${escapeHtml(fullTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(route.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    `<script type="application/ld+json" data-vs-static-jsonld="true">${serializeSafeJsonLd(jsonLdPayload)}</script>`,
  ].join('\n    ');

  html = html.replace('</head>', () => `    ${headTags}\n  </head>`);

  // Provide clean semantic <noscript> fallback inside #root for non-JS crawlers (never display:none cloaking)
  const extraParagraphs = Array.isArray(route.bodyParagraphs)
    ? route.bodyParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')
    : '';
  const navLinks = isDe
    ? `<nav aria-label="Primary"><a href="/de/">Startseite</a> · <a href="/de/deploy">OCD Deploy</a> · <a href="/de/infrastructure">Infrastruktur</a> · <a href="/de/infrastructure/cloud">Cloud VPS</a> · <a href="/de/infrastructure/dedicated">Dedizierte Server</a> · <a href="/de/infrastructure/storage">SFTP Storage</a> · <a href="/de/guides">Guides</a> · <a href="/de/legal/imprint">Impressum</a> · <a href="/de/legal/privacy">Datenschutz</a></nav>`
    : `<nav aria-label="Primary"><a href="/">Home</a> · <a href="/deploy">OCD Deploy</a> · <a href="/infrastructure">Infrastructure</a> · <a href="/infrastructure/cloud">Cloud VPS</a> · <a href="/infrastructure/dedicated">Dedicated Servers</a> · <a href="/infrastructure/storage">SFTP Storage</a> · <a href="/guides">Guides</a> · <a href="/legal/imprint">Imprint</a> · <a href="/legal/privacy">Privacy</a></nav>`;

  const semanticFallback = `<div id="root"><noscript><main><h1>${escapeHtml(fullTitle)}</h1><p>${escapeHtml(route.description)}</p>${extraParagraphs}${navLinks}</main></noscript></div>`;
  html = html.replace('<div id="root"></div>', () => semanticFallback);

  return html;
}

function generateSitemapXml(routes) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = routes
    .map((r) => {
      const { enUrl, deUrl, canonicalUrl } = getLocaleUrls(r.path);
      return [
        '  <url>',
        `    <loc>${escapeHtml(canonicalUrl)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
        `    <xhtml:link rel="alternate" hreflang="de" href="${escapeHtml(deUrl)}" />`,
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}" />`,
        `    <priority>${r.priority || '0.5'}</priority>`,
        `    <changefreq>${r.changefreq || 'monthly'}</changefreq>`,
        '  </url>',
      ].join('\n');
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

async function fetchDynamicBlogRoutes() {
  const rawBase = (process.env.VITE_API_URL || '').trim();
  const apiBase = rawBase.startsWith('http://') || rawBase.startsWith('https://')
    ? rawBase
    : 'https://api.vaultscope.de/api';
  if (process.env.SKIP_SITEMAP_FETCH === '1') return [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${apiBase.replace(/\/$/, '')}/storefront/blog`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const posts = await res.json();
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
        bodyParagraphs,
      });
      dynamicRoutes.push({
        path: `/de${basePath}`,
        title: post.title || post.slug,
        description: desc,
        type: 'article',
        priority: '0.8',
        changefreq: 'monthly',
        bodyParagraphs,
      });
    }
    return dynamicRoutes;
  } catch {
    return [];
  }
}

async function generateSeoImages(routes) {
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

        const fullTitle = route.title.includes('VaultScope')
          ? route.title
          : `${route.title} — VaultScope`;

        await renderSeoCard({
          eyebrow: formatRouteEyebrow(route.path),
          title: fullTitle,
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

async function main() {
  const dynamicRoutes = await fetchDynamicBlogRoutes();
  const seen = new Set();
  const ALL_ROUTES = [...BASE_ROUTES, ...dynamicRoutes].filter((r) => {
    if (seen.has(r.path)) return false;
    seen.add(r.path);
    return true;
  });

  console.log(`[generate-static-pages] Pre-generating ${ALL_ROUTES.length} static HTML pages for SEO & social embeds...`);

  let count = 0;
  for (const route of ALL_ROUTES) {
    const generatedHtml = generateHtml(route);

    if (route.path === '/') {
      fs.writeFileSync(indexHtmlPath, generatedHtml, 'utf8');
      count++;
      continue;
    }

    const relPath = route.path.replace(/^\//, '');
    const resolvedDistRoot = path.resolve(distDir);
    const targetDir = path.resolve(distDir, relPath);
    if (!targetDir.startsWith(resolvedDistRoot + path.sep)) {
      throw new Error(`Refusing to write route outside distDir: ${route.path}`);
    }
    fs.mkdirSync(targetDir, { recursive: true });

    const targetFile = path.join(targetDir, 'index.html');
    fs.writeFileSync(targetFile, generatedHtml, 'utf8');
    count++;
  }

  const imageCount = await generateSeoImages(ALL_ROUTES);

  const manifest = {};
  for (const route of ALL_ROUTES) {
    manifest[route.path] = {
      title: route.title.includes('VaultScope') ? route.title : `${route.title} — VaultScope`,
      description: route.description,
      type: route.type || 'website',
    };
  }
  fs.writeFileSync(path.join(distDir, 'seo-routes.json'), JSON.stringify(manifest, null, 2), 'utf8');

  const sitemapXml = generateSitemapXml(ALL_ROUTES);
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(
    `[generate-static-pages] Successfully generated ${count} HTML pages, ${imageCount} SEO PNG cards, seo-routes.json, and dist/sitemap.xml!`,
  );
}

main();
