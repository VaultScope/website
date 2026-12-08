import React from 'react';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';

export interface OpenSourcePartnerEntry {
  id: string;
  name: string;
  showWordmarkNextToLogo: boolean;
  logoSrc: string;
  logoAlt: string;
  logoClassName: string;
  url: string;
  domainLabel: string;
  summaryEn: string;
  summaryDe: string;
}

/**
 * Verified open-source partnerships backed by genuine assets in `public/assets/partners/`.
 * Additional partners can be appended to this array without modifying layout components.
 */
export const VERIFIED_OPEN_SOURCE_PARTNERS: OpenSourcePartnerEntry[] = [
  {
    id: 'fthr-clips',
    name: 'FTHR Clips',
    showWordmarkNextToLogo: true,
    logoSrc: '/assets/partners/fthrclips-logo.png',
    logoAlt: 'FTHR Clips',
    logoClassName: 'h-7 sm:h-8 w-auto object-contain select-none vs-partner-fthr',
    url: 'https://fthrclips.com',
    domainLabel: 'fthrclips.com',
    summaryEn:
      'Open-source desktop game and application clipping for Windows and Linux — engineered with zero telemetry and native VaultScope SFTP preset support.',
    summaryDe:
      'Quelloffene Desktop-Anwendung zum Aufnehmen und Teilen auf Windows und Linux — ohne Telemetrie und mit direkter VaultScope-SFTP-Integration.',
  },
  {
    id: 'nodvard',
    name: 'Nodvard',
    showWordmarkNextToLogo: false,
    logoSrc: '/assets/partners/nodvard.png',
    logoAlt: 'Nodvard',
    logoClassName: 'h-7 sm:h-8 w-auto object-contain select-none vs-partner-nodvard',
    url: 'https://nodvard.com',
    domainLabel: 'nodvard.com',
    summaryEn:
      'Self-hosted infrastructure and workspace tooling for managing Docker containers, Proxmox environments, server health, and backups.',
    summaryDe:
      'Selbstgehostete Werkzeuge zur Verwaltung von Docker-Containern, Proxmox-Umgebungen, Server-Zustand und Backups.',
  },
];

export const PartnerEcosystemSection: React.FC = () => {
  const { locale } = useLanguage();
  const isDe = locale === 'de';

  if (VERIFIED_OPEN_SOURCE_PARTNERS.length === 0) return null;

  return (
    <section className="py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="vs-container space-y-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <span className="vs-eyebrow block">
              {isDe ? 'Open-Source-Partner' : 'Open-Source Partners'}
            </span>
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe
                ? 'Gemeinsam mit dem Open-Source-Ökosystem gebaut.'
                : 'Built alongside the open-source ecosystem.'}
            </h2>
          </div>

          <LocaleLink
            to="/company/partners/"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors self-start lg:self-auto"
          >
            <span>{isDe ? 'Alle Partner ansehen' : 'View partnerships'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </LocaleLink>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {VERIFIED_OPEN_SOURCE_PARTNERS.map((partner) => (
            <a
              key={partner.id}
              href={partner.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group vs-card vs-squircle p-6 lg:p-7 flex flex-col justify-between gap-5 hover:border-[var(--line-strong)] transition-colors focus-visible:outline-none"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 min-h-[2.25rem]">
                  <div className="inline-flex items-center gap-3">
                    <img
                      src={partner.logoSrc}
                      alt={partner.logoAlt}
                      className={partner.logoClassName}
                    />
                    {partner.showWordmarkNextToLogo && (
                      <span className="text-lg font-semibold tracking-tight text-[var(--fg)]">
                        {partner.name}
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--fg-faint)] group-hover:text-[var(--fg)] transition-colors">
                    <span>{partner.domainLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed max-w-[54ch]">
                  {isDe ? partner.summaryDe : partner.summaryEn}
                </p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
