import { useState, type CSSProperties } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { PageHero } from '../components/Shared';
import { Band, Btn, Field, Section, Seg, Px } from '../components/site';
import { SeoHead } from '../components/SeoHead';
import { useLanguage } from '../i18n';
import { buildUncompressedZip, type ZipEntryInput } from '../lib/zipBundle';
import { DEPLOY_BUTTONS, buildDeployButtonSnippet } from '../lib/deployButton';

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

  const zip = downloadingAll ? (isDe ? 'Wird gepackt…' : 'Bundling…') : isDe ? 'Alle Assets (.zip)' : 'Download All (.zip)';
  const copyBtn = (key: string, text: string, label = isDe ? 'Kopieren' : 'Copy', done = isDe ? 'Kopiert' : 'Copied') => (
    <Btn soft small className="gap-2 w-fit" onClick={() => handleCopy(key, text)}>
      {copiedId === key ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
      <span aria-live="polite">{copiedId === key ? done : label}</span>
    </Btn>
  );

  return (
    <>
      <SeoHead
        title={isDe ? 'Presse-Kit & Markenrichtlinien' : 'Press Kit & Brand Assets'}
        description={
          isDe
            ? 'Offizielle VaultScope-Logos, Markenfarben (#3A01A9 & #8152F5), Typografie und Medien-Assets zum Download.'
            : 'Official VaultScope logos, brand color tokens (#3A01A9 & #8152F5), typography, and downloadable media assets.'
        }
        path="/company/press-kit"
      />

      <PageHero
        breadcrumbs={[{ label: t.nav.company, href: '/company/about/' }, { label: t.nav.pressKit }]}
        title={isDe ? 'Offizielle Logos, Farben & Medien-Assets.' : 'Official Logos, Brand Colors & Press Assets.'}
        description={
          isDe
            ? 'Für Redaktionen, Partner und Entwickler: Logos, Farbwerte, Schriften und fertige Texte zum Herunterladen und Kopieren.'
            : 'For journalists, partners and developers: logos, colour values, typefaces and ready-made copy to download or paste.'
        }
      >
        <div className="s-panel">
          <h2 className="s-h3">{isDe ? 'Presse-Paket' : 'Press bundle'}</h2>
          <p className="s-dim mt-1">
            {isDe ? 'Alle drei Logos als PNG, die Farbwerte als JSON und CSS und die Richtlinien in einem Archiv.' : 'All three logos as PNG, the colours as JSON and CSS, and the guidelines in one archive.'}
          </p>
          <div className="s-btns">
            <Btn onClick={handleDownloadAll} disabled={downloadingAll}>{zip}</Btn>
          </div>
        </div>
      </PageHero>

      <Section
        id="assets"
        title={isDe ? 'Offizielle VaultScope-Logos' : 'Official VaultScope logos'}
        text={isDe ? 'PNG-Dateien mit transparentem Hintergrund, für dunkle und für helle Flächen.' : 'PNG files with a transparent background, for dark and for light surfaces.'}
      >
        <div className="grid lg:grid-cols-3 gap-x-3 gap-y-9">
          {LOGO_ASSETS.map((asset) => {
            const backdrop = asset.supportsBackdropSwitch ? markBackdrop : asset.defaultBackdrop;
            const urlKey = `url-${asset.id}`;
            return (
              <article key={asset.id} className="flex flex-col">
                <div className={`relative h-60 grid place-items-center p-8 rounded-[var(--radius-xl)] ${STAGE[backdrop]}`} style={backdrop === 'grid' ? CHECKER : undefined}>
                  <img src={asset.src} alt={isDe ? asset.titleDe : asset.titleEn} className="max-h-20 max-w-full w-auto object-contain select-none" />
                  {asset.supportsBackdropSwitch && (
                    <div role="group" aria-label={isDe ? 'Vorschau-Hintergrund' : 'Preview surface'} className="absolute bottom-3 inline-flex rounded-full bg-[#242428] p-1 text-[14px] text-white">
                      {(['dark', 'light', 'grid'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={markBackdrop === mode}
                          onClick={() => setMarkBackdrop(mode)}
                          className={`px-3.5 py-1 rounded-full cursor-pointer transition-colors ${markBackdrop === mode ? 'bg-white text-black font-medium' : 'text-white/80 hover:text-white'}`}
                        >
                          {{ dark: isDe ? 'Dunkel' : 'Dark', light: isDe ? 'Hell' : 'Light', grid: isDe ? 'Raster' : 'Grid' }[mode]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="px-3 pt-5 flex-1 flex flex-col">
                  <h3 className="s-h3">{(isDe ? asset.titleDe : asset.titleEn).replace(' — ', ', ')}</h3>
                  <p className="s-dim mt-1">{isDe ? asset.usageDe : asset.usageEn}</p>
                  <p className="s-note mt-2">{asset.dimensions}, {isDe ? 'PNG, transparent' : 'transparent PNG'}</p>
                  <div className="flex flex-wrap gap-2 mt-auto pt-4">
                    <a href={asset.src} download={asset.filename} className="vs-btn-primary s-btn small"><Px>{isDe ? 'PNG laden' : 'Download PNG'}</Px></a>
                    {copyBtn(urlKey, `https://vaultscope.de${asset.src}`, isDe ? 'URL kopieren' : 'Copy URL')}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Section>

      <Section
        id="deploy-button"
        title={isDe ? '„Deploy on OCD“-Button für Ihr README' : '“Deploy on OCD” button for your README'}
        text={
          isDe
            ? 'Zeigen Sie, dass Ihr Projekt auf VaultScope One-Click Deploy läuft: Button wählen, Snippet kopieren, ins README einfügen.'
            : 'Show that your project runs on VaultScope One-Click Deploy: pick a button, copy the snippet, paste it into your README.'
        }
      >
        <div className="grid lg:grid-cols-2 gap-x-14 gap-y-8 items-start">
          <fieldset>
            <legend className="s-h3 mb-3">{isDe ? 'Button wählen' : 'Choose a button'}</legend>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {DEPLOY_BUTTONS.map((button) => (
                <label
                  key={button.id}
                  className="rounded-[28px] bg-[var(--panel)] p-2 pb-3 text-center text-[15px] cursor-pointer outline-2 outline-transparent hover:bg-[var(--soft)] has-checked:outline-[var(--link)] has-focus-visible:outline-[var(--fg)] transition-colors"
                >
                  <input type="radio" name="deploy-button" value={button.id} checked={button.id === deployButton.id} onChange={() => setDeployButtonId(button.id)} className="sr-only" />
                  <span className={`grid place-items-center rounded-[20px] h-24 p-3 mb-2.5 ${STAGE[button.backdrop]}`}>
                    <img src={button.src} srcSet={`${button.src2x} 2x`} alt="" className="h-10 w-auto" />
                  </span>
                  {isDe ? button.labelDe : button.labelEn}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Seg
                label={isDe ? 'Snippet-Format' : 'Snippet format'}
                value={deploySnippetFormat}
                onChange={setDeploySnippetFormat}
                items={[['markdown', 'Markdown'], ['html', 'HTML']]}
              />
              {copyBtn('deploy-snippet', deploySnippet, isDe ? 'Snippet kopieren' : 'Copy snippet')}
            </div>
            <pre data-testid="deploy-button-snippet" className="bg-[var(--panel)] px-7 py-6 text-[14px] leading-relaxed font-mono whitespace-pre-wrap break-all">{deploySnippet}</pre>
            <Field label="Link (optional)">
              <input id="deploy-button-link" type="url" inputMode="url" value={deployLink} onChange={(e) => setDeployLink(e.target.value)} placeholder="https://" className="vs-input" aria-describedby="deploy-button-link-help" />
            </Field>
            <p id="deploy-button-link-help" className="s-note px-5 -mt-2.5">
              {deployLinkLooksWrong
                ? isDe ? 'Der Link sollte mit https:// beginnen.' : 'The link should start with https://.'
                : isDe ? 'Ihre eigene Adresse. Sie können sie auch später im README eintragen.' : 'Your own address. You can also fill it in later in your README.'}
            </p>
            <a href={deployButton.original} download className="s-link w-fit">{isDe ? 'Original-PNG in voller Auflösung' : 'Full-resolution original PNG'}</a>
          </div>
        </div>
      </Section>

      <Section
        id="colors"
        title={isDe ? 'Offizielle Markenfarben' : 'Official brand colors'}
        text={isDe ? 'Klicken Sie auf einen Wert, um ihn zu kopieren.' : 'Click a value to copy it.'}
        aside={
          <div className="flex flex-wrap gap-2">
            {copyBtn('css-tokens', CSS_TOKENS_SNIPPET, isDe ? 'CSS-Tokens kopieren' : 'Copy CSS tokens')}
            <Btn soft small onClick={handleDownloadJsonTokens}>{isDe ? 'tokens.json laden' : 'Download tokens.json'}</Btn>
          </div>
        }
      >
        {(
          [
            ['brand', isDe ? 'Violett und Akzente' : 'Violets and accents'],
            ['neutral', isDe ? 'Schwarz, Weiß und Grau' : 'Black, white and grey'],
          ] as const
        ).map(([group, name]) => (
          <div key={group} className="mt-9 first:mt-0">
            <h3 className="s-h3 mb-4">{name}</h3>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-x-3 gap-y-7">
              {BRAND_COLORS.filter((color) => color.group === group).map((color) => (
                <Swatch key={color.id} color={color} isDe={isDe} copiedId={copiedId} onCopy={handleCopy} />
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section id="typography" title={isDe ? 'Schriften, Slogan & Kurzbeschreibungen' : 'Typefaces, slogan & copy'}>
        <div className="grid lg:grid-cols-2 gap-3 mb-10">
          <div className="s-panel">
            <p className="text-[clamp(28px,3.4vw,44px)] font-semibold tracking-tight leading-tight">Aa Bb Cc 0123456789</p>
            <h3 className="s-h3 mt-5">Geist Sans, Inter</h3>
            <p className="s-dim mt-1">{isDe ? 'Für Überschriften, Fließtext, Navigation und Oberflächen.' : 'For headings, body text, navigation and user interfaces.'}</p>
            <code className="s-note block mt-3 font-mono">font-family: &apos;Geist Sans&apos;, &apos;Inter&apos;, sans-serif</code>
          </div>
          <div className="s-panel">
            <p className="font-mono text-[clamp(24px,3vw,40px)] font-medium tracking-tight leading-tight">#3A01A9 10 Gbps</p>
            <h3 className="s-h3 mt-5">Geist Mono, JetBrains Mono</h3>
            <p className="s-dim mt-1">{isDe ? 'Für Code, Hex-Farbwerte und API-Endpunkte.' : 'For code, hex colour values and API endpoints.'}</p>
            <code className="s-note block mt-3 font-mono">font-family: &apos;Geist Mono&apos;, &apos;JetBrains Mono&apos;, monospace</code>
          </div>
        </div>
        <div className="s-cols" style={{ '--col': '300px' } as CSSProperties}>
          {[
            ['slogan', isDe ? 'Slogan' : 'Slogan', "Beyond Today. Built For What's Next."],
            ['bp-short', isDe ? 'Kurzprofil in einem Satz' : 'One-sentence description', boilerplateShort],
            ['bp-long', isDe ? 'Pressetext' : 'Press boilerplate', boilerplateLong],
          ].map(([key, name, text]) => (
            <div key={key} className="flex flex-col">
              <h3>{name}</h3>
              <p className="mb-4">{text}</p>
              {copyBtn(key, text)}
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="guidelines"
        title={isDe ? 'Richtlinien zur Verwendung' : 'Usage guidelines'}
        text={isDe ? 'Für Artikel, Vorträge und Partner-Integrationen.' : 'For articles, talks and partner integrations.'}
      >
        <div className="grid md:grid-cols-2 gap-x-14 gap-y-8">
          {(
            [
              [isDe ? 'Richtig' : 'Do', doRules, Check, 'text-[var(--ok)]'],
              [isDe ? 'Bitte vermeiden' : 'Don’t', dontRules, X, 'text-[var(--err)]'],
            ] as const
          ).map(([name, rules, Icon, color]) => (
            <div key={name}>
              <h3 className="s-h3 mb-3">{name}</h3>
              <ul className="grid gap-3">
                {rules.map((rule) => (
                  <li key={rule} className="flex items-start gap-3 s-dim">
                    <Icon className={`w-[18px] h-[18px] shrink-0 mt-[3px] ${color}`} aria-hidden="true" />
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <Band
          title={isDe ? 'Presse- und Markenanfragen' : 'Press and brand inquiries'}
          text={
            isDe
              ? 'Sie brauchen andere Formate, Produkt-Screenshots oder ein Gespräch mit dem Team? Schreiben Sie an administration@vaultscope.de.'
              : 'Need other formats, product screenshots or a conversation with the team? Write to administration@vaultscope.de.'
          }
        >
          <Btn href="mailto:administration@vaultscope.de?subject=Press%20%26%20Brand%20Inquiry">{isDe ? 'E-Mail schreiben' : 'Write an email'}</Btn>
          <Btn soft href="/company/contact/">{isDe ? 'Kontaktseite' : 'Contact page'}</Btn>
        </Band>
      </Section>
    </>
  );
};

/** What a logo or button is shown on. */
const STAGE = {
  dark: 'bg-black text-white ring-1 ring-inset ring-[var(--line)]',
  light: 'bg-white text-[#141418] ring-1 ring-inset ring-[var(--line)]',
  grid: 'bg-[#18181B] text-white',
};

const CHECKER: CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, #27272A 25%, transparent 25%), linear-gradient(-45deg, #27272A 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #27272A 75%), linear-gradient(-45deg, transparent 75%, #27272A 75%)',
  backgroundSize: '20px 20px',
  backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
};

function Swatch({ color, isDe, copiedId, onCopy }: { color: BrandColor; isDe: boolean; copiedId: string | null; onCopy: (key: string, value: string) => void }) {
  return (
    <div>
      <div className="h-28 rounded-[28px] ring-1 ring-inset ring-[var(--line)]" style={{ backgroundColor: color.hex }} />
      <div className="px-2 pt-3">
        <h4 className="font-semibold">{isDe ? color.nameDe : color.nameEn}</h4>
        <p className="s-note">{isDe ? color.roleDe : color.roleEn}</p>
        <div className="grid justify-items-start gap-0.5 mt-2 font-mono text-[14px]">
          {[
            [`hex-${color.id}`, color.hex],
            [`rgb-${color.id}`, `rgb(${color.rgb})`],
          ].map(([key, value]) => (
            <button key={key} type="button" onClick={() => onCopy(key, value)} className="group inline-flex items-center gap-2 -mx-2 px-2 py-1 rounded-full hover:bg-[var(--soft)] cursor-pointer transition-colors">
              {value}
              {copiedId === key ? <Check className="w-3.5 h-3.5 text-[var(--ok)]" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5 text-[var(--fg-secondary)]" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default PressKit;
