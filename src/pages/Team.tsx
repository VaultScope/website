import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe, Mail } from 'lucide-react';
import { useLanguage } from '../i18n';
import { Breadcrumbs } from '../components/Shared';
import { SeoHead } from '../components/SeoHead';

interface TeamMember {
  name: string;
  handle: string;
  initials: string;
  roleEn: string;
  roleDe: string;
  bioEn: string;
  bioDe: string;
  focusEn: string[];
  focusDe: string[];
  github: string;
  website?: string;
  websiteLabel?: string;
  email: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: 'Anton Schmidt',
    handle: '@semiconstructor',
    initials: 'AS',
    roleEn: 'Founder',
    roleDe: 'Gründer',
    bioEn:
      'Founder of VaultScope — leads architecture and engineering across the Pegasus platform, VAMOS, CAMOS, and core infrastructure in Germany.',
    bioDe:
      'Gründer von VaultScope — leitet Architektur und Entwicklung der Pegasus-Plattform, VAMOS, CAMOS sowie der Kerninfrastruktur in Deutschland.',
    focusEn: ['Platform Architecture', 'Infrastructure', 'Pegasus & VAMOS'],
    focusDe: ['Plattform-Architektur', 'Infrastruktur', 'Pegasus & VAMOS'],
    github: 'https://github.com/semiconstructor',
    email: 'tony@vaultscope.de',
  },
  {
    name: 'Marek M.',
    handle: '@veroxjs',
    initials: 'MM',
    roleEn: 'Systems & Infrastructure Engineer',
    roleDe: 'Systems & Infrastructure Engineer',
    bioEn:
      'Designs and operates VaultScope’s physical servers, Linux systems, networking, and encrypted storage infrastructure.',
    bioDe:
      'Plant und betreibt die physischen Server, Linux-Systeme, Netzwerke und die verschlüsselte Speicherinfrastruktur von VaultScope.',
    focusEn: ['Server Hardware', 'Linux & Storage', 'Network Security'],
    focusDe: ['Server-Hardware', 'Linux & Speicher', 'Netzwerksicherheit'],
    github: 'https://github.com/veroxjs',
    email: 'marek@vaultscope.de',
  },
  {
    name: 'Jason T.',
    handle: '@altifyx',
    initials: 'JT',
    roleEn: 'Backend & Platform Developer',
    roleDe: 'Backend- & Plattform-Entwickler',
    bioEn:
      'Develops backend services, APIs, and automation workflows across VAMOS, CAMOS, and VaultScope’s cloud provisioning stack.',
    bioDe:
      'Entwickelt Backend-Dienste, APIs und Automatisierungs-Workflows für VAMOS, CAMOS und den Cloud-Provisioning-Stack von VaultScope.',
    focusEn: ['Backend Systems', 'API Engineering', 'Automation'],
    focusDe: ['Backend-Systeme', 'API-Entwicklung', 'Automatisierung'],
    github: 'https://github.com/altifyx',
    email: 'jason@vaultscope.de',
  },
  {
    name: 'Charlie P.',
    handle: '@titsoujs',
    initials: 'CP',
    roleEn: 'Full-Stack Developer',
    roleDe: 'Full-Stack-Entwickler',
    bioEn:
      'Builds platform features, internal tools, and integrations across VaultScope’s web applications and customer interfaces.',
    bioDe:
      'Entwickelt Plattform-Funktionen, interne Werkzeuge und Integrationen für die Web-Anwendungen und Kundenoberflächen von VaultScope.',
    focusEn: ['Web Applications', 'Platform Tooling', 'Integrations'],
    focusDe: ['Web-Anwendungen', 'Plattform-Tools', 'Integrationen'],
    github: 'https://github.com/titsoujs',
    email: 'charlie@vaultscope.de',
  },
];

export const Team = () => {
  const { locale, localePath } = useLanguage();
  const isDe = locale === 'de';

  useEffect(() => {
    document.title = 'Team — VaultScope';
  }, []);

  return (
    <div className="w-full text-[var(--fg)]">
      <SeoHead
        title="Team"
        description={
          isDe
            ? 'Das unabhängige Entwickler- und Infrastruktur-Team hinter VaultScope.'
            : 'Meet the independent engineering and infrastructure team behind VaultScope.'
        }
        path="/company/team"
      />

      {/* Hero */}
      <section className="bg-[var(--bg)] border-b border-[var(--line)] pt-16 pb-14 lg:pt-24 lg:pb-20">
        <div className="vs-container">
          <Breadcrumbs items={[{ label: isDe ? 'Unternehmen' : 'Company', href: '/company/about/' }, { label: 'Team' }]} />
          <div className="max-w-3xl space-y-5">
            <h1 className="text-display-xl text-[var(--fg)]">
              {isDe ? 'Die Menschen hinter VaultScope.' : 'Meet the people behind VaultScope.'}
            </h1>
            <p className="text-body-l text-[var(--fg-secondary)] max-w-[60ch]">
              {isDe
                ? 'Wir sind ein unabhängiges Team aus Entwicklern und Administratoren. Wir bauen unsere Software selbst, betreiben unsere eigene Hardware in Deutschland und helfen Ihnen bei Fragen direkt weiter.'
                : 'We are an independent team of developers and systems engineers. We build our own software, run our own hardware in Germany, and support our users directly.'}
            </p>
          </div>
        </div>
      </section>

      {/* Recessed Chamber: Team Profiles Grid */}
      <section className="bg-[var(--bg-secondary)] border-b border-[var(--line)] py-16 lg:py-24">
        <div className="vs-container">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {TEAM_MEMBERS.map((member) => {
              const role = isDe ? member.roleDe : member.roleEn;
              const bio = isDe ? member.bioDe : member.bioEn;
              const focus = isDe ? member.focusDe : member.focusEn;

              return (
                <article
                  key={member.name}
                  className="vs-card vs-squircle p-6 lg:p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-5">
                    {/* Header: Avatar + Name + Role */}
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--line)]">
                      <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-[var(--radius-sm)] vs-squircle bg-[var(--bg-inset)] border border-[var(--line)] flex items-center justify-center shrink-0">
                          <span className="font-mono text-sm font-semibold text-[var(--fg)]">
                            {member.initials}
                          </span>
                        </div>
                        <div>
                          <h2 className="text-lg font-semibold text-[var(--fg)] tracking-tight leading-snug">
                            {member.name}
                          </h2>
                          <p className="text-xs font-medium text-[var(--accent-bright)] mt-0.5">
                            {role}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[var(--fg-faint)] pt-0.5">
                        {member.handle}
                      </span>
                    </div>

                    <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">{bio}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {focus.map((tag) => (
                        <span key={tag} className="vs-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Concentric Inset Contact Footer */}
                  <div className="vs-showcase-inset px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <a
                        href={member.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
                      >
                        <span>GitHub</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--fg-faint)]" />
                      </a>
                      {member.website && member.websiteLabel && (
                        <a
                          href={member.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5 text-[var(--fg-faint)]" />
                          <span>{member.websiteLabel}</span>
                        </a>
                      )}
                    </div>

                    <a
                      href={`mailto:${member.email}`}
                      title={member.email}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-[var(--fg-faint)]" />
                      <span>{member.email}</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Direct Contact Callout */}
      <section className="bg-[var(--bg)] py-16 lg:py-24">
        <div className="vs-container">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl space-y-2.5">
              <h2 className="text-display-m text-[var(--fg)]">
                {isDe ? 'Direkter Kontakt ohne Umwege' : 'Talk directly to the team'}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {isDe
                  ? 'Bei uns landen Ihre Fragen nicht bei einem Chatbot, sondern direkt bei den Entwicklern.'
                  : 'When you reach out to VaultScope, you speak directly with the engineers who build and run the platform.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link to={localePath('/company/contact/')} className="vs-btn-primary h-11 px-6 text-sm">
                <span>{isDe ? 'Nachricht senden' : 'Contact Us'}</span>
              </Link>
              <a href="mailto:info@vaultscope.de" className="vs-btn-secondary h-11 px-5 text-sm">
                info@vaultscope.de
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
