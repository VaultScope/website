import { PageHero } from '../components/Shared';
import { Check, Circle } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Band, Btn, Section } from '../components/site';
import { useLanguage } from '../i18n';

interface RoadmapItem {
  label: string;
  labelDe: string;
  completed: boolean;
}

interface RoadmapQuarter {
  quarter: string;
  title: string;
  titleDe: string;
  statusLabel: string;
  statusLabelDe: string;
  active?: boolean;
  items: RoadmapItem[];
}

export const ROADMAP_QUARTERS: RoadmapQuarter[] = [
  {
    quarter: 'Q4 2026',
    title: 'Foundation & Launch',
    titleDe: 'Fundament & Launch',
    statusLabel: 'Active Phase',
    statusLabelDe: 'Aktive Phase',
    active: true,
    items: [
      {
        label: 'Launch VaultScope',
        labelDe: 'Launch von VaultScope',
        completed: true,
      },
      {
        label: 'Launch SFTP Storage',
        labelDe: 'Launch von SFTP Storage',
        completed: true,
      },
      {
        label: 'Begin internal development of the VaultScope iOS app',
        labelDe: 'Beginn der internen Entwicklung der VaultScope iOS-App',
        completed: true,
      },
      {
        label: 'Launch Cloud VPS hosting',
        labelDe: 'Launch von Cloud VPS Hosting',
        completed: true,
      },
      {
        label: 'Launch Dedicated Server hosting',
        labelDe: 'Launch von Dedicated Server Hosting',
        completed: true,
      },
      {
        label: 'Launch One-Click Deploy (OCD) Docker App Store, Stack Groups & Universal VPS Migration',
        labelDe: 'Launch von One-Click Deploy (OCD) mit Docker App Store, Stack-Gruppen & Universal-VPS-Migration',
        completed: true,
      },
      {
        label: 'Introduce customer support tickets in the dashboard',
        labelDe: 'Einführung von Support-Tickets im Kunden-Dashboard',
        completed: true,
      },
      {
        label: 'Improve the VaultScope dashboard UI/UX',
        labelDe: 'Verbesserung der UI/UX des VaultScope Dashboards',
        completed: true,
      },
      {
        label: 'Implement service status and incident notifications',
        labelDe: 'Implementierung von Servicestatus- und Vorfallsbenachrichtigungen',
        completed: true,
      },
      {
        label: 'Launch a public system status page',
        labelDe: 'Launch einer öffentlichen Systemstatus-Seite',
        completed: true,
      },
      {
        label: 'Expand documentation and setup guides',
        labelDe: 'Erweiterung der Dokumentation und Einrichtungsleitfäden',
        completed: true,
      },
      {
        label: 'Introduce usage statistics and storage quota monitoring',
        labelDe: 'Einführung von Nutzungsstatistiken und Speicherplatz-Überwachung',
        completed: true,
      },
      {
        label: 'Implement account security improvements and session management',
        labelDe: 'Verbesserungen der Kontosicherheit und Sitzungsverwaltung',
        completed: true,
      },
      {
        label: 'Establish automated infrastructure monitoring and alerting',
        labelDe: 'Aufbau von automatisiertem Infrastruktur-Monitoring und Alerting',
        completed: false,
      },
      {
        label: 'Optimize infrastructure reliability and service availability',
        labelDe: 'Optimierung der Infrastruktur-Zuverlässigkeit und Service-Verfügbarkeit',
        completed: false,
      },
    ],
  },
  {
    quarter: 'Q1 2027',
    title: 'Expansion & Ecosystem',
    titleDe: 'Expansion & Ökosystem',
    statusLabel: 'Planned',
    statusLabelDe: 'Geplant',
    items: [
      {
        label: 'Public release of the VaultScope iOS app',
        labelDe: 'Öffentlicher Release der VaultScope iOS-App',
        completed: false,
      },
      {
        label: 'Introduce push notifications for service alerts',
        labelDe: 'Einführung von Push-Benachrichtigungen für Service-Warnungen',
        completed: false,
      },
      {
        label: 'Implement self-service VPS provisioning',
        labelDe: 'Implementierung von Self-Service VPS-Provisionierung',
        completed: true,
      },
      {
        label: 'Introduce automated server deployment and management',
        labelDe: 'Einführung von automatisierter Server-Bereitstellung und -Verwaltung',
        completed: true,
      },
      {
        label: 'Expand SFTP Storage with additional management features',
        labelDe: 'Erweiterung von SFTP Storage um zusätzliche Verwaltungsfunktionen',
        completed: false,
      },
      {
        label: 'Introduce API access for customer infrastructure management',
        labelDe: 'Einführung von API-Zugriff für die Kunden-Infrastrukturverwaltung',
        completed: false,
      },
      {
        label: 'Implement resource usage and billing overviews',
        labelDe: 'Implementierung von Ressourcennutzungs- und Abrechnungsübersichten',
        completed: false,
      },
      {
        label: 'Introduce service lifecycle management in the dashboard',
        labelDe: 'Einführung von Service-Lifecycle-Management im Dashboard',
        completed: false,
      },
      {
        label: 'Expand the knowledge base and technical documentation',
        labelDe: 'Ausbau der Wissensdatenbank und technischen Dokumentation',
        completed: false,
      },
      {
        label: 'Introduce customer-facing maintenance notifications',
        labelDe: 'Einführung kundenorientierter Wartungsbenachrichtigungen',
        completed: false,
      },
    ],
  },
  {
    quarter: 'Q2 2027',
    title: 'Automation & Growth',
    titleDe: 'Automatisierung & Wachstum',
    statusLabel: 'Planned',
    statusLabelDe: 'Geplant',
    items: [
      {
        label: 'Introduce automated backups for supported services',
        labelDe: 'Einführung automatisierter Backups für unterstützte Dienste',
        completed: false,
      },
      {
        label: 'Implement snapshots and restore functionality for VPS',
        labelDe: 'Implementierung von Snapshots und Wiederherstellungsfunktionen für VPS',
        completed: false,
      },
      {
        label: 'Expand server configuration and customization options',
        labelDe: 'Erweiterung der Server-Konfigurations- und Anpassungsoptionen',
        completed: false,
      },
      {
        label: 'Introduce team accounts and role-based access control',
        labelDe: 'Einführung von Team-Accounts und rollenbasierter Zugriffskontrolle (RBAC)',
        completed: true,
      },
      {
        label: 'Implement advanced infrastructure monitoring',
        labelDe: 'Implementierung von erweitertem Infrastruktur-Monitoring',
        completed: false,
      },
      {
        label: 'Introduce configurable alerts and notification preferences',
        labelDe: 'Einführung konfigurierbarer Warnungen und Benachrichtigungseinstellungen',
        completed: false,
      },
      {
        label: 'Expand the VaultScope API and developer documentation',
        labelDe: 'Erweiterung der VaultScope API und Entwicklerdokumentation',
        completed: false,
      },
      {
        label: 'Introduce service health reports and usage analytics',
        labelDe: 'Einführung von Service-Health-Reports und Nutzungsanalysen',
        completed: false,
      },
      {
        label: 'Optimize provisioning workflows and deployment times',
        labelDe: 'Optimierung von Provisionierungs-Workflows und Bereitstellungszeiten',
        completed: false,
      },
      {
        label: 'Expand hosting infrastructure and available capacity',
        labelDe: 'Ausbau der Hosting-Infrastruktur und verfügbaren Kapazitäten',
        completed: false,
      },
    ],
  },
  {
    quarter: 'Q3 2027',
    title: 'Maturity & Scale',
    titleDe: 'Reife & Skalierung',
    statusLabel: 'Planned',
    statusLabelDe: 'Geplant',
    items: [
      {
        label: 'Introduce advanced account and organization management',
        labelDe: 'Einführung von erweitertem Konto- und Organisationsmanagement',
        completed: false,
      },
      {
        label: 'Expand infrastructure redundancy and fault tolerance',
        labelDe: 'Ausbau der Infrastruktur-Redundanz und Fehlertoleranz',
        completed: false,
      },
      {
        label: 'Implement more granular permissions and audit logs',
        labelDe: 'Implementierung feingranularer Berechtigungen und Audit-Logs',
        completed: false,
      },
      {
        label: 'Introduce additional storage and hosting products',
        labelDe: 'Einführung weiterer Storage- und Hosting-Produkte',
        completed: false,
      },
      {
        label: 'Expand automation capabilities across services',
        labelDe: 'Erweiterung der Automatisierungsfunktionen über alle Dienste hinweg',
        completed: false,
      },
      {
        label: 'Improve dashboard performance and accessibility',
        labelDe: 'Verbesserung der Dashboard-Performance und Barrierefreiheit',
        completed: false,
      },
      {
        label: 'Introduce advanced monitoring integrations',
        labelDe: 'Einführung erweiterter Monitoring-Integrationen',
        completed: false,
      },
      {
        label: 'Expand developer tooling and API capabilities',
        labelDe: 'Ausbau von Developer-Tooling und API-Fähigkeiten',
        completed: false,
      },
      {
        label: 'Review pricing models and service packages',
        labelDe: 'Überprüfung der Preismodelle und Leistungspakete',
        completed: false,
      },
      {
        label: 'Evaluate international expansion and additional infrastructure locations',
        labelDe: 'Evaluierung internationaler Expansion und weiterer Infrastruktur-Standorte',
        completed: false,
      },
    ],
  },
];

export const Roadmap = () => {
  const { locale, t } = useLanguage();
  const isDe = locale === 'de';

  return (
    <>
      <SeoHead
        title={
          isDe
            ? 'Roadmap — Produkt- & Infrastruktur-Meilensteine | VaultScope'
            : 'Roadmap — Product & Infrastructure Milestones | VaultScope'
        }
        description={
          isDe
            ? 'Öffentliche Entwicklungs-Roadmap von VaultScope von Q4 2026 bis Q3 2027: Cloud VPS, Dedicated Server, SFTP Storage, iOS-App und API-Automatisierung.'
            : 'Public engineering and infrastructure roadmap for VaultScope from Q4 2026 through Q3 2027 across Cloud VPS, Dedicated Servers, SFTP Storage, iOS app, and API automation.'
        }
        path="/company/roadmap"
      />

      <PageHero
        breadcrumbs={[
          { label: t.nav.company || (isDe ? 'Unternehmen' : 'Company'), href: '/company/about/' },
          { label: 'Roadmap' },
        ]}
        title="Roadmap"
        description={
          isDe
            ? 'Unser öffentlicher Entwicklungs- und Infrastrukturplan von Q4 2026 bis Q3 2027. Verfolgen Sie abgeschlossene Meilensteine, aktive Releases und geplante Plattform-Erweiterungen.'
            : 'Our public engineering and infrastructure delivery plan from Q4 2026 through Q3 2027. Track completed milestones, active deliverables, and upcoming platform capabilities.'
        }
        primaryCta={isDe ? 'Systemstatus prüfen' : 'System Status'}
        primaryLink="https://status.vaultscope.de/status/vs"
        secondaryCta={t.common.getInTouch}
        secondaryLink="/company/contact/"
      />

      <Section>
        <div className="grid gap-3">
          {ROADMAP_QUARTERS.map((phase) => {
            const done = phase.items.filter((i) => i.completed).length;
            return (
              <article key={phase.quarter} className="s-panel s-stage">
                <div className="lg:sticky lg:top-[100px]">
                  <h2 className="s-h2">
                    {phase.quarter} — {isDe ? phase.titleDe : phase.title}
                  </h2>
                  <p className="s-dim mt-2">
                    {isDe ? phase.statusLabelDe : phase.statusLabel}, {isDe ? `${done} von ${phase.items.length} fertig` : `${done} of ${phase.items.length} done`}
                  </p>
                  <div aria-hidden="true" className="mt-4 h-2.5 max-w-[280px] rounded-full bg-[var(--soft)] overflow-hidden">
                    <div className="h-full rounded-full bg-[var(--cta-hover)]" style={{ width: `${(done / phase.items.length) * 100}%` }} />
                  </div>
                </div>
                <ul className="grid md:grid-cols-2 gap-x-8 gap-y-3">
                  {phase.items.map((item) => (
                    <li key={item.label} data-testid={item.completed ? 'roadmap-item-completed' : 'roadmap-item-planned'} className={`flex items-start gap-3 ${item.completed ? '' : 's-dim'}`}>
                      {item.completed ? <Check className="w-5 h-5 mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden="true" /> : <Circle className="w-5 h-5 mt-0.5 shrink-0 text-[var(--line-control)]" aria-hidden="true" />}
                      <span>{isDe ? item.labelDe : item.label}</span>
                      <span className="sr-only">{item.completed ? (isDe ? '(fertig)' : '(done)') : isDe ? '(geplant)' : '(planned)'}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </Section>

      <Section>
        <Band
          title={isDe ? 'Haben Sie Funktionswünsche oder Fragen zu kommenden Produkten?' : 'Have feature requests or questions about upcoming infrastructure?'}
          text={
            isDe
              ? 'Teilen Sie Ihr Feedback im Community-Forum oder schreiben Sie uns direkt.'
              : 'Share feedback in our community forum or write to us directly.'
          }
        >
          <Btn soft href="/resources/forum/">{isDe ? 'Zum Forum' : 'Community forum'}</Btn>
          <Btn href="/company/contact/">{t.common.getInTouch}</Btn>
        </Band>
      </Section>
    </>
  );
};

export default Roadmap;
