export interface DocSection {
  id: string;
  title: string;
  content: string;
}

export interface DocArticle {
  id: string;
  title: string;
  category:
    | 'Overview'
    | 'Account & Login'
    | 'Ordering & Trials'
    | 'One-Click Deploy (OCD)'
    | 'SFTP Storage'
    | 'Cloud VPS'
    | 'Dedicated Servers'
    | 'Billing & Invoices'
    | 'Support Desk'
    | 'MCP Server'
    | 'Troubleshooting & Reports';
  path: string;
  description: string;
  keywords: string[];
  sections: DocSection[];
}

export const DOCS_INDEX: DocArticle[] = [
  {
    id: 'overview',
    title: 'VaultScope Documentation',
    category: 'Overview',
    path: '/docs',
    description:
      'Clear, step-by-step guides for signing in to your VaultScope account, deploying containers with One-Click Deploy (OCD), managing Cloud VPS and Dedicated Servers, handling GoBD billing, and connecting to your SFTP Storage.',
    keywords: ['overview', 'documentation', 'sftp', 'ocd', 'vps', 'dedicated', 'billing', 'support', 'login', 'port 2022', 'fthr'],
    sections: [
      { id: 'user-login', title: 'User Login & Account', content: 'EU registration, verifying your email, signing in at /login, 2FA recovery codes, and invoice recipients.' },
      { id: 'ocd-overview', title: 'One-Click Deploy (OCD)', content: 'Managed apps and Docker Compose on Pelican Panel (ocd.vaultscope.de), free *.vaultscope.dev subdomains, and €1.99/mo custom domains.' },
      { id: 'sftp-overview', title: 'SFTP Storage Guide', content: 'Connecting to sftp.vaultscope.de on port 2022 via SFTP, SSHFS, Rclone, rsync, Web File Manager (/web/client), and FTHR.' },
      { id: 'connection-details', title: 'Connection Details', content: 'Hostnames, ports, and dashboard locations for SFTP (2022), OCD, VPS/Dedicated, and MCP.' },
    ],
  },
  {
    id: 'customer-getting-started',
    title: 'User Login & Account Guide',
    category: 'Account & Login',
    path: '/docs/customer/getting-started',
    description:
      'Create your VaultScope EU customer account, verify your email, configure TOTP 2FA with recovery codes, verify EU VAT IDs via VIES, add invoice recipients, and customize Quick Navigation.',
    keywords: ['login', 'sign in', 'register', 'eu', 'account', 'address', 'autofill', 'company', 'vat id', 'vies', '2fa', 'mfa', 'totp', 'recovery codes', 'billing email', 'close account'],
    sections: [
      { id: 'create-account', title: '1. Create an Account (EU Member States)', content: 'Register at /register across 27 EU countries with street/PLZ/city lookup, partner campaign links (/ps/:slug), and optional EU VAT ID.' },
      { id: 'verify-email', title: '2. Verify Your Email', content: 'Confirm your mailbox via link or request a resend from Dashboard -> Account (/dashboard/profile).' },
      { id: 'sign-in', title: '3. Sign In to Your Dashboard', content: 'Sign in at /login using Email, Password, and optional 6-digit TOTP or recovery code.' },
      { id: 'two-factor-auth', title: '4. Two-Factor Authentication (2FA) & Recovery Codes', content: 'Enable or disable TOTP 2FA under Dashboard -> Account -> Security (/dashboard/profile/mfa).' },
      { id: 'account-settings', title: '5. Profile, Invoice Recipients, Activity & Account Closure', content: 'Manage VIES VAT verification, Quick Navigation, verified additional Invoice Recipients, Activity log, and account deletion.' },
    ],
  },
  {
    id: 'customer-ordering',
    title: 'Ordering, Promo Codes & Partner Campaigns',
    category: 'Ordering & Trials',
    path: '/docs/customer/ordering',
    description:
      'Deploy new services from /dashboard/new, configure Dedicated billing cycles, apply promo codes, claim partner campaigns (/ps/:slug), and track provisioning in /dashboard/orders.',
    keywords: ['order', 'checkout', 'promo code', 'trial', 'partner', '/ps/', 'dedicated cycle', 'quarterly', 'annually', 'stripe', 'orders'],
    sections: [
      { id: 'deploy-flow', title: '1. Deploying a New Service', content: 'Deploy OCD, SFTP Storage, Cloud VPS, or Dedicated Bare-Metal from /dashboard/new.' },
      { id: 'billing-cycles-promo', title: '2. Billing Cycles, Quotes & Promo Codes', content: 'Supported monthly/quarterly/semiannually/annually/triennially terms, setup fees, and promo code validation.' },
      { id: 'partner-campaigns', title: '3. Partner Campaign Links (/ps/:slug)', content: 'Trial overrides, locked app/egg presets, single-claim limits, and 1-12 month bundled Domain Add-On grants.' },
      { id: 'checkout-and-tracking', title: '4. Checkout Confirmations & Order Tracking', content: 'Legal confirmations, Stripe Payment Element, and order state tracking under /dashboard/orders.' },
    ],
  },
  {
    id: 'customer-ocd',
    title: 'One-Click Deploy (OCD) Guide',
    category: 'One-Click Deploy (OCD)',
    path: '/docs/customer/ocd',
    description:
      'Deploy managed Docker templates or custom compose on Pelican Panel (ocd.vaultscope.de), configure *.vaultscope.dev subdomains and €1.99/mo custom domains, manage Pelican databases, organize OCD groups, and export stacks.',
    keywords: ['ocd', 'odp', 'pelican', 'docker', 'compose', 'subdomain', 'vaultscope.dev', 'custom domain', 'addon', '1.99', 'partner grant', 'database', 'byo', 'node', 'migration', 'export', 'env'],
    sections: [
      { id: 'what-is-ocd', title: '1. How OCD Works', content: 'Isolated container instances orchestrated via Pelican Panel (ocd.vaultscope.de) or BYO VPS nodes with full Docker Compose portability.' },
      { id: 'apps-compose-partners', title: '2. App Templates, Custom Compose & Partner Trials', content: 'SPDX-checked app catalog templates, custom compose YAML, and partner campaigns (/ps/:slug).' },
      { id: 'instance-management', title: '3. Container Controls, Env Vars & Databases', content: 'Power actions (Start, Restart, Stop, Kill, Reinstall), filtered env vars, live logs, and Pelican MySQL/MariaDB database management.' },
      { id: 'domains-addon', title: '4. Subdomains, Custom Domains & Domain Add-On (€1.99/mo)', content: '1 free *.vaultscope.dev subdomain per active OCD, +5 subdomains & unlimited verified custom domains via €1.99/mo add-on or partner grants.' },
      { id: 'groups-nodes-migration', title: '5. OCD Groups, BYO Nodes & Stack Export', content: 'Isolated Docker bridge groups, My Nodes registration, and export bundles (docker-compose.yml, .env.example, restore.sh).' },
    ],
  },
  {
    id: 'customer-sftp',
    title: 'SFTP Storage Guide',
    category: 'SFTP Storage',
    path: '/docs/customer/sftp',
    description:
      'Access your encrypted ZFS storage vault via SFTP, SSHFS, Rclone, rsync (port 2022), Built-in Web File Manager (/web/client), or the dashboard FTHR JSON preset.',
    keywords: ['sftp', 'storage', 'zfs', 'port 2022', 'sftp.vaultscope.de', 'web file manager', '/web/client', 'fthr', 'clipping', 'sshfs', 'rclone', 'rsync', 'filezilla', 'winscp', 'cyberduck'],
    sections: [
      { id: 'connection-details', title: '1. Connection Details', content: 'Host sftp.vaultscope.de, port 2022, isolated username and password inside Dashboard -> SFTP (/dashboard/sftp).' },
      { id: 'web-file-manager', title: '2. Built-in Web File Manager', content: 'Open Web File Manager (/web/client) directly from your storage vault card.' },
      { id: 'fthr-integration', title: '3. FTHR Clipping Preset', content: 'Click CONFIGURATIONS -> FTHR on your active storage card to copy credentials JSON.' },
      { id: 'sftp-clients', title: '4. CLI, SSHFS, Rclone & GUI Clients', content: 'Connect via sftp -P 2022, rsync -e "ssh -p 2022", sshfs -p 2022, or standard desktop SFTP clients.' },
    ],
  },
  {
    id: 'customer-vps',
    title: 'Cloud VPS Management Guide',
    category: 'Cloud VPS',
    path: '/docs/customer/vps',
    description:
      'Generate Ed25519 SSH keys, manage Cloud VPS power actions, launch the out-of-band web console, reinstall the OS template, attach VPS nodes to OCD, and request rDNS (PTR).',
    keywords: ['vps', 'ssh', 'ed25519', 'console', 'reinstall', 'power', 'ptr', 'rdns', 'reverse dns', 'cancel', 'byo'],
    sections: [
      { id: 'connecting-ssh', title: '1. Connecting via SSH & Ed25519 Keys', content: 'Generate id_ed25519 keys with ssh-keygen and connect to your VPS IP from /dashboard/vps.' },
      { id: 'power-management', title: '2. Power, Console & Reinstall Controls', content: 'Start, Restart, Stop, validated Console new-tab session, Reinstall confirmation modal, and period-end/immediate cancellation.' },
      { id: 'networking-rdns', title: '3. Using a VPS as an OCD Target Node & PTR Setup', content: 'Register a Cloud VPS under OCD -> My Nodes and request custom PTR records via Network / BGP support tickets.' },
    ],
  },
  {
    id: 'customer-dedicated',
    title: 'Dedicated Bare-Metal Servers Guide',
    category: 'Dedicated Servers',
    path: '/docs/customer/dedicated',
    description:
      'Track bare-metal provisioning in Orders, request inline IPMI/KVM console sessions and credentials, control power/reinstall, and run hardware diagnostics.',
    keywords: ['dedicated', 'bare-metal', 'ipmi', 'kvm', 'virtual media', 'iso', 'smartctl', 'diagnostics', 'orders', '/dashboard/ds'],
    sections: [
      { id: 'hardware-specs', title: '1. Single-Tenant Bare-Metal & Provisioning Tracking', content: 'Manage hardware in Dashboard -> Dedicated (/dashboard/ds) and track fulfillment in /dashboard/orders.' },
      { id: 'ipmi-kvm', title: '2. Out-of-Band IPMI / KVM Access', content: 'Click IPMI / KVM on /dashboard/ds/:id to reveal session console URL, username, password, and virtual media mounting.' },
      { id: 'power-reinstall', title: '3. Power Controls & OS Reinstallation', content: 'Run Start, Restart, Stop, and Reinstall OS actions directly from the server control bar.' },
      { id: 'hardware-diagnostics', title: '4. Hardware Diagnostics', content: 'Inspect SMART disk attributes, thermal sensors, and kernel EDAC/MCE logs.' },
    ],
  },
  {
    id: 'customer-billing',
    title: 'Billing, VAT & GoBD Invoices Guide',
    category: 'Billing & Invoices',
    path: '/docs/customer/billing',
    description:
      'DIN 5008 / GoBD PDF invoices with SHA-256 checksums, EU VIES VAT validation, additional verified Invoice Recipients, Stripe Checkout methods, 14-day due cycles, and cancellations.',
    keywords: ['billing', 'invoice', 'gobd', 'din 5008', 'sha-256', 'vat', 'vies', 'stripe', 'apple pay', 'sepa', 'paypal', 'klarna', 'pdf', '19 ustg', 'renewal', 'cancel', 'recipients'],
    sections: [
      { id: 'gobd-compliance', title: '1. GoBD Compliance & DIN 5008 Invoices', content: 'Sequential INV- numbering, deterministic SHA-256 PDF checksums, and § 147 AO / § 14b UStG retention.' },
      { id: 'vat-taxation', title: '2. VAT Handling & EU VIES Validation', content: 'Storefront tax handling (§ 19 UStG or VAT) and live EU VIES validation under Dashboard -> Account.' },
      { id: 'pdf-and-payment', title: '3. Paying Open Invoices & Downloading PDFs', content: 'Settle open balances in /dashboard/profile/billing via Stripe (Cards, Apple Pay, Google Pay, PayPal, Klarna, SEPA) and download PDFs.' },
      { id: 'invoice-recipients', title: '4. Additional Invoice Recipients', content: 'Configure and verify extra billing email addresses (accounting@...) under Dashboard -> Account.' },
      { id: 'renewals-and-cancellations', title: '5. Renewal Cycles, Domain Add-On & Cancellation', content: '14-day invoice due date, overdue alerts, €1.99/mo Domain Add-On vs partner grants, and At Period End / Immediate cancellation.' },
    ],
  },
  {
    id: 'customer-support',
    title: 'Support Desk Guide',
    category: 'Support Desk',
    path: '/docs/customer/support',
    description:
      'Open support tickets using Technical Support, Billing, Network / BGP, or Sales categories, set priorities, track status updates, and attach PNG/JPEG/WebP/GIF screenshots up to 10MB.',
    keywords: ['support', 'ticket', 'open ticket', 'urgent', 'sla', 'attachment', '10mb', 'png', 'jpeg', 'webp', 'gif', 'network', 'bgp', 'outage', 'status.vaultscope.de'],
    sections: [
      { id: 'submitting-tickets', title: '1. Opening a Support Ticket', content: 'Click Open Ticket under /dashboard/support with category Technical Support, Billing, Network / BGP, or Sales.' },
      { id: 'priority-slas', title: '2. Priorities & Target Response Windows', content: 'Target triage windows for Urgent, High, Normal, and Low priority tickets.' },
      { id: 'ticket-lifecycle-attachments', title: '3. Conversation Thread, Statuses & Image Attachments', content: 'Status tracking (Open, In Progress, Waiting Customer), email notifications, and 10MB PNG/JPEG/WebP/GIF screenshots.' },
      { id: 'outage-escalation', title: '4. Service Status & Direct Escalation', content: 'Live status portal at status.vaultscope.de/status/vs and Urgent / support@vaultscope.de escalation.' },
    ],
  },
  {
    id: 'customer-mcp',
    title: 'VaultScope MCP Server Guide',
    category: 'MCP Server',
    path: '/docs/customer/mcp',
    description:
      'Connect AI assistants and IDEs to https://mcp.vaultscope.dev/mcp via Streamable HTTP or run VaultScope/mcp locally over stdio (AGPL-3.0).',
    keywords: ['mcp', 'mcp.vaultscope.dev', 'streamable http', 'stdio', 'agpl', 'bearer jwt', 'tools', 'vaultscope_list_products', 'vaultscope_search_ocd_apps'],
    sections: [
      { id: 'endpoints', title: '1. Hosted Endpoints & Discovery', content: 'Streamable HTTP at https://mcp.vaultscope.dev/mcp, manifest at /.well-known/mcp.json, open-source repository github.com/VaultScope/mcp.' },
      { id: 'client-setup', title: '2. Client Configuration', content: 'Configure mcpServers.vaultscope with optional Authorization: Bearer <JWT> header or run node dist/cli.js over stdio.' },
      { id: 'available-tools', title: '3. Tools, Resources & Prompts', content: 'Public tools (vaultscope_list_products, vaultscope_search_ocd_apps, vaultscope_check_tier_compatibility, vaultscope_get_platform_info) and authenticated customer tools.' },
    ],
  },
  {
    id: 'customer-troubleshooting',
    title: 'Troubleshooting, Recovery & Compliance Reports',
    category: 'Troubleshooting & Reports',
    path: '/docs/customer/troubleshooting',
    description:
      'Self-service recovery for lost 2FA devices, custom domain TXT/CNAME DNS checks, blocked OCD env keys, SFTP port 2022 errors, out-of-band consoles, and Abuse/DMCA intake.',
    keywords: ['troubleshooting', 'recovery code', '2fa lost', 'dns', 'txt', 'cname', 'dig', 'env blocked', 'ld_preload', 'port 2022', 'console', 'ipmi', 'abuse', 'dmca'],
    sections: [
      { id: 'account-recovery', title: '1. Account Sign-In & 2FA Recovery', content: 'Sign in with saved single-use recovery codes or request fresh verification links in Dashboard -> Account.' },
      { id: 'ocd-domain-troubleshooting', title: '2. OCD Container & Domain Verification Checks', content: 'Debug custom domain TXT _vaultscope-challenge + CNAME fsn1.vaultscope.dev records, Wings logs, and reserved env keys.' },
      { id: 'sftp-vps-ds-troubleshooting', title: '3. SFTP, Cloud VPS & Dedicated Recovery', content: 'Verify port 2022 for SFTP and recover locked firewall states via VPS Console or Dedicated IPMI/KVM.' },
      { id: 'abuse-dmca-reports', title: '4. Abuse, DMCA & Compliance Reporting', content: 'Submit structured reports at /report/abuse, /report/dmca, and /report/other.' },
    ],
  },
  {
    id: 'systems-mcp',
    title: 'VaultScope MCP Server Architecture',
    category: 'MCP Server',
    path: '/docs/systems/mcp',
    description:
      'Stateless Streamable HTTP & stdio MCP adapter architecture, internal Docker networking to VAMOS, and Caddy edge proxy setup.',
    keywords: ['mcp', 'architecture', 'docker', 'caddy', 'agpl-3.0', 'vaultscope-mcp', 'vamos'],
    sections: [
      { id: 'overview', title: '1. Design & Transport Isolation', content: 'Stateless per-request McpServer + StreamableHTTPServerTransport forwarding Bearer JWTs without persisted tokens.' },
      { id: 'network-topology', title: '2. Production Network Topology', content: 'Cloudflare mcp.vaultscope.dev -> Edge Caddy (flush_interval -1) -> vaultscope-mcp (:3002) -> http://vaultscope-api:3000/api.' },
    ],
  },
];

export interface SearchMatch {
  article: DocArticle;
  matchedSection?: DocSection;
  matchedField: 'title' | 'description' | 'section-title' | 'section-content' | 'keyword';
  matchSnippet: string;
  score: number;
}

export function searchDocs(query: string): SearchMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const terms = q.split(/\s+/).filter(Boolean);
  const results: SearchMatch[] = [];

  for (const article of DOCS_INDEX) {
    let highestScore = 0;
    let bestSection: DocSection | undefined;
    let matchedField: SearchMatch['matchedField'] = 'title';
    let snippet = article.description;

    const titleLower = article.title.toLowerCase();
    const descLower = article.description.toLowerCase();

    if (terms.every((t) => titleLower.includes(t))) {
      highestScore += 100;
      matchedField = 'title';
      snippet = article.description;
    } else if (terms.some((t) => titleLower.includes(t))) {
      highestScore += 50;
      matchedField = 'title';
      snippet = article.description;
    }

    const matchedKw = article.keywords.filter((k) => terms.some((t) => k.includes(t)));
    if (matchedKw.length > 0) {
      highestScore += 30 * matchedKw.length;
      if (highestScore < 100) {
        matchedField = 'keyword';
        snippet = `Matches tags: ${matchedKw.join(', ')}`;
      }
    }

    if (terms.some((t) => descLower.includes(t))) {
      highestScore += 25;
      if (highestScore < 80) {
        matchedField = 'description';
        snippet = article.description;
      }
    }

    for (const sec of article.sections) {
      const secTitleLower = sec.title.toLowerCase();
      const secContentLower = sec.content.toLowerCase();

      if (terms.some((t) => secTitleLower.includes(t))) {
        highestScore += 40;
        bestSection = sec;
        matchedField = 'section-title';
        snippet = sec.content;
      } else if (terms.some((t) => secContentLower.includes(t))) {
        highestScore += 20;
        if (!bestSection) {
          bestSection = sec;
          matchedField = 'section-content';
          snippet = sec.content;
        }
      }
    }

    if (highestScore > 0) {
      results.push({
        article,
        matchedSection: bestSection,
        matchedField,
        matchSnippet: snippet,
        score: highestScore,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
