import { useState } from 'react';
import { useLanguage } from '../i18n';
import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { Btn, Notice, Rows, Search, Section, To } from '../components/site';

export interface ForumCategory {
  slug: string;
  name: string;
  description: string;
  nameDe: string;
  descriptionDe: string;
  topics: string[];
}

export const FORUM_CATEGORIES: ForumCategory[] = [
  {
    slug: 'infrastructure',
    name: 'Infrastructure',
    description: 'Cloud VPS, dedicated servers, hypervisors, KVM tuning, and deployment questions.',
    nameDe: 'Infrastruktur',
    descriptionDe: 'Cloud VPS, dedizierte Server, Hypervisoren, KVM-Tuning und Fragen zur Bereitstellung.',
    topics: ['Cloud VPS', 'Bare Metal', 'KVM', 'Kernel Tuning', 'Proxmox'],
  },
  {
    slug: 'storage',
    name: 'Storage Protocols',
    description: 'Sovereign SFTP, ZFS storage pools, Borg/Restic, and backup workflows.',
    nameDe: 'Speicher-Protokolle',
    descriptionDe: 'SFTP, ZFS-Speicherpools, Borg/Restic und Backup-Abläufe.',
    topics: ['SFTP', 'ZFS', 'BorgBackup', 'Restic', 'POSIX Quotas'],
  },
  {
    slug: 'networking',
    name: 'Networking & Routing',
    description: 'IPv4/IPv6 allocation, WireGuard, DNS configuration, and latency tuning.',
    nameDe: 'Netzwerk & Routing',
    descriptionDe: 'IPv4/IPv6-Vergabe, WireGuard, DNS-Konfiguration und Latenz.',
    topics: ['IPv4', 'IPv6 /64', 'WireGuard', 'DNS', 'Firewall'],
  },
  {
    slug: 'operations',
    name: 'Operations & SRE',
    description: 'Monitoring, Uptime Kuma telemetry, backup retention, incident procedures, and automation.',
    nameDe: 'Betrieb & SRE',
    descriptionDe: 'Monitoring, Uptime Kuma, Aufbewahrung von Backups, Störungen und Automatisierung.',
    topics: ['Uptime Kuma', 'Backup Retention', 'Monitoring', 'Disaster Recovery'],
  },
  {
    slug: 'security',
    name: 'Security & Compliance',
    description: 'Audit trails, GDPR data protection, EU infrastructure residency, and zero-trust access.',
    nameDe: 'Sicherheit & Compliance',
    descriptionDe: 'Audit-Protokolle, DSGVO, Datenhaltung in der EU und Zero-Trust-Zugriff.',
    topics: ['GDPR', 'Audit Logging', 'SSH Keys', 'Zero-Trust'],
  },
  {
    slug: 'automation',
    name: 'API & Automation',
    description: 'Storefront REST API, infrastructure automation scripts, and webhook events.',
    nameDe: 'API & Automatisierung',
    descriptionDe: 'Storefront-REST-API, Skripte zur Automatisierung und Webhooks.',
    topics: ['REST API', 'Automation', 'Webhooks', 'CLI', 'Rust Axum'],
  },
  {
    slug: 'feedback',
    name: 'Community Feedback & RFCs',
    description: 'Feature requests, platform proposals, developer suggestions, and roadmap ideas.',
    nameDe: 'Community-Feedback & RFCs',
    descriptionDe: 'Funktionswünsche, Vorschläge für die Plattform und Ideen für die Roadmap.',
    topics: ['Feature Requests', 'Roadmap', 'RFCs', 'Wishlist'],
  },
];

export function ForumList() {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCategories = FORUM_CATEGORIES.filter((cat) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      cat.name.toLowerCase().includes(q) ||
      cat.description.toLowerCase().includes(q) ||
      (isDe && `${cat.nameDe} ${cat.descriptionDe}`.toLowerCase().includes(q)) ||
      cat.topics.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <>
      <SeoHead
        title="Community Forum & Systems Exchange"
        description="Connect with VaultScope engineers, infrastructure architects, and system operators. Technical discussions on VPS, sovereign SFTP, WireGuard routing, and security."
        path="/resources/forum"
      />

      <PageHero
        breadcrumbs={[{ label: isDe ? 'Ressourcen' : 'Resources', href: 'https://docs.vaultscope.de' }, { label: 'Forum' }]}
        title={isDe ? 'Technisches Forum' : 'Technical forum'}
        description={
          isDe
            ? 'Fragen stellen, Setups und Erfahrungen teilen und dem VaultScope-Team direkt Rückmeldung geben.'
            : 'Ask questions, share setups and experience, and give feedback straight to the VaultScope team.'
        }
      />

      <Section
        title={isDe ? 'Kategorien' : 'Categories'}
        aside={
          <Search
            id="forum-search"
            label={isDe ? 'Kategorien und Themen suchen' : 'Search categories & topics'}
            value={searchQuery}
            onChange={setSearchQuery}
            clear={isDe ? 'Suche leeren' : 'Clear search'}
          />
        }
      >
        {filteredCategories.length === 0 ? (
          <Notice
            text={isDe ? `Keine Kategorie passt zu „${searchQuery}“.` : `No category matches “${searchQuery}”.`}
            retry={{ label: isDe ? 'Suche leeren' : 'Clear search', onClick: () => setSearchQuery('') }}
          />
        ) : (
          <Rows items={filteredCategories} cols="1fr 1.6fr 1.1fr auto" rowKey={(category) => category.slug}>
            {(category) => (
              <>
                <h3><To href={`/resources/forum/${category.slug}`}>{isDe ? category.nameDe : category.name}</To></h3>
                <span className="full">{isDe ? category.descriptionDe : category.description}</span>
                <span>{category.topics.slice(0, 3).join(', ')}</span>
                <Btn small soft href={`/resources/forum/${category.slug}`}>{isDe ? 'Öffnen' : 'Open'}</Btn>
              </>
            )}
          </Rows>
        )}
        <p className="s-note mt-5 px-8 max-w-[100ch]">
          {isDe
            ? 'Entfernen Sie Passwörter, private Schlüssel und interne IP-Adressen, bevor Sie Konfigurationen oder Logs veröffentlichen.'
            : 'Remove passwords, private keys and internal IP addresses before you post configurations or logs.'}
        </p>
      </Section>

      <Section title={isDe ? 'Weitere Anlaufstellen' : 'Other places to look'}>
        <div className="s-cols">
          {(
            [
              ['GitHub Discussions', isDe ? 'Code, Vorschläge und Beiträge zu unseren Open-Source-Werkzeugen.' : 'Code, proposals and contributions to our open-source tools.', 'https://github.com/VaultScope/VaultScope'],
              [isDe ? 'Dokumentation' : 'Documentation', isDe ? 'Anleitungen zu SFTP, IPv6 und zur API.' : 'Guides for SFTP, IPv6 and the API.', 'https://docs.vaultscope.de'],
              [isDe ? 'Technischer Support' : 'Technical support', isDe ? 'Hilfe zu Abrechnung und Ihren Diensten.' : 'Help with billing and your services.', '/company/contact'],
              [isDe ? 'Service-Status' : 'Service status', isDe ? 'Verfügbarkeit aller Dienste in Echtzeit.' : 'Live availability of all services.', 'https://status.vaultscope.de/status/vs'],
            ] as const
          ).map(([name, text, href]) => (
            <div key={href}>
              <To className="s-link" href={href}>{name}</To>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
