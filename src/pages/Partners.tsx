import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { PageHero } from '../components/Shared';
import { SeoHead } from '../components/SeoHead';
import { api } from '../lib/api';

export const Partners = () => {
  const { locale, localePath } = useLanguage();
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
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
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
        align="left"
      />

      {/* ─── PARTNER 01: FTHR CLIPS (TRANSPARENT LOGO, NO SQUARE CARD BOX) ─── */}
      <section className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-4 space-y-2">
            <div className="group inline-flex items-center gap-4">
              <img
                src="/assets/partners/fthrclips-logo.png"
                alt="FTHR Clips"
                className="h-10 sm:h-11 w-auto object-contain select-none vs-partner-fthr"
              />
              <h2 className="text-display-m text-[var(--fg)]">FTHR Clips</h2>
            </div>
            <p className="text-[13px] text-[var(--fg-secondary)]">
              {isDe ? 'Offizieller Partner' : 'Official Partner'}
            </p>
          </div>

          <div className="lg:col-span-8 space-y-5 max-w-[64ch]">
            <p className="text-lg font-medium text-[var(--fg)]">
              {isDe
                ? '„Clip any game or app, without sacrificing your privacy.“'
                : '“Clip any game or app, without sacrificing your privacy.”'}
            </p>

            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'FTHR Clips ist eine quelloffene Desktop-Anwendung zum Aufnehmen, Schneiden und Teilen von Spielen und Anwendungen für Windows und Linux. Anders als herkömmliche Clipping-Programme verzichtet FTHR Clips vollständig auf Kontozwang, Telemetrie, Werbung und Cloud-Zwang – Ihre Privatsphäre ist keine Währung.'
                : "FTHR Clips is an open-source desktop application for capturing, editing, and sharing games and apps on Windows and Linux. Unlike mainstream clipping tools, FTHR Clips operates with zero telemetry, no required accounts, and no background internet connections—because your privacy isn't currency."}
            </p>

            <div className="pt-2">
              <a
                href="https://fthrclips.com"
                target="_blank"
                rel="noreferrer"
                className="vs-link text-sm font-medium"
              >
                fthrclips.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ─── PARTNER 02: NODVARD (TRANSPARENT PROPORTIONAL LOCKUP) ─── */}
      <section className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="group inline-flex items-center">
              <span className="sr-only">Nodvard</span>
              <img
                src="/assets/partners/nodvard.png"
                alt="Nodvard"
                className="h-9 sm:h-10 w-auto object-contain select-none vs-partner-nodvard"
              />
            </h2>
            <p className="text-[13px] text-[var(--fg-secondary)]">
              {isDe ? 'Offizieller Partner' : 'Official Partner'}
            </p>
          </div>

          <div className="lg:col-span-8 space-y-5 max-w-[64ch]">
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Nodvard entwickelt leistungsstarke, selbstgehostete Werkzeuge für modernes Infrastruktur-Management. Mit Nodvard Deck verwalten Administratoren Docker-Container, Proxmox-Umgebungen, Server-Zustand, Backups und Sicherheit über ein einziges Dashboard.'
                : 'Nodvard builds powerful, self-hosted tools for modern infrastructure management. With Nodvard Deck, administrators can manage Docker containers, Proxmox environments, server health, backups and security from a single dashboard.'}
            </p>

            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Mit Fokus auf Einfachheit, Datenschutz und volle Infrastrukturkontrolle teilt Nodvard unsere Vision, Infrastruktur-Management zugänglicher und effizienter zu gestalten.'
                : 'Focused on simplicity, privacy and full infrastructure control, Nodvard shares our vision of making infrastructure management more accessible and efficient.'}
            </p>

            <div className="pt-2">
              <a
                href="https://nodvard.com"
                target="_blank"
                rel="noreferrer"
                className="vs-link text-sm font-medium"
              >
                nodvard.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ─── LIVE PARTNER CAMPAIGNS (WHEN CONFIGURED VIA VAMOS) ─── */}
      {liveCampaigns.length > 0 && (
        <section className="py-20 lg:py-28 border-b border-[var(--line)]">
          <div className="vs-container space-y-12">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-display-m text-[var(--fg)]">
                {isDe ? 'Aktive Partner-Aktionen' : 'Active Partner Campaigns'}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {isDe
                  ? 'Exklusive Testkontingente für Mitglieder unserer Partner-Communities.'
                  : 'Exclusive trial allocations for members of our partner communities.'}
              </p>
            </div>

            <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {liveCampaigns.map((camp) => (
                <Link
                  key={camp.slug}
                  to={localePath(`/ps/${camp.slug}`)}
                  className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:bg-[var(--bg-hover)] px-2 -mx-2 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-baseline gap-3">
                      <h3 className="text-lg font-semibold text-[var(--fg)]">{camp.name}</h3>
                      <span className="text-[13px] text-[var(--fg-secondary)]">
                        {camp.badge_text || 'Partner'}
                      </span>
                    </div>
                    {camp.headline && (
                      <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                        {camp.headline}
                      </p>
                    )}
                  </div>
                  <span className="vs-link text-sm font-medium shrink-0">
                    {isDe ? 'Aktion ansehen' : 'View Campaign'}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── BECOME A PARTNER CTA ─── */}
      <section className="py-20 lg:py-28">
        <div className="vs-container flex flex-col sm:flex-row sm:items-center justify-between gap-8">
          <div>
            <h2 className="text-display-m text-[var(--fg)] mb-2.5">
              {isDe ? 'Partner von VaultScope werden' : 'Become a VaultScope Partner'}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)] max-w-[58ch]">
              {isDe
                ? 'Betreiben Sie ein Open-Source-Projekt oder eine Entwickler-Community? Wir unterstützen Partner mit gesponserten Infrastruktur-Kontingenten und gemeinsamen Aktionen.'
                : 'Running an open-source project or developer community? We support partners with sponsored infrastructure allocations and custom community trial links.'}
            </p>
          </div>
          <div className="shrink-0">
            <Link to={localePath('/company/partners/new/')} className="vs-btn-primary px-6">
              {isDe ? 'Partnerschaft anfragen' : 'Inquire About Partnership'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
