/**
 * VaultScope SEO / OpenGraph Image Generator
 * Composites centered route path (/[page] without domain), responsive title,
 * and concise description onto public/assets/seo/seo-template.png (1672x941).
 *
 * Usage:
 *   node scripts/render-seo-card.mjs --test --out-dir ./tmp/seo-previews --width 1200
 *   node scripts/render-seo-card.mjs --title "Cloud VPS" --desc "..." --eyebrow "/infrastructure/cloud" --out ./out.png --width 1200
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

// Open black field sits safely between top padding (84) and bottom logos (y=776+)
const SAFE_TOP_Y = 84;
const SAFE_BOTTOM_Y = 736;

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
 * Strips redundant site suffix from HTML titles since the VAULTSCOPE mark is already on the template.
 */
export function cleanCardTitle(rawTitle) {
  return String(rawTitle || 'VaultScope')
    .replace(/\s*[—|-]\s*VaultScope(?:\s+(?:Docs|Documentation|Blog))?$/i, '')
    .trim() || 'VaultScope';
}

/**
 * Normalizes a route path so the eyebrow strictly shows `/[page]` without any domain.
 */
export function formatRouteEyebrow(routePath) {
  const raw = String(routePath || '/').trim();
  if (!raw || raw === '/') return '/';
  const withoutDomain = raw.replace(/^https?:\/\/[^/]+/i, '');
  const prefixed = withoutDomain.startsWith('/') ? withoutDomain : `/${withoutDomain}`;
  return prefixed.length > 1 ? prefixed.replace(/\/+$/, '') : '/';
}

/**
 * Maps a storefront route path to its static OpenGraph PNG path under /seo/.
 * Root maps to /seo/home.png so it stays clean alongside nested routes.
 */
export function routeToSeoImagePath(routePath) {
  const clean = formatRouteEyebrow(routePath).split(/[?#]/)[0];
  if (!clean || clean === '/') return '/seo/home.png';
  const safeSegments = clean
    .replace(/^\/+/, '')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .map((seg) => seg.replace(/[^a-zA-Z0-9._-]/g, '-'));
  if (safeSegments.length === 0) return '/seo/home.png';
  return `/seo/${safeSegments.join('/')}.png`;
}

/**
 * Wraps plain text into lines by approximate character count so SVG <text> stays bounded.
 */
function wrapText(text, maxCharsPerLine, maxLines) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const words = clean.split(' ');
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;

    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word.slice(0, maxCharsPerLine - 1) + '…');
        current = '';
      }
      if (lines.length === maxLines) {
        const last = lines[maxLines - 1];
        if (!last.endsWith('…')) {
          lines[maxLines - 1] =
            last.length > maxCharsPerLine - 1
              ? last.slice(0, maxCharsPerLine - 2).trimEnd() + '…'
              : last + '…';
        }
        return lines;
      }
    }
  }

  if (current) {
    if (lines.length < maxLines) {
      lines.push(current);
    } else if (lines.length === maxLines) {
      const last = lines[maxLines - 1];
      if (!last.endsWith('…')) {
        lines[maxLines - 1] =
          last.length > maxCharsPerLine - 1
            ? last.slice(0, maxCharsPerLine - 2).trimEnd() + '…'
            : last + '…';
      }
    }
  }

  return lines;
}

function pickTitleMetrics(title) {
  const len = title.trim().length;
  if (len <= 20) {
    return { fontSize: 96, lineHeight: 108, letterSpacing: -2.4, maxChars: 24, maxLines: 2 };
  }
  if (len <= 36) {
    return { fontSize: 78, lineHeight: 88, letterSpacing: -2.0, maxChars: 28, maxLines: 2 };
  }
  if (len <= 56) {
    return { fontSize: 64, lineHeight: 74, letterSpacing: -1.5, maxChars: 34, maxLines: 3 };
  }
  return { fontSize: 54, lineHeight: 64, letterSpacing: -1.2, maxChars: 40, maxLines: 3 };
}

function buildOverlaySvg({ title, description, eyebrow, badge }) {
  const displayTitle = cleanCardTitle(title);
  const titleMetrics = pickTitleMetrics(displayTitle);
  const titleLines = wrapText(displayTitle, titleMetrics.maxChars, titleMetrics.maxLines);

  const descFontSize = 30;
  const descLineHeight = 44;
  const descLines = wrapText(description, 64, 2);

  const routeText = eyebrow ? formatRouteEyebrow(eyebrow) : '';
  const pillHeight = routeText ? 42 : 0;
  const gapAfterPill = routeText ? 34 : 0;
  const titleBlockH = titleLines.length * titleMetrics.lineHeight;
  const gapAfterTitle = descLines.length > 0 ? 28 : 0;
  const descBlockH = descLines.length * descLineHeight;

  const totalBlockH = pillHeight + gapAfterPill + titleBlockH + gapAfterTitle + descBlockH;
  const startY = Math.max(SAFE_TOP_Y, Math.round((SAFE_TOP_Y + SAFE_BOTTOM_Y - totalBlockH) / 2));

  const parts = [];
  let cursorY = startY;

  if (routeText) {
    const labelStr = badge ? `${routeText}  ·  ${badge}` : routeText;
    const pillW = Math.max(120, Math.min(1200, Math.round(labelStr.length * 14.2 + 56)));
    const pillX = CENTER_X - Math.round(pillW / 2);
    parts.push(
      `<rect x="${pillX}" y="${cursorY}" width="${pillW}" height="${pillHeight}" rx="21" fill="#8152F5" fill-opacity="0.12" stroke="#8152F5" stroke-opacity="0.45" stroke-width="1.2" />`,
    );
    parts.push(
      `<text x="${CENTER_X}" y="${cursorY + 28}" text-anchor="middle" font-family="'JetBrains Mono', 'DejaVu Sans Mono', Consolas, monospace" font-size="21" font-weight="500" letter-spacing="0.4" fill="#C4B5FD">${escapeXml(labelStr)}</text>`,
    );
    cursorY += pillHeight + gapAfterPill;
  }

  for (let i = 0; i < titleLines.length; i++) {
    const lineY = cursorY + Math.round(titleMetrics.fontSize * 0.86) + i * titleMetrics.lineHeight;
    parts.push(
      `<text x="${CENTER_X}" y="${lineY}" text-anchor="middle" font-family="'Inter', 'Segoe UI', Arial, sans-serif" font-size="${titleMetrics.fontSize}" font-weight="600" letter-spacing="${titleMetrics.letterSpacing}" fill="#FAFAFA">${escapeXml(titleLines[i])}</text>`,
    );
  }

  cursorY += titleBlockH + gapAfterTitle;

  for (let i = 0; i < descLines.length; i++) {
    const lineY = cursorY + Math.round(descFontSize * 0.86) + i * descLineHeight;
    parts.push(
      `<text x="${CENTER_X}" y="${lineY}" text-anchor="middle" font-family="'Inter', 'Segoe UI', Arial, sans-serif" font-size="${descFontSize}" font-weight="400" fill="#A1A1AA">${escapeXml(descLines[i])}</text>`,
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
  width = 1200,
}) {
  const svg = buildOverlaySvg({ title, description, eyebrow, badge });
  const tplBuf = getTemplateBuffer(templatePath);

  // Composite at full template resolution first, then resize cleanly to avoid mismatch errors
  const compositedBuf = await sharp(tplBuf)
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png()
    .toBuffer();

  let finalPipeline = sharp(compositedBuf);
  if (width && width !== CANVAS_W) {
    finalPipeline = finalPipeline.resize({ width });
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await finalPipeline.png({ compressionLevel: 9 }).toFile(outPath);

  const finalWidth = width || CANVAS_W;
  const finalHeight = width ? Math.round((width * CANVAS_H) / CANVAS_W) : CANVAS_H;
  return { outPath, width: finalWidth, height: finalHeight };
}

const TEST_CASES = [
  {
    file: '01-home.png',
    eyebrow: '/',
    title: 'Infrastructure and Software, Engineered Together',
    description: 'Cloud VPS, Dedicated Servers, and managed open-source containers on sovereign European infrastructure.',
  },
  {
    file: '02-deploy.png',
    eyebrow: '/deploy',
    title: 'One-Click Container Deploy (€2.49–€9.99/mo)',
    description: 'Deploy 102+ open-source apps on Falkenstein containers or export portable compose stacks with *.vaultscope.dev TLS.',
  },
  {
    file: '03-dedicated.png',
    eyebrow: '/infrastructure/dedicated',
    title: 'Dedicated Bare-Metal Servers',
    description: 'Single-tenant physical hardware with NVMe storage and automated DDoS mitigation in European datacenters.',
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
    const res = await renderSeoCard({
      title: args.title,
      description: args.desc || '',
      eyebrow: args.eyebrow || '/',
      badge: args.badge || '',
      outPath,
      width: args.width ? Number(args.width) : 1200,
    });
    console.log(`✓ Generated SEO image (${res.width}x${res.height}) → ${res.outPath}`);
  } else {
    console.log('Usage:');
    console.log('  node scripts/render-seo-card.mjs --test [--out-dir ./seo-test-output] [--width 1200]');
    console.log('  node scripts/render-seo-card.mjs --title "Title" --desc "Description" [--eyebrow "/deploy"] --out ./card.png');
  }
}
