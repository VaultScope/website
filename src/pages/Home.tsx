import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { WaitlistForm } from '../components/WaitlistForm';
import { CatalogErrorState, RuledTable } from '../components/Shared';
import { PartnerEcosystemSection } from '../components/PartnerEcosystemSection';
import { api } from '../lib/api';
import {
  fetchOcdAppCounts,
  fetchStorefrontTaxConfig,
  SAFE_DEFAULT_TAX_CONFIG,
  summarizeCategoryCatalog,
  type OcdAppCounts,
  type RawCatalogProduct,
  type StorefrontTaxConfig,
} from '../lib/catalog';
import { SeoHead } from '../components/SeoHead';

interface CatalogProduct extends RawCatalogProduct {
  price: string;
  stock: number | null;
  specs: {
    cpu?: number | string;
    ram?: number | string;
    storage?: number | string;
    disk?: number | string;
    gpu?: string;
    bandwidth?: string;
    traffic?: string;
    protocols?: string;
    location?: string;
    description?: string;
    preorder?: boolean | string;
  } | null;
}

function formatPriceGross(netPriceStr: string, taxRatePercent: number): string {
  const numeric = parseFloat(netPriceStr);
  if (Number.isNaN(numeric)) return netPriceStr;
  const multiplier = 1 + Math.max(0, taxRatePercent) / 100;
  return (numeric * multiplier).toFixed(2);
}

function formatMonthlyFromPrice(amount: number, isDe: boolean): string {
  const formatted = `€${amount.toFixed(2)}`;
  return isDe ? `ab\u00A0${formatted}\u00A0/\u00A0Monat` : `from\u00A0${formatted}\u00A0/\u00A0mo`;
}

function getCategoryMeta(
  rawCategory: string | undefined,
  rawProvider: string | undefined,
  isDe: boolean,
): { label: string; rank: number } {
  const cat = (rawCategory || '').trim().toLowerCase();
  const prov = (rawProvider || '').trim().toLowerCase();
  if (cat === 'odp' || cat === 'ocd' || prov === 'pelican' || prov === 'ocd_engine') {
    return { label: 'OCD', rank: 1 };
  }
  if (cat === 'storage' || cat === 'sftp' || prov === 'sftpgo') {
    return { label: isDe ? 'Speicher' : 'Storage', rank: 2 };
  }
  if (cat === 'vps' || cat === 'cloud' || prov === 'hetzner' || prov === 'proxmox') {
    return { label: 'Cloud VPS', rank: 3 };
  }
  if (
    cat === 'dedicated' ||
    cat === 'ds' ||
    cat === 'bare-metal' ||
    prov === 'vaultscope_dedicated' ||
    prov === 'reliablesite'
  ) {
    return { label: isDe ? 'Dediziert' : 'Dedicated', rank: 4 };
  }
  const normalized = cat
    ? cat.charAt(0).toUpperCase() + cat.slice(1)
    : isDe
      ? 'Sonstige'
      : 'Other';
  return { label: normalized, rank: 5 };
}

function cleanSpecStr(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s || s === '-' || s === '–' || s === '—' || s.toUpperCase() === 'N/A') return null;
  return s;
}

export const Home = () => {
  const { t, locale, localePath } = useLanguage();
  const isDe = locale === 'de';

  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [taxConfig, setTaxConfig] = useState<StorefrontTaxConfig>(SAFE_DEFAULT_TAX_CONFIG);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [ocdCounts, setOcdCounts] = useState<OcdAppCounts | null>(null);

  const fetchCatalog = () => {
    setLoadingCatalog(true);
    setCatalogError(false);
    Promise.all([api.get<CatalogProduct[]>('/storefront/catalog'), fetchStorefrontTaxConfig()])
      .then(([data, taxCfg]) => {
        setTaxConfig(taxCfg);
        setProducts(Array.isArray(data) ? data.filter((p) => !p.hidden) : []);
      })
      .catch(() => {
        setProducts([]);
        setCatalogError(true);
      })
      .finally(() => {
        setLoadingCatalog(false);
      });
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.get<CatalogProduct[]>('/storefront/catalog'), fetchStorefrontTaxConfig()])
      .then(([data, taxCfg]) => {
        if (active) {
          setTaxConfig(taxCfg);
          setProducts(Array.isArray(data) ? data.filter((p) => !p.hidden) : []);
          setCatalogError(false);
        }
      })
      .catch(() => {
        if (active) {
          setProducts([]);
          setCatalogError(true);
        }
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });

    fetchOcdAppCounts().then((counts) => {
      if (active && counts) setOcdCounts(counts);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.title = t.home.seo.title;
  }, [t.home.seo.title]);

  const effectiveTaxRate = taxConfig.smallBusinessExempt ? 0 : taxConfig.taxRatePercent;
  const taxNoteShort =
    taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0
      ? isDe
        ? 'Preise gem. § 19 UStG (keine USt.).'
        : 'VAT\u2011exempt (§ 19 UStG).'
      : isDe
        ? `Preise inkl. ${taxConfig.taxRatePercent}\u00A0% MwSt.`
        : `Prices incl. ${taxConfig.taxRatePercent}% VAT.`;

  const catalogSummaries = useMemo(() => {
    return {
      storage: summarizeCategoryCatalog(products, 'storage', effectiveTaxRate),
      dedicated: summarizeCategoryCatalog(products, 'dedicated', effectiveTaxRate),
      odp: summarizeCategoryCatalog(products, 'odp', effectiveTaxRate),
      vps: summarizeCategoryCatalog(products, 'vps', effectiveTaxRate),
      managed: summarizeCategoryCatalog(products, 'managed', effectiveTaxRate),
    };
  }, [products, effectiveTaxRate]);

  const filteredProducts =
    activeCategory === 'all'
      ? products
      : products.filter((p) => {
          const cat = (p.category || '').toLowerCase();
          const prov = (p.provider || '').toLowerCase();
          if (activeCategory === 'odp') {
            return cat === 'odp' || cat === 'ocd' || prov === 'pelican' || prov === 'ocd_engine';
          }
          if (activeCategory === 'vps') {
            return cat === 'vps' || cat === 'cloud' || prov === 'hetzner' || prov === 'proxmox';
          }
          if (activeCategory === 'dedicated') {
            return (
              cat === 'dedicated' ||
              cat === 'ds' ||
              cat === 'bare-metal' ||
              prov === 'vaultscope_dedicated' ||
              prov === 'reliablesite'
            );
          }
          if (activeCategory === 'storage') {
            return cat === 'storage' || cat === 'sftp' || prov === 'sftpgo';
          }
          return cat === activeCategory;
        });

  // Sort strictly by category then ascending monthly price
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const aRank = getCategoryMeta(a.category, a.provider, isDe).rank;
    const bRank = getCategoryMeta(b.category, b.provider, isDe).rank;
    if (aRank !== bRank) return aRank - bRank;
    const aPrice = parseFloat(a.price);
    const bPrice = parseFloat(b.price);
    if (!Number.isNaN(aPrice) && !Number.isNaN(bPrice) && aPrice !== bPrice) {
      return aPrice - bPrice;
    }
    return a.name.localeCompare(b.name);
  });

  const heroProducts = [
    {
      id: 'storage',
      name: isDe ? 'SFTP-Speicher' : 'SFTP Storage',
      href: '/infrastructure/storage/',
      beta: false,
      summary: catalogSummaries.storage,
      fallbackStatus: isDe ? 'Jetzt verfügbar' : 'Available Now',
      fallbackStatusOk: true,
    },
    {
      id: 'dedicated',
      name: isDe ? 'Dedizierte Server' : 'Dedicated Servers',
      href: '/infrastructure/dedicated/',
      beta: true,
      summary: catalogSummaries.dedicated,
      fallbackStatus: isDe ? 'Jetzt verfügbar' : 'Available Now',
      fallbackStatusOk: true,
    },
    {
      id: 'odp',
      name: 'VaultScope OCD',
      href: '/deploy/',
      beta: true,
      summary: catalogSummaries.odp,
      fallbackStatus: isDe ? 'Jetzt verfügbar' : 'Available Now',
      fallbackStatusOk: true,
    },
    {
      id: 'vps',
      name: 'Cloud VPS',
      href: '/infrastructure/cloud/',
      beta: false,
      summary: catalogSummaries.vps,
      fallbackStatus: isDe ? 'In Vorbereitung' : 'In Preparation',
      fallbackStatusOk: false,
    },
    {
      id: 'managed',
      name: isDe ? 'Managed Infrastruktur' : 'Managed Infrastructure',
      href: '/infrastructure/managed/',
      beta: false,
      summary: catalogSummaries.managed,
      fallbackStatus: isDe ? 'Auf Anfrage' : 'On Request',
      fallbackStatusOk: true,
    },
  ];

  const anyHeroPriceVisible =
    !loadingCatalog &&
    !catalogError &&
    heroProducts.some((item) => item.summary.lowestMonthlyGross !== null);

  const ocdAppsSpecLine = ocdCounts
    ? isDe
      ? `${ocdCounts.total} Katalog-Apps (${ocdCounts.managed} Managed Hosting, alle BYO-VPS)`
      : `${ocdCounts.total} catalog apps (${ocdCounts.managed} managed hosting, all BYO VPS)`
    : isDe
      ? 'Open\u2011Source-App-Katalog & Custom Compose'
      : 'Open\u2011source app catalog & custom Compose';

  const productGridItems = [
    {
      id: 'odp',
      title: 'VaultScope OCD',
      beta: true,
      statusLabel: isDe ? 'Jetzt verfügbar' : 'Available Now',
      statusOk: true,
      isDataDerivedStatus: false,
      description: isDe
        ? 'Container-Anwendungen und eigene Docker-Compose-Stacks auf verwalteten EU-Nodes oder eigenen Linux-Servern betreiben und migrieren.'
        : 'Deploy and migrate containerized apps or custom Docker Compose stacks across managed European nodes or your own Linux servers.',
      specs: [
        { text: ocdAppsSpecLine, mono: false },
        {
          prefix: isDe ? 'Automatisches HTTPS unter ' : 'Automatic HTTPS on ',
          code: '*.vaultscope.dev',
        },
        {
          text: isDe
            ? 'Portabler OCI- & Compose-Export ohne Lock-in'
            : 'Portable OCI & Compose export to any VPS',
          mono: false,
        },
      ],
      summary: catalogSummaries.odp,
      href: '/deploy/',
      cta: isDe ? 'OCD entdecken' : 'Explore OCD',
    },
    {
      id: 'dedicated',
      title: isDe ? 'Dedizierte Server' : 'Dedicated Servers',
      beta: true,
      statusLabel: isDe ? 'Jetzt verfügbar' : 'Available Now',
      statusOk: true,
      isDataDerivedStatus: true,
      description: isDe
        ? 'Exklusive Single\u2011Tenant-Hardware mit vollem Root-Zugriff und ungeteilter Performance.'
        : 'Single\u2011tenant bare\u2011metal servers with full root control and unshared hardware performance.',
      specs: [
        {
          text: isDe
            ? 'AMD EPYC & Ryzen mit DDR5 und NVMe'
            : 'AMD EPYC & Ryzen with DDR5 and NVMe',
          mono: false,
        },
        {
          text: isDe
            ? 'Dedizierte IPMI-/KVM-Konsole mit Virtual Media'
            : 'Dedicated IPMI / KVM console with virtual media',
          mono: false,
        },
        {
          text: isDe
            ? 'Standard bis zu 7 Werktage, Vorbestellung bis zu 2 Wochen'
            : 'Standard up to 7 business days, pre\u2011order up to 2 weeks',
          mono: false,
        },
      ],
      summary: catalogSummaries.dedicated,
      href: '/infrastructure/dedicated/',
      cta: isDe ? 'Server konfigurieren' : 'Configure Server',
    },
    {
      id: 'storage',
      title: isDe ? 'SFTP-Speicher' : 'SFTP Storage',
      beta: false,
      statusLabel: isDe ? 'Jetzt verfügbar' : 'Available Now',
      statusOk: true,
      isDataDerivedStatus: true,
      description: isDe
        ? 'Verschlüsselter OpenZFS-Speicher mit SSH-Key-Authentifizierung und sofortigen Zugangsdaten.'
        : 'Encrypted OpenZFS storage volumes with SSH key authentication and instant credentials.',
      specs: [
        {
          prefix: isDe ? 'Endpunkt ' : 'Endpoint ',
          code: 'sftp.vaultscope.de:2022',
        },
        {
          text: isDe
            ? 'Chroot-Isolation & tägliche Snapshots inklusive'
            : 'Chroot isolation & daily snapshots included',
          mono: false,
        },
        {
          code: 'SFTP, SCP, FTPS, WebDAV',
          suffix: isDe ? ' — Borg, Restic, rsync' : ' — Borg, Restic, rsync',
        },
      ],
      summary: catalogSummaries.storage,
      href: '/infrastructure/storage/',
      cta: isDe ? 'Speicher ansehen' : 'Explore Storage',
    },
    {
      id: 'vps',
      title: 'Cloud VPS',
      beta: false,
      statusLabel: isDe ? 'In Vorbereitung' : 'In Preparation',
      statusOk: false,
      isDataDerivedStatus: false,
      description: isDe
        ? 'KVM\u2011isolierte virtuelle Linux-Server auf Basis von Proxmox VE und Debian.'
        : 'KVM\u2011isolated Linux virtual servers built on Proxmox VE and Debian.',
      specs: [
        {
          text: isDe ? 'Lokaler Enterprise-Speicher' : 'Local enterprise storage',
          mono: false,
        },
        { text: isDe ? 'Voller Root-SSH-Zugang' : 'Full root SSH access', mono: false },
        { text: isDe ? 'IPv4- und /64-IPv6-Anbindung' : 'IPv4 & /64 IPv6 connectivity', mono: false },
      ],
      summary: catalogSummaries.vps,
      href: '/infrastructure/cloud/',
      cta: isDe ? 'Auf die Warteliste' : 'Join waitlist',
    },
    {
      id: 'managed',
      title: isDe ? 'Managed Infrastruktur' : 'Managed Infrastructure',
      beta: false,
      statusLabel: isDe ? 'Auf Anfrage' : 'On Request',
      statusOk: true,
      isDataDerivedStatus: false,
      description: isDe
        ? 'Individuelle Infrastruktur-Architektur, betrieben und gewartet durch unsere Ingenieure.'
        : 'Custom infrastructure architecture operated and maintained directly by our engineers.',
      specs: [
        {
          text: isDe
            ? 'Systemhärtung & Sicherheitsupdates'
            : 'System hardening & security updates',
          mono: false,
        },
        {
          text: isDe ? 'Automatisierte Backups & Wiederherstellung' : 'Automated backups & recovery',
          mono: false,
        },
        {
          text: isDe
            ? '24/7-Monitoring & direkter Engineering-Kontakt'
            : '24/7 monitoring & direct incident response',
          mono: false,
        },
      ],
      summary: catalogSummaries.managed,
      href: '/infrastructure/managed/',
      cta: isDe ? 'Architektur anfragen' : 'Request architecture',
    },
    {
      id: 'docs',
      title: isDe ? 'Dokumentation & Guides' : 'Documentation & Guides',
      beta: false,
      statusLabel: isDe ? 'Anleitungen & API' : 'Guides & API',
      statusOk: false,
      isDataDerivedStatus: false,
      description: isDe
        ? 'Praxisnahe Anleitungen für Konto, OCD, SFTP und Server neben der vollständigen Systemdokumentation.'
        : 'Practical guides for accounts, OCD, SFTP, and servers alongside complete open\u2011source system docs.',
      specs: [
        {
          text: isDe ? 'Kunden-Guides & Fehlerbehebung' : 'Customer setup & troubleshooting guides',
          mono: false,
        },
        {
          text: isDe ? 'REST-API- & Authentik-OIDC-Referenz' : 'REST API & Authentik OIDC reference',
          mono: false,
        },
        {
          text: isDe
            ? 'Architektur von VAMOS, CAMOS & Storefront'
            : 'VAMOS, CAMOS & Storefront architecture',
          mono: false,
        },
      ],
      summary: null,
      href: '/docs',
      cta: isDe ? 'Dokumentation öffnen' : 'Read Documentation',
    },
  ];

  const categories = [
    { id: 'all', label: isDe ? 'Alle Tarife' : 'All Plans' },
    { id: 'odp', label: 'OCD' },
    { id: 'vps', label: 'Cloud VPS' },
    { id: 'dedicated', label: isDe ? 'Dediziert' : 'Dedicated' },
    { id: 'storage', label: isDe ? 'Speicher' : 'Storage' },
  ];

  const softwareSystems = [
    {
      name: 'VAMOS',
      role: isDe ? 'Rust-API & Orchestrierung' : 'Rust API & Orchestration',
      desc: isDe
        ? 'Kernsystem in Rust und Axum für Ressourcen-Provisionierung, Authentifizierung, Abrechnungs-Lifecycles und Storefront-APIs.'
        : 'Core Rust and Axum backend engine handling resource provisioning, authentication, billing lifecycles, and storefront APIs.',
      stack: 'Rust, Axum, PostgreSQL, SQLx',
      href: '/software/vamos/',
    },
    {
      name: 'CAMOS',
      role: isDe ? 'Administrations-Suite' : 'Administration Control Plane',
      desc: isDe
        ? 'Zentrale Verwaltung für Kunden, Produktkataloge, rollenbasierte Zugriffskontrolle (RBAC) und interne Betriebsabläufe.'
        : 'Control plane built to manage customers, product catalogs, role\u2011based access control (RBAC), and internal operations.',
      stack: 'React 19, TypeScript, RBAC',
      href: '/software/camos/',
    },
    {
      name: 'Pegasus',
      role: isDe ? 'Community-Plattform' : 'Community Operations',
      desc: isDe
        ? 'Discord-Plattform für strukturierte Server-Moderation, Support-Tickets, Automatisierung und Community-Verwaltung.'
        : 'Discord platform engineered for structured server moderation, support tickets, automation, and community operations.',
      stack: 'TypeScript, Next.js, PostgreSQL, Docker',
      href: '/software/pegasus/',
    },
  ];

  const runtimeFoundation = isDe
    ? [
        {
          layer: 'Container-Orchestrierung',
          detail: 'Pelican und Docker isolieren OCD-Anwendungen und Custom-Compose-Stacks.',
        },
        {
          layer: 'KVM-Virtualisierung',
          detail: 'Proxmox VE auf Debian betreibt virtuelle Linux-Server.',
        },
        {
          layer: 'Hardware & Speicher',
          detail: 'Single\u2011Tenant-Server und prüfsummengesicherte OpenZFS-Pools mit Chroot-SFTP.',
        },
      ]
    : [
        {
          layer: 'Container Isolation',
          detail: 'Pelican and Docker orchestrate OCD deployments and custom Compose stacks.',
        },
        {
          layer: 'KVM Virtualization',
          detail: 'Proxmox VE on Debian powers Linux virtual servers.',
        },
        {
          layer: 'Physical & Storage',
          detail: 'Single\u2011tenant bare\u2011metal chassis and checksummed OpenZFS pools with Chroot SFTP.',
        },
      ];

  const principles = [
    {
      title: isDe ? 'Transparenz' : 'Transparency',
      desc: isDe
        ? 'Offen einsehbare Preise, Hardwarespezifikationen, Quellcode und Betriebsstatus — ohne Blackboxen, versteckte Drosselungen oder unklare Abhängigkeiten.'
        : 'Public pricing, hardware specifications, open\u2011source code, and live operational status—no black boxes, hidden throttling, or undisclosed dependencies.',
    },
    {
      title: 'Community',
      desc: isDe
        ? 'Wir entwickeln VaultScope im direkten Austausch mit Entwicklern, Administratoren und Teams über öffentliche Roadmaps und offene Repositories.'
        : 'We build VaultScope alongside developers, system administrators, and self\u2011hosters through public roadmaps, open repositories, and direct technical dialogue.',
    },
    {
      title: isDe ? 'Vertrauen' : 'Trust',
      desc: isDe
        ? 'Voller Root-Zugriff, überprüfbare Infrastruktur und klare Zusagen statt restriktiver Verträge oder künstlichem Lock-in.'
        : 'Full root access, verifiable infrastructure, and clear commitments instead of restrictive contracts or artificial lock\u2011in.',
    },
  ];

  return (
    <div className="bg-[var(--bg)] text-[var(--fg)] w-full">
      <SeoHead
        title={t.home.seo.title}
        description={t.home.seo.description}
        path={isDe ? '/de' : '/'}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'VaultScope',
            url: 'https://vaultscope.de',
            logo: 'https://vaultscope.de/logos/vaultscope-lockup-dark.png',
            email: 'administration@vaultscope.de',
            slogan: "Beyond Today. Built For What's Next.",
            address: {
              '@type': 'PostalAddress',
              addressCountry: 'DE',
            },
          },
        ]}
      />

      {/* ─── SECTION 1: FULL-WIDTH FLAT BRAND PURPLE HERO + LIVE PRICE LIST ─── */}
      <section className="vs-band-brand py-14 md:py-16 lg:py-20">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(440px,0.95fr)] gap-10 lg:gap-12 xl:gap-16 items-end">
            <div className="space-y-6">
              <h1 className="text-display-xl text-[#FAFAFA] max-w-[17.5ch]">
                {t.home.hero.headline}
              </h1>

              <p className="text-body-l text-[#D9CCFF] max-w-[54ch]">
                {t.home.hero.subtext}
              </p>

              <div className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center gap-x-6 gap-y-3 sm:gap-y-4 pt-3">
                <Link
                  to={localePath('/infrastructure/')}
                  className="vs-btn-primary px-6"
                >
                  {t.home.hero.ctaPrimary}
                </Link>

                <a
                  href="#catalog"
                  className="inline-flex items-center py-2 text-[15px] font-medium text-[#FAFAFA] underline decoration-white/45 underline-offset-4 hover:decoration-white transition-[color,text-decoration-color] duration-130"
                >
                  {t.home.hero.ctaSecondary}
                </a>
              </div>
            </div>

            {/* Right: Live Price List on Page Background Color (#000000 dark / #FFFFFF light) */}
            <div>
              <div
                aria-label={isDe ? 'Produkte und Live-Preise' : 'Products and live pricing'}
                className="vs-surface-page rounded-[var(--radius-lg)] vs-squircle overflow-hidden"
              >
                <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--line)] flex items-center justify-between gap-3">
                  <h2 className="text-[13px] font-medium text-[var(--fg-secondary)]">
                    {isDe ? 'Services & Live-Preise' : 'Services & Live Pricing'}
                  </h2>
                  <a
                    href="#catalog"
                    className="vs-link text-[13px] font-medium shrink-0"
                  >
                    {isDe ? 'Zum Katalog' : 'Full catalog'}
                  </a>
                </div>

                <ul className="divide-y divide-[var(--line)]">
                  {heroProducts.map((item) => {
                    const hasPlans = item.summary.planCount > 0;
                    const lowest = item.summary.lowestMonthlyGross;
                    const locationsText = item.summary.locations.join(', ');
                    const derivedInStock = hasPlans ? item.summary.inStockCount > 0 : item.fallbackStatusOk;
                    const statusText = hasPlans
                      ? derivedInStock
                        ? isDe
                          ? 'Jetzt verfügbar'
                          : 'Available Now'
                        : isDe
                          ? 'Ausverkauft'
                          : 'Out of Stock'
                      : item.fallbackStatus;
                    const reservesPricedHeight = item.id === 'storage' || item.id === 'dedicated';

                    return (
                      <li key={item.id}>
                        <Link
                          to={localePath(item.href)}
                          className={`group flex flex-col justify-center sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4 px-4 sm:px-6 py-3 ${
                            reservesPricedHeight ? 'min-h-[84px]' : 'min-h-[68px]'
                          } sm:min-h-[68px] hover:bg-[var(--bg-hover)] transition-[background-color,color] duration-130`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[15px] sm:text-base font-semibold text-[var(--fg)] group-hover:text-[var(--link)] transition-[color] duration-130 leading-snug">
                                {item.name}
                              </span>
                              {item.beta && <span className="vs-tag-beta">Beta</span>}
                            </div>

                            {loadingCatalog ? (
                              <div
                                aria-hidden="true"
                                className="h-4 w-32 rounded bg-[var(--bg-hover)]"
                              />
                            ) : catalogError ? null : lowest !== null ? (
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] text-[var(--fg-secondary)]">
                                <span className="inline-flex items-center gap-1.5">
                                  <span
                                    aria-hidden="true"
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      derivedInStock ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                                    }`}
                                  />
                                  <span>{statusText}</span>
                                </span>
                                {locationsText && (
                                  <span className="text-[var(--fg-secondary)]">{locationsText}</span>
                                )}
                              </div>
                            ) : hasPlans && locationsText ? (
                              <div className="text-[13px] text-[var(--fg-secondary)]">
                                {locationsText}
                              </div>
                            ) : null}
                          </div>

                          <div className="shrink-0 sm:text-right">
                            {loadingCatalog ? (
                              <div
                                aria-hidden="true"
                                className="h-5 w-24 rounded bg-[var(--bg-hover)] sm:ml-auto"
                              />
                            ) : catalogError ? (
                              <span className="text-[13px] font-medium text-[var(--link)]">
                                {isDe ? 'Ansehen' : 'View'}
                              </span>
                            ) : lowest !== null ? (
                              <span className="text-sm sm:text-[15px] font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                                {formatMonthlyFromPrice(lowest, isDe)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--fg-secondary)] whitespace-nowrap">
                                <span
                                  aria-hidden="true"
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    derivedInStock ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                                  }`}
                                />
                                <span>{statusText}</span>
                              </span>
                            )}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                {/* Reserved footer row prevents layout shift when live catalog prices resolve */}
                <div className="px-5 sm:px-6 py-3 min-h-[42px] border-t border-[var(--line)] flex items-center text-xs text-[var(--fg-secondary)]">
                  {loadingCatalog ? (
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-36 rounded bg-[var(--bg-hover)]"
                    />
                  ) : anyHeroPriceVisible ? (
                    <span>{taxNoteShort}</span>
                  ) : (
                    <span>
                      {isDe
                        ? 'Direkte Links zu allen Produktseiten.'
                        : 'Direct links to every product page.'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 2: WORKLOAD DECISION GUIDE ("WHICH ONE FITS WHAT I'M TRYING TO DO?") ─── */}
      <section id="ecosystem" className="scroll-mt-20 py-20 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <h2 className="text-display-m text-[var(--fg)]">
                {t.home.infrastructure.headline}
              </h2>
              <p className="text-body-l text-[var(--fg-secondary)] max-w-[60ch]">
                {t.home.infrastructure.subtext}
              </p>
            </div>
            <Link
              to={localePath('/infrastructure/')}
              className="vs-link text-sm font-medium shrink-0 self-start lg:self-auto"
            >
              {isDe ? 'Isolationsmodelle vergleichen' : 'Compare isolation models'}
            </Link>
          </div>

          {/* Primary Available Self-Service Workflows — Wide Horizontal Decision Rows */}
          <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {productGridItems.slice(0, 3).map((item) => {
              const hasPlans = Boolean(item.summary && item.summary.planCount > 0);
              const lowest = item.summary?.lowestMonthlyGross ?? null;
              const locations = item.summary?.locations.join(', ') ?? '';
              const showDataDriven = !loadingCatalog && !catalogError && hasPlans;
              const inStock = hasPlans ? (item.summary?.inStockCount ?? 0) > 0 : item.statusOk;
              const resolvedStatus =
                catalogError && item.isDataDerivedStatus
                  ? null
                  : hasPlans && !catalogError
                    ? inStock
                      ? isDe
                        ? 'Jetzt verfügbar'
                        : 'Available Now'
                      : isDe
                        ? 'Ausverkauft'
                        : 'Out of Stock'
                    : item.statusLabel;

              const outcomeLabel =
                item.id === 'odp'
                  ? isDe
                    ? 'Docker-Apps deployen'
                    : 'Deploy Docker apps'
                  : item.id === 'dedicated'
                    ? isDe
                      ? 'Dedizierte Hardware betreiben'
                      : 'Run dedicated hardware'
                    : isDe
                      ? 'Verschlüsselte Backups sichern'
                      : 'Store encrypted backups';

              return (
                <article
                  key={item.id}
                  className="py-9 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start"
                >
                  {/* Left: Outcome headline + Real Product Name + Status & Price */}
                  <div className="lg:col-span-4 space-y-2.5">
                    <div className="flex items-center gap-2.5 flex-wrap min-h-[24px]">
                      <span className="text-sm font-semibold text-[var(--link)]">
                        {item.title}
                      </span>
                      {item.beta && <span className="vs-tag-beta">Beta</span>}
                      {resolvedStatus && (
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--fg-secondary)]">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              inStock ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                            }`}
                          />
                          <span>{resolvedStatus}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-h3 text-[var(--fg)]">
                      <Link
                        to={localePath(item.href)}
                        className="hover:text-[var(--link)] transition-[color] duration-130"
                      >
                        {outcomeLabel}
                      </Link>
                    </h3>

                    <div className="min-h-[38px] pt-0.5">
                      {loadingCatalog && item.isDataDerivedStatus ? (
                        <div
                          aria-hidden="true"
                          className="h-5 w-32 rounded bg-[var(--bg-hover)]"
                        />
                      ) : showDataDriven && lowest !== null ? (
                        <div className="space-y-0.5">
                          <p className="text-[15px] font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                            {formatMonthlyFromPrice(lowest, isDe)}
                          </p>
                          <p className="text-xs text-[var(--fg-secondary)]">
                            {locations ? `${locations} — ${taxNoteShort}` : taxNoteShort}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Center: Plain explanation + Exact Developer Decision Specs */}
                  <div className="lg:col-span-6 space-y-4">
                    <p className="text-body-m text-[var(--fg-secondary)] max-w-[58ch]">
                      {item.description}
                    </p>
                    <ul className="space-y-1.5 text-sm text-[var(--fg-secondary)]">
                      {item.specs.map((spec, sIdx) => (
                        <li key={sIdx} className="leading-snug">
                          {'prefix' in spec && spec.prefix}
                          {'code' in spec && spec.code && (
                            <code className="font-mono text-[13px] text-[var(--fg)]">
                              {spec.code}
                            </code>
                          )}
                          {'suffix' in spec && spec.suffix}
                          {'text' in spec && spec.text}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Right: Single Direct Action */}
                  <div className="lg:col-span-2 lg:text-right lg:pt-1">
                    <Link
                      to={localePath(item.href)}
                      className="vs-link inline-block text-sm font-medium py-1"
                    >
                      {item.cta}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Non-Purchasable / Waitlist, Request-Only & Docs — Distinct Secondary Horizontal Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[var(--line)] divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
            {productGridItems.slice(3).map((item, idx) => (
              <article
                key={item.id}
                className={`py-8 flex flex-col justify-between gap-5 ${
                  idx === 0
                    ? 'md:pr-8 lg:pr-10'
                    : idx === 2
                      ? 'md:pl-8 lg:pl-10'
                      : 'md:px-8 lg:px-10'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold text-[var(--fg)] tracking-tight">
                      <Link
                        to={localePath(item.href)}
                        className="hover:text-[var(--link)] transition-[color] duration-130"
                      >
                        {item.title}
                      </Link>
                    </h3>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-secondary)] shrink-0">
                      {item.id !== 'docs' && (
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            item.statusOk ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                          }`}
                        />
                      )}
                      <span>{item.statusLabel}</span>
                    </span>
                  </div>

                  <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                    {item.description}
                  </p>

                  <ul className="space-y-1 text-[13px] text-[var(--fg-muted)]">
                    {item.specs.map((spec, sIdx) => (
                      <li key={sIdx} className="leading-snug">
                        {'text' in spec && spec.text}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <Link
                    to={localePath(item.href)}
                    className="vs-link inline-block text-sm font-medium py-0.5"
                  >
                    {item.cta}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ─── SECTION 3: LIVE SELF-SERVICE CATALOG (NO PURPLE ON DATA TABLES) ─── */}
      <section id="catalog" className="scroll-mt-20 py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-display-m text-[var(--fg)]">
                {isDe ? 'Live-Katalog' : 'Self-Service Catalog'}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0
                  ? isDe
                    ? 'Klare Monatspreise gem. § 19 UStG (keine USt.). Echtzeit-Verfügbarkeit direkt aus VAMOS.'
                    : 'Predictable monthly pricing, VAT\u2011exempt (§ 19 UStG). Real\u2011time availability queried from VAMOS.'
                  : isDe
                    ? `Klare Monatspreise inkl. ${taxConfig.taxRatePercent}\u00A0% MwSt. Echtzeit-Verfügbarkeit direkt aus VAMOS.`
                    : `Predictable monthly pricing incl. ${taxConfig.taxRatePercent}% VAT. Real\u2011time availability queried from VAMOS.`}
              </p>
            </div>

            <div
              className="flex flex-wrap items-center gap-2 self-start lg:self-auto"
              role="group"
              aria-label={isDe ? 'Katalog-Kategorien' : 'Catalog categories'}
            >
              {categories.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    aria-pressed={active}
                    className={`min-h-[36px] h-9 px-3.5 rounded-[var(--radius-sm)] vs-squircle text-[13px] font-medium border transition-colors cursor-pointer touch-manipulation ${
                      active
                        ? 'bg-[var(--cta-bg)] text-[var(--cta-fg)] border-[var(--cta-bg)]'
                        : 'bg-transparent text-[var(--fg-secondary)] border-[var(--line-control)] hover:text-[var(--fg)] hover:border-[var(--line-control-hover)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loadingCatalog ? (
            <div className="border-t border-[var(--line)] divide-y divide-[var(--line)]">
              <div className="py-4 flex items-center justify-between text-[13px] text-[var(--fg-secondary)]">
                <span>{isDe ? 'Tarife werden geladen…' : 'Loading plans…'}</span>
                <span className="font-mono text-xs">/api/storefront/catalog</span>
              </div>
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="py-5 grid grid-cols-2 sm:grid-cols-4 gap-4 items-center"
                >
                  <div className="h-4 w-32 rounded bg-[var(--bg-hover)] animate-pulse" />
                  <div className="h-4 w-full max-w-[14rem] rounded bg-[var(--bg-hover)] animate-pulse" />
                  <div className="hidden sm:block h-4 w-28 rounded bg-[var(--bg-hover)] animate-pulse" />
                  <div className="hidden sm:block h-4 w-20 rounded bg-[var(--bg-hover)] animate-pulse justify-self-end" />
                </div>
              ))}
            </div>
          ) : catalogError ? (
            <CatalogErrorState isDe={isDe} onRetry={fetchCatalog} />
          ) : sortedProducts.length === 0 ? (
            <div className="border-t border-[var(--line)] pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-body-m text-[var(--fg-secondary)]">
                {activeCategory === 'all'
                  ? isDe
                    ? 'Keine öffentlichen Selbstbedienungs-Tarife im Live-Katalog freigeschaltet.'
                    : 'No public self-service plans currently published in live catalog.'
                  : isDe
                    ? 'Keine Tarife in dieser Kategorie freigeschaltet.'
                    : 'No public self-service plans currently published in this category.'}
              </p>
              {activeCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className="vs-btn-secondary min-h-[36px] h-9 px-4 text-[13px] shrink-0"
                >
                  {isDe ? 'Alle Tarife anzeigen' : 'Show All Plans'}
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile stacked catalog rows (< md) so price & Deploy are immediately visible without horizontal scrolling */}
              <div className="md:hidden border-t border-[var(--line)] divide-y divide-[var(--line)]">
                {sortedProducts.map((plan) => {
                  const inStock =
                    plan.stock === null ||
                    plan.stock === undefined ||
                    plan.stock < 0 ||
                    plan.stock > 0;
                  const categoryMeta = getCategoryMeta(plan.category, plan.provider, isDe);
                  const cpuStr = cleanSpecStr(plan.specs?.cpu);
                  const cpuLabel = cpuStr
                    ? /[a-zA-Z]/.test(cpuStr)
                      ? cpuStr
                      : `${cpuStr} vCPU`
                    : null;
                  const ramStr = cleanSpecStr(plan.specs?.ram);
                  const ramLabel = ramStr
                    ? /[a-zA-Z]/.test(ramStr)
                      ? ramStr
                      : `${ramStr} GB RAM`
                    : null;
                  const diskRaw = cleanSpecStr(plan.specs?.disk ?? plan.specs?.storage);
                  const diskLabel = diskRaw
                    ? /[a-zA-Z]/.test(diskRaw)
                      ? diskRaw
                      : `${diskRaw} GB Storage`
                    : null;
                  const gpuLabel = cleanSpecStr(plan.specs?.gpu);
                  const protocolsLabel =
                    !cpuLabel && !ramLabel ? cleanSpecStr(plan.specs?.protocols) : null;
                  const primarySpecs = [cpuLabel, ramLabel].filter(Boolean).join(', ');
                  const secondarySpecs = [diskLabel, gpuLabel].filter(Boolean).join(', ');
                  const rawLoc = cleanSpecStr(plan.specs?.location);
                  const cleanLoc =
                    rawLoc || (isDe ? 'Deutschland (EU-Zentral)' : 'Germany (EU-Central)');
                  const cleanBw = cleanSpecStr(plan.specs?.bandwidth ?? plan.specs?.traffic);
                  const isPreorder =
                    plan.specs?.preorder === true ||
                    String(plan.specs?.preorder ?? '').toLowerCase() === 'true' ||
                    /^pre-?order/i.test(plan.name);
                  const grossFormatted = formatPriceGross(plan.price, effectiveTaxRate);

                  return (
                    <div key={`m-${plan.id}`} className="py-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className={`text-base font-semibold leading-snug ${
                              inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
                            }`}
                          >
                            {plan.name.trim()}
                          </p>
                          <p className="text-xs text-[var(--fg-secondary)] mt-0.5">
                            {categoryMeta.label}
                            {isPreorder
                              ? isDe
                                ? ' — Bereitstellung bis zu 2 Wochen'
                                : ' — Up to 2 weeks setup'
                              : ''}
                          </p>
                        </div>
                        <span
                          className={`text-[15px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                            inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
                          }`}
                        >
                          {`€${grossFormatted}\u00A0/\u00A0${isDe ? 'Monat' : 'mo'}`}
                        </span>
                      </div>

                      <div className="space-y-0.5 text-sm text-[var(--fg-secondary)]">
                        {primarySpecs && (
                          <div className={inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'}>
                            {primarySpecs}
                          </div>
                        )}
                        {secondarySpecs && <div>{secondarySpecs}</div>}
                        {protocolsLabel && (
                          <div className="font-mono text-xs">{protocolsLabel}</div>
                        )}
                        <div className="text-[13px]">
                          {cleanLoc}
                          {cleanBw ? ` — ${cleanBw}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span
                          className={`inline-flex items-center gap-2 text-[13px] font-medium ${
                            inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              inStock ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                            }`}
                          />
                          {inStock
                            ? isDe
                              ? 'Verfügbar'
                              : 'Available'
                            : isDe
                              ? 'Ausverkauft'
                              : 'Out of Stock'}
                        </span>
                        {inStock ? (
                          <Link
                            to={localePath(`/dashboard/new?product=${encodeURIComponent(plan.id)}`)}
                            className="vs-link text-sm font-medium"
                          >
                            {isDe ? 'Bereitstellen' : 'Deploy'}
                          </Link>
                        ) : (
                          <span className="text-sm text-[var(--fg-subtle)]">—</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop / tablet aligned ledger table (>= md) */}
              <RuledTable className="hidden md:block border-t border-[var(--line)]">
                <table className="vs-table min-w-[740px] lg:min-w-full w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th>{isDe ? 'Tarif' : 'Plan'}</th>
                    <th>{isDe ? 'Kategorie' : 'Category'}</th>
                    <th>{isDe ? 'Spezifikationen' : 'Specifications'}</th>
                    <th>{isDe ? 'Standort & Traffic' : 'Location & Traffic'}</th>
                    <th>{isDe ? 'Status' : 'Status'}</th>
                    <th className="text-right">{isDe ? 'Monatlich' : 'Monthly'}</th>
                    <th className="text-right">{isDe ? 'Aktion' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedProducts.map((plan) => {
                    const inStock =
                      plan.stock === null ||
                      plan.stock === undefined ||
                      plan.stock < 0 ||
                      plan.stock > 0;
                    const categoryMeta = getCategoryMeta(plan.category, plan.provider, isDe);

                    const cpuStr = cleanSpecStr(plan.specs?.cpu);
                    const cpuLabel = cpuStr
                      ? /[a-zA-Z]/.test(cpuStr)
                        ? cpuStr
                        : `${cpuStr} vCPU`
                      : null;

                    const ramStr = cleanSpecStr(plan.specs?.ram);
                    const ramLabel = ramStr
                      ? /[a-zA-Z]/.test(ramStr)
                        ? ramStr
                        : `${ramStr} GB RAM`
                      : null;

                    const diskRaw = cleanSpecStr(plan.specs?.disk ?? plan.specs?.storage);
                    const diskLabel = diskRaw
                      ? /[a-zA-Z]/.test(diskRaw)
                        ? diskRaw
                        : `${diskRaw} GB Storage`
                      : null;

                    const gpuLabel = cleanSpecStr(plan.specs?.gpu);
                    const protocolsLabel =
                      !cpuLabel && !ramLabel ? cleanSpecStr(plan.specs?.protocols) : null;
                    const cleanDesc = cleanSpecStr(plan.specs?.description);

                    const primarySpecs = [cpuLabel, ramLabel].filter(Boolean).join(', ');
                    const secondarySpecs = [diskLabel, gpuLabel].filter(Boolean).join(', ');
                    const hasStructuredSpecs = Boolean(primarySpecs || secondarySpecs || protocolsLabel);

                    const rawLoc = cleanSpecStr(plan.specs?.location);
                    const cleanLoc =
                      rawLoc ||
                      (isDe ? 'Deutschland (EU-Zentral)' : 'Germany (EU-Central)');
                    const cleanBw = cleanSpecStr(plan.specs?.bandwidth ?? plan.specs?.traffic);

                    const isPreorder =
                      plan.specs?.preorder === true ||
                      String(plan.specs?.preorder ?? '').toLowerCase() === 'true' ||
                      /^pre-?order/i.test(plan.name);

                    const grossFormatted = formatPriceGross(plan.price, effectiveTaxRate);

                    return (
                      <tr
                        key={plan.id}
                        className={`transition-colors hover:bg-[var(--bg-hover)] ${
                          !inStock ? 'text-[var(--fg-secondary)]' : ''
                        }`}
                      >
                        <td className="align-top">
                          <div
                            className={`text-[15px] font-semibold leading-snug ${
                              inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
                            }`}
                          >
                            {plan.name.trim()}
                          </div>
                          {isPreorder && (
                            <div className="text-xs text-[var(--fg-secondary)] mt-0.5">
                              {isDe ? 'Bereitstellung bis zu 2 Wochen' : 'Up to 2 weeks setup'}
                            </div>
                          )}
                        </td>

                        <td className="align-top whitespace-nowrap text-[13px] text-[var(--fg-secondary)]">
                          {categoryMeta.label}
                        </td>

                        <td className="align-top">
                          {hasStructuredSpecs ? (
                            <div className="space-y-0.5 text-sm leading-snug">
                              {primarySpecs && (
                                <div className={inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'}>
                                  {primarySpecs}
                                </div>
                              )}
                              {secondarySpecs && (
                                <div className={primarySpecs ? 'text-[13px] text-[var(--fg-secondary)]' : inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'}>
                                  {secondarySpecs}
                                </div>
                              )}
                              {protocolsLabel && (
                                <div className="font-mono text-xs text-[var(--fg-secondary)]">
                                  {protocolsLabel}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-[var(--fg-secondary)]">
                              {cleanDesc || (isDe ? 'Standard-Konfiguration' : 'Standard configuration')}
                            </span>
                          )}
                        </td>

                        <td className="align-top text-[13px] leading-snug">
                          <div className={inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'}>
                            {cleanLoc}
                          </div>
                          {cleanBw && (
                            <div className="text-[var(--fg-secondary)] mt-0.5">{cleanBw}</div>
                          )}
                        </td>

                        <td className="align-top whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-2 text-[13px] font-medium ${
                              inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                inStock ? 'bg-[var(--ok)]' : 'bg-[var(--fg-subtle)]'
                              }`}
                            />
                            {inStock
                              ? isDe
                                ? 'Verfügbar'
                                : 'Available'
                              : isDe
                                ? 'Ausverkauft'
                                : 'Out of Stock'}
                          </span>
                        </td>

                        <td className="align-top text-right whitespace-nowrap">
                          <span
                            className={`text-[15px] font-semibold tabular-nums whitespace-nowrap ${
                              inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-secondary)]'
                            }`}
                          >
                            {`€${grossFormatted}\u00A0/\u00A0${isDe ? 'Monat' : 'mo'}`}
                          </span>
                        </td>

                        <td className="align-top text-right whitespace-nowrap">
                          {inStock ? (
                            <Link
                              to={localePath(
                                `/dashboard/new?product=${encodeURIComponent(plan.id)}`,
                              )}
                              className="vs-link text-sm font-medium"
                            >
                              {isDe ? 'Bereitstellen' : 'Deploy'}
                            </Link>
                          ) : (
                            <span
                              aria-label={isDe ? 'Nicht verfügbar' : 'Unavailable'}
                              className="text-sm text-[var(--fg-subtle)]"
                            >
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </RuledTable>
            </>
          )}
        </div>
      </section>

      {/* ─── SECTION 4: FIRST-PARTY OPEN-SOURCE SOFTWARE & RUNTIME STACK (ASYMMETRIC HORIZONTAL LEDGER) ─── */}
      <section className="py-20 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-display-m text-[var(--fg)]">
                {t.home.software.headline}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)] max-w-[40ch]">
                {t.home.software.subtext}
              </p>
              <div className="pt-1">
                <Link
                  to={localePath('/company/open-source/')}
                  className="vs-link inline-block text-sm font-medium"
                >
                  {isDe ? 'Open\u2011Source-Übersicht' : 'Open\u2011Source Directory'}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {softwareSystems.map((sw) => (
                <div
                  key={sw.name}
                  className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-start"
                >
                  <div className="sm:col-span-4 space-y-1">
                    <h3 className="text-h3 text-[var(--fg)]">{sw.name}</h3>
                    <p className="text-[13px] text-[var(--fg-secondary)]">{sw.role}</p>
                    <p className="text-xs text-[var(--fg-muted)] pt-1">{sw.stack}</p>
                  </div>
                  <p className="sm:col-span-6 text-sm text-[var(--fg-secondary)] leading-relaxed">
                    {sw.desc}
                  </p>
                  <div className="sm:col-span-2 sm:text-right">
                    <Link
                      to={localePath(sw.href)}
                      className="vs-link inline-block text-sm font-medium py-0.5"
                    >
                      {isDe ? 'Ansehen' : 'Explore'}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Runtime & isolation layers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-[var(--line)]">
            {runtimeFoundation.map((item) => (
              <div key={item.layer} className="space-y-1.5">
                <h3 className="text-base font-semibold text-[var(--fg)]">{item.layer}</h3>
                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── SECTION 5: OPEN-SOURCE PARTNERS ECOSYSTEM ─── */}
      <PartnerEcosystemSection />

      {/* ─── SECTION 6: PRINCIPLES (SECOND FULL-WIDTH FLAT BRAND PURPLE BAND) ─── */}
      <section className="vs-band-brand py-20 lg:py-28">
        <div className="vs-container space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <h2 className="text-display-m text-[#FAFAFA]">
                {t.home.principles.headline}
              </h2>
              <p className="text-body-l text-[#D9CCFF] max-w-[60ch]">
                {t.home.principles.subtext}
              </p>
            </div>
            <Link
              to={localePath('/company/about/')}
              className="text-sm font-medium text-[#FAFAFA] underline decoration-white/40 underline-offset-4 hover:decoration-white transition-colors shrink-0 self-start lg:self-auto"
            >
              {isDe ? 'Mehr über VaultScope' : 'Read about VaultScope'}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-white/25 divide-y md:divide-y-0 md:divide-x divide-white/25">
            {principles.map((p, idx) => (
              <div
                key={p.title}
                className={`py-8 lg:py-10 space-y-3 ${
                  idx === 0
                    ? 'md:pr-8 lg:pr-10'
                    : idx === principles.length - 1
                      ? 'md:pl-8 lg:pl-10'
                      : 'md:px-8 lg:px-10'
                }`}
              >
                <h3 className="text-h3 text-[#FAFAFA]">{p.title}</h3>
                <p className="text-body-m text-[#D9CCFF]">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── SECTION 7: NEWSLETTER & SEPARATE SECONDARY CONTACT ─── */}
      <section className="scroll-mt-20 py-20 lg:py-28 bg-[var(--bg)]" id="waitlist">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-display-m text-[var(--fg)]">Newsletter</h2>
              <p className="text-body-m text-[var(--fg-secondary)] max-w-[44ch]">
                {t.home.waitlist.subtext}
              </p>
            </div>
            <div className="lg:col-span-7">
              <WaitlistForm />
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Haben Sie eine technische Frage oder benötigen eine individuelle Konfiguration?'
                : 'Have a technical question or need a custom server configuration?'}
            </p>
            <Link
              to={localePath('/company/contact/')}
              className="vs-link text-sm font-medium shrink-0"
            >
              {t.common.getInTouch}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
