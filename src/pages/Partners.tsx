import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n';
import { PageHero } from '../components/Shared';
import { Band, Btn, Rows, Section, To } from '../components/site';
import { SeoHead } from '../components/SeoHead';
import { api } from '../lib/api';

export const Partners = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const [liveCampaigns, setLiveCampaigns] = useState<
    Array<{ slug: string; name: string; headline?: string | null; badge_text?: string | null }>
  >([]);

  useEffect(() => {
    let active = true;
    api
      .get<any[]>('/storefront/partners')
      .then((res) => {
        if (active && Array.isArray(res)) {
          setLiveCampaigns(res);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <SeoHead
        title={isDe ? 'Partner — VaultScope' : 'Partners — VaultScope'}
        description={
          isDe
            ? 'Offizielle Partner von VaultScope — FTHR Clips und Nodvard.'
            : 'Official partners of VaultScope — FTHR Clips and Nodvard.'
        }
        path="/company/partners/"
      />

      {/* ─── HERO ─── */}
      <PageHero
        photo="cables"
        photoAlt={t.home.domains.alt}
        breadcrumbs={[
          { label: isDe ? 'Unternehmen' : 'Company', href: '/company/about/' },
          { label: isDe ? 'Partner' : 'Partners' },
        ]}
        title={isDe ? 'Unsere Partner.' : 'Our Partners.'}
        description={
          isDe
            ? 'Wir arbeiten gezielt mit ausgewählten Projekten zusammen, die unsere Werte für Open-Source-Transparenz, Datenschutz und kompromisslose Software-Qualität teilen.'
            : 'We partner selectively with projects that share our commitment to open\u2011source transparency, user privacy, and uncompromising software engineering.'
        }
        primaryCta={{
          label: isDe ? 'Partnerschaft anfragen' : 'Inquire About Partnership',
          href: '/company/partners/new/',
        }}
      />

      <Section>
        <div className="s-pair">
          <article className="s-panel flex flex-col">
            <div className="flex items-center gap-4 min-h-[44px]">
              <img src="/assets/partners/fthrclips-logo.png" alt="FTHR Clips" className="h-10 w-auto object-contain vs-partner-fthr" />
              <h2 className="s-h2">FTHR Clips</h2>
            </div>
            <p className="font-semibold mt-5">{isDe ? '„Clip any game or app, without sacrificing your privacy.“' : '“Clip any game or app, without sacrificing your privacy.”'}</p>
            <p className="s-dim mt-2 mb-5">
              {isDe
                ? 'FTHR Clips ist eine quelloffene Desktop-Anwendung zum Aufnehmen, Schneiden und Teilen von Spielen und Anwendungen für Windows und Linux. Anders als herkömmliche Clipping-Programme verzichtet FTHR Clips vollständig auf Kontozwang, Telemetrie, Werbung und Cloud-Zwang – Ihre Privatsphäre ist keine Währung.'
                : "FTHR Clips is an open-source desktop application for capturing, editing, and sharing games and apps on Windows and Linux. Unlike mainstream clipping tools, FTHR Clips operates with zero telemetry, no required accounts, and no background internet connections—because your privacy isn't currency."}
            </p>
            <p className="mt-auto"><To className="s-link" href="https://fthrclips.com">fthrclips.com</To></p>
          </article>
          <article className="s-panel flex flex-col">
            <h2 className="flex items-center min-h-[44px]">
              <span className="sr-only">Nodvard</span>
              <img src="/assets/partners/nodvard.png" alt="Nodvard" className="h-9 w-auto object-contain vs-partner-nodvard" />
            </h2>
            <p className="s-dim mt-5">
              {isDe
                ? 'Nodvard entwickelt leistungsstarke, selbstgehostete Werkzeuge für modernes Infrastruktur-Management. Mit Nodvard Deck verwalten Administratoren Docker-Container, Proxmox-Umgebungen, Server-Zustand, Backups und Sicherheit über ein einziges Dashboard.'
                : 'Nodvard builds powerful, self-hosted tools for modern infrastructure management. With Nodvard Deck, administrators can manage Docker containers, Proxmox environments, server health, backups and security from a single dashboard.'}
            </p>
            <p className="s-dim mt-2 mb-5">
              {isDe
                ? 'Mit Fokus auf Einfachheit, Datenschutz und volle Infrastrukturkontrolle teilt Nodvard unsere Vision, Infrastruktur-Management zugänglicher und effizienter zu gestalten.'
                : 'Focused on simplicity, privacy and full infrastructure control, Nodvard shares our vision of making infrastructure management more accessible and efficient.'}
            </p>
            <p className="mt-auto"><To className="s-link" href="https://nodvard.com">nodvard.com</To></p>
          </article>
        </div>
      </Section>

      {/* Campaigns set up in the admin panel */}
      {liveCampaigns.length > 0 && (
        <Section
          title={isDe ? 'Aktive Partner-Aktionen' : 'Active partner campaigns'}
          text={isDe ? 'Testkontingente für Mitglieder unserer Partner-Communities.' : 'Trial allocations for members of our partner communities.'}
        >
          <Rows items={liveCampaigns} cols="1fr 1.8fr auto" rowKey={(camp) => camp.slug}>
            {(camp) => (
              <>
                <h3>
                  {camp.name}
                  <small>{camp.badge_text || 'Partner'}</small>
                </h3>
                <span className="full">{camp.headline}</span>
                <Btn small soft href={`/ps/${camp.slug}`}>{isDe ? 'Aktion ansehen' : 'View campaign'}</Btn>
              </>
            )}
          </Rows>
        </Section>
      )}

      <Section>
        <Band
          title={isDe ? 'Partner von VaultScope werden' : 'Become a VaultScope partner'}
          text={
            isDe
              ? 'Betreiben Sie ein Open-Source-Projekt oder eine Entwickler-Community? Wir unterstützen Partner mit gesponserten Infrastruktur-Kontingenten und gemeinsamen Aktionen.'
              : 'Running an open-source project or developer community? We support partners with sponsored infrastructure allocations and custom community trial links.'
          }
        >
          <Btn href="/company/partners/new/">{isDe ? 'Partnerschaft anfragen' : 'Ask about a partnership'}</Btn>
        </Band>
      </Section>
    </>
  );
};
