export const infrastructureOverview = {
  title: 'Hosting: Servers, Apps, Game Servers and Storage',
  description: 'Every VaultScope product with its lowest live price, and a comparison of what each one gives you: dedicated servers, One-Click Deploy, game servers, SFTP storage, Cloud VPS and managed infrastructure.',
  name: 'Hosting',
  lead: 'Six products, from a single app to a whole server. Prices are live and by the month.',
  compare: 'Compare',
  table: {
    heads: ['Product', 'What is yours alone', 'Storage', 'How you get in', 'Status'],
    rows: {
      odp: ['A container per app', 'Volumes that survive restarts', 'Dashboard, HTTPS address, Compose export'],
      dedicated: ['The whole physical server', 'Your own drives', 'Root SSH, remote console with BIOS'],
      game: ['A container per server', 'World and mods, 3 backup slots', 'Dashboard, game address and ports'],
      storage: ['A closed directory per account', 'ZFS pools with checksums', 'SFTP, SCP, FTPS, WebDAV'],
      vps: ['A KVM virtual machine', 'A virtual drive', 'Root SSH, VNC, IPv4 and a /64 IPv6'],
      managed: ['Agreed per project', 'With offsite backups', 'Direct contact with the engineers'],
    },
    available: 'available',
    soldOut: 'sold out',
    soon: 'in preparation',
    onRequest: 'on request',
  },
  technology: {
    title: 'What it runs on',
    description: 'Mostly open source, so you can look up how it works.',
    cta: 'All the software we use',
    stack: [
      { title: 'Proxmox VE', text: 'Virtual machines and clusters' },
      { title: 'Debian', text: 'Operating system of our hosts' },
      { title: 'OpenZFS', text: 'Storage with checksums and replication' },
      { title: 'Pelican and Docker', text: 'Containers for apps and game servers' },
      { title: 'Uptime Kuma and Beszel', text: 'Monitoring and the public status page' },
      { title: 'VAMOS and CAMOS', text: 'Our own API and admin panel, open source' },
    ],
  },
};

export const sftp = {
  lead: 'Space for backups and files, over SFTP or in the browser. It works with the tools you already use.',
  choose: 'Choose a size',
  order: 'Order',
  trial: '{days}-day trial',
  empty: 'No storage plans are available right now. Ask us for a custom size.',
  connect: 'Connect',
  connectText: 'One address for every account: sftp.vaultscope.de, port 2022. Your user name and password are in the dashboard right after you order.',
  browse: 'Open your storage',
  restic: 'Encrypted backups with restic',
  rclone: 'Sync a folder with rclone',
  facts: [
    { title: 'Your tools', text: 'rsync, BorgBackup, Restic, Duplicacy, rclone, FileZilla, WinSCP and any OpenSSH client.' },
    { title: 'Closed off', text: 'Each account only sees its own directory. Nothing is shared with other customers.' },
    { title: 'Checked storage', text: 'Redundant ZFS pools that verify every block against its checksum.' },
    { title: 'SSH keys', text: 'Add an Ed25519 or RSA key and let cron jobs sign in without a password.' },
  ],
  uses: 'What people store here',
  useCases: [
    { title: 'Server backups', text: 'Proxmox snapshots, database dumps and configuration, sent by a cron job every night.' },
    { title: 'Encrypted archives', text: 'Encrypt on your side first, and keep a copy in Europe outside your own network.' },
    { title: 'Build files', text: 'Release archives, large data sets and assets that several machines need.' },
  ],
  larger: 'Need more space?',
  largerText: 'For several terabytes or a storage server of your own, tell us how much and for how long.',
  contact: 'Talk to us',
};

export const infrastructureCloud = {
  title: 'Cloud VPS — VaultScope',
  metaDescription: 'VaultScope Cloud VPS — flexible virtual infrastructure built on Proxmox and Debian. EU-based datacentres, clean resource isolation, full root access.',
  breadcrumb: 'Cloud VPS',
  lead: 'A virtual server with root access, on Proxmox and KVM.',
  notYet: 'It can’t be ordered yet.',
  useCases: {
    title: 'What it’s for',
    items: [
      { title: 'Applications', desc: 'Web applications, APIs and background services.' },
      { title: 'Development', desc: 'A test or staging system that matches production.' },
      { title: 'Databases', desc: 'Databases you manage yourself, on their own machine.' },
      { title: 'Websites', desc: 'Sites and content management systems with full control.' },
    ],
  },
  architecture: {
    title: 'What you will get',
    description: 'Full control over your server, hosted in the EU and monitored around the clock.',
    items: [
      { title: 'Root access', desc: 'Install, change and manage whatever you like.' },
      { title: 'In the EU', desc: 'Hosted in partner data centres in Europe, under the GDPR.' },
      { title: 'Monitoring', desc: 'We watch the hosts with Uptime Kuma and Beszel, and publish their status.' },
    ],
  },
  pricing: 'Specifications and pricing will be published at launch.',
  waitlist: {
    title: 'Hear when it starts',
    description: 'Cloud VPS is in preparation. Leave your email and we’ll write when you can order.',
  },
};

export const infrastructureDedicated = {
  title: 'Dedicated Servers in Amsterdam: EPYC & Ryzen — VaultScope',
  metaDescription: 'VaultScope Dedicated Servers — physical hardware with full resource ownership. No shared tenancy. EU-based datacentres.',
  breadcrumb: 'Dedicated Servers',
  facts: [
    { title: 'BIOS', text: 'Change it yourself through the remote console.' },
    { title: 'Your own ISO', text: 'Boot any system you like, or reinstall one of ours.' },
    { title: 'Network', text: '1 Gbps, without a traffic limit.' },
    { title: 'No setup fee', text: 'Billed by the month. Cancel any month.' },
  ],
  faq: [
    ['When is my server ready?', 'In up to 7 business days after payment. Pre-orders take up to 2 weeks.'],
    ['What if I lock myself out?', 'Open the server’s remote console in the dashboard. It works even when the operating system doesn’t start.'],
    ['Are backups included?', 'No. Plan your own backups; SFTP storage is one place to keep them.'],
    ['How do I pay for the next month?', 'You get an invoice that is due in 14 days and pay it in the dashboard. Nothing is charged automatically.'],
    ['Can I get a build that isn’t listed?', 'Ask us. Tell us the processor, memory and drives you need, and where the server should stand.'],
  ],
};

export const infrastructureManaged = {
  title: 'Managed Infrastructure — VaultScope',
  metaDescription: 'VaultScope Managed Infrastructure — custom architecture designed, deployed, and operated by engineers. EU-based, built on open-source technology.',
  breadcrumb: 'Managed',
  lead: 'We plan, set up and run your infrastructure. You talk directly to the engineers who do it.',
  included: 'What’s included',
  capabilities: {
    items: [
      { title: 'Architecture', desc: 'A design for what you run now and what you plan to add.' },
      { title: 'Setup', desc: 'Servers installed, configured and hardened to that design.' },
      { title: 'Deployment', desc: 'Pipelines that bring your application online without downtime.' },
      { title: 'Monitoring', desc: 'Watched around the clock with Uptime Kuma and Beszel. You see the same data.' },
      { title: 'Incidents', desc: 'Our engineers find and fix them, and tell you directly.' },
      { title: 'Maintenance', desc: 'Security patches, system updates and routine work.' },
    ],
  },
  process: {
    title: 'How it works',
    steps: [
      { title: 'Discovery', desc: 'You tell us what you run and what you need.' },
      { title: 'Architecture', desc: 'We propose a design and a price.' },
      { title: 'Deployment', desc: 'We set it up, configure it and test it.' },
      { title: 'Operations', desc: 'We monitor, maintain and fix it.' },
    ],
  },
  whoItsFor: {
    title: 'Who it’s for',
    items: [
      'Teams without their own infrastructure engineers',
      'Projects that go into production on day one',
      'Organizations that must keep data in the EU',
      'Applications that have outgrown shared hosting',
    ],
  },
  pricing: {
    title: 'Pricing',
    description: 'We agree on a price per project, based on what is to be run and how much of it we take care of.',
    cta: 'Describe your project',
  },
};
