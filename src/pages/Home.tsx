import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Modal } from '../components/Modal';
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
import { HeroVideoBackdrop } from '../components/HeroVideoBackdrop';
import { LANDING_HERO_VIDEO } from '../assets/media';
import { DashboardShowcase } from '../components/DashboardShowcase';
import { LANDING_SHOWCASE } from '../data/dashboardShowcases';
import { BACKDROP_CARDS } from '../assets/backgrounds';
import { landingFaq } from '../data/landingFaq';
import {
  ClosingCta,
  HowItWorks,
  LandingFaq,
  ProductCards,
  WhyVaultScope,
  type ProductCardItem,
  type ProductExtraItem,
} from '../components/LandingSections';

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
  const location = useLocation();
  const navigate = useNavigate();
  // The full plan table lives in a dialog; `/#catalog` (navbar "Pricing") opens it.
  const [catalogOpen, setCatalogOpen] = useState(() => location.hash === '#catalog');
  const [lastHash, setLastHash] = useState(location.hash);
  if (location.hash !== lastHash) {
    setLastHash(location.hash);
    if (location.hash === '#catalog') setCatalogOpen(true);
  }
  const closeCatalog = () => {
    setCatalogOpen(false);
    if (location.hash === '#catalog') navigate({ hash: '' }, { replace: true });
  };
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
      game: summarizeCategoryCatalog(products, 'game', effectiveTaxRate),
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

  const ocdAppsSpecLine = ocdCounts
    ? isDe
      ? `${ocdCounts.total} Katalog-Apps (${ocdCounts.managed} Managed Hosting, alle BYO-VPS)`
      : `${ocdCounts.total} catalog apps (${ocdCounts.managed} managed hosting, all BYO VPS)`
    : isDe
      ? 'Open\u2011Source-App-Katalog & Custom Compose'
      : 'Open\u2011source app catalog & custom Compose';

  type CatalogSummary = (typeof catalogSummaries)[keyof typeof catalogSummaries];

  /** Live availability, "from" price and locations for a product card; nothing made up when the catalog fails. */
  const liveCardData = (
    summary: CatalogSummary | null,
    fallbackStatus: { label: string; ok: boolean },
    dataDerived: boolean,
  ): Pick<ProductCardItem, 'status' | 'price' | 'priceLoading'> => {
    const hasPlans = Boolean(summary && summary.planCount > 0);
    const inStock = hasPlans ? (summary?.inStockCount ?? 0) > 0 : fallbackStatus.ok;
    let status: ProductCardItem['status'] = fallbackStatus;
    if (catalogError && dataDerived) status = null;
    else if (hasPlans && !catalogError) {
      status = inStock
        ? { label: isDe ? 'Jetzt verfügbar' : 'Available now', ok: true }
        : { label: isDe ? 'Ausverkauft' : 'Out of stock', ok: false };
    }
    const lowest = summary?.lowestMonthlyGross ?? null;
    const locations = summary?.locations.join(', ') ?? '';
    const price =
      !loadingCatalog && !catalogError && hasPlans && lowest !== null
        ? { text: formatMonthlyFromPrice(lowest, isDe), note: locations ? `${locations} — ${taxNoteShort}` : taxNoteShort }
        : null;
    return { status, price, priceLoading: loadingCatalog && dataDerived };
  };

  const available = { label: isDe ? 'Jetzt verfügbar' : 'Available now', ok: true };

  const productCards: ProductCardItem[] = [
    {
      id: 'odp',
      label: 'VaultScope OCD',
      title: isDe ? 'Docker-Apps deployen' : 'Deploy Docker apps',
      description: isDe
        ? 'Open-Source-Apps oder Ihren eigenen Docker-Compose-Stack auf verwalteten EU-Nodes oder Ihrem eigenen Linux-Server betreiben.'
        : 'Run open‑source apps or your own Docker Compose stack on managed European nodes, or on your own Linux server.',
      keyLine: ocdAppsSpecLine,
      image: BACKDROP_CARDS.ocd,
      href: '/deploy/',
      cta: isDe ? 'OCD entdecken' : 'Explore OCD',
      size: 'large',
      ...liveCardData(catalogSummaries.odp, available, false),
    },
    {
      id: 'game',
      label: isDe ? 'Gameserver' : 'Game Servers',
      title: isDe ? 'Gameserver hosten' : 'Host a game server',
      description: isDe
        ? 'Ein Tarif für jedes Spiel. Automatisch installiert, mit eigener Adresse und eigenen Ports.'
        : 'One plan for every game. Installed automatically, with your own address and ports.',
      keyLine: 'Minecraft, FiveM, Rust, Palworld, Satisfactory',
      image: BACKDROP_CARDS.games,
      href: '/infrastructure/game-servers/',
      cta: isDe ? 'Spiele & Tarife' : 'Games & plans',
      size: 'large',
      ...liveCardData(catalogSummaries.game, available, true),
    },
    {
      id: 'dedicated',
      label: isDe ? 'Dedizierte Server' : 'Dedicated Servers',
      title: isDe ? 'Dedizierte Hardware betreiben' : 'Run dedicated hardware',
      description: isDe
        ? 'Single‑Tenant-Bare-Metal mit vollem Root-Zugriff und IPMI-/KVM-Konsole.'
        : 'Single‑tenant bare metal with full root access and an IPMI / KVM console.',
      keyLine: isDe
        ? 'AMD EPYC & Ryzen mit DDR5 und NVMe. Bereit in bis zu 7 Werktagen.'
        : 'AMD EPYC & Ryzen with DDR5 and NVMe. Ready in up to 7 business days.',
      image: BACKDROP_CARDS.dedicated,
      href: '/infrastructure/dedicated/',
      cta: isDe ? 'Server konfigurieren' : 'Configure server',
      size: 'small',
      ...liveCardData(catalogSummaries.dedicated, available, true),
    },
    {
      id: 'storage',
      label: isDe ? 'SFTP-Speicher' : 'SFTP Storage',
      title: isDe ? 'Backups verschlüsselt sichern' : 'Store encrypted backups',
      description: isDe
        ? 'Verschlüsselter OpenZFS-Speicher mit SSH-Keys, täglichen Snapshots und sofortigen Zugangsdaten.'
        : 'Encrypted OpenZFS storage with SSH keys, daily snapshots and instant credentials.',
      keyLine: (
        <>
          <code className="font-mono text-[12.5px] text-[var(--fg)]">sftp.vaultscope.de:2022</code>
          {' · Borg, Restic, rsync'}
        </>
      ),
      image: BACKDROP_CARDS.sftp,
      href: '/infrastructure/storage/',
      cta: isDe ? 'Speicher ansehen' : 'Explore storage',
      size: 'small',
      ...liveCardData(catalogSummaries.storage, available, true),
    },
    {
      id: 'vps',
      label: 'Cloud VPS',
      title: isDe ? 'Linux-VPS betreiben' : 'Run a Linux VPS',
      description: isDe
        ? 'KVM‑isolierte Linux-Server auf Proxmox VE und Debian. Tragen Sie sich für den Start ein.'
        : 'KVM‑isolated Linux servers on Proxmox VE and Debian. Join the waitlist for launch.',
      keyLine: isDe ? 'Voller Root-Zugriff · IPv4 & /64 IPv6' : 'Full root access · IPv4 & /64 IPv6',
      image: BACKDROP_CARDS.vps,
      href: '/infrastructure/cloud/',
      cta: isDe ? 'Warteliste' : 'Join waitlist',
      size: 'small',
      status: { label: isDe ? 'In Vorbereitung' : 'In preparation', ok: false },
      price: null,
      priceLoading: false,
    },
  ];

  const productExtras: ProductExtraItem[] = [
    {
      id: 'managed',
      title: isDe ? 'Managed Infrastruktur' : 'Managed Infrastructure',
      status: isDe ? 'Auf Anfrage' : 'On request',
      description: isDe
        ? 'Individuelle Architektur, betrieben und gewartet von unseren Ingenieuren.'
        : 'Custom architecture, run and maintained by our engineers.',
      href: '/infrastructure/managed/',
      cta: isDe ? 'Architektur anfragen' : 'Request architecture',
    },
    {
      id: 'docs',
      title: isDe ? 'Dokumentation & Guides' : 'Documentation & Guides',
      description: isDe
        ? 'Anleitungen für Konto, OCD, Gameserver, SFTP und Server, dazu die API-Referenz.'
        : 'Guides for accounts, OCD, game servers, SFTP and servers, plus the API reference.',
      href: '/docs',
      cta: isDe ? 'Dokumentation öffnen' : 'Read the docs',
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

  const faqItems = landingFaq(
    isDe,
    taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0
      ? isDe
        ? 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.'
        : 'No VAT is charged (§ 19 UStG small-business rule).'
      : isDe
        ? `Alle Preise enthalten ${taxConfig.taxRatePercent} % MwSt.`
        : `All prices include ${taxConfig.taxRatePercent}% VAT.`,
  );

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
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqItems.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
        ]}
      />

      {/* ─── SECTION 1: HERO WITH LOOPING DATA HALL VIDEO ─── */}
      <section className="vs-band-brand relative isolate overflow-hidden py-14 md:py-28 lg:py-32 md:min-h-[600px] flex items-center">
        <HeroVideoBackdrop
          media={LANDING_HERO_VIDEO}
          // Dark on the text side so the headline stays readable, lighter towards the right.
          scrimClassName="bg-[linear-gradient(90deg,rgba(9,5,24,0.9)_0%,rgba(9,5,24,0.65)_45%,rgba(9,5,24,0.2)_100%)] after:absolute after:inset-x-0 after:bottom-0 after:h-24 after:bg-[linear-gradient(to_bottom,transparent,var(--bg))]"
        />
        <div className="vs-container relative w-full">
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

              <button
                type="button"
                onClick={() => setCatalogOpen(true)}
                className="inline-flex items-center py-2 text-[15px] font-medium text-[#FAFAFA] underline decoration-white/45 underline-offset-4 hover:decoration-white transition-[color,text-decoration-color] duration-130 cursor-pointer"
              >
                {t.home.hero.ctaSecondary}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 2: PRODUCTS (ONE CARD PER PRODUCT, LIVE "FROM" PRICES) ─── */}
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
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0 self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setCatalogOpen(true)}
                className="vs-btn-secondary min-h-[36px] h-9 px-3.5 text-[13px]"
              >
                {isDe ? 'Alle Tarife vergleichen' : 'Compare all plans'}
              </button>
              <Link to={localePath('/infrastructure/')} className="vs-link text-sm font-medium">
                {isDe ? 'Isolationsmodelle vergleichen' : 'Compare isolation models'}
              </Link>
            </div>
          </div>

          <ProductCards items={productCards} extras={productExtras} localePath={localePath} />
        </div>
      </section>

      {/* ─── SECTION 3: THE DASHBOARD (REAL SCREENSHOTS, ONE TAB PER PRODUCT) ─── */}
      <DashboardShowcase showcase={LANDING_SHOWCASE} />

      {/* ─── SECTION 4: HOW IT WORKS ─── */}
      <HowItWorks isDe={isDe} />

      {/* ─── FULL PLAN TABLE (dialog; opened from the hero, the overview and the navbar "Pricing") ─── */}
      <Modal
        open={catalogOpen}
        onClose={closeCatalog}
        size="xl"
        title={isDe ? 'Alle Tarife & Live-Preise' : 'All plans & live pricing'}
        description={
          taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0
                  ? isDe
                    ? 'Klare Monatspreise gem. § 19 UStG (keine USt.). Echtzeit-Verfügbarkeit direkt aus VAMOS.'
                    : 'Predictable monthly pricing, VAT\u2011exempt (§ 19 UStG). Real\u2011time availability queried from VAMOS.'
                  : isDe
                    ? `Klare Monatspreise inkl. ${taxConfig.taxRatePercent}\u00A0% MwSt. Echtzeit-Verfügbarkeit direkt aus VAMOS.`
                    : `Predictable monthly pricing incl. ${taxConfig.taxRatePercent}% VAT. Real\u2011time availability queried from VAMOS.`
        }
      >
            <div
              className="flex flex-wrap items-center gap-2 mb-5"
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
      </Modal>

      {/* ─── SECTION 5: WHY VAULTSCOPE (BRAND BAND, WITH OUR OPEN-SOURCE SOFTWARE) ─── */}
      <WhyVaultScope
        isDe={isDe}
        headline={t.home.principles.headline}
        localePath={localePath}
        projects={softwareSystems.map((sw) => ({ name: sw.name, role: sw.role, href: sw.href }))}
      />

      {/* ─── SECTION 6: OPEN-SOURCE PARTNERS ─── */}
      <PartnerEcosystemSection />

      {/* ─── SECTION 7: FAQ ─── */}
      <LandingFaq isDe={isDe} items={faqItems} localePath={localePath} />

      {/* ─── SECTION 8: CLOSING CALL TO ACTION ─── */}
      <ClosingCta isDe={isDe} localePath={localePath} onComparePlans={() => setCatalogOpen(true)} />

      {/* ─── SECTION 9: NEWSLETTER ─── */}
      <section className="scroll-mt-20 pb-20 lg:pb-28 pt-4 bg-[var(--bg)]" id="waitlist">
        <div className="vs-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-16 items-start pt-10 border-t border-[var(--line)]">
            <div className="lg:col-span-5 space-y-2">
              <h2 className="text-h3 text-[var(--fg)]">Newsletter</h2>
              <p className="text-body-m text-[var(--fg-secondary)] max-w-[44ch]">
                {t.home.waitlist.subtext}
              </p>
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
