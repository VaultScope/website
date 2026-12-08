import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n';
import { WaitlistForm } from '../components/WaitlistForm';
import { CatalogErrorState, RuledTable } from '../components/Shared';
import { InteractiveShowcase } from '../components/InteractiveShowcase';
import { PartnerEcosystemSection } from '../components/PartnerEcosystemSection';
import { api } from '../lib/api';
import {
  fetchStorefrontTaxConfig,
  SAFE_DEFAULT_TAX_CONFIG,
  type StorefrontTaxConfig,
} from '../lib/catalog';
import { SeoHead } from '../components/SeoHead';

interface CatalogProduct {
  id: string;
  name: string;
  category: string;
  provider: string;
  price: string;
  stock: number | null;
  hidden?: boolean;
  specs: {
    cpu?: number | string;
    ram?: number | string;
    storage?: number | string;
    bandwidth?: string;
    traffic?: string;
    protocols?: string;
    location?: string;
    description?: string;
  } | null;
}

function formatPriceGross(netPriceStr: string, taxRatePercent: number): string {
  const numeric = parseFloat(netPriceStr);
  if (Number.isNaN(numeric)) return netPriceStr;
  const multiplier = 1 + Math.max(0, taxRatePercent) / 100;
  return (numeric * multiplier).toFixed(2);
}

function getCategoryMeta(rawCategory: string, rawProvider: string, isDe: boolean): { label: string; rank: number } {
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
  if (cat === 'dedicated' || cat === 'ds' || cat === 'bare-metal' || prov === 'vaultscope_dedicated' || prov === 'reliablesite') {
    return { label: isDe ? 'Dediziert' : 'Dedicated', rank: 4 };
  }
  const normalized = cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : isDe ? 'Sonstige' : 'Other';
  return { label: normalized, rank: 5 };
}

export const Home = () => {
  const { t, locale, localePath } = useLanguage();
  const isDe = locale === 'de';

  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [taxConfig, setTaxConfig] = useState<StorefrontTaxConfig>(SAFE_DEFAULT_TAX_CONFIG);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeStackLayer, setActiveStackLayer] = useState<number>(0);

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
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.title = t.home.seo.title;
  }, [t.home.seo.title]);

  const filteredProducts =
    activeCategory === 'all'
      ? products
      : products.filter((p) => {
          const cat = (p.category || '').toLowerCase();
          const prov = (p.provider || '').toLowerCase();
          if (activeCategory === 'odp') {
            return cat === 'odp' || cat === 'ocd' || prov === 'pelican';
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

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const aOut = a.stock !== null && a.stock !== undefined && a.stock === 0 ? 1 : 0;
    const bOut = b.stock !== null && b.stock !== undefined && b.stock === 0 ? 1 : 0;
    if (aOut !== bOut) return aOut - bOut;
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

  const stackLayers = isDe
    ? [
        {
          id: 'control',
          layer: '03 · Control Plane',
          name: 'VAMOS & CAMOS',
          summary:
            'Quelloffene Rust-API-Engine und RBAC-Administrations-Suite für Provisionierung, Abrechnung und Self-Service.',
          tech: 'Rust · Axum · PostgreSQL',
          scope: 'Open Source',
        },
        {
          id: 'runtime',
          layer: '02 · Isolation & Runtime',
          name: 'KVM & OCI-Container',
          summary:
            'Pelican-Container-Orchestrierung für OCD-Anwendungen sowie Proxmox-VE-KVM für virtuelle Linux-Server.',
          tech: 'Pelican · Docker · Proxmox VE',
          scope: 'OCD · Root VPS',
        },
        {
          id: 'foundation',
          layer: '01 · Hardware & Speicher',
          name: 'Single-Tenant & OpenZFS',
          summary:
            'Exklusive europäische Bare-Metal-Systeme und prüfsummengesicherte ZFS-Pools in Deutschland und Österreich.',
          tech: 'Bare Metal · OpenZFS · Chroot SFTP',
          scope: 'DE / AT',
        },
      ]
    : [
        {
          id: 'control',
          layer: '03 · Control Plane',
          name: 'VAMOS & CAMOS',
          summary:
            'Open-source Rust API engine and RBAC control plane automating provisioning, billing, and customer self-service.',
          tech: 'Rust · Axum · PostgreSQL',
          scope: 'Open Source',
        },
        {
          id: 'runtime',
          layer: '02 · Isolation & Runtime',
          name: 'KVM & OCI Containers',
          summary:
            'Pelican container isolation for OCD deployments alongside Proxmox VE KVM hypervisors for Linux virtual servers.',
          tech: 'Pelican · Docker · Proxmox VE',
          scope: 'OCD · Root VPS',
        },
        {
          id: 'foundation',
          layer: '01 · Physical & Storage',
          name: 'Single-Tenant & OpenZFS',
          summary:
            'Unshared European bare-metal chassis and end-to-end checksummed ZFS storage pools in Germany and Austria.',
          tech: 'Bare Metal · OpenZFS · Chroot SFTP',
          scope: 'DE / AT',
        },
      ];

  const activeLayerSpec = stackLayers[activeStackLayer] || stackLayers[0];

  const categories = [
    { id: 'all', label: isDe ? 'Alle Tarife' : 'All Plans' },
    { id: 'odp', label: 'OCD' },
    { id: 'vps', label: 'Cloud VPS' },
    { id: 'dedicated', label: isDe ? 'Dediziert' : 'Dedicated' },
    { id: 'storage', label: isDe ? 'Speicher' : 'Storage' },
  ];

  const additionalPlatforms = [
    {
      title: 'Cloud VPS',
      status: isDe ? 'In Vorbereitung' : 'In Preparation',
      desc: isDe
        ? 'KVM-isolierte virtuelle Linux-Server auf Basis von Proxmox VE und Debian mit lokalem Enterprise-Speicher.'
        : 'KVM-isolated Linux virtual servers built on Proxmox VE and Debian, backed by local Enterprise storage.',
      href: '/infrastructure/cloud/',
      cta: isDe ? 'Mehr erfahren' : 'Learn More',
    },
    {
      title: isDe ? 'Managed Infrastruktur' : 'Managed Infrastructure',
      status: isDe ? 'Auf Anfrage' : 'On Request',
      desc: isDe
        ? 'Individuelle Infrastruktur-Architektur, Härtung, automatisierte Backups und 24/7-Monitoring durch unsere Ingenieure.'
        : 'Custom architecture design, system hardening, automated backups, and 24/7 monitoring operated by engineers.',
      href: '/infrastructure/managed/',
      cta: isDe ? 'Beratung anfragen' : 'Learn More',
    },
    {
      title: isDe ? 'Dokumentation & Guides' : 'Documentation & Guides',
      status: isDe ? 'Kunden & Systeme' : 'Guides & API',
      desc: isDe
        ? 'Praxisnahe Anleitungen für SFTP-Clients und Kontosicherheit sowie vollständige Systemdokumentation.'
        : 'Practical setup manuals for SFTP clients and account security alongside complete open-source system docs.',
      href: '/docs',
      cta: isDe ? 'Dokumentation öffnen' : 'Read Documentation',
    },
  ];

  const softwareSystems = [
    {
      name: 'VAMOS',
      role: isDe ? 'Rust API & Orchestrierung' : 'Rust API & Orchestration',
      desc: isDe
        ? 'Unser in Rust und Axum entwickeltes Kernsystem für Ressourcen-Provisionierung, Authentifizierung, Abrechnungs-Lifecycles und Storefront-APIs.'
        : 'Our core Rust and Axum backend engine handling resource provisioning, authentication, billing lifecycles, and storefront APIs.',
      stack: 'Rust · Axum · PostgreSQL · SQLx',
      href: '/software/vamos/',
    },
    {
      name: 'CAMOS',
      role: isDe ? 'Administrations-Suite' : 'Administration Control Plane',
      desc: isDe
        ? 'Unsere Administrations-Suite zur zentralen Verwaltung von Kunden, Produktkatalogen, rollenbasierter Zugriffskontrolle (RBAC) und Betriebsabläufen.'
        : 'Our administration control plane built to manage customers, product catalogs, role-based access control (RBAC), and internal operations.',
      stack: 'React 19 · TypeScript · RBAC',
      href: '/software/camos/',
    },
    {
      name: 'Pegasus',
      role: isDe ? 'Community-Plattform' : 'Community Operations',
      desc: isDe
        ? 'Unsere Discord-Plattform für strukturierte Server-Moderation, Support-Tickets, Automatisierung und Community-Verwaltung.'
        : 'Our Discord platform engineered for structured server moderation, support tickets, automation, and community operations.',
      stack: 'TypeScript · Next.js · PostgreSQL · Docker',
      href: '/software/pegasus/',
    },
  ];

  const principles = [
    {
      title: isDe ? 'Transparenz' : 'Transparency',
      desc: isDe
        ? 'Transparenz bildet das Fundament von VaultScope. Von offen einsehbaren Preisen und Hardwarespezifikationen bis hin zu unserem Quellcode und Betriebsstatus arbeiten wir ohne Blackboxen, versteckte Drosselungen oder intransparente Abhängigkeiten.'
        : 'Transparency is the foundation of VaultScope. From public pricing and hardware specifications to our open-source codebase and operational status, we operate in the open—with no black boxes, hidden throttling, or undisclosed dependencies.',
    },
    {
      title: 'Community',
      desc: isDe
        ? 'Wir entwickeln VaultScope im direkten Austausch mit den Entwicklern, Systemadministratoren und Teams, die unsere Plattform täglich nutzen. Öffentliche Roadmaps, offene Repositories und direkter technischer Dialog sorgen dafür, dass echtes Feedback unmittelbar in die Weiterentwicklung einfließt.'
        : 'We build VaultScope alongside the developers, system administrators, and teams who run on our platform. Public roadmaps, open repositories, and direct technical dialogue ensure real-world feedback directly shapes what we ship next.',
    },
    {
      title: isDe ? 'Vertrauen' : 'Trust',
      desc: isDe
        ? 'Vertrauen entsteht durch Verlässlichkeit und gegenseitigen Respekt. Wir begegnen unseren Kunden auf Augenhöhe – mit vollem Root-Zugriff, überprüfbbarer Infrastruktur und klaren Zusagen statt restriktiver Verträge oder künstlichem Lock-in.'
        : 'Trust is earned through consistency and mutual respect. We treat our clients as engineering peers—providing full root access, verifiable infrastructure, and clear commitments rather than restrictive contracts or artificial lock-in.',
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

      {/* ─── SECTION 1: ASYMMETRIC ARCHITECTURAL HERO ─── */}
      <section className="border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="vs-eyebrow">
                Beyond Today. Built For What&apos;s Next.
              </p>

              <h1 className="text-display-xl text-[var(--fg)] max-w-[20ch]">
                {t.home.hero.headline}
              </h1>

              <p className="text-body-l text-[var(--fg-secondary)] max-w-[56ch]">
                {t.home.hero.subtext}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to={localePath('/infrastructure/')}
                  className="vs-btn-primary h-11 px-6 text-sm"
                >
                  <span>{t.home.hero.ctaPrimary}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={localePath('/deploy/')}
                  className="vs-btn-secondary h-11 px-5 text-sm"
                >
                  <span>VaultScope OCD</span>
                  <span className="vs-tag-beta">Beta</span>
                </Link>
                <Link
                  to={localePath('/company/about/')}
                  className="inline-flex items-center gap-1.5 px-3 h-11 text-sm text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
                >
                  <span>{isDe ? 'Über VaultScope' : 'About VaultScope'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Interactive 3-Layer Stack Visual built strictly from real VaultScope architecture */}
            <div className="lg:col-span-5">
              <div className="rounded-[var(--radius-xl)] vs-squircle bg-[var(--bg-secondary)] border border-[var(--line)] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between px-1 pb-0.5 text-xs">
                  <span className="font-medium text-[var(--fg-secondary)]">
                    {isDe ? 'VaultScope Stack-Architektur' : 'VaultScope Stack Architecture'}
                  </span>
                  <span className="font-mono text-[var(--fg-faint)]">DE / AT</span>
                </div>

                <div className="space-y-2" role="group" aria-label={isDe ? 'Architektur-Ebenen' : 'Architecture layers'}>
                  {stackLayers.map((layer, idx) => {
                    const isSelected = idx === activeStackLayer;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setActiveStackLayer(idx)}
                        className={`w-full text-left p-3.5 rounded-[var(--radius-md)] vs-squircle border transition-colors cursor-pointer touch-manipulation ${
                          isSelected
                            ? 'bg-[var(--bg-elevated)] border-[var(--accent-border)]'
                            : 'bg-[var(--bg)] border-[var(--line)] hover:border-[var(--line-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-[var(--fg-faint)]">{layer.layer}</span>
                          <span
                            className={`w-2 h-2 rounded-full transition-colors ${
                              isSelected ? 'bg-[var(--accent)]' : 'bg-[var(--line-strong)]'
                            }`}
                          />
                        </div>
                        <div className="text-sm font-semibold text-[var(--fg)] mt-1">{layer.name}</div>
                        <div className="font-mono text-xs text-[var(--fg-secondary)] mt-0.5">{layer.tech}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-[var(--radius-md)] vs-squircle bg-[var(--bg-elevated)] border border-[var(--line)] p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[var(--fg)]">{activeLayerSpec.name}</span>
                    <span className="font-mono text-[var(--fg-secondary)]">{activeLayerSpec.scope}</span>
                  </div>
                  <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                    {activeLayerSpec.summary}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 2: RECESSED TONAL CHAMBER — ECOSYSTEM PLATFORMS ─── */}
      <section id="ecosystem" className="py-20 lg:py-24 border-b border-[var(--line)] bg-[var(--bg-secondary)]">
        <div className="vs-container space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-display-m text-[var(--fg)]">
                {isDe
                  ? 'Eine Plattform für Bereitstellung, Server und Speicher.'
                  : 'One ecosystem across deployment, compute, and storage.'}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {t.home.infrastructure.subtext}
              </p>
            </div>
            <Link
              to={localePath('/infrastructure/')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors shrink-0 self-start lg:self-auto"
            >
              <span>{isDe ? 'Isolationsmodelle vergleichen' : 'Compare isolation models'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* 3 Unified Flagship Product Cards (Consistent Anatomy, Zero Folded Flaps) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <InteractiveShowcase
              variant="layer"
              title="VaultScope OCD"
              beta
              statusLabel={isDe ? 'Jetzt verfügbar' : 'Available Now'}
              statusOk
              description={
                isDe
                  ? 'Deployen, verwalten und migrieren Sie Container-Anwendungen und eigene Docker-Compose-Stacks auf verwalteten EU-Nodes oder Ihren eigenen Linux-Servern – ohne Vendor-Lock-in.'
                  : 'Deploy, manage, and migrate containerized applications and custom Docker Compose stacks across managed European nodes and your own Linux servers without vendor lock-in.'
              }
              cornerCode="OCI + Compose"
              cornerDetail="*.vaultscope.dev auto-TLS"
              nodes={
                isDe
                  ? [
                      { label: '65+ Open-Source-Apps', detail: 'Katalog & Custom Compose' },
                      { label: 'Automatisches TLS', detail: 'HTTPS Edge Routing' },
                      { label: 'Portierbare Migration', detail: 'Export zu eigenem VPS' },
                    ]
                  : [
                      { label: '65+ Open-Source Apps', detail: 'Catalog & Custom Compose' },
                      { label: 'Automatic TLS', detail: 'HTTPS Edge Routing' },
                      { label: 'Portable VPS Migration', detail: 'Zero lock-in export' },
                    ]
              }
              href="/deploy/"
              cta={isDe ? 'OCD entdecken' : 'Explore OCD'}
              className="h-full"
            />

            <InteractiveShowcase
              variant="layer"
              title={isDe ? 'Dedizierte Server' : 'Dedicated Servers'}
              beta
              statusLabel={isDe ? 'Jetzt verfügbar' : 'Available Now'}
              statusOk
              description={
                isDe
                  ? 'Exklusive Single-Tenant-Hardware mit vollem Root-Zugriff und ungeteilter Performance. Die Bereitstellung dauert nach erfolgreicher Zahlung regulär bis zu 7 Werktage.'
                  : 'Single-tenant bare-metal servers with full root control and unshared hardware performance. Provisioning regularly takes up to 7 business days after payment succeeds.'
              }
              cornerCode="DE / AT"
              cornerDetail={isDe ? 'Physische Bare-Metal-Nodes' : 'Physical bare-metal nodes'}
              nodes={
                isDe
                  ? [
                      { label: 'Single-Tenant Chassis', detail: 'Keine geteilten Ressourcen' },
                      { label: 'IPMI / KVM Konsole', detail: 'Out-of-Band Zugriff' },
                      { label: 'Bis zu 7 Werktage', detail: 'Physisches Provisioning' },
                    ]
                  : [
                      { label: 'Single-Tenant Chassis', detail: 'Zero hypervisor sharing' },
                      { label: 'IPMI / KVM Console', detail: 'Out-of-band hardware control' },
                      { label: 'Up to 7 business days', detail: 'Verified bare-metal setup' },
                    ]
              }
              href="/infrastructure/dedicated/"
              cta={isDe ? 'Server konfigurieren' : 'Configure Server'}
              className="h-full"
            />

            <InteractiveShowcase
              variant="layer"
              title={isDe ? 'SFTP-Speicher' : 'SFTP Storage'}
              statusLabel={isDe ? 'Jetzt verfügbar' : 'Available Now'}
              statusOk
              description={
                isDe
                  ? 'Verschlüsselter ZFS-Speicher für jeden gängigen SFTP-, SCP-, FTPS- oder WebDAV-Client mit SSH-Key-Authentifizierung und sofortiger Bereitstellung.'
                  : 'Encrypted ZFS storage volumes accessible via standard SFTP, SCP, FTPS, and WebDAV clients with SSH key authentication and instant credentials.'
              }
              cornerCode="Port :2022"
              cornerDetail="sftp.vaultscope.de · OpenZFS"
              nodes={
                isDe
                  ? [
                      { label: 'Chroot-Isolation', detail: 'Getrennte Dateibäume' },
                      { label: 'Redundante ZFS-Pools', detail: 'Prüfsummen-Schutz' },
                      { label: 'Borg · Restic · rsync', detail: 'Sofortiger SSH-Zugang' },
                    ]
                  : [
                      { label: 'Chroot Isolation', detail: 'Isolated directory tree' },
                      { label: 'Redundant ZFS Pools', detail: 'Checksum verified' },
                      { label: 'Borg · Restic · rsync', detail: 'Instant SSH credentials' },
                    ]
              }
              href="/infrastructure/storage/"
              cta={isDe ? 'Speicher ansehen' : 'Explore Storage'}
              className="h-full"
            />
          </div>

          {/* Flush Secondary Offerings Strip aligned to exact container width */}
          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[var(--line)] pt-10 gap-10 lg:gap-14">
            {additionalPlatforms.map((item) => (
              <Link
                key={item.href}
                to={localePath(item.href)}
                className="group flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold tracking-tight text-[var(--fg)]">
                      {item.title}
                    </h3>
                    <span className="text-xs font-medium text-[var(--fg-faint)]">{item.status}</span>
                  </div>
                  <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)]">
                  <span>{item.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--fg-faint)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 transition-all" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── SECTION 3: LIVE SELF-SERVICE CATALOG (ALIGNED OPEN LEDGER) ─── */}
      <section id="catalog" className="py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
            <div className="max-w-2xl">
              <h2 className="text-display-m text-[var(--fg)] mb-3">
                {isDe ? 'Live-Katalog' : 'Self-Service Catalog'}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0
                  ? isDe
                    ? 'Klare Monatspreise gem. § 19 UStG (keine USt.). Echtzeit-Verfügbarkeit direkt aus VAMOS.'
                    : 'Predictable monthly pricing, VAT-exempt (§ 19 UStG). Real-time availability queried from VAMOS.'
                  : isDe
                    ? `Klare Monatspreise inkl. ${taxConfig.taxRatePercent} % MwSt. Echtzeit-Verfügbarkeit direkt aus VAMOS.`
                    : `Predictable monthly pricing incl. ${taxConfig.taxRatePercent}% VAT. Real-time availability queried from VAMOS.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 self-start lg:self-auto">
              {categories.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    aria-pressed={active}
                    className={`h-9 px-3.5 rounded-[var(--radius-sm)] vs-squircle text-xs font-medium border transition-colors cursor-pointer touch-manipulation ${
                      active
                        ? 'bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]'
                        : 'bg-[var(--bg-secondary)] text-[var(--fg-secondary)] border-[var(--line)] hover:text-[var(--fg)] hover:border-[var(--line-strong)]'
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
              <div className="py-4 flex items-center justify-between text-xs text-[var(--fg-faint)]">
                <span>{isDe ? 'Tarife werden geladen…' : 'Loading plans…'}</span>
                <span className="font-mono">/api/storefront/catalog</span>
              </div>
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="py-5 grid grid-cols-2 sm:grid-cols-4 gap-4 items-center"
                >
                  <div className="h-3.5 w-28 rounded bg-[var(--bg-elevated)] animate-pulse" />
                  <div className="h-3 w-full max-w-[12rem] rounded bg-[var(--bg-elevated)] animate-pulse" />
                  <div className="hidden sm:block h-3 w-28 rounded bg-[var(--bg-elevated)] animate-pulse" />
                  <div className="hidden sm:block h-3.5 w-20 rounded bg-[var(--bg-elevated)] animate-pulse justify-self-end" />
                </div>
              ))}
            </div>
          ) : catalogError ? (
            <CatalogErrorState isDe={isDe} onRetry={fetchCatalog} />
          ) : sortedProducts.length === 0 ? (
            <div className="border-t border-[var(--line)] pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-[15px] text-[var(--fg-secondary)]">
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
                  className="vs-btn-secondary text-xs h-9 px-4 shrink-0"
                >
                  {isDe ? 'Alle Tarife anzeigen' : 'Show All Plans'}
                </button>
              )}
            </div>
          ) : (
            <RuledTable className="border-t border-[var(--line)]">
              <table className="vs-table min-w-[780px] w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th className="pl-0">{isDe ? 'Tarif' : 'Plan'}</th>
                    <th>{isDe ? 'Kategorie' : 'Category'}</th>
                    <th>{isDe ? 'Ressourcen' : 'Resources'}</th>
                    <th>{isDe ? 'Standort & Traffic' : 'Location & Bandwidth'}</th>
                    <th>{isDe ? 'Status' : 'Status'}</th>
                    <th className="text-right">{isDe ? 'Monatlich' : 'Monthly'}</th>
                    <th className="text-right pr-0">{isDe ? 'Aktion' : 'Action'}</th>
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
                    const cpuStr = plan.specs?.cpu !== undefined ? String(plan.specs.cpu).trim() : '';
                    const cpuLabel = cpuStr
                      ? /[a-zA-Z]/.test(cpuStr)
                        ? cpuStr
                        : `${cpuStr} vCPU`
                      : null;
                    const ramStr = plan.specs?.ram !== undefined ? String(plan.specs.ram).trim() : '';
                    const ramLabel = ramStr
                      ? /[a-zA-Z]/.test(ramStr)
                        ? ramStr
                        : `${ramStr} GB RAM`
                      : null;
                    const storageStr =
                      plan.specs?.storage !== undefined ? String(plan.specs.storage).trim() : '';
                    const storageLabel = storageStr
                      ? /[a-zA-Z]/.test(storageStr)
                        ? storageStr
                        : `${storageStr} GB Storage`
                      : null;
                    const protocolsLabel =
                      !cpuLabel && !ramLabel && plan.specs?.protocols
                        ? String(plan.specs.protocols).trim()
                        : null;
                    const rawDesc = plan.specs?.description?.trim();
                    const cleanDesc =
                      rawDesc && rawDesc !== '-' && rawDesc !== '—' && rawDesc.toUpperCase() !== 'N/A'
                        ? rawDesc
                        : null;
                    const specTokens = [cpuLabel, ramLabel, storageLabel, protocolsLabel].filter(
                      (v): v is string => Boolean(v),
                    );
                    const specSummary =
                      specTokens.join(' · ') ||
                      cleanDesc ||
                      (isDe ? 'Standard-Konfiguration' : 'Standard configuration');

                    const rawLoc = plan.specs?.location?.trim();
                    const cleanLoc =
                      rawLoc && rawLoc !== '-' && rawLoc !== '—' && rawLoc.toUpperCase() !== 'N/A'
                        ? rawLoc
                        : isDe
                          ? 'Deutschland (EU-Zentral)'
                          : 'Germany (EU-Central)';

                    const rawBw = (plan.specs?.bandwidth || plan.specs?.traffic)?.trim();
                    const cleanBw =
                      rawBw && rawBw !== '-' && rawBw !== '—' && rawBw.toUpperCase() !== 'N/A'
                        ? rawBw
                        : null;

                    const locBwText = cleanBw ? `${cleanLoc} · ${cleanBw}` : cleanLoc;

                    return (
                      <tr key={plan.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                        <td className="pl-0 font-semibold text-[var(--fg)] whitespace-nowrap">
                          {plan.name}
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="vs-tag">{categoryMeta.label}</span>
                        </td>
                        <td className="font-mono text-xs text-[var(--fg)] whitespace-nowrap">
                          {specSummary}
                        </td>
                        <td className="text-xs text-[var(--fg-secondary)] whitespace-nowrap">
                          {locBwText}
                        </td>
                        <td className="whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-2 text-xs font-medium ${
                              inStock ? 'text-[var(--fg)]' : 'text-[var(--fg-faint)]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                inStock ? 'bg-[var(--ok)]' : 'bg-[var(--fg-faint)]'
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
                        <td className="text-right font-mono font-semibold tabular-nums text-[var(--fg)] whitespace-nowrap">
                          <span>
                            €{formatPriceGross(plan.price, taxConfig.smallBusinessExempt ? 0 : taxConfig.taxRatePercent)}
                          </span>
                          <span className="text-xs font-sans font-normal text-[var(--fg-faint)] ml-1">
                            / {isDe ? 'Monat' : 'mo'}
                          </span>
                        </td>
                        <td className="text-right pr-0 whitespace-nowrap">
                          {inStock ? (
                            <Link
                              to={localePath(
                                `/dashboard/new?product=${encodeURIComponent(plan.id)}`,
                              )}
                              className="inline-flex items-center justify-end gap-1.5 text-xs font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors"
                            >
                              <span>{isDe ? 'Bereitstellen' : 'Deploy'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          ) : (
                            <span className="text-xs text-[var(--fg-faint)]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </RuledTable>
          )}
        </div>
      </section>

      {/* ─── SECTION 4: RECESSED CHAMBER — FIRST-PARTY OPEN-SOURCE SOFTWARE ─── */}
      <section className="py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg-secondary)]">
        <div className="vs-container space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <h2 className="text-display-m text-[var(--fg)] mb-4">
                {t.home.software.headline}
              </h2>
              <p className="text-body-l text-[var(--fg-secondary)]">
                {t.home.software.subtext}
              </p>
            </div>
            <Link
              to={localePath('/company/open-source/')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] hover:text-[var(--fg-secondary)] transition-colors shrink-0 self-start lg:self-auto"
            >
              <span>{isDe ? 'Open-Source-Übersicht' : 'Open-Source Directory'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {softwareSystems.map((sw) => (
              <Link
                key={sw.name}
                to={localePath(sw.href)}
                className="group vs-card p-6 lg:p-7 flex flex-col justify-between gap-6 hover:border-[var(--line-strong)] transition-colors vs-squircle"
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-h3 text-[var(--fg)]">{sw.name}</h3>
                    <span className="text-xs text-[var(--fg-faint)]">{sw.role}</span>
                  </div>

                  <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                    {sw.desc}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="vs-showcase-inset px-3.5 py-2.5">
                    <p className="font-mono text-xs text-[var(--fg-secondary)]">{sw.stack}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)]">
                    <span>{isDe ? `${sw.name} ansehen` : `Explore ${sw.name}`}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--fg-faint)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 transition-all" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── SECTION 5: OPEN-SOURCE PARTNERS ECOSYSTEM ─── */}
      <PartnerEcosystemSection />

      {/* ─── SECTION 6: RECESSED CHAMBER — PRINCIPLES ─── */}
      <section className="py-20 lg:py-28 border-b border-[var(--line)] bg-[var(--bg-secondary)]">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-4">
              <span className="vs-eyebrow block">Our Principles</span>
              <h2 className="text-display-m text-[var(--fg)]">
                {t.home.principles.headline}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {t.home.principles.subtext}
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {principles.map((p, idx) => (
                <div key={p.title} className="py-7 grid sm:grid-cols-12 gap-4 items-baseline">
                  <div className="sm:col-span-4 flex items-baseline gap-2.5">
                    <span className="font-mono text-xs text-[var(--fg-faint)]">0{idx + 1}</span>
                    <h3 className="text-base font-semibold text-[var(--fg)]">{p.title}</h3>
                  </div>
                  <p className="sm:col-span-8 text-[15px] text-[var(--fg-secondary)] leading-relaxed">
                    {p.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 7: NEWSLETTER & DIRECT CONTACT ─── */}
      <section className="py-20 lg:py-28 bg-[var(--bg)]" id="waitlist">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-display-m text-[var(--fg)]">Newsletter</h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {t.home.waitlist.subtext}
              </p>
              <div className="pt-2">
                <Link to={localePath('/company/contact/')} className="vs-btn-secondary">
                  <span>{t.common.getInTouch}</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-7">
              <WaitlistForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
