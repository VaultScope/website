import { useEffect } from 'react';
import { useLanguage } from '../i18n';
import { Band, Btn, Section, To } from '../components/site';
import { PageHero } from '../components/Shared';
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
  const { locale } = useLanguage();
  const isDe = locale === 'de';

  useEffect(() => {
    document.title = 'Team — VaultScope';
  }, []);

  return (
    <>
      <SeoHead
        title="Team"
        description={
          isDe
            ? 'Das unabhängige Entwickler- und Infrastruktur-Team hinter VaultScope.'
            : 'Meet the independent engineering and infrastructure team behind VaultScope.'
        }
        path="/company/team"
      />

      <PageHero
        breadcrumbs={[{ label: isDe ? 'Unternehmen' : 'Company', href: '/company/about/' }, { label: 'Team' }]}
        title={isDe ? 'Die Menschen hinter VaultScope.' : 'Meet the people behind VaultScope.'}
        description={
          isDe
            ? 'Wir sind ein unabhängiges Team aus Entwicklern und Administratoren. Wir bauen unsere Software selbst, betreiben unsere eigene Hardware in Deutschland und helfen Ihnen bei Fragen direkt weiter.'
            : 'We are an independent team of developers and systems engineers. We build our own software, run our own hardware in Germany, and support our users directly.'
        }
      />

      <Section>
        <div className="s-pair">
          {TEAM_MEMBERS.map((member) => (
            <article key={member.name} className="s-panel flex flex-col">
              <h2 className="s-h3">{member.name}</h2>
              <p>
                {isDe ? member.roleDe : member.roleEn} <span className="s-dim">{member.handle}</span>
              </p>
              <p className="s-dim mt-3">{isDe ? member.bioDe : member.bioEn}</p>
              <p className="s-note mt-2 mb-5">{(isDe ? member.focusDe : member.focusEn).join(', ')}</p>
              <p className="mt-auto flex flex-wrap gap-x-6 gap-y-1">
                <To className="s-link" href={member.github}>GitHub</To>
                {member.website && member.websiteLabel && <To className="s-link" href={member.website}>{member.websiteLabel}</To>}
                <To className="s-link" href={`mailto:${member.email}`}>{member.email}</To>
              </p>
            </article>
          ))}
        </div>
      </Section>

      <Section>
        <Band
          title={isDe ? 'Direkter Kontakt ohne Umwege' : 'Talk directly to the team'}
          text={
            isDe
              ? 'Bei uns landen Ihre Fragen nicht bei einem Chatbot, sondern direkt bei den Entwicklern.'
              : 'When you reach out to VaultScope, you speak directly with the engineers who build and run the platform.'
          }
        >
          <Btn href="/company/contact/">{isDe ? 'Nachricht senden' : 'Contact us'}</Btn>
          <Btn soft href="mailto:info@vaultscope.de">info@vaultscope.de</Btn>
        </Band>
      </Section>
    </>
  );
};
