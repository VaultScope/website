import React, { useState, useMemo, useEffect } from 'react';
import { Button, CatalogErrorState } from '../components/Shared';
import { OcdHero } from '../components/OcdHero';
import { OcdWorkflowSection } from '../components/OcdWorkflowSection';
import { InteractiveShowcase } from '../components/InteractiveShowcase';
import {
  ArrowRight,
  ExternalLink,
  Search,
  Lock,
  Box,
  HardDrive,
  Database,
  Shield,
  Activity,
  GitBranch,
  Globe,
  Cpu,
  FileText,
  Workflow,
  Home as HomeIcon,
  Server,
  AlertTriangle,
} from 'lucide-react';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { useCatalogProducts } from '../lib/catalog';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { SeoHead } from '../components/SeoHead';
import { buildBreadcrumbList, localizedSiteUrl } from '../lib/seoSchema';
import { api } from '../lib/api';
import { sanitizeSafeUrl } from '../lib/auth';
import { getAppTierCompatibility, OCD_TIER_SPECS, parseOcdPlanSpecs, type OcdTierKey } from '../lib/ocdTiers';
import { DashboardShowcase } from '../components/DashboardShowcase';
import { OCD_SHOWCASE } from '../data/dashboardShowcases';

export interface SelfHostedCatalogApp {
  id: string;
  name: string;
  category: string;
  imageTag: string;
  port: string;
  spdxLicense?: string;
  licenseTier?:
    | 'osi_permissive'
    | 'osi_copyleft'
    | 'first_party'
    | 'licensed_commercial'
    | 'byo_only_restricted';
  sourceUrl?: string;
  allowManaged?: boolean;
  featured?: boolean;
  minCpuCores?: number;
  minRamMb?: number;
  minDiskGb?: number;
  composeTemplate?: any;
  description?: string;
  /** Version a new deployment gets (from the API). */
  latestVersion?: string | null;
  icon: React.ReactNode;
}

export const SELF_HOSTED_APP_CATALOG: SelfHostedCatalogApp[] = [
  {
    id: 'nodvard-deck',
    name: 'Nodvard Deck',
    category: 'Project Management',
    imageTag: 'ghcr.io/nodvard/deck-pelican:0.15.2',
    port: ':8000',
    spdxLicense: 'PolyForm-Noncommercial-1.0.0',
    licenseTier: 'licensed_commercial',
    sourceUrl: 'https://github.com/Nodvard/deck',
    allowManaged: true,
    featured: true,
    description:
      'Based on Nodvard Deck, developed by Nico Benks. VaultScope alone operates it and provides support. Runs rootless under /home/container. Licence: PolyForm Noncommercial 1.0.0, hosted with permission from Nodvard.',
    icon: <Box className="w-4 h-4 text-[var(--fg)]" />,
  },
  {
    id: 'nextcloud',
    name: 'Nextcloud Hub',
    category: 'Cloud & WebDAV',
    imageTag: 'nextcloud:29-apache',
    port: ':80',
    spdxLicense: 'AGPL-3.0-or-later',
    licenseTier: 'osi_copyleft',
    sourceUrl: 'https://github.com/nextcloud/server',
    allowManaged: true,
    description:
      'Self-hosted file sync, collaborative office documents, calendar, and WebDAV cloud storage.',
    icon: <HardDrive className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'vaultwarden',
    name: 'Vaultwarden',
    category: 'Password Vault',
    imageTag: 'vaultwarden/server:1.32.5',
    port: ':80',
    spdxLicense: 'GPL-3.0-only',
    licenseTier: 'osi_copyleft',
    sourceUrl: 'https://github.com/dani-garcia/vaultwarden',
    allowManaged: true,
    description:
      'Lightweight Rust-powered Bitwarden-compatible password and passkey manager server.',
    icon: <Shield className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'immich',
    name: 'Immich Photos',
    category: 'Photo & AI Backup',
    imageTag: 'ghcr.io/immich-app/immich-server:v1.118.2',
    port: ':2283',
    spdxLicense: 'AGPL-3.0-only',
    licenseTier: 'osi_copyleft',
    sourceUrl: 'https://github.com/immich-app/immich',
    allowManaged: true,
    description:
      'High-performance self-hosted photo and video backup with facial recognition and mobile apps.',
    icon: <Cpu className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'forgejo',
    name: 'Forgejo Git',
    category: 'Git & Actions CI',
    imageTag: 'codeberg.org/forgejo/forgejo:10-rootless',
    port: ':3000',
    spdxLicense: 'GPL-3.0-or-later',
    licenseTier: 'osi_copyleft',
    sourceUrl: 'https://codeberg.org/forgejo/forgejo',
    allowManaged: true,
    description:
      'Community-governed lightweight Git forge with pull requests, packages, and Actions CI/CD.',
    icon: <GitBranch className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    category: 'Relational Database',
    imageTag: 'postgres:16-alpine',
    port: ':5432',
    spdxLicense: 'PostgreSQL',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/postgres/postgres',
    allowManaged: true,
    minRamMb: 1024,
    minDiskGb: 20,
    description:
      'Enterprise-grade ACID relational database with JSONB, pgvector, and automated dumps.',
    icon: <Database className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'uptime-kuma',
    name: 'Uptime Kuma',
    category: 'Status Monitoring',
    imageTag: 'louislam/uptime-kuma:1.23.15',
    port: ':3001',
    spdxLicense: 'MIT',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/louislam/uptime-kuma',
    allowManaged: true,
    description:
      'Self-hosted monitoring tool for HTTP(s), TCP, DNS, Docker containers, and status pages.',
    icon: <Activity className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'jellyfin',
    name: 'Jellyfin Media',
    category: 'Media Streaming',
    imageTag: 'jellyfin/jellyfin:10.10.3',
    port: ':8096',
    spdxLicense: 'GPL-2.0-only',
    licenseTier: 'osi_copyleft',
    sourceUrl: 'https://github.com/jellyfin/jellyfin',
    allowManaged: true,
    description:
      'Free software media system that puts you in control of managing and streaming your media.',
    icon: <Server className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'activepieces',
    name: 'Activepieces',
    category: 'Workflow Automation',
    imageTag: 'ghcr.io/activepieces/activepieces:0.36.3',
    port: ':80',
    spdxLicense: 'MIT',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/activepieces/activepieces',
    allowManaged: true,
    description:
      '100% MIT-licensed open-source workflow automation and webhook orchestration platform.',
    icon: <Workflow className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'grafana',
    name: 'Grafana OSS',
    category: 'Observability',
    imageTag: 'grafana/grafana-oss:11.3.1',
    port: ':3000',
    spdxLicense: 'AGPL-3.0-only',
    licenseTier: 'osi_copyleft',
    sourceUrl: 'https://github.com/grafana/grafana',
    allowManaged: true,
    description:
      'Open-source analytics and interactive observability dashboards for Prometheus and PostgreSQL.',
    icon: <Activity className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'papermc',
    name: 'PaperMC Server',
    category: 'Game Server JVM',
    imageTag: 'itzg/minecraft-server:java21',
    port: ':25565',
    spdxLicense: 'GPL-3.0-only (Mojang-EULA)',
    licenseTier: 'osi_copyleft',
    sourceUrl: 'https://github.com/PaperMC/Paper',
    allowManaged: true,
    description:
      'High-performance Minecraft Java Edition game server. Requires a higher tier than Starter.',
    icon: <Box className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'wireguard',
    name: 'WireGuard VPN',
    category: 'Encrypted Tunnel',
    imageTag: 'ghcr.io/wg-easy/wg-easy:14',
    port: ':51821',
    spdxLicense: 'MIT',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/wg-easy/wg-easy',
    allowManaged: true,
    description: 'Fast, modern encrypted WireGuard VPN tunnel with Web UI and QR peer generator.',
    icon: <Shield className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'home-assistant',
    name: 'Home Assistant',
    category: 'Smart Home Core',
    imageTag: 'ghcr.io/home-assistant/home-assistant:2025.1',
    port: ':8123',
    spdxLicense: 'Apache-2.0',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/home-assistant/core',
    allowManaged: true,
    description:
      'Open-source home automation platform that puts local control and privacy first.',
    icon: <HomeIcon className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'paperless',
    name: 'Paperless-ngx',
    category: 'Document Archive',
    imageTag: 'ghcr.io/paperless-ngx/paperless-ngx:2.13.5',
    port: ':8000',
    spdxLicense: 'GPL-3.0-only',
    licenseTier: 'osi_copyleft',
    sourceUrl: 'https://github.com/paperless-ngx/paperless-ngx',
    allowManaged: true,
    description:
      'Document management system that transforms physical scans into a searchable OCR archive.',
    icon: <FileText className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'authentik',
    name: 'Authentik SSO',
    category: 'Identity & OIDC',
    imageTag: 'ghcr.io/goauthentik/server:2024.12',
    port: ':9000',
    spdxLicense: 'MIT',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/goauthentik/authentik',
    allowManaged: true,
    description:
      'Flexible open-source Identity Provider supporting OAuth2, OIDC, SAML, LDAP, and SCIM.',
    icon: <Lock className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'traefik',
    name: 'Traefik Proxy',
    category: 'Edge Ingress TLS',
    imageTag: 'traefik:v3.2',
    port: ':80',
    spdxLicense: 'MIT',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/traefik/traefik',
    allowManaged: true,
    description:
      "Cloud-native edge router and reverse proxy with automatic Let's Encrypt TLS.",
    icon: <Globe className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'prometheus',
    name: 'Prometheus',
    category: 'Metrics TSDB',
    imageTag: 'prom/prometheus:v3.0.1',
    port: ':9090',
    spdxLicense: 'Apache-2.0',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/prometheus/prometheus',
    allowManaged: true,
    description:
      'CNCF graduated systems monitoring and time-series database with PromQL alerting.',
    icon: <Activity className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'ghost-cms',
    name: 'Ghost CMS',
    category: 'Headless Publishing',
    imageTag: 'ghost:5-alpine',
    port: ':2368',
    spdxLicense: 'MIT',
    licenseTier: 'osi_permissive',
    sourceUrl: 'https://github.com/TryGhost/Ghost',
    allowManaged: true,
    description:
      'Modern open-source headless Node.js publishing, newsletter, and membership platform.',
    icon: <FileText className="w-4 h-4 text-[var(--fg-secondary)]" />,
  },
  {
    id: 'pegasus',
    name: 'Pegasus Bot',
    category: 'Discord Automation',
    imageTag: 'ghcr.io/semi-constructor/pegasus:latest',
    port: ':2000',
    spdxLicense: 'PolyForm-Noncommercial-1.0.0',
    licenseTier: 'first_party',
    sourceUrl: 'https://github.com/semi-constructor/pegasus',
    allowManaged: true,
    description:
      "VaultScope's official 8-subsystem Discord community management bot & Express API.",
    icon: <Cpu className="w-4 h-4 text-[var(--fg)]" />,
  },
];

const CAPABILITY_TELEMETRY: Record<
  string,
  { cornerCode: string; cornerDetail: string; specs: string[] }
> = {
  containers: {
    cornerCode: 'OCD Panel',
    cornerDetail: 'Wings :8080 · Rootless OCI',
    specs: ['85 OCI Blueprints', 'Dedicated App Eggs', 'Ports 3000–8000'],
  },
  network: {
    cornerCode: 'Cloudflare v4',
    cornerDetail: '*.vaultscope.dev',
    specs: ['1 Free Auto-Subdomain', 'DoH TXT + CNAME', 'ACME Edge TLS'],
  },
  volumes: {
    cornerCode: '/home/container',
    cornerDetail: 'Enterprise HDD State',
    specs: ['Enterprise HDD RAID', '.tar.zst Archives', 'Managed DBs'],
  },
  portability: {
    cornerCode: 'restore.sh',
    cornerDetail: 'docker compose up -d',
    specs: ['docker-compose.yml', 'Scoped .env Export', 'Zero Lock-In'],
  },
};

export function Odp() {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const { products: odpPlans, taxConfig, loading, error, reload } = useCatalogProducts('odp');
  const [appSearch, setAppSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedMinTier, setSelectedMinTier] = useState<'all' | OcdTierKey>('all');
  const [apiTemplates, setApiTemplates] = useState<SelfHostedCatalogApp[]>([]);
  const [appsState, setAppsState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    api
      .get<any[]>('/storefront/ocd/apps')
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          const mapped: SelfHostedCatalogApp[] = list.map((item) => {
            const existing = SELF_HOSTED_APP_CATALOG.find((a) => a.id === item.slug);
            return {
              id: item.slug,
              name: item.name,
              category: item.category,
              imageTag: `${item.image_repo}:${item.default_tag}`,
              port: `:${item.default_port}`,
              spdxLicense: item.spdx_license,
              licenseTier: item.license_tier,
              sourceUrl: item.source_code_url,
              allowManaged: true,
              featured: Boolean(item.featured),
              minCpuCores: item.min_cpu_cores,
              minRamMb: item.min_ram_mb,
              minDiskGb: item.min_disk_gb,
              composeTemplate: item.compose_template,
              latestVersion: item.latest_version ?? null,
              description: isDe && item.description_de ? item.description_de : item.description,
              icon: existing?.icon || <Box className="w-4 h-4 text-[var(--fg-secondary)]" />,
            };
          });
          setApiTemplates(mapped);
        }
        setAppsState('ready');
      })
      .catch(() => setAppsState('error'));
  }, [isDe]);

  // Only what the API lists can be deployed; the built-in list is just for icons and marketing copy.
  const effectiveCatalog = apiTemplates;

  useDocumentMeta({
    title: t.deploy.title,
    description: t.deploy.metaDescription,
  });

  const orderedTiers = useMemo(() => {
    const byTier = new Map<OcdTierKey, (typeof odpPlans)[number]>();
    const extras: Array<(typeof odpPlans)[number]> = [];

    for (const plan of odpPlans) {
      const parsed = parseOcdPlanSpecs(plan.raw ?? plan);
      if (parsed.tierKey && !byTier.has(parsed.tierKey)) {
        byTier.set(parsed.tierKey, plan);
      } else {
        extras.push(plan);
      }
    }

    const taxMultiplier = taxConfig.smallBusinessExempt
      ? 1
      : 1 + Math.max(0, taxConfig.taxRatePercent || 0) / 100;

    const canonical: Array<{
      key: OcdTierKey;
      defaultNet: number;
      defaultTrialDays: number;
      recommended?: boolean;
    }> = [
      { key: 'starter', defaultNet: 2.49, defaultTrialDays: 0 },
      { key: 'standard', defaultNet: 5.99, defaultTrialDays: 0, recommended: true },
      { key: 'pro', defaultNet: 9.99, defaultTrialDays: 0 },
    ];

    const tiers = canonical.map(({ key, defaultNet, defaultTrialDays, recommended }) => {
      const spec = OCD_TIER_SPECS[key];
      const livePlan = byTier.get(key);
      const netMonthly = livePlan ? livePlan.netMonthly : defaultNet;
      const grossMonthly = livePlan
        ? livePlan.grossMonthly
        : Math.round(defaultNet * taxMultiplier * 100) / 100;
      const trialDays = livePlan ? livePlan.trialDays : defaultTrialDays;
      const ramGb = spec.ramMb >= 1024 ? `${spec.ramMb / 1024} GB` : `${spec.ramMb} MB`;

      return {
        key,
        recommended: Boolean(recommended),
        id: livePlan?.id ?? null,
        name: livePlan?.name || spec.label,
        cpu: livePlan && livePlan.cpu !== '—' ? livePlan.cpu : `${spec.cpuCores} vCPU (Shared)`,
        ram: livePlan && livePlan.ram !== '—' ? livePlan.ram : `${ramGb} RAM (Shared)`,
        storage:
          livePlan && livePlan.storage !== '—'
            ? livePlan.storage
            : `${spec.diskGb} GB Enterprise HDD`,
        netMonthly,
        grossMonthly,
        trialDays,
        inStock: livePlan ? livePlan.inStock : true,
        deployHref: livePlan
          ? `/dashboard/new?product=${encodeURIComponent(livePlan.id)}`
          : `/dashboard/new?category=odp&tier=${key}`,
        copy: t.deploy.plans.tiers[key],
      };
    });

    return { tiers, extras };
  }, [odpPlans, taxConfig, t.deploy.plans.tiers]);

  const appCategories = useMemo(() => {
    const set = new Set<string>();
    for (const app of effectiveCatalog) set.add(app.category);
    return ['all', ...Array.from(set)];
  }, [effectiveCatalog]);

  const filteredStoreApps = useMemo(() => {
    return effectiveCatalog
      .filter((app) => {
        if (selectedCategory !== 'all' && app.category !== selectedCategory) return false;
        if (selectedMinTier !== 'all') {
          const { verifiedMinTier } = getAppTierCompatibility(app, isDe);
          if (verifiedMinTier !== selectedMinTier) return false;
        }
        if (appSearch.trim()) {
          const q = appSearch.toLowerCase();
          const hay = `${app.name} ${app.category} ${app.imageTag} ${app.spdxLicense || ''} ${app.description || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.id === 'nodvard-deck') return -1;
        if (b.id === 'nodvard-deck') return 1;
        return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      });
  }, [appSearch, selectedCategory, selectedMinTier, effectiveCatalog, isDe]);

  const deployJsonLd = useMemo(() => {
    const pageUrl = localizedSiteUrl('/deploy', isDe);
    const tierOffers = orderedTiers.tiers.map((tier) => ({
      '@type': 'Offer',
      name: tier.name,
      price: tier.grossMonthly.toFixed(2),
      priceCurrency: 'EUR',
      availability: tier.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: pageUrl,
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: tier.grossMonthly.toFixed(2),
        priceCurrency: 'EUR',
        unitCode: 'MON',
        valueAddedTaxIncluded: !taxConfig.smallBusinessExempt,
      },
    }));

    const prices = orderedTiers.tiers.map((tier) => tier.grossMonthly);
    const lowPrice = Math.min(...prices).toFixed(2);
    const highPrice = Math.max(...prices).toFixed(2);

    return [
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'VaultScope Open Container Deploy (OCD)',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Linux, OCI Containers',
        url: pageUrl,
        description: t.deploy.metaDescription,
        provider: {
          '@type': 'Organization',
          name: 'VaultScope',
          url: 'https://vaultscope.de',
        },
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'EUR',
          lowPrice,
          highPrice,
          offerCount: tierOffers.length,
          offers: tierOffers,
        },
      },
      buildBreadcrumbList(
        [
          { name: 'VaultScope', path: '/' },
          { name: isDe ? 'OCD App-Hosting' : 'OCD App Hosting', path: '/deploy' },
        ],
        isDe,
      ),
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: t.deploy.plans.fairPricing.items.map((item) => ({
          '@type': 'Question',
          name: item.title,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.desc,
          },
        })),
      },
    ];
  }, [orderedTiers.tiers, taxConfig.smallBusinessExempt, isDe, t.deploy.metaDescription, t.deploy.plans.fairPricing.items]);

  return (
    <div className="bg-[var(--bg)] text-[var(--fg)] relative overflow-x-clip">
      <SeoHead
        title={t.deploy.title.replace(' — VaultScope', '')}
        description={t.deploy.metaDescription}
        path="/deploy"
        jsonLd={deployJsonLd}
      />
      {/* A. Hero ("Built to move with you.") */}
      <OcdHero />

      {/* B. Core Workflows (Deploy · Manage · Migrate) */}
      <OcdWorkflowSection />

      {/* C. Open-Source Application Catalog */}
      <section
        id="app-store"
        className="py-20 lg:py-28 bg-[var(--bg)] border-b border-[var(--line)]"
      >
        <div className="vs-container">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-display-m text-[var(--fg)]">
                {t.deploy.appDirectory.title}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {effectiveCatalog.length} {t.deploy.appDirectory.subtitleSuffix}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
              <div className="relative sm:w-64">
                <Search className="w-4 h-4 text-[var(--fg-faint)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                  placeholder={t.deploy.appDirectory.searchPlaceholder}
                  className="vs-input pl-10"
                />
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label={t.deploy.appDirectory.categoryAriaLabel}
                className="min-h-[44px] h-11 rounded-[var(--radius-sm)] vs-squircle bg-[var(--bg-input)] border border-[var(--line-control)] px-3.5 text-sm text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] transition-colors"
              >
                {appCategories.map((cat) => (
                  <option
                    key={cat}
                    value={cat}
                    className="bg-[var(--bg-input)] text-[var(--fg)]"
                  >
                    {cat === 'all' ? t.deploy.appDirectory.allCategories : cat}
                  </option>
                ))}
              </select>
              <select
                value={selectedMinTier}
                onChange={(e) => setSelectedMinTier(e.target.value as 'all' | OcdTierKey)}
                aria-label={t.deploy.appDirectory.tierFilterAriaLabel}
                className="min-h-[44px] h-11 rounded-[var(--radius-sm)] vs-squircle bg-[var(--bg-input)] border border-[var(--line-control)] px-3.5 text-sm text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] transition-colors"
              >
                <option value="all" className="bg-[var(--bg-input)] text-[var(--fg)]">
                  {t.deploy.appDirectory.allTiers}
                </option>
                <option value="starter" className="bg-[var(--bg-input)] text-[var(--fg)]">
                  {t.deploy.appDirectory.tierStarter}
                </option>
                <option value="standard" className="bg-[var(--bg-input)] text-[var(--fg)]">
                  {t.deploy.appDirectory.tierStandard}
                </option>
                <option value="pro" className="bg-[var(--bg-input)] text-[var(--fg)]">
                  {t.deploy.appDirectory.tierPro}
                </option>
              </select>
            </div>
          </div>

          {/* Minimal 2-Column Structural Catalog Grid (No Inner Double Dividers or Icon Boxes) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-l border-[var(--line)]">
            {filteredStoreApps.map((app) => {
              const tierCompat = getAppTierCompatibility(app, isDe);
              const reqTier = OCD_TIER_SPECS[tierCompat.verifiedMinTier];
              const isStarterCompat = tierCompat.verifiedMinTier === 'starter';
              return (
              <div
                key={app.id}
                className="p-7 border-r border-b border-[var(--line)] bg-[var(--bg)] hover:bg-[var(--bg-secondary)] transition-colors flex flex-col justify-between gap-6"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h3 className="text-base font-semibold tracking-tight text-[var(--fg)]">
                        {app.name}
                      </h3>
                      <span className="text-xs text-[var(--fg-faint)]">{app.category}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {app.licenseTier === 'licensed_commercial' && (
                        <span className="text-xs font-medium px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent-border)]">
                          {t.deploy.appDirectory.commercialLicenseBadge}
                        </span>
                      )}
                      {isStarterCompat ? (
                        <span
                          title={tierCompat.summary || undefined}
                          className="text-xs font-medium px-2 py-0.5 rounded-[var(--radius-xs)] border border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok)]"
                        >
                          {isDe ? 'Verifiziert: Starter+' : 'Verified: Starter+'}
                        </span>
                      ) : (
                        <span
                          title={tierCompat.tierWarnings.starter || tierCompat.summary || undefined}
                          className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-[var(--radius-xs)] border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn)]"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          {isDe ? 'Min:' : 'Min:'} {reqTier.label.replace('OCD Container ', '')} ({Math.round(reqTier.ramMb / 1024)} GB / {reqTier.diskGb} GB)
                        </span>
                      )}
                      <span className="font-mono text-xs text-[var(--fg-secondary)]">
                        {app.spdxLicense || t.deploy.appDirectory.openSourceFallback}
                      </span>
                    </div>
                  </div>
                  {app.description && (
                    <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                      {app.description}
                    </p>
                  )}
                  {!isStarterCompat && tierCompat.tierWarnings.starter && (
                    <p className="text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed flex items-start gap-1.5 pt-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{tierCompat.tierWarnings.starter}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs font-mono text-[var(--fg-faint)]">
                    {app.latestVersion && (
                      <span title={isDe ? 'Version bei neuer Bereitstellung' : 'Version you get when you deploy'}>
                        {/^(latest|stable)$/i.test(app.latestVersion)
                          ? isDe ? 'Immer aktuell' : 'Always up to date'
                          : `${isDe ? 'Neueste' : 'Latest'}: ${/^\d/.test(app.latestVersion) ? `v${app.latestVersion}` : app.latestVersion}`}
                      </span>
                    )}
                    {(() => {
                      const safeSourceUrl = sanitizeSafeUrl(app.sourceUrl, false);
                      return safeSourceUrl ? (
                        <>
                          <span>·</span>
                          <a
                            href={safeSourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
                          >
                            <span>{t.deploy.appDirectory.sourceLink}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </>
                      ) : null;
                    })()}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-md text-xs text-[var(--fg-faint)] border border-[var(--line)] opacity-60 cursor-not-allowed select-none"
                      title={t.deploy.appDirectory.toVpsLockedTitle}
                    >
                      <Lock className="w-3 h-3" />
                      <span>{t.deploy.appDirectory.toVps}</span>
                    </button>
                      <LocaleLink
                        to={`/dashboard/new?category=odp&app=${encodeURIComponent(app.id)}`}
                        className="vs-btn-primary h-8 px-3.5 text-xs"
                      >
                        <span>{t.deploy.appDirectory.deploy}</span>
                        <ArrowRight className="w-3 h-3" />
                      </LocaleLink>
                  </div>
                </div>
              </div>
              );
            })}
            {filteredStoreApps.length === 0 && appsState !== 'ready' && (
              <div className="lg:col-span-2 p-10 border-r border-b border-[var(--line)] bg-[var(--bg-surface)]" role="status">
                <p className="text-sm text-[var(--fg-secondary)]">
                  {appsState === 'loading'
                    ? isDe ? 'Apps werden geladen…' : 'Loading apps…'
                    : isDe
                      ? 'Die App-Liste konnte nicht geladen werden. Bitte lade die Seite neu.'
                      : "The app list couldn't be loaded. Please reload the page."}
                </p>
              </div>
            )}
            {filteredStoreApps.length === 0 && appsState === 'ready' && (
              <div className="lg:col-span-2 p-10 border-r border-b border-[var(--line)] bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[var(--fg-secondary)]">
                  {t.deploy.appDirectory.emptyFiltered}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAppSearch('');
                    setSelectedCategory('all');
                    setSelectedMinTier('all');
                  }}
                  className="vs-btn-secondary h-9 px-3.5 text-xs shrink-0"
                >
                  {t.deploy.appDirectory.resetFilters}
                </button>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--fg-muted)]">
            <p className="max-w-3xl leading-relaxed text-[var(--fg-faint)]">
              {t.deploy.appDirectory.licenseNotice}
            </p>
            <a
              href="mailto:opensource@vaultscope.de?subject=Add%20App%20to%20VaultScope%20OCD"
              className="shrink-0 font-medium text-[var(--fg)] hover:underline underline-offset-4 transition-colors"
            >
              {t.deploy.appDirectory.suggestApp}
            </a>
          </div>
        </div>
      </section>

      {/* What the dashboard looks like (real screenshots) */}
      <DashboardShowcase showcase={OCD_SHOWCASE} />

      {/* D. Infrastructure Capabilities — Unified Showcases */}
      <section className="py-20 lg:py-28 bg-[var(--bg-secondary)] border-b border-[var(--line)]">
        <div className="vs-container space-y-12">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-display-m text-[var(--fg)]">
              {t.deploy.capabilities.title}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {t.deploy.capabilities.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {t.deploy.capabilities.items.map((item) => {
              const meta = CAPABILITY_TELEMETRY[item.id] || {
                cornerCode: 'VaultScope OCD',
                cornerDetail: 'OCI Runtime',
                specs: [],
              };
              return (
                <InteractiveShowcase
                  key={item.id}
                  variant="layer"
                  title={item.title}
                  description={item.desc}
                  cornerCode={meta.cornerCode}
                  cornerDetail={meta.cornerDetail}
                  specItems={meta.specs}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* E & F. Managed Hosting Tiers & Fair Pricing */}
      <section
        id="plans"
        className="py-20 lg:py-28 bg-[var(--bg)] border-b border-[var(--line)]"
      >
        <div className="vs-container space-y-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <span className="vs-eyebrow block">{t.deploy.plans.eyebrow}</span>
              <h2 className="text-display-m text-[var(--fg)]">
                {t.deploy.plans.title}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {t.deploy.plans.subtitle}
              </p>
            </div>

            <div className="text-xs text-[var(--fg-faint)] font-mono shrink-0">
              {loading
                ? t.deploy.plans.loading
                : taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0
                  ? t.deploy.plans.vatExemptNote
                  : `${t.deploy.plans.vatInclPrefix} ${taxConfig.taxRatePercent}% VAT · ${t.deploy.plans.setupZero}`}
            </div>
          </div>

          {/* 3-Column Canonical OCD Tier Comparison */}
          <div
            id="ocd-tiers"
            className="grid grid-cols-1 lg:grid-cols-3 border-t border-l border-[var(--line)]"
          >
            {orderedTiers.tiers.map((tier) => (
              <div
                key={tier.key}
                data-ocd-tier={tier.key}
                className={`p-6 sm:p-8 border-r border-b border-[var(--line)] flex flex-col justify-between gap-8 transition-colors ${
                  tier.recommended ? 'bg-[var(--bg-elevated)]/40' : 'bg-[var(--bg)]'
                }`}
              >
                <div className="space-y-6">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--fg-secondary)]">
                        {tier.copy.badge}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-[var(--fg)] tracking-tight">
                      {tier.name}
                    </h3>

                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="font-mono text-3xl font-semibold text-[var(--fg)] tabular-nums">
                        €{tier.grossMonthly.toFixed(2)}
                      </span>
                      <span className="font-mono text-xs text-[var(--fg-faint)]">
                        {t.deploy.plans.perMonth}
                      </span>
                      {tier.netMonthly !== tier.grossMonthly && (
                        <span className="font-mono text-xs text-[var(--fg-faint)]">
                          (€{tier.netMonthly.toFixed(2)} {t.deploy.plans.netPerMonth})
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                      {tier.copy.summary}
                    </p>
                  </div>

                  <dl className="border-t border-[var(--line)] pt-5 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <dt className="shrink-0 text-[var(--fg-faint)]">{t.deploy.plans.cpuLabel}</dt>
                      <dd className="font-mono text-[var(--fg)] text-right">{tier.cpu}</dd>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <dt className="shrink-0 text-[var(--fg-faint)]">{t.deploy.plans.ramLabel}</dt>
                      <dd className="font-mono text-[var(--fg)] text-right">{tier.ram}</dd>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <dt className="shrink-0 text-[var(--fg-faint)]">{t.deploy.plans.storageLabel}</dt>
                      <dd className="font-mono text-[var(--fg)] text-right">{tier.storage}</dd>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <dt className="shrink-0 text-[var(--fg-faint)]">{t.deploy.plans.ingressLabel}</dt>
                      <dd className="font-mono text-[var(--fg-secondary)] text-right">
                        {t.deploy.plans.ingressValue}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="space-y-3 pt-2 border-t border-[var(--line)]">
                  <div className="text-xs text-[var(--fg-muted)]">{tier.copy.highlight}</div>
                  {tier.inStock ? (
                    <LocaleLink
                      to={tier.deployHref}
                      className={`w-full justify-between h-10 px-4 text-xs font-medium ${
                        tier.recommended ? 'vs-btn-primary' : 'vs-btn-secondary'
                      }`}
                    >
                      <span>
                        {t.deploy.plans.deploy} {tier.name.replace(/^OCD Container\s+/i, '')}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </LocaleLink>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="vs-btn-secondary w-full justify-center h-10 px-4 text-xs opacity-50 cursor-not-allowed"
                    >
                      {t.deploy.plans.outOfStock}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {orderedTiers.extras.length > 0 && (
            <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {orderedTiers.extras.map((plan) => (
                <div
                  key={plan.id}
                  className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center hover:bg-[var(--bg-hover)] transition-colors px-2 -mx-2"
                >
                  <div className="lg:col-span-5">
                    <h3 className="text-base font-semibold text-[var(--fg)] tracking-tight">
                      {plan.name}
                    </h3>
                    {plan.description && (
                      <p className="text-sm text-[var(--fg-secondary)] leading-relaxed mt-1">
                        {plan.description}
                      </p>
                    )}
                  </div>
                  <div className="lg:col-span-4 text-xs text-[var(--fg-muted)] space-y-1">
                    <div className="font-mono text-[13px] text-[var(--fg)]">
                      {[plan.cpu, plan.ram, plan.storage]
                        .filter((x) => x && x !== '—')
                        .join(' · ')}
                    </div>
                    <div className="text-[var(--fg-faint)]">{t.deploy.plans.freeSubdomain}</div>
                  </div>
                  <div className="lg:col-span-3 flex flex-wrap sm:flex-row lg:flex-col items-center lg:items-end justify-between gap-4">
                    <div className="lg:text-right">
                      <div className="font-mono text-2xl font-semibold text-[var(--fg)] tabular-nums">
                        €{plan.grossMonthly.toFixed(2)}
                      </div>
                      <div className="font-mono text-xs text-[var(--fg-faint)] tabular-nums">
                        €{plan.netMonthly.toFixed(2)} {t.deploy.plans.netPerMonth}
                      </div>
                    </div>
                    <LocaleLink
                      to={`/dashboard/new?product=${encodeURIComponent(plan.id)}`}
                      className="vs-btn-primary h-9 px-4 text-xs font-medium"
                    >
                      <span>{t.deploy.plans.deploy}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </LocaleLink>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <CatalogErrorState
              locale={locale}
              productLabel={t.deploy.plans.productLabel}
              error={error}
              onRetry={reload}
              fallbackHref="/company/contact/"
              fallbackLabel={t.common.getInTouch}
            />
          )}

          {/* Optional Account Domain Add-On (€1.99/mo) */}
          <div className="pt-2 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-1.5">
              <span className="vs-eyebrow block">
                {t.deploy.plans.domainAddonEyebrow}
              </span>
              <h3 className="text-lg font-semibold text-[var(--fg)] tracking-tight">
                {t.deploy.plans.domainAddonTitle}
              </h3>
              <p className="text-sm text-[var(--fg-secondary)] leading-relaxed max-w-2xl">
                {t.deploy.plans.domainAddonDesc}
              </p>
            </div>

            <div className="lg:col-span-4 lg:text-right">
              <div className="font-mono text-2xl font-semibold text-[var(--fg)] tabular-nums">
                €1.99
              </div>
              <div className="font-mono text-xs text-[var(--fg-faint)] mt-0.5">
                {t.deploy.plans.domainAddonPricePeriod}
              </div>
            </div>
          </div>

          {/* Fair Pricing Segment */}
          <div
            id="fair-pricing"
            className="pt-14 border-t border-[var(--line)] space-y-8"
          >
            <div className="max-w-2xl space-y-2.5">
              <span className="vs-eyebrow block">{t.deploy.plans.fairPricing.eyebrow}</span>
              <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--fg)]">
                {t.deploy.plans.fairPricing.title}
              </h3>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {t.deploy.plans.fairPricing.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[var(--line)]">
              {t.deploy.plans.fairPricing.items.map((item) => (
                <div
                  key={item.code}
                  className="p-6 border-r border-b border-[var(--line)] space-y-2.5"
                >
                  <div className="font-mono text-xs text-[var(--fg-faint)]">{item.code}</div>
                  <h4 className="text-sm font-semibold text-[var(--fg)] tracking-tight">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* G. Open-Source Submission */}
      <section className="py-20 lg:py-28 bg-[var(--bg)]">
        <div className="vs-container flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-display-m text-[var(--fg)]">
              {t.deploy.submission.title}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {t.deploy.submission.descPrefix}
              <a
                href="mailto:opensource@vaultscope.de"
                className="font-mono text-[var(--fg)] hover:underline underline-offset-4"
              >
                opensource@vaultscope.de
              </a>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a href="mailto:opensource@vaultscope.de?subject=Add%20App%20to%20VaultScope%20OCD">
              <Button variant="primary">opensource@vaultscope.de</Button>
            </a>
            <LocaleLink to="/company/contact/">
              <Button variant="outline">{t.common.getInTouch}</Button>
            </LocaleLink>
          </div>
        </div>
      </section>
    </div>
  );
}
export default Odp;
