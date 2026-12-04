/**
 * VaultScope SEO / OpenGraph Image Generator
 * Composites centered route pill (/[page] without domain), balanced headline,
 * and clean description onto public/assets/seo/seo-template.png (1672x941 -> 1200x675).
 *
 * Usage:
 *   node scripts/render-seo-card.mjs --test --out-dir ./tmp/seo-previews --width 1200
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_TEMPLATE = path.join(ROOT_DIR, 'public', 'assets', 'seo', 'seo-template.png');

const CANVAS_W = 1672;
const CANVAS_H = 941;
const CENTER_X = Math.round(CANVAS_W / 2);

// Open black field sits safely between top margin and bottom-left V / bottom-right VAULTSCOPE logos
const SAFE_TOP_Y = 76;
const SAFE_BOTTOM_Y = 732;

const TRAILING_STOP_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'into', 'of', 'on', 'or', 'the', 'to', 'via', 'with',
  'am', 'an', 'auf', 'aus', 'bei', 'der', 'die', 'das', 'ein', 'eine', 'einer', 'für', 'im', 'in', 'mit', 'nach',
  'oder', 'über', 'um', 'und', 'von', 'vor', 'zu', 'zum', 'zur',
]);

const cachedTemplates = new Map();

function getTemplateBuffer(templatePath) {
  let buf = cachedTemplates.get(templatePath);
  if (!buf) {
    buf = fs.readFileSync(templatePath);
    cachedTemplates.set(templatePath, buf);
  }
  return buf;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Strips raw URLs, Markdown formatting, HTML entities, and unsupported color emojis
 * so librsvg renders crisp, predictable vector typography cleanly.
 */
export function sanitizeCardText(raw) {
  let s = String(raw || '');
  // Strip disallowed XML 1.0 control characters while preserving tabs/newlines before normalization
  s = [...s]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
    })
    .join('');
  s = s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

  // Markdown links [label](url) -> label
  s = s.replace(/\[([^\]]+)\]\((?:https?:\/\/|\/)[^)]+\)/gi, '$1');
  // Parenthesized raw URLs "(https://...)" or "— https://..."
  s = s.replace(/\s*\(\s*https?:\/\/[^)\s]+\s*\)/gi, '');
  s = s.replace(/\s*[—–-]\s*https?:\/\/\S+/gi, '');
  s = s.replace(/\bhttps?:\/\/\S+/gi, '');
  // Paired Markdown emphasis / code spans (preserves technical wildcards like *.vaultscope.dev)
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '$1');
  s = s.replace(/__([^_\n]+)__/g, '$1');
  s = s.replace(/(^|[\s(>])\*([^*\n]+)\*(?=[\s.,!?;:)<]|$)/g, '$1$2');
  s = s.replace(/`([^`\n]+)`/g, '$1');
  // Strip emoji codepoints that Debian sans fonts render poorly or missing-box
  s = s.replace(/[\uFE0E\uFE0F\u200D]/g, '').replace(/[\u{1F000}-\u{1FAFF}]/gu, '');

  return s.replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
}

/**
 * Strips redundant site prefix/suffix from titles because VAULTSCOPE appears on the template.
 */
export function cleanCardTitle(rawTitle) {
  let s = sanitizeCardText(rawTitle || 'VaultScope');
  s = s.replace(
    /\s*[—–-]\s*VaultScope(?:\s+(?:Docs|Documentation|Blog|Infrastructure\s*&\s*Software))?$/i,
    '',
  );
  s = s.replace(/^VaultScope\s*[—–-]\s+/i, '');
  return s.trim() || 'VaultScope';
}

export function cleanCardDescription(rawDesc) {
  return sanitizeCardText(rawDesc || '');
}

/**
 * Normalizes a route path so the eyebrow pill strictly shows `/[page]` without domain,
 * bounded to a comfortable length so mega-long blog slugs never bloat the pill.
 */
export function formatRouteEyebrow(routePath, maxLength = 46) {
  const raw = String(routePath || '/').trim();
  if (!raw || raw === '/') return '/';
  const withoutDomain = raw.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0];
  const prefixed = withoutDomain.startsWith('/') ? withoutDomain : `/${withoutDomain}`;
  const clean = prefixed.length > 1 ? prefixed.replace(/\/+$/, '') : '/';
  if (clean.length <= maxLength) return clean;
  const trimmed = clean.slice(0, maxLength - 1).replace(/[-/_]+$/, '');
  return `${trimmed}…`;
}

/**
 * Maps a storefront route path to its static OpenGraph PNG path under /seo/.
 * Root maps to /seo/home.png so it stays clean alongside nested routes.
 */
export function routeToSeoImagePath(routePath) {
  const clean = String(routePath || '/')
    .trim()
    .replace(/^https?:\/\/[^/]+/i, '')
    .split(/[?#]/)[0];
  const normalized = clean.length > 1 ? clean.replace(/\/+$/, '') : clean || '/';
  if (!normalized || normalized === '/') return '/seo/home.png';
  const safeSegments = normalized
    .replace(/^\/+/, '')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .map((seg) => seg.replace(/[^a-zA-Z0-9._-]/g, '-'));
  if (safeSegments.length === 0) return '/seo/home.png';
  return `/seo/${safeSegments.join('/')}.png`;
}

/**
 * Estimates proportional Inter pixel width cleanly across narrow/wide glyphs.
 */
function estimateTextPx(text, fontSize, weightScale = 1) {
  let units = 0;
  for (const ch of text) {
    if ('iltfjI.,:;\'!| '.includes(ch)) units += 0.31;
    else if ('()-/\\[]'.includes(ch)) units += 0.36;
    else if ('mwWM@%€&'.includes(ch)) units += 0.86;
    else if (ch >= 'A' && ch <= 'Z') units += 0.68;
    else if (ch >= '0' && ch <= '9') units += 0.56;
    else units += 0.52;
  }
  return units * fontSize * weightScale;
}

function finalizeTruncatedLine(lineStr) {
  const words = lineStr.replace(/[,:;—–-]+$/, '').trim().split(/\s+/);
  while (words.length > 2 && TRAILING_STOP_WORDS.has(words[words.length - 1].toLowerCase())) {
    words.pop();
  }
  const clean = words.join(' ').replace(/[,:;—–-]+$/, '').trim();
  return clean.endsWith('…') ? clean : `${clean}…`;
}

function wrapByPixelWidth(text, fontSize, maxWidthPx, maxLines, weightScale = 1) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return { lines: [], truncated: false };

  const words = clean.split(' ');
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextPx(candidate, fontSize, weightScale) <= maxWidthPx) {
      current = candidate;
    } else if (current) {
      lines.push(current);
      if (lines.length === maxLines) {
        lines[maxLines - 1] = finalizeTruncatedLine(lines[maxLines - 1]);
        return { lines, truncated: true };
      }
      current = word;
    } else {
      // Single ultra-long word/hyphen-token: hard-fit cleanly
      let slice = '';
      for (const ch of word) {
        if (estimateTextPx(`${slice}${ch}…`, fontSize, weightScale) > maxWidthPx && slice.length > 2) {
          break;
        }
        slice += ch;
      }
      lines.push(`${slice}…`);
      return { lines, truncated: true };
    }
  }

  if (current) {
    if (lines.length < maxLines) {
      lines.push(current);
    } else {
      lines[maxLines - 1] = finalizeTruncatedLine(lines[maxLines - 1]);
      return { lines, truncated: true };
    }
  }

  return { lines, truncated: false };
}

/**
 * Balances 2-line headlines so words distribute evenly instead of leaving an orphan word.
 */
function balanceTwoLineSplit(text, fontSize, maxWidthPx, weightScale = 1.04) {
  const words = text.split(' ').filter(Boolean);
  if (words.length < 3 || words.length > 16) return null;

  let bestSplit = null;
  let bestDiff = Infinity;

  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const w1 = estimateTextPx(l1, fontSize, weightScale);
    const w2 = estimateTextPx(l2, fontSize, weightScale);
    if (w1 <= maxWidthPx && w2 <= maxWidthPx) {
      const diff = Math.abs(w1 - w2);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestSplit = [l1, l2];
      }
    }
  }
  return bestSplit;
}

function layoutTitle(displayTitle) {
  const candidates = [
    { fontSize: 78, lineHeight: 90, letterSpacing: -2.0, maxLines: 2, maxWidth: 1240 },
    { fontSize: 66, lineHeight: 78, letterSpacing: -1.6, maxLines: 2, maxWidth: 1260 },
    { fontSize: 58, lineHeight: 70, letterSpacing: -1.3, maxLines: 3, maxWidth: 1280 },
    { fontSize: 50, lineHeight: 62, letterSpacing: -1.0, maxLines: 3, maxWidth: 1280 },
  ];

  for (const cfg of candidates) {
    const singlePx = estimateTextPx(displayTitle, cfg.fontSize, 1.05);
    if (singlePx <= cfg.maxWidth) {
      return { ...cfg, lines: [displayTitle] };
    }
    const balanced = balanceTwoLineSplit(displayTitle, cfg.fontSize, cfg.maxWidth, 1.05);
    if (balanced) {
      return { ...cfg, lines: balanced };
    }
    const wrapped = wrapByPixelWidth(displayTitle, cfg.fontSize, cfg.maxWidth, cfg.maxLines, 1.05);
    if (!wrapped.truncated) {
      return { ...cfg, lines: wrapped.lines };
    }
  }

  const fallback = candidates[candidates.length - 1];
  const wrapped = wrapByPixelWidth(displayTitle, fallback.fontSize, fallback.maxWidth, 3, 1.05);
  return { ...fallback, lines: wrapped.lines };
}

function buildOverlaySvg({ title, description, eyebrow, badge }) {
  const displayTitle = cleanCardTitle(title);
  const titleLayout = layoutTitle(displayTitle);

  const cleanDesc = cleanCardDescription(description);
  const descFontSize = 31;
  const descLineHeight = 46;
  const descWrapped = wrapByPixelWidth(cleanDesc, descFontSize, 1140, 3, 1.0);
  const descLines = descWrapped.lines;

  const routeText = eyebrow ? formatRouteEyebrow(eyebrow) : '';
  const pillLabel = badge ? `${routeText}  ·  ${sanitizeCardText(badge)}` : routeText;
  const pillHeight = routeText ? 48 : 0;
  const gapAfterPill = routeText ? 38 : 0;
  const titleBlockH = titleLayout.lines.length * titleLayout.lineHeight;
  const gapAfterTitle = descLines.length > 0 ? 30 : 0;
  const descBlockH = descLines.length * descLineHeight;

  const totalBlockH = pillHeight + gapAfterPill + titleBlockH + gapAfterTitle + descBlockH;
  const startY = Math.max(SAFE_TOP_Y, Math.round((SAFE_TOP_Y + SAFE_BOTTOM_Y - totalBlockH) / 2));
  const glowCenterY = Math.round(startY + totalBlockH * 0.45);

  const parts = [
    `<defs>
      <radialGradient id="vs-seo-aura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#8152F5" stop-opacity="0.22" />
        <stop offset="45%" stop-color="#693BD0" stop-opacity="0.09" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="vs-pill-border" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#8152F5" stop-opacity="0.40" />
        <stop offset="50%" stop-color="#C4B5FD" stop-opacity="0.72" />
        <stop offset="100%" stop-color="#8152F5" stop-opacity="0.40" />
      </linearGradient>
    </defs>`,
    `<ellipse cx="${CENTER_X}" cy="${glowCenterY}" rx="740" ry="370" fill="url(#vs-seo-aura)" />`,
  ];

  let cursorY = startY;

  if (routeText) {
    // JetBrains Mono at 22px averages ~13.3px per char
    const pillW = Math.max(136, Math.min(1120, Math.round(pillLabel.length * 13.4 + 64)));
    const pillX = CENTER_X - Math.round(pillW / 2);
    parts.push(
      `<rect x="${pillX}" y="${cursorY}" width="${pillW}" height="${pillHeight}" rx="24" fill="#100B1E" fill-opacity="0.92" stroke="url(#vs-pill-border)" stroke-width="1.35" />`,
    );
    parts.push(
      `<text x="${CENTER_X}" y="${cursorY + 31}" text-anchor="middle" font-family="'JetBrains Mono', 'DejaVu Sans Mono', Consolas, monospace" font-size="22" font-weight="500" letter-spacing="0.2" fill="#DDD6FE">${escapeXml(pillLabel)}</text>`,
    );
    cursorY += pillHeight + gapAfterPill;
  }

  for (let i = 0; i < titleLayout.lines.length; i++) {
    const lineY =
      cursorY + Math.round(titleLayout.fontSize * 0.86) + i * titleLayout.lineHeight;
    parts.push(
      `<text x="${CENTER_X}" y="${lineY}" text-anchor="middle" font-family="'Inter', 'Segoe UI', Arial, sans-serif" font-size="${titleLayout.fontSize}" font-weight="700" letter-spacing="${titleLayout.letterSpacing}" fill="#FAFAFA">${escapeXml(titleLayout.lines[i])}</text>`,
    );
  }

  cursorY += titleBlockH + gapAfterTitle;

  for (let i = 0; i < descLines.length; i++) {
    const lineY = cursorY + Math.round(descFontSize * 0.86) + i * descLineHeight;
    parts.push(
      `<text x="${CENTER_X}" y="${lineY}" text-anchor="middle" font-family="'Inter', 'Segoe UI', Arial, sans-serif" font-size="${descFontSize}" font-weight="400" fill="#B4B4C2">${escapeXml(descLines[i])}</text>`,
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_W}" height="${CANVAS_H}" viewBox="0 0 ${CANVAS_W} ${CANVAS_H}">
  ${parts.join('\n  ')}
</svg>`;
}

export async function renderSeoCard({
  title,
  description = '',
  eyebrow = '/',
  badge = '',
  templatePath = DEFAULT_TEMPLATE,
  outPath,
  outBuffer = false,
  width = 1200,
}) {
  const svg = buildOverlaySvg({ title, description, eyebrow, badge });
  const tplBuf = getTemplateBuffer(templatePath);

  // Composite onto 1672x941 template cleanly into raw pixels first (avoids double PNG encode)
  const { data: rawData, info } = await sharp(tplBuf)
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .raw()
    .toBuffer({ resolveWithObject: true });

  let pipeline = sharp(rawData, {
    raw: { width: info.width, height: info.height, channels: info.channels },
  });
  if (width && width !== CANVAS_W) {
    pipeline = pipeline.resize({ width });
  }

  const finalWidth = width || CANVAS_W;
  const finalHeight = width ? Math.round((width * CANVAS_H) / CANVAS_W) : CANVAS_H;

  if (outBuffer || !outPath) {
    const buffer = await pipeline.png({ compressionLevel: 8 }).toBuffer();
    if (outPath) {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, buffer);
    }
    return { buffer, outPath: outPath || null, width: finalWidth, height: finalHeight };
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await pipeline.png({ compressionLevel: 9 }).toFile(outPath);
  return { buffer: null, outPath, width: finalWidth, height: finalHeight };
}

const TEST_CASES = [
  {
    file: '01-home.png',
    eyebrow: '/',
    title: 'VaultScope — Infrastructure and Software, Engineered Together',
    description:
      'VaultScope builds Cloud VPS, Dedicated Servers, and software on transparent, open-source infrastructure in Europe.',
  },
  {
    file: '02-deploy.png',
    eyebrow: '/deploy',
    title: 'VaultScope OCD — One-Click Container Deploy (€2.49–€9.99/mo)',
    description:
      'Deploy 102+ open-source apps and 32 verified Pelican runtimes on European containers in Falkenstein with *.vaultscope.dev TLS.',
  },
  {
    file: '03-mcp-no-url.png',
    eyebrow: '/docs/customer/mcp',
    title: 'VaultScope MCP Server Guide — https://mcp.vaultscope.dev/mcp',
    description:
      'Connect AI assistants and IDE agents to VaultScope over Streamable HTTP (https://mcp.vaultscope.dev/mcp) or local stdio under GNU AGPL-3.0-only.',
  },
  {
    file: '04-long-blog-de.png',
    eyebrow: '/de/resources/blog/vaultscope-expands-european-infrastructure-dashboard-capabilities-security',
    title: 'VaultScope Expands European Infrastructure, Dashboard Capabilities & Security — VaultScope Blog',
    description:
      'We’re planning *everything* new: [Dedicated Servers](https://vaultscope.de/infrastructure/dedicated) in Amsterdam, billing improvements, and Art. 28 GDPR compliance.',
  },
];

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith('--')) continue;
    const name = key.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      args[name] = true;
    } else {
      args[name] = next;
      i++;
    }
  }
  return args;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const args = parseArgs(process.argv.slice(2));

  if (args.test) {
    const outDir = path.resolve(args['out-dir'] || path.join(ROOT_DIR, 'seo-test-output'));
    const width = args.width ? Number(args.width) : 1200;
    for (const tc of TEST_CASES) {
      const res = await renderSeoCard({
        ...tc,
        outPath: path.join(outDir, tc.file),
        width,
      });
      console.log(`✓ Generated ${tc.file} (${res.width}x${res.height}) → ${res.outPath}`);
    }
  } else if (args.title) {
    const outPath = path.resolve(args.out || path.join(ROOT_DIR, 'seo-card.png'));
    const width = args.width ? Number(args.width) : 1200;
    const res = await renderSeoCard({
      title: args.title,
      description: args.desc || args.description || '',
      eyebrow: args.eyebrow || '/',
      badge: args.badge || '',
      outPath,
      width,
    });
    console.log(`✓ Generated ${res.outPath} (${res.width}x${res.height})`);
  } else {
    console.log('Usage:');
    console.log('  node scripts/render-seo-card.mjs --test --out-dir ./tmp/seo --width 1200');
    console.log('  node scripts/render-seo-card.mjs --title "..." --desc "..." --eyebrow "/deploy" --out ./card.png');
  }
}
