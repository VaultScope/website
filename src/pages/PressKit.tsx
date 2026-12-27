import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileArchive,
  Mail,
  Palette,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import { PageHero, Button } from '../components/Shared';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../i18n';
import { LocaleLink } from '../i18n/LocaleLink';
import { buildUncompressedZip, type ZipEntryInput } from '../lib/zipBundle';
import { DEPLOY_BUTTONS, DEPLOY_BUTTON_ALT, buildDeployButtonSnippet } from '../lib/deployButton';

interface LogoAsset {
  id: string;
  filename: string;
  src: string;
  titleEn: string;
  titleDe: string;
  subtitleEn: string;
  subtitleDe: string;
  usageEn: string;
  usageDe: string;
  dimensions: string;
  format: string;
  defaultBackdrop: 'dark' | 'light' | 'grid';
  supportsBackdropSwitch?: boolean;
}

interface BrandColor {
  id: string;
  nameEn: string;
  nameDe: string;
  token: string;
  hex: string;
  rgb: string;
  roleEn: string;
  roleDe: string;
  lightText?: boolean;
  group: 'brand' | 'neutral';
}

const LOGO_ASSETS: LogoAsset[] = [
  {
    id: 'lockup-dark',
    filename: 'vaultscope-lockup-dark.png',
    src: '/logos/vaultscope-lockup-dark.png',
    titleEn: 'Primary Lockup — Dark Surface',
    titleDe: 'Primärer Schriftzug — Dunkler Hintergrund',
    subtitleEn: 'Mark + white wordmark on transparent canvas',
    subtitleDe: 'Bildmarke + weißer Schriftzug auf transparentem Hintergrund',
    usageEn: 'Use on dark backgrounds (#000000, #050505) and dark UI headers.',
    usageDe: 'Für dunkle Hintergründe (#000000, #050505) und Dark-Mode-Oberflächen.',
    dimensions: '1705 × 370 px',
    format: 'PNG · Transparent',
    defaultBackdrop: 'dark',
  },
  {
    id: 'lockup-light',
    filename: 'vaultscope-lockup-light.png',
    src: '/logos/vaultscope-lockup-light.png',
    titleEn: 'Primary Lockup — Light Surface',
    titleDe: 'Primärer Schriftzug — Heller Hintergrund',
    subtitleEn: 'Mark + obsidian wordmark on transparent canvas',
    subtitleDe: 'Bildmarke + dunkler Schriftzug auf transparentem Hintergrund',
    usageEn: 'Use on light backgrounds (#FFFFFF, #FAFAFA), print, and press documents.',
    usageDe: 'Für helle Hintergründe (#FFFFFF, #FAFAFA), Print und Presseunterlagen.',
    dimensions: '1705 × 370 px',
    format: 'PNG · Transparent',
    defaultBackdrop: 'light',
  },
  {
    id: 'mark',
    filename: 'vaultscope-mark.png',
    src: '/logos/vaultscope-mark.png',
    titleEn: 'Standalone Brand Mark',
    titleDe: 'Eigenständige Bildmarke',
    subtitleEn: 'Geometric VaultScope V emblem on transparent canvas',
    subtitleDe: 'Geometrisches VaultScope-V-Emblem auf transparentem Hintergrund',
    usageEn: 'Use for app icons, favicons, social avatars, and compact badges.',
    usageDe: 'Für App-Icons, Favicons, Social-Avatare und kompakte Kennzeichnungen.',
    dimensions: '1387 × 960 px',
    format: 'PNG · Transparent',
    defaultBackdrop: 'dark',
    supportsBackdropSwitch: true,
  },
];

const BRAND_COLORS: BrandColor[] = [
  // Group 1: Brand Violet & Interactive Accents
  {
    id: 'mark-violet',
    nameEn: 'Logo Mark Violet',
    nameDe: 'Logo-Violett',
    token: '--brand-mark',
    hex: '#3A01A9',
    rgb: '58, 1, 169',
    roleEn: 'Official geometric V logo mark fill',
    roleDe: 'Offizielle Primärfarbe der VaultScope-V-Bildmarke',
    lightText: true,
    group: 'brand',
  },
  {
    id: 'accent',
    nameEn: 'VaultScope Purple',
    nameDe: 'VaultScope-Violett (UI)',
    token: '--accent',
    hex: '#8152F5',
    rgb: '129, 82, 245',
    roleEn: 'Primary interactive accent, focus rings, and highlights',
    roleDe: 'Primärer UI-Akzent, Fokusrahmen und Hervorhebungen',
    lightText: true,
    group: 'brand',
  },
  {
    id: 'accent-hover',
    nameEn: 'Accent Hover',
    nameDe: 'Akzent Hover',
    token: '--accent-hover',
    hex: '#956FFF',
    rgb: '149, 111, 255',
    roleEn: 'Interactive hover state on dark surfaces',
    roleDe: 'Interaktiver Hover-Zustand auf dunklen Flächen',
    lightText: false,
    group: 'brand',
  },
  {
    id: 'accent-pressed',
    nameEn: 'Accent Pressed',
    nameDe: 'Akzent Aktiv',
    token: '--accent-pressed',
    hex: '#693BD0',
    rgb: '105, 59, 208',
    roleEn: 'Pressed state & high-contrast light-mode accent',
    roleDe: 'Aktiver Zustand & kontrastreicher Light-Mode-Akzent',
    lightText: true,
    group: 'brand',
  },
  {
    id: 'accent-bright',
    nameEn: 'Accent Bright',
    nameDe: 'Akzent Hell',
    token: '--accent-bright',
    hex: '#9D7BFF',
    rgb: '157, 123, 255',
    roleEn: 'High-contrast badge & eyebrow typography on black',
    roleDe: 'Kontraststarke Badges & Label-Typografie auf Schwarz',
    lightText: false,
    group: 'brand',
  },

  // Group 2: Editorial True-Black & Monochrome Palette
  {
    id: 'true-black',
    nameEn: 'True Black',
    nameDe: 'Reines Schwarz',
    token: '--bg',
    hex: '#000000',
    rgb: '0, 0, 0',
    roleEn: 'Primary dark-mode editorial canvas',
    roleDe: 'Primärer Dark-Mode-Hintergrund',
    lightText: true,
    group: 'neutral',
  },
  {
    id: 'obsidian-surface',
    nameEn: 'Obsidian Surface',
    nameDe: 'Obsidian-Fläche',
    token: '--bg-surface',
    hex: '#050505',
    rgb: '5, 5, 5',
    roleEn: 'Elevated cards, panels, and architectural sections',
    roleDe: 'Karten, Panels und strukturelle Oberflächen',
    lightText: true,
    group: 'neutral',
  },
  {
    id: 'hairline',
    nameEn: 'Structural Hairline',
    nameDe: 'Strukturlinie',
    token: '--line',
    hex: '#222222',
    rgb: '34, 34, 34',
    roleEn: '1px structural borders and grid dividers',
    roleDe: '1px-Rahmen und architektonische Trennlinien',
    lightText: true,
    group: 'neutral',
  },
  {
    id: 'primary-ink',
    nameEn: 'Editorial White',
    nameDe: 'Editorial Weiß',
    token: '--fg',
    hex: '#FAFAFA',
    rgb: '250, 250, 250',
    roleEn: 'Primary foreground ink on dark surfaces',
    roleDe: 'Primäre Textfarbe auf dunklen Hintergründen',
    lightText: false,
    group: 'neutral',
  },
  {
    id: 'muted-zinc',
    nameEn: 'Muted Zinc',
    nameDe: 'Gedämpftes Zink',
    token: '--fg-secondary',
    hex: '#A1A1AA',
    rgb: '161, 161, 170',
    roleEn: 'Secondary body copy and metadata captions',
    roleDe: 'Sekundärer Fließtext und Metadaten',
    lightText: false,
    group: 'neutral',
  },
  {
    id: 'pure-white',
    nameEn: 'Pure White',
    nameDe: 'Reines Weiß',
    token: '--bg-light',
    hex: '#FFFFFF',
    rgb: '255, 255, 255',
    roleEn: 'Light-mode canvas & dark lockup wordmark ink',
    roleDe: 'Light-Mode-Hintergrund & dunkler Lockup-Schriftzug',
    lightText: false,
    group: 'neutral',
  },
  {
    id: 'wordmark-ink',
    nameEn: 'Wordmark Obsidian',
    nameDe: 'Schriftzug Obsidian',
    token: '--wordmark-dark',
    hex: '#141418',
    rgb: '20, 20, 24',
    roleEn: 'Light-mode wordmark ink paired with Mark Violet',
    roleDe: 'Textfarbe des hellen Schriftzugs neben Logo-Violett',
    lightText: true,
    group: 'neutral',
  },
];

const CSS_TOKENS_SNIPPET = `:root {
  /* VaultScope Brand Violets */
  --vs-brand-mark: #3A01A9;
  --vs-accent: #8152F5;
  --vs-accent-hover: #956FFF;
  --vs-accent-pressed: #693BD0;
  --vs-accent-bright: #9D7BFF;

  /* VaultScope True-Black Editorial Neutrals */
  --vs-bg: #000000;
  --vs-bg-surface: #050505;
  --vs-line: #222222;
  --vs-fg: #FAFAFA;
  --vs-fg-secondary: #A1A1AA;
  --vs-white: #FFFFFF;
  --vs-wordmark-dark: #141418;
}`;

export const PressKit = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [markBackdrop, setMarkBackdrop] = useState<'dark' | 'light' | 'grid'>('dark');
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [deployButtonId, setDeployButtonId] = useState(DEPLOY_BUTTONS[0].id);
  const [deploySnippetFormat, setDeploySnippetFormat] = useState<'markdown' | 'html'>('markdown');
  const [deployLink, setDeployLink] = useState('');
  const deployButton = DEPLOY_BUTTONS.find((b) => b.id === deployButtonId) ?? DEPLOY_BUTTONS[0];
  const deploySnippet = buildDeployButtonSnippet(deployButton, deploySnippetFormat, deployLink);
  const deployLinkLooksWrong = deployLink.trim() !== '' && !/^https?:\/\//i.test(deployLink.trim());

  const handleCopy = async (key: string, text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Clipboard blocked in headless/restricted environment
    }
  };

  const handleDownloadAll = async () => {
    if (downloadingAll) return;
    setDownloadingAll(true);
    try {
      const encoder = new TextEncoder();
      const entries: ZipEntryInput[] = [];

      for (const asset of LOGO_ASSETS) {
        const res = await fetch(asset.src);
        if (!res.ok) throw new Error(`Failed to fetch ${asset.filename}`);
        const buf = new Uint8Array(await res.arrayBuffer());
        entries.push({ name: `logos/${asset.filename}`, data: buf });
      }

      const brandJson = JSON.stringify(
        {
          brand: 'VaultScope',
          slogan: "Beyond Today. Built For What's Next.",
          website: 'https://vaultscope.de',
          contact: 'administration@vaultscope.de',
          colors: BRAND_COLORS.map((c) => ({
            name: c.nameEn,
            token: c.token,
            hex: c.hex,
            rgb: `rgb(${c.rgb})`,
            role: c.roleEn,
          })),
          typography: {
            sans: ['Geist Sans', 'Inter', 'sans-serif'],
            mono: ['Geist Mono', 'JetBrains Mono', 'monospace'],
          },
        },
        null,
        2,
      );

      entries.push({
        name: 'brand-tokens.json',
        data: encoder.encode(brandJson),
      });
      entries.push({
        name: 'brand-tokens.css',
        data: encoder.encode(CSS_TOKENS_SNIPPET + '\n'),
      });
      entries.push({
        name: 'README.txt',
        data: encoder.encode(
          [
            'VaultScope Brand & Press Kit',
            '============================',
            '',
            'Official Slogan: "Beyond Today. Built For What\'s Next."',
            'Website: https://vaultscope.de',
            'Press & Media Contact: administration@vaultscope.de',
            '',
            'Included Logos:',
            '- logos/vaultscope-lockup-dark.png  (1705x370 PNG, transparent, for dark backgrounds)',
            '- logos/vaultscope-lockup-light.png (1705x370 PNG, transparent, for light backgrounds)',
            '- logos/vaultscope-mark.png         (1387x960 PNG, transparent, standalone V mark)',
            '',
            'Brand Colors:',
            '- Logo Mark Violet: #3A01A9',
            '- Brand Accent Purple: #8152F5',
            '- True Black Canvas: #000000',
            '- Pure White Canvas: #FFFFFF',
            '',
            'Usage:',
            'Please preserve aspect ratio, maintain clear space around the mark,',
            'and do not recolor, skew, or add drop shadows to VaultScope logos.',
            '',
          ].join('\n'),
        ),
      });

      const blob = buildUncompressedZip(entries);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'vaultscope-press-kit.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: open primary lockup if network fetch fails
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleDownloadJsonTokens = () => {
    const payload = JSON.stringify(
      {
        brand: 'VaultScope',
        slogan: "Beyond Today. Built For What's Next.",
        colors: BRAND_COLORS.map((c) => ({
          name: c.nameEn,
          token: c.token,
          hex: c.hex,
          rgb: `rgb(${c.rgb})`,
          role: c.roleEn,
        })),
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vaultscope-brand-colors.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const brandColors = BRAND_COLORS.filter((c) => c.group === 'brand');
  const neutralColors = BRAND_COLORS.filter((c) => c.group === 'neutral');

  const boilerplateShort = isDe
    ? 'VaultScope entwickelt und betreibt europäische Cloud-Infrastruktur, dedizierte Bare-Metal-Server, verschlüsselten SFTP-Speicher sowie Open-Source-Software aus Deutschland.'
    : 'VaultScope builds and operates European cloud infrastructure, dedicated bare-metal servers, encrypted SFTP storage, and open-source software engineered in Germany.';

  const boilerplateLong = isDe
    ? 'VaultScope verbindet souveräne europäische Rechenzentrums-Infrastruktur mit eigener Open-Source-Softwareentwicklung (darunter VAMOS, CAMOS und One-Click Deploy). Alle Dienste – von Cloud VPS und Bare-Metal-Root-Servern bis zu ZFS-basiertem SFTP-Storage – werden DSGVO-konform in Deutschland und der EU ohne Vendor-Lock-in betrieben.'
    : 'VaultScope brings together sovereign European datacentre infrastructure and open-source software engineering—including VAMOS, CAMOS, and One-Click Deploy (OCD). From Cloud VPS and bare-metal dedicated servers to ZFS-backed encrypted SFTP storage, VaultScope delivers transparent, GDPR-compliant infrastructure without vendor lock-in.';

  const doRules = isDe
    ? [
        'Verwenden Sie „vaultscope-lockup-dark.png“ ausschließlich auf dunklen Hintergründen.',
        'Verwenden Sie „vaultscope-lockup-light.png“ ausschließlich auf hellen Hintergründen.',
        'Halten Sie rund um das Logo mindestens die halbe Höhe der Bildmarke als Schutzraum frei.',
        'Nutzen Sie die unveränderten PNG-Dateien direkt aus diesem Presse-Kit.',
      ]
    : [
        'Use vaultscope-lockup-dark.png exclusively on dark backgrounds (#000000 / #050505).',
        'Use vaultscope-lockup-light.png exclusively on light backgrounds (#FFFFFF / #FAFAFA).',
        'Maintain clear space around all sides equal to at least half the height of the V mark.',
        'Scale proportionally using the official PNG assets provided in this kit.',
      ];

  const dontRules = isDe
    ? [
        'Verzerren, strecken, drehen oder kippen Sie Bildmarke und Schriftzug nicht.',
        'Ändern Sie nicht die Farben der Bildmarke (#3A01A9) oder fügen Sie Verläufe hinzu.',
        'Platzieren Sie keine Schlagschatten, Umrandungen oder Glüheffekte auf den Logos.',
        'Verwenden Sie keinen dunklen Schriftzug auf dunklem Grund oder weißen auf weißem Grund.',
      ]
    : [
        'Do not stretch, skew, rotate, or alter the spacing between the mark and wordmark.',
        'Do not recolor the geometric V mark (#3A01A9) or apply gradients and outlines.',
        'Do not add drop shadows, glow effects, or busy photographic textures directly behind the lockup.',
        'Do not place the dark lockup on light surfaces or the light lockup on dark surfaces.',
      ];

  const getStageClass = (mode: 'dark' | 'light' | 'grid') => {
    if (mode === 'dark') {
      return 'bg-[#000000] text-white';
    }
    if (mode === 'light') {
      return 'bg-[#FFFFFF] text-[#141418]';
    }
    return 'bg-[#18181B] text-white';
  };

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={isDe ? 'Presse-Kit & Markenrichtlinien' : 'Press Kit & Brand Assets'}
        description={
          isDe
            ? 'Offizielle VaultScope-Logos, Markenfarben (#3A01A9 & #8152F5), Typografie und Medien-Assets zum Download.'
            : 'Official VaultScope logos, brand color tokens (#3A01A9 & #8152F5), typography, and downloadable media assets.'
        }
        path="/company/press-kit"
      />

      {/* ─── HERO ─── */}
      <PageHero
        breadcrumbs={[
          { label: t.nav.company, href: '/company/about/' },
          { label: t.nav.pressKit },
        ]}
        title={
          isDe
            ? 'Offizielle Logos, Farben & Medien-Assets.'
            : 'Official Logos, Brand Colors & Press Assets.'
        }
        description={
          isDe
            ? 'Alles, was Redaktionen, Partner und Entwickler benötigen, um VaultScope konsistent und präzise darzustellen – direkt zum Herunterladen.'
            : 'Everything journalists, partners, and developers need to represent VaultScope accurately across editorial coverage, integrations, and events.'
        }
        align="left"
      >
        {/* Quick Press Summary Panel — Pure Page Surface inside Purple Band */}
        <div className="vs-surface-page rounded-[var(--radius-md)] vs-squircle ring-1 ring-[var(--line)] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <span className="text-[13px] font-semibold text-[var(--fg)]">
              {isDe ? 'Presse-Paket' : 'Press Bundle'}
            </span>
            <span className="text-xs text-[var(--fg-secondary)]">PNG, JSON, CSS</span>
          </div>
          <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
            {isDe
              ? 'Enthält alle drei hochauflösenden PNG-Logos, offizielle Farb-Tokens und Nutzungsrichtlinien in einem Archiv.'
              : 'Includes all three high-resolution transparent PNG logo files, color tokens, and brand guidelines in a single archive.'}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button
              variant="primary"
              size="md"
              onClick={handleDownloadAll}
              disabled={downloadingAll}
            >
              <FileArchive className="w-4 h-4" />
              <span>
                {downloadingAll
                  ? isDe
                    ? 'Wird gepackt…'
                    : 'Bundling…'
                  : isDe
                    ? 'Alle Assets (.zip)'
                    : 'Download All (.zip)'}
              </span>
            </Button>
            <a href="#colors" className="vs-link text-sm font-medium inline-flex items-center gap-1.5">
              <Palette className="w-4 h-4" aria-hidden="true" />
              <span>{isDe ? 'Markenfarben' : 'Brand Colors'}</span>
            </a>
          </div>
        </div>
      </PageHero>

      {/* ─── SECTION 1: DOWNLOADABLE LOGO ASSETS ─── */}
      <section id="assets" className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-display-m text-[var(--fg)]">
                {isDe ? 'Offizielle VaultScope-Logos' : 'Official VaultScope Logos'}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {isDe
                  ? 'Hochauflösende PNG-Dateien mit transparentem Hintergrund für dunkle und helle Umgebungen.'
                  : 'High-resolution PNG files with transparent backgrounds, engineered for crisp rendering on dark and light canvases.'}
              </p>
            </div>
            <Button
              variant="secondary"
              size="md"
              onClick={handleDownloadAll}
              disabled={downloadingAll}
            >
              <Download className="w-4 h-4" />
              <span>
                {isDe ? 'Komplettpaket (.zip)' : 'Download Full Pack (.zip)'}
              </span>
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {LOGO_ASSETS.map((asset) => {
              const backdrop = asset.supportsBackdropSwitch ? markBackdrop : asset.defaultBackdrop;
              const copyUrlKey = `url-${asset.id}`;
              const fullAssetUrl = `https://vaultscope.de${asset.src}`;

              return (
                <article
                  key={asset.id}
                  className="border border-[var(--line)] bg-[var(--bg-surface)] rounded-md overflow-hidden flex flex-col"
                >
                  {/* Visual Stage */}
                  <div
                    className={`relative h-56 flex items-center justify-center p-8 border-b border-[var(--line)] transition-colors ${getStageClass(backdrop)}`}
                    style={
                      backdrop === 'grid'
                        ? {
                            backgroundImage:
                              'linear-gradient(45deg, #27272A 25%, transparent 25%), linear-gradient(-45deg, #27272A 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #27272A 75%), linear-gradient(-45deg, transparent 75%, #27272A 75%)',
                            backgroundSize: '20px 20px',
                            backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                          }
                        : undefined
                    }
                  >
                    <img
                      src={asset.src}
                      alt={isDe ? asset.titleDe : asset.titleEn}
                      className="max-h-20 max-w-full w-auto object-contain select-none"
                    />

                    {/* Stage surface badge / switcher */}
                    <div className="absolute top-3 right-3 flex items-center gap-1">
                      {asset.supportsBackdropSwitch ? (
                        <div
                          role="group"
                          aria-label={isDe ? 'Vorschau-Hintergrund' : 'Preview surface'}
                          className="inline-flex items-center rounded border border-white/25 bg-black p-0.5 text-xs text-white"
                        >
                          {(['dark', 'light', 'grid'] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setMarkBackdrop(mode)}
                              className={`px-2 py-0.5 rounded-sm capitalize cursor-pointer transition-colors ${
                                markBackdrop === mode
                                  ? 'bg-white text-black font-medium'
                                  : 'text-white/75 hover:text-white'
                              }`}
                            >
                              {mode === 'grid' ? (isDe ? 'Raster' : 'Grid') : mode}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded text-xs border ${
                            backdrop === 'light'
                              ? 'bg-white border-black/20 text-[#09090B]'
                              : 'bg-black border-white/25 text-white'
                          }`}
                        >
                          {backdrop === 'light'
                            ? isDe
                              ? 'Heller Grund'
                              : 'Light canvas'
                            : isDe
                              ? 'Dunkler Grund'
                              : 'Dark canvas'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Metadata & Actions */}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-[var(--fg)] tracking-tight">
                          {isDe ? asset.titleDe : asset.titleEn}
                        </h3>
                      </div>
                      <p className="text-xs text-[var(--fg-faint)]">
                        {isDe ? asset.subtitleDe : asset.subtitleEn}
                      </p>
                      <p className="text-sm text-[var(--fg-secondary)] leading-relaxed pt-1">
                        {isDe ? asset.usageDe : asset.usageEn}
                      </p>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-[var(--line)]">
                      <div className="flex items-center justify-between text-xs font-mono text-[var(--fg-faint)]">
                        <span>{asset.dimensions}</span>
                        <span>{asset.format}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={asset.src}
                          download={asset.filename}
                          className="vs-btn-primary flex-1 justify-center text-xs py-2"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{isDe ? 'PNG laden' : 'Download PNG'}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopy(copyUrlKey, fullAssetUrl)}
                          className="vs-btn-secondary px-3 py-2 text-xs"
                          title={isDe ? 'Asset-URL kopieren' : 'Copy asset URL'}
                          aria-label={isDe ? `${asset.filename} URL kopieren` : `Copy ${asset.filename} URL`}
                        >
                          {copiedId === copyUrlKey ? (
                            <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── SECTION 1b: DEPLOY BUTTON FOR READMES ─── */}
      <section id="deploy-button" className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="max-w-2xl space-y-2.5 mb-12">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? '„Deploy on OCD“-Button für Ihr README' : '"Deploy on OCD" button for your README'}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Zeigen Sie in Ihrem Projekt, dass es auf VaultScope One-Click Deploy läuft. Button wählen, Snippet kopieren, in Ihr README einfügen. Der Link bleibt leer, damit Sie ihn auf Ihre eigene Seite setzen können.'
                : 'Show that your project runs on VaultScope One-Click Deploy. Pick a button, copy the snippet and paste it into your README. The link is left empty so you can point it wherever you want.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Button picker + live preview */}
            <div className="border border-[var(--line)] bg-[var(--bg-surface)] rounded-md overflow-hidden flex flex-col">
              <div
                className={`h-48 flex items-center justify-center p-8 border-b border-[var(--line)] ${getStageClass(deployButton.backdrop)}`}
              >
                <img
                  src={deployButton.src}
                  srcSet={`${deployButton.src2x} 2x`}
                  alt={DEPLOY_BUTTON_ALT}
                  height={40}
                  className="h-10 w-auto select-none"
                />
              </div>
              <fieldset className="p-6 space-y-3">
                <legend className="text-sm font-semibold text-[var(--fg)] mb-3">
                  {isDe ? 'Button wählen' : 'Choose a button'}
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DEPLOY_BUTTONS.map((button) => {
                    const selected = button.id === deployButton.id;
                    return (
                      <label
                        key={button.id}
                        className={`flex flex-col gap-2 rounded-md border p-3 cursor-pointer transition-colors ${
                          selected
                            ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                            : 'border-[var(--line)] hover:border-[var(--fg-faint)]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="deploy-button"
                          value={button.id}
                          checked={selected}
                          onChange={() => setDeployButtonId(button.id)}
                          className="sr-only"
                        />
                        <span className={`flex items-center justify-center rounded h-14 p-2 ${getStageClass(button.backdrop)}`}>
                          <img src={button.src} srcSet={`${button.src2x} 2x`} alt="" className="h-8 w-auto" />
                        </span>
                        <span className="text-xs text-[var(--fg-secondary)]">{isDe ? button.labelDe : button.labelEn}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            {/* Snippet */}
            <div className="border border-[var(--line)] bg-[var(--bg-surface)] rounded-md p-6 flex flex-col gap-5">
              <div
                role="group"
                aria-label={isDe ? 'Snippet-Format' : 'Snippet format'}
                className="inline-flex self-start items-center rounded border border-[var(--line)] p-0.5 text-xs"
              >
                {(['markdown', 'html'] as const).map((format) => (
                  <button
                    key={format}
                    type="button"
                    aria-pressed={deploySnippetFormat === format}
                    onClick={() => setDeploySnippetFormat(format)}
                    className={`px-3 py-1 rounded-sm cursor-pointer transition-colors ${
                      deploySnippetFormat === format
                        ? 'bg-[var(--fg)] text-[var(--bg)] font-medium'
                        : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {format === 'markdown' ? 'Markdown' : 'HTML'}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="deploy-button-link" className="text-sm font-medium text-[var(--fg)]">
                  {isDe ? 'Link (optional)' : 'Link (optional)'}
                </label>
                <input
                  id="deploy-button-link"
                  type="url"
                  inputMode="url"
                  value={deployLink}
                  onChange={(e) => setDeployLink(e.target.value)}
                  placeholder="https://"
                  className="vs-input w-full"
                  aria-describedby="deploy-button-link-help"
                />
                <p id="deploy-button-link-help" className="text-xs text-[var(--fg-faint)]">
                  {deployLinkLooksWrong
                    ? isDe
                      ? 'Der Link sollte mit https:// beginnen.'
                      : 'The link should start with https://.'
                    : isDe
                      ? 'Leer lassen und später im README eintragen, oder hier Ihren eigenen Link einfügen.'
                      : 'Leave it empty and fill it in later in your README, or paste your own link here.'}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--fg)]">
                    {deploySnippetFormat === 'markdown' ? 'README.md' : 'HTML'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('deploy-snippet', deploySnippet)}
                    className="vs-btn-secondary px-3 py-1.5 text-xs"
                  >
                    {copiedId === 'deploy-snippet' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedId === 'deploy-snippet'
                        ? isDe
                          ? 'Kopiert'
                          : 'Copied'
                        : isDe
                          ? 'Snippet kopieren'
                          : 'Copy snippet'}
                    </span>
                  </button>
                </div>
                <pre
                  data-testid="deploy-button-snippet"
                  className="rounded-md border border-[var(--line)] bg-[var(--bg)] p-4 text-xs font-mono text-[var(--fg)] whitespace-pre-wrap break-all"
                >
                  {deploySnippet}
                </pre>
                <p className="text-xs text-[var(--fg-faint)]">
                  {deploySnippetFormat === 'markdown'
                    ? isDe
                      ? 'Funktioniert überall, wo Markdown gerendert wird. Der Button erscheint 40 px hoch.'
                      : 'Works anywhere Markdown is rendered. The button shows 40 px tall.'
                    : isDe
                      ? 'Nutzt die doppelt aufgelöste Datei, damit der Button auf hochauflösenden Displays scharf bleibt.'
                      : 'Uses the double-resolution file, so the button stays sharp on high-density screens.'}
                </p>
                <a
                  href={deployButton.original}
                  download
                  className="vs-link text-xs inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isDe ? 'Original-PNG in voller Auflösung' : 'Full-resolution original PNG'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 2: BRAND COLORS ─── */}
      <section id="colors" className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-display-m text-[var(--fg)]">
                {isDe ? 'Offizielle Markenfarben' : 'Official Brand Colors'}
              </h2>
              <p className="text-body-m text-[var(--fg-secondary)]">
                {isDe
                  ? 'VaultScope kombiniert eine tiefviolette Markenidentität (#3A01A9 & #8152F5) mit einer kompromisslosen Schwarz-Weiß-Architektur. Klicken Sie auf einen Wert zum Kopieren.'
                  : 'VaultScope pairs a signature violet identity (#3A01A9 & #8152F5) with a restrained true-black and white architectural palette. Click any value to copy.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleCopy('css-tokens', CSS_TOKENS_SNIPPET)}
              >
                {copiedId === 'css-tokens' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'css-tokens' ? (isDe ? 'CSS kopiert' : 'Copied CSS') : 'Copy CSS Tokens'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleDownloadJsonTokens}>
                <Download className="w-3.5 h-3.5" />
                <span>tokens.json</span>
              </Button>
            </div>
          </div>

          {/* Brand Violet Group */}
          <div className="mb-12">
            <h3 className="text-sm font-medium text-[var(--fg)] mb-4">
              {isDe ? 'Marken-Violett & Interaktive Akzente' : 'Signature Violets & Interactive Accents'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-t border-l border-[var(--line)]">
              {brandColors.map((color) => (
                <ColorSwatchCard
                  key={color.id}
                  color={color}
                  isDe={isDe}
                  copiedId={copiedId}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          </div>

          {/* True-Black & Neutral Palette Group */}
          <div>
            <h3 className="text-sm font-medium text-[var(--fg)] mb-4">
              {isDe ? 'True-Black-Flächen & Monochrom-Skala' : 'True-Black Surfaces & Monochrome Scale'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[var(--line)]">
              {neutralColors.map((color) => (
                <ColorSwatchCard
                  key={color.id}
                  color={color}
                  isDe={isDe}
                  copiedId={copiedId}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 3: TYPOGRAPHY & BOILERPLATE ─── */}
      <section id="typography" className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="mb-12 max-w-2xl">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Schriften, Slogan & Kurzbeschreibungen' : 'Typeface, Slogan & Copy'}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
            {/* Sans Specimen */}
            <div className="border border-[var(--line)] bg-[var(--bg-surface)] rounded-md p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-[var(--fg-faint)] mb-4">
                  <span>PRIMARY SANS / DISPLAY</span>
                  <span>Geist Sans · Inter</span>
                </div>
                <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--fg)] mb-3">
                  Aa Bb Cc 0123456789
                </p>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                  {isDe
                    ? 'Verwendet für Überschriften, Navigation und Benutzeroberflächen mit enger Laufweite (-0.038em bei Display-Größen).'
                    : 'Used across headings, editorial copy, and product UI with tight architectural tracking (-0.038em on display scales).'}
                </p>
              </div>
              <div className="pt-4 border-t border-[var(--line)] text-xs font-mono text-[var(--fg-faint)]">
                font-family: &apos;Geist Sans&apos;, &apos;Inter&apos;, sans-serif
              </div>
            </div>

            {/* Mono Specimen */}
            <div className="border border-[var(--line)] bg-[var(--bg-surface)] rounded-md p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-[var(--fg-faint)] mb-4">
                  <span>TECHNICAL MONOSPACE</span>
                  <span>Geist Mono · JetBrains Mono</span>
                </div>
                <p className="font-mono text-2xl sm:text-3xl font-medium tracking-tight text-[var(--fg)] mb-3">
                  01 / #3A01A9 · 10 Gbps
                </p>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
                  {isDe
                    ? 'Verwendet für Hardwarespezifikationen, Hex-Farbcodes, API-Endpunkte und Infrastruktur-Telemetrie.'
                    : 'Used for hardware specifications, hex color codes, API endpoints, and infrastructure telemetry.'}
                </p>
              </div>
              <div className="pt-4 border-t border-[var(--line)] text-xs font-mono text-[var(--fg-faint)]">
                font-family: &apos;Geist Mono&apos;, &apos;JetBrains Mono&apos;, monospace
              </div>
            </div>
          </div>

          {/* Slogan + Boilerplate */}
          <div className="grid grid-cols-1 lg:grid-cols-3 border-t border-l border-[var(--line)]">
            <div className="p-7 border-r border-b border-[var(--line)] flex flex-col justify-between gap-4">
              <div>
                <span className="font-mono text-xs text-[var(--fg-faint)] block mb-2">
                  {isDe ? 'OFFIZIELLER SLOGAN' : 'OFFICIAL SLOGAN'}
                </span>
                <p className="text-lg font-semibold text-[var(--fg)] tracking-tight">
                  Beyond Today. Built For What&apos;s Next.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('slogan', "Beyond Today. Built For What's Next.")}
                className="vs-btn-secondary self-start text-xs py-1.5 px-3"
              >
                {copiedId === 'slogan' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'slogan' ? (isDe ? 'Kopiert' : 'Copied') : isDe ? 'Kopieren' : 'Copy'}</span>
              </button>
            </div>

            <div className="p-7 border-r border-b border-[var(--line)] flex flex-col justify-between gap-4">
              <div>
                <span className="font-mono text-xs text-[var(--fg-faint)] block mb-2">
                  {isDe ? 'KURZPROFIL (1 SATZ)' : 'SHORT DESCRIPTION'}
                </span>
                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                  {boilerplateShort}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('bp-short', boilerplateShort)}
                className="vs-btn-secondary self-start text-xs py-1.5 px-3"
              >
                {copiedId === 'bp-short' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'bp-short' ? (isDe ? 'Kopiert' : 'Copied') : isDe ? 'Kopieren' : 'Copy'}</span>
              </button>
            </div>

            <div className="p-7 border-r border-b border-[var(--line)] flex flex-col justify-between gap-4">
              <div>
                <span className="font-mono text-xs text-[var(--fg-faint)] block mb-2">
                  {isDe ? 'PRESSETEXT (BOILERPLATE)' : 'PRESS BOILERPLATE'}
                </span>
                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                  {boilerplateLong}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('bp-long', boilerplateLong)}
                className="vs-btn-secondary self-start text-xs py-1.5 px-3"
              >
                {copiedId === 'bp-long' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'bp-long' ? (isDe ? 'Kopiert' : 'Copied') : isDe ? 'Kopieren' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 4: USAGE GUIDELINES ─── */}
      <section id="guidelines" className="py-20 lg:py-28 border-b border-[var(--line)]">
        <div className="vs-container">
          <div className="mb-12 max-w-2xl space-y-2.5">
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Richtlinien zur Verwendung' : 'Usage Guidelines'}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Bitte beachten Sie diese Grundregeln bei der Einbindung unserer Marken-Assets in Artikeln, Vorträgen oder Partner-Integrationen.'
                : 'Follow these core rules when placing VaultScope brand assets in editorial coverage, presentations, or partner integrations.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[var(--line)]">
            <div className="p-8 lg:p-10 border-r border-b border-[var(--line)] space-y-4">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ok)]">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isDe ? 'Richtig (Do)' : 'Do'}</span>
              </div>
              <ul className="space-y-3 text-sm text-[var(--fg-secondary)] leading-relaxed">
                {doRules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[var(--ok)] shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-8 lg:p-10 border-r border-b border-[var(--line)] space-y-4">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--err)]">
                <XCircle className="w-4 h-4" />
                <span>{isDe ? 'Vermeiden (Don’t)' : 'Don’t'}</span>
              </div>
              <ul className="space-y-3 text-sm text-[var(--fg-secondary)] leading-relaxed">
                {dontRules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2.5">
                    <XCircle className="w-4 h-4 text-[var(--err)] shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 5: MEDIA CONTACT CTA ─── */}
      <section className="py-16 lg:py-24">
        <div className="vs-container flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-display-m text-[var(--fg)] mb-2">
              {isDe ? 'Presse- & Markenanfragen' : 'Press & Brand Inquiries'}
            </h2>
            <p className="text-body-m text-[var(--fg-muted)] max-w-[56ch]">
              {isDe
                ? 'Benötigen Sie zusätzliche Formate, hochauflösende Produkt-Screenshots oder ein Interview mit dem Engineering-Team?'
                : 'Need additional vector formats, product screenshots, or an interview with our engineering team?'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href="mailto:administration@vaultscope.de?subject=Press%20%26%20Brand%20Inquiry"
              className="vs-btn-primary inline-flex items-center gap-2"
            >
              <Mail className="w-4 h-4" />
              <span>administration@vaultscope.de</span>
            </a>
            <LocaleLink
              to="/company/contact/"
              className="vs-btn-secondary inline-flex items-center gap-2"
            >
              <span>{isDe ? 'Kontaktseite' : 'Contact Page'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </LocaleLink>
          </div>
        </div>
      </section>
    </div>
  );
};

function ColorSwatchCard({
  color,
  isDe,
  copiedId,
  onCopy,
}: {
  color: BrandColor;
  isDe: boolean;
  copiedId: string | null;
  onCopy: (key: string, value: string) => void;
}) {
  const hexKey = `hex-${color.id}`;
  const rgbKey = `rgb-${color.id}`;

  return (
    <div className="border-r border-b border-[var(--line)] bg-[var(--bg)] flex flex-col justify-between">
      <div>
        <div
          className="h-24 w-full p-3.5 flex items-end justify-between border-b border-[var(--line)]"
          style={{ backgroundColor: color.hex }}
        >
          <span
            className={`font-mono text-xs px-1.5 py-0.5 rounded ${
              color.lightText
                ? 'bg-black/70 text-white'
                : 'bg-white/90 text-[#09090B]'
            }`}
          >
            {color.token}
          </span>
        </div>

        <div className="p-4 space-y-1.5">
          <h4 className="text-sm font-semibold text-[var(--fg)] tracking-tight">
            {isDe ? color.nameDe : color.nameEn}
          </h4>
          <p className="text-xs text-[var(--fg-faint)] leading-relaxed">
            {isDe ? color.roleDe : color.roleEn}
          </p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 space-y-1.5">
        <button
          type="button"
          onClick={() => onCopy(hexKey, color.hex)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg-surface)] hover:border-[var(--line-strong)] transition-colors text-xs font-mono text-[var(--fg)] cursor-pointer"
        >
          <span>{color.hex}</span>
          {copiedId === hexKey ? (
            <Check className="w-3 h-3 text-[var(--ok)]" />
          ) : (
            <Copy className="w-3 h-3 text-[var(--fg-faint)]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onCopy(rgbKey, `rgb(${color.rgb})`)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded border border-[var(--line-control)] bg-[var(--bg-input)] hover:border-[var(--fg)] transition-colors text-xs font-mono text-[var(--fg-secondary)] cursor-pointer"
        >
          <span>rgb({color.rgb})</span>
          {copiedId === rgbKey ? (
            <Check className="w-3 h-3 text-[var(--ok)]" />
          ) : (
            <Copy className="w-3 h-3 text-[var(--fg-faint)]" />
          )}
        </button>
      </div>
    </div>
  );
}

export default PressKit;
