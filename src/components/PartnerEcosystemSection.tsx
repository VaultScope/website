import React from 'react';
import { ArrowUpRight } from 'lucide-react';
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
      'Open\u2011source desktop game and application clipping for Windows and Linux — zero telemetry and native VaultScope SFTP preset support.',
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
      'Self\u2011hosted infrastructure and workspace tooling for managing Docker containers, Proxmox environments, server health, and backups.',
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
      <div className="vs-container space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe
                ? 'Gemeinsam mit dem Open\u2011Source\u2011Ökosystem gebaut.'
                : 'Built alongside the open\u2011source ecosystem.'}
            </h2>
          </div>

          <LocaleLink
            to="/company/partners/"
            className="vs-link text-sm font-medium shrink-0 self-start lg:self-auto"
          >
            {isDe ? 'Alle Partner ansehen' : 'View partnerships'}
          </LocaleLink>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 border-t border-b border-[var(--line)] divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
          {VERIFIED_OPEN_SOURCE_PARTNERS.map((partner, idx) => (
            <a
              key={partner.id}
              href={partner.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`group py-8 lg:py-10 flex flex-col justify-between gap-5 transition-colors hover:bg-[var(--bg-hover)] ${
                idx === 0 ? 'md:pr-10 lg:pr-12' : 'md:pl-10 lg:pl-12'
              }`}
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
                      <span className="text-h3 text-[var(--fg)]">
                        {partner.name}
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 font-mono text-[13px] text-[var(--link)] group-hover:underline underline-offset-4">
                    <span>{partner.domainLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </span>
                </div>

                <p className="text-body-m text-[var(--fg-secondary)] max-w-[54ch]">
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
