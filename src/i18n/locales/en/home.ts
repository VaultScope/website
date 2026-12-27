/**
 * Landing page copy. One idea carries the page: a line between what the customer controls (`yours`)
 * and what VaultScope takes care of (`ours`), drawn at a different height for every product. Headings
 * name the category they open; details belong on the product pages and in the docs.
 */
export const home = {
  seo: {
    title: 'VaultScope | Dedicated servers, app hosting and storage',
    description:
      'Dedicated servers, app hosting, game servers and SFTP storage by the month, and managed infrastructure for companies. See for each product what you control and what we take care of.',
  },
  hero: {
    yours: 'Run it yourself.',
    ours: 'Or let us run it.',
    intro: 'Hosting for homelabs, developers and companies. You choose how much of it you run yourself.',
    plans: 'See plans and prices',
    contact: 'Talk to us',
  },
  line: {
    title: 'Products and prices',
    groups: ['Servers', 'Apps and games', 'Storage', 'Managed'],
    yours: 'In your hands',
    ours: 'In ours',
  },
  products: {
    dedicated: {
      name: 'Dedicated servers',
      short: 'Dedicated servers',
      lead: 'A physical server for you alone, down to the BIOS.',
      yours: 'BIOS, operating system, software, data',
      ours: 'Power, cooling, network',
    },
    vps: {
      name: 'Cloud VPS',
      short: 'Cloud VPS',
      lead: 'A virtual server with root access. It can’t be ordered yet.',
      yours: 'Operating system, software, data',
      ours: 'Host, network',
    },
    apps: {
      name: 'Apps',
      short: 'Apps',
      lead: 'Ready-made software or your own code, each in its own container.',
      yours: 'App settings, data',
      ours: 'HTTPS, operating system, server',
    },
    games: {
      name: 'Game servers',
      short: 'Game servers',
      lead: 'A private server with console, mods and backups.',
      yours: 'World, mods, settings',
      ours: 'Address, operating system, server',
    },
    storage: {
      name: 'SFTP storage',
      short: 'SFTP storage',
      lead: 'Space for backups and files, over SFTP or in the browser.',
      yours: 'Files',
      ours: 'Server, disks, access',
    },
    managed: {
      name: 'Managed infrastructure',
      short: 'Infrastructure',
      lead: 'We plan, set up and run your infrastructure.',
      yours: 'Data',
      ours: 'Architecture, setup, operation',
    },
  },
  buy: {
    from: 'from {price}',
    soon: 'in preparation',
    onRequest: 'on request',
    perMonth: 'a month',
    smallest: 'Smallest size: {cpu}\u00a0vCPU, {memory}\u00a0RAM, {disk}\u00a0disk',
    taxFree: 'No VAT (§ 19 UStG). Cancel any month.',
    taxIncluded: 'Includes {rate}% VAT. Cancel any month.',
    loading: 'Loading plans…',
    failed: 'The current plans couldn’t be loaded.',
    retry: 'Try again',
    empty: 'Nothing is listed here right now.',
    more: 'All details',
  },
  dedicated: {
    choose: 'Server',
    order: 'Configure this server',
    ready: 'ready in up to 7\u00a0business days',
    preorder: 'pre-order, ready in up to 2\u00a0weeks',
  },
  vps: {
    detail: 'Sizes and prices will be published at launch.',
    news: 'We announce the start in our newsletter.',
  },
  apps: {
    choose: 'App',
    order: 'Deploy {app}',
    all: 'All {count} apps',
    shelves: ['Developer tools', 'Databases', 'Your own code', 'Monitoring and web'],
  },
  games: {
    choose: 'Game',
    order: 'Order a {game} server',
  },
  storage: {
    choose: 'Size',
    order: 'Order {size}',
    per100: '{price} per 100\u00a0GB',
  },
  managed: {
    detail: 'Scope and price are agreed per project.',
    order: 'Describe your project',
    more: 'What’s included',
    steps: [
      ['Discovery', 'What you need'],
      ['Architecture', 'How it’s built'],
      ['Deployment', 'Set up and hardened'],
      ['Operations', 'Monitored around the clock'],
    ],
  },
  developers: {
    title: 'For homelabs and developers',
    text: 'Run everything yourself: in the browser, by script or with an AI assistant.',
    tabs: 'Ways to manage your services',
    dashboard: 'Dashboard',
    dashboardAlt: 'Overview page of the customer dashboard with services, their status and the monthly cost',
    dashboardLink: 'Apps for Android and iOS (alpha)',
    api: 'API',
    apiLink: 'API quickstart',
    list: 'List your services',
    restart: 'Restart one of them',
    invoices: 'List your invoices',
    ai: 'AI assistants',
    aiLink: 'Set up an assistant',
    ask: 'Then ask, for example:',
    question: 'Which of my services renew this week, and what do they cost?',
    copy: 'Copy',
    copied: 'Copied',
  },
  companies: {
    title: 'For companies',
    text: 'Run it yourselves, or let us plan, set up and operate it for you.',
    items: [
      ['Legal', 'A data processing agreement under Art.\u00a028 GDPR, published in full.'],
      ['Finance', 'PDF invoices to every address you confirm, due in 14\u00a0days.'],
      ['IT', 'Two-factor sign-in, an activity log and a public status page.'],
    ],
    contact: 'Talk to us',
    dpa: 'Read the DPA',
  },
  faq: {
    title: 'Before you order',
    topics: [
      {
        name: 'Ordering',
        items: [
          ['Who can order?', 'Private customers and companies in the 27 EU member states. Companies can add their VAT ID when they register or later.'],
          ['How long until it’s ready?', 'Apps and game servers usually take a few minutes, large modpacks and Rust 10 to 20. Dedicated servers take up to 7 business days, pre-orders up to 2 weeks.'],
        ],
      },
      {
        name: 'Payment',
        items: [
          ['How do I pay for the next month?', 'You get an invoice that is due in 14 days and pay it in the dashboard. Nothing is charged automatically.'],
          ['Can I cancel at any time?', 'Yes, in the dashboard. The service keeps running until the period you paid for ends, and you can undo the cancellation until then.'],
        ],
      },
      {
        name: 'Your data',
        items: [
          ['Are backups included?', 'Game servers come with 3 backup slots. For everything else, plan your own backups. Storage is one place to keep them.'],
          ['Can I take my app elsewhere?', 'Yes. Download it as a Compose project with its variables and a restore script, and copy its files over SFTP. You don’t need a ticket for that.'],
        ],
      },
    ],
    more: 'More answers in the knowledgebase',
  },
  partners: {
    title: 'Partners',
    all: 'All partners',
  },
  waitlist: {
    headline: 'Newsletter',
    subtext: 'New features, server availability and releases by email.',
  },
};
