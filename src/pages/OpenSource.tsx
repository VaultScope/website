import { PageHero, Button } from '../components/Shared';
import { ExternalLink, GitBranch, BookOpen } from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { SeoHead } from '../components/SeoHead';

const INFRA_STACK = [
  {
    name: 'Authentik',
    category: 'Identity & Security',
    desc: 'Enterprise-grade identity provider used to secure both customer and staff access via Passkeys (WebAuthn), SSO, and granular authorization policies.',
    url: 'https://goauthentik.io',
  },
  {
    name: 'Beszel',
    category: 'Server Monitoring',
    desc: "Lightweight infrastructure monitoring used within VaultScope's server environment for resource and system health tracking.",
    url: 'https://beszel.dev',
  },
  {
    name: 'Coolify',
    category: 'Deployment',
    desc: 'Self-hosted application deployment and management platform. Handles container deployments, environment configuration, and service lifecycle management.',
    url: 'https://coolify.io',
  },
  {
    name: 'Debian',
    category: 'Operating System',
    desc: "Stable, production-grade Linux distribution. The operating system foundation across VaultScope's server infrastructure.",
    url: 'https://www.debian.org',
  },
  {
    name: 'Listmonk',
    category: 'Mailing & Newsletters',
    desc: 'Self-hosted newsletter and mailing list manager. Handles waitlist subscriptions, product announcements, and transactional email campaigns.',
    url: 'https://listmonk.app',
  },
  {
    name: 'Mailcow',
    category: 'Email Server',
    desc: "Self-hosted email server suite providing IMAP, SMTP, and webmail. Powers VaultScope's email infrastructure with full control over mail delivery and domain management.",
    url: 'https://mailcow.email',
  },
  {
    name: 'Pelican',
    category: 'Container & Server Panel',
    desc: 'Open-source server and container management panel powered by Docker and Wings. Used to orchestrate, isolate, and manage One-Click Deploy (OCD) container workloads on VaultScope nodes.',
    url: 'https://pelican.dev',
  },
  {
    name: 'Proxmox',
    category: 'Virtualization',
    desc: "Open-source virtualization platform used for VaultScope's internal infrastructure and service management.",
    url: 'https://www.proxmox.com',
  },
  {
    name: 'Uptime Kuma',
    category: 'Uptime Monitoring',
    desc: "Self-hosted monitoring tool for tracking service availability and uptime across VaultScope's infrastructure stack.",
    url: 'https://uptime.kuma.pet',
  },
];

const DEV_STACK = [
  {
    name: 'Forgejo',
    category: 'Git Hosting & CI/CD',
    desc: "Self-hosted Git platform for version control, code review, and development collaboration. VaultScope's engineering repositories and CI workflows run on Forgejo.",
    url: 'https://forgejo.org',
  },
  {
    name: 'Nodvard Deck',
    category: 'Development & Project Tooling',
    desc: 'Collaborative development and project management workspace used by the VaultScope engineering team to plan, track, and coordinate technical delivery.',
    url: 'https://nodvard.com',
  },
  {
    name: 'Voltius',
    category: 'Infrastructure Tooling',
    desc: 'Infrastructure tooling used within the VaultScope ecosystem for internal operational workflows.',
    url: null,
  },
  {
    name: 'OpenCode',
    category: 'Development Tooling',
    desc: 'AI-powered development tooling used within the VaultScope development workflow for code assistance and engineering tasks.',
    url: 'https://opencode.ai',
  },
];

const VS_PROJECTS = [
  {
    role: 'Web Storefront',
    title: 'VaultScope Storefront',
    desc: 'The customer-facing web application and self-service dashboard. Provides the Docker App Store for One-Click Deploy (OCD), subdomain & custom domain routing management, Pelican Panel launch controls, SFTP storage management, and bilingual (EN/DE) routing.',
    stack: 'AGPL-3.0-only · React 19 · TypeScript · Vite · Tailwind CSS 4',
    repoUrl: 'https://github.com/VaultScope/website',
    docsPath: '/docs/systems/storefront',
  },
  {
    role: 'API Gateway',
    title: 'VAMOS',
    desc: 'VaultScope API Management & Operations System. The Rust API layer that handles authentication, product catalog & provisioning jobs, Pelican Panel v1.0 & Wings daemon integration, Cloudflare DNS v4 auto-subdomain creation, custom domain DNS verification, and SFTPGo orchestration.',
    stack: 'AGPL-3.0-only · Rust · Axum · SQLx · PostgreSQL',
    repoUrl: 'https://github.com/VaultScope/vamos',
    docsPath: '/docs/systems/vamos',
  },
  {
    role: 'Control Plane',
    title: 'CAMOS',
    desc: 'Client Administration & Management Operations System. The operator control plane for product creation, Pelican & Cloudflare API settings, customer credential synchronization, GoBD billing, ticketing, and staff RBAC.',
    stack: 'AGPL-3.0-only · React 19 · TypeScript · Vite',
    repoUrl: 'https://github.com/VaultScope/camos',
    docsPath: '/docs/systems/camos',
  },
  {
    role: 'Discord Platform',
    title: 'Pegasus',
    desc: 'A full-featured Discord community management platform. Moderation, economy, XP leveling, ticket system, giveaways, and a complete web dashboard. Source-available under the PolyForm Noncommercial license.',
    stack: 'PolyForm Noncommercial · TypeScript · discord.js v14',
    repoUrl: 'https://github.com/semi-constructor/pegasus',
    docsPath: null,
  },
  {
    role: 'Web Dashboard',
    title: 'Pegasus Dashboard',
    desc: 'The web management interface for Pegasus. Guild management, module configuration, real-time analytics, and public leaderboards. Built with Next.js.',
    stack: 'PolyForm Noncommercial · TypeScript · Next.js',
    repoUrl: 'https://github.com/semi-constructor/pegasus-dashboard',
    docsPath: null,
  },
];

export const OpenSource = () => {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title="Open Source Commitment"
        description="Explore our open-source repositories, architectural standards, and public code contributions."
        path="/company/open-source"
      />

      <PageHero
        breadcrumbs={[
          { label: t.nav.company, href: '/company/about/' },
          { label: t.openSource.breadcrumb },
        ]}
        title="Built on open source."
        description="VaultScope's hosting infrastructure is operated using a curated stack of open-source and self-hosted technologies, alongside our own in-house open-source software."
        align="left"
      />

      {/* Technologies VaultScope Uses */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="mb-10 max-w-2xl">
            <p className="vs-eyebrow mb-2">Operational Foundation</p>
            <h2 className="text-display-m text-[var(--fg)] mb-2.5">
              Technologies VaultScope uses.
            </h2>
            <p className="text-body-m text-[var(--fg-muted)]">
              The following tools and platforms make up the operational foundation behind VaultScope's hosting environment.
            </p>
          </div>

          <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)] mb-14">
            {INFRA_STACK.map((item) => (
              <div
                key={item.name}
                className="py-4.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center hover:bg-[var(--bg-hover)] transition-colors px-2 -mx-2"
              >
                <div className="md:col-span-3 flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[var(--fg)]">{item.name}</h3>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${item.name} website`}
                      className="text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <div className="md:col-span-2">
                  <span className="text-xs text-[var(--fg-faint)]">
                    {item.category}
                  </span>
                </div>
                <p className="md:col-span-7 text-sm text-[var(--fg-muted)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <h3 className="text-lg font-semibold tracking-tight text-[var(--fg)] mb-4">Development Tooling</h3>
          <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {DEV_STACK.map((item) => (
              <div
                key={item.name}
                className="py-4.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center hover:bg-[var(--bg-hover)] transition-colors px-2 -mx-2"
              >
                <div className="md:col-span-3 flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-[var(--fg)]">{item.name}</h4>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${item.name} website`}
                      className="text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <div className="md:col-span-2">
                  <span className="text-xs text-[var(--fg-faint)]">
                    {item.category}
                  </span>
                </div>
                <p className="md:col-span-7 text-sm text-[var(--fg-muted)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Open Source */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="mb-12 max-w-2xl">
            <p className="vs-eyebrow mb-2">Philosophy</p>
            <h2 className="text-display-m text-[var(--fg)]">
              Why open source matters to us.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 border-t border-b border-[var(--line)] divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
            {[
              {
                title: 'Transparency',
                desc: "Open-source infrastructure is auditable infrastructure. Understanding what runs your systems shouldn't require guesswork.",
              },
              {
                title: 'Control',
                desc: 'Self-hosted tooling keeps operational control within the infrastructure team. No vendor lock-in, no hidden dependencies.',
              },
              {
                title: 'Community',
                desc: 'The tools we use are built and maintained by active open-source communities. We benefit from that work and contribute our own software.',
              },
            ].map((item, idx) => (
              <div
                key={item.title}
                className={`py-8 ${
                  idx === 0 ? 'md:pr-8' : idx === 2 ? 'md:pl-8' : 'md:px-8'
                }`}
              >
                <span className="block font-mono text-xs text-[var(--fg-faint)] mb-2">
                  0{idx + 1}
                </span>
                <h3 className="text-lg font-semibold tracking-tight text-[var(--fg)] mb-2">{item.title}</h3>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Software VaultScope Develops */}
      <section className="py-16 lg:py-24">
        <div className="vs-container">
          <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="vs-eyebrow mb-2">First-Party Repositories</p>
              <h2 className="text-display-m text-[var(--fg)] mb-2.5">
                Software VaultScope develops.
              </h2>
              <p className="text-body-m text-[var(--fg-muted)]">
                Distinct from the third-party stack above, these projects are engineered and maintained directly by the VaultScope team. Full technical documentation for Storefront, VAMOS, and CAMOS is available in the Systems Documentation portal.
              </p>
            </div>
            <div className="shrink-0">
              <LocaleLink to="/docs/systems">
                <Button variant="primary" size="sm" className="inline-flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Systems Documentation (/docs/systems)</span>
                </Button>
              </LocaleLink>
            </div>
          </div>

          <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {VS_PROJECTS.map((project) => (
              <div
                key={project.title}
                className="py-7 flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <GitBranch className="w-4 h-4 text-[var(--fg-secondary)] shrink-0" />
                    <h3 className="text-lg font-semibold text-[var(--fg)] tracking-tight">
                      {project.title}
                    </h3>
                    <span className="vs-tag">
                      {project.role}
                    </span>
                    <span className="font-mono text-xs text-[var(--fg-faint)]">
                      {project.stack}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--fg-muted)] leading-relaxed">{project.desc}</p>
                </div>
                <div className="shrink-0 flex flex-wrap items-center gap-2.5">
                  {project.docsPath && (
                    <LocaleLink to={project.docsPath}>
                      <Button variant="primary" size="sm">
                        System Docs
                      </Button>
                    </LocaleLink>
                  )}
                  <a href={project.repoUrl} target="_blank" rel="noreferrer">
                    <Button variant="outline" size="sm">
                      View Repository
                    </Button>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
