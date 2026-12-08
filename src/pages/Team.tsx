import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { Breadcrumbs } from '../components/Shared';
import { SeoHead } from '../components/SeoHead';

interface TeamMember {
  name: string;
  handle: string;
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
    <div className="w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title="Team"
        description={
          isDe
            ? 'Das unabhängige Entwickler- und Infrastruktur-Team hinter VaultScope.'
            : 'Meet the independent engineering and infrastructure team behind VaultScope.'
        }
        path="/company/team"
      />

      {/* Flat Brand Purple Page Header */}
      <section className="vs-band-brand py-16 md:py-24">
        <div className="vs-container">
          <Breadcrumbs
            items={[
              { label: isDe ? 'Unternehmen' : 'Company', href: '/company/about/' },
              { label: 'Team' },
            ]}
          />
          <div className="max-w-3xl space-y-5">
            <h1 className="text-display-l text-[#FAFAFA]">
              {isDe ? 'Die Menschen hinter VaultScope.' : 'Meet the people behind VaultScope.'}
            </h1>
            <p className="text-body-l text-[#D9CCFF] max-w-[60ch]">
              {isDe
                ? 'Wir sind ein unabhängiges Team aus Entwicklern und Administratoren. Wir bauen unsere Software selbst, betreiben unsere eigene Hardware in Deutschland und helfen Ihnen bei Fragen direkt weiter.'
                : 'We are an independent team of developers and systems engineers. We build our own software, run our own hardware in Germany, and support our users directly.'}
            </p>
          </div>
        </div>
      </section>

      {/* Team Grid — Pure Page Surface, Shared 1px Hairlines, Zero Boxes Inside Cards */}
      <section className="bg-[var(--bg)] border-b border-[var(--line)] py-20 lg:py-28">
        <div className="vs-container">
          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[var(--line)]">
            {TEAM_MEMBERS.map((member, idx) => {
              const role = isDe ? member.roleDe : member.roleEn;
              const bio = isDe ? member.bioDe : member.bioEn;
              const focus = isDe ? member.focusDe : member.focusEn;
              const isLeftCol = idx % 2 === 0;

              return (
                <article
                  key={member.name}
                  className={`py-10 border-b border-[var(--line)] flex flex-col justify-between gap-6 ${
                    isLeftCol ? 'md:pr-12 md:border-r' : 'md:pl-12'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Strict hierarchy: Name -> Role -> Description */}
                    <div>
                      <div className="flex items-baseline justify-between gap-4">
                        <h2 className="text-h3 text-[var(--fg)]">{member.name}</h2>
                        <span className="text-[13px] text-[var(--fg-secondary)] shrink-0">
                          {member.handle}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[var(--link)] mt-1">{role}</p>
                    </div>

                    <p className="text-body-m text-[var(--fg-secondary)] max-w-[54ch]">{bio}</p>

                    <p className="text-[13px] text-[var(--fg-muted)]">
                      {focus.join(', ')}
                    </p>
                  </div>

                  {/* Direct links — plain text links on page canvas, no inset box */}
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm">
                    <a
                      href={member.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="vs-link font-medium"
                    >
                      GitHub
                    </a>
                    {member.website && member.websiteLabel && (
                      <a
                        href={member.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="vs-link font-medium"
                      >
                        {member.websiteLabel}
                      </a>
                    )}
                    <a
                      href={`mailto:${member.email}`}
                      className="vs-link font-medium"
                    >
                      {member.email}
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Direct Contact Callout */}
      <section className="bg-[var(--bg)] py-20 lg:py-28">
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
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link to={localePath('/company/contact/')} className="vs-btn-primary px-6">
                {isDe ? 'Nachricht senden' : 'Contact Us'}
              </Link>
              <a href="mailto:info@vaultscope.de" className="vs-link text-[15px] font-medium py-1">
                info@vaultscope.de
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
