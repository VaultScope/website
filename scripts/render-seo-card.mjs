/**
 * VaultScope SEO / OpenGraph Image Generator & Layout Tester
 * Composites dynamic eyebrow, responsive title, and concise description
 * onto public/assets/seo/seo-template.png (1672x941) for Discord/Twitter embeds.
 *
 * Usage:
 *   node scripts/render-seo-card.mjs --test --out-dir ./tmp/seo-previews
 *   node scripts/render-seo-card.mjs --title "Cloud VPS" --desc "..." --eyebrow "VAULTSCOPE.DE / INFRASTRUCTURE" --out ./out.png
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

// Safe content zone cleanly aligned with bottom-left V (x=50) and above bottom-right wordmark (y=816..888)
const PAD_X = 96;
const SAFE_BOTTOM_Y = 710;

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Wraps plain text into lines by approximate character width so SVG <text> stays cleanly bounded.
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
        // Single long token fallback
        lines.push(word.slice(0, maxCharsPerLine - 1) + '…');
        current = '';
      }
      if (lines.length === maxLines) {
        // Append ellipsis to last line if words remain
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

/**
 * Selects typographic scale dynamically based on title length ("small", "medium", "big", "xl").
 */
function pickTitleMetrics(title) {
  const len = title.trim().length;

  if (len <= 18) {
    return { fontSize: 114, lineHeight: 120, letterSpacing: -3.2, maxChars: 24, maxLines: 2 };
  }
  if (len <= 34) {
    return { fontSize: 96, lineHeight: 104, letterSpacing: -2.6, maxChars: 29, maxLines: 2 };
  }
  if (len <= 58) {
    return { fontSize: 78, lineHeight: 88, letterSpacing: -2.0, maxChars: 36, maxLines: 3 };
  }
  return { fontSize: 64, lineHeight: 74, letterSpacing: -1.6, maxChars: 42, maxLines: 3 };
}

function buildOverlaySvg({ title, description, eyebrow, badge }) {
  const titleMetrics = pickTitleMetrics(title);
  const titleLines = wrapText(title, titleMetrics.maxChars, titleMetrics.maxLines);

  const descFontSize = 34;
  const descLineHeight = 49;
  const descLines = wrapText(description, 76, 3);

  const eyebrowHeight = eyebrow ? 46 : 0;
  const gapAfterEyebrow = eyebrow ? 28 : 0;
  const titleBlockH = titleLines.length * titleMetrics.lineHeight;
  const gapAfterTitle = descLines.length > 0 ? 34 : 0;
  const descBlockH = descLines.length * descLineHeight;

  const totalBlockH = eyebrowHeight + gapAfterEyebrow + titleBlockH + gapAfterTitle + descBlockH;

  // Vertically center within the upper open field (y: 80 .. SAFE_BOTTOM_Y), biased slightly upward
  const startY = Math.max(115, Math.round((SAFE_BOTTOM_Y - totalBlockH) / 2) + 28);

  const parts = [];

  // Subtle architectural hairline divider above footer logos (aligned with bottom logos at x=50..1622)
  parts.push(
    `<line x1="50" y1="776" x2="${CANVAS_W - 50}" y2="776" stroke="#1E1E22" stroke-width="1" />`,
  );

  let cursorY = startY;

  if (eyebrow) {
    const eyebrowText = escapeXml(eyebrow.toUpperCase());
    parts.push(`<rect x="${PAD_X}" y="${cursorY + 6}" width="10" height="10" fill="#8152F5" />`);
    parts.push(
      `<text x="${PAD_X + 24}" y="${cursorY + 18}" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="20" font-weight="400" letter-spacing="2.5" fill="#A1A1AA">${eyebrowText}</text>`,
    );

    if (badge) {
      const badgeLabel = escapeXml(badge);
      const badgeW = Math.max(66, badge.length * 12 + 28);
      const badgeX = CANVAS_W - PAD_X - badgeW;
      parts.push(
        `<rect x="${badgeX}" y="${cursorY - 2}" width="${badgeW}" height="30" rx="15" fill="#8152F5" fill-opacity="0.14" stroke="#8152F5" stroke-opacity="0.45" stroke-width="1" />`,
      );
      parts.push(
        `<text x="${badgeX + badgeW / 2}" y="${cursorY + 19}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="600" fill="#9D7BFF">${badgeLabel}</text>`,
      );
    }

    cursorY += eyebrowHeight + gapAfterEyebrow;
  }

  for (let i = 0; i < titleLines.length; i++) {
    const lineY = cursorY + Math.round(titleMetrics.fontSize * 0.85) + i * titleMetrics.lineHeight;
    parts.push(
      `<text x="${PAD_X}" y="${lineY}" font-family="Segoe UI, Arial, sans-serif" font-size="${titleMetrics.fontSize}" font-weight="600" letter-spacing="${titleMetrics.letterSpacing}" fill="#FAFAFA">${escapeXml(titleLines[i])}</text>`,
    );
  }

  cursorY += titleBlockH + gapAfterTitle;

  for (let i = 0; i < descLines.length; i++) {
    const lineY = cursorY + Math.round(descFontSize * 0.85) + i * descLineHeight;
    parts.push(
      `<text x="${PAD_X}" y="${lineY}" font-family="Segoe UI, Arial, sans-serif" font-size="${descFontSize}" font-weight="400" fill="#A1A1AA">${escapeXml(descLines[i])}</text>`,
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_W}" height="${CANVAS_H}" viewBox="0 0 ${CANVAS_W} ${CANVAS_H}">
  ${parts.join('\n  ')}
</svg>`;
}

export async function renderSeoCard({
  title,
  description = '',
  eyebrow = 'VAULTSCOPE.DE',
  badge = '',
  templatePath = DEFAULT_TEMPLATE,
  outPath,
  width,
}) {
  const svg = buildOverlaySvg({ title, description, eyebrow, badge });
  let pipeline = sharp(templatePath).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]);

  if (width && width !== CANVAS_W) {
    pipeline = pipeline.resize({ width });
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await pipeline.png({ compressionLevel: 9 }).toFile(outPath);
  return { outPath, width: width || CANVAS_W, height: width ? Math.round((width * CANVAS_H) / CANVAS_W) : CANVAS_H };
}

const TEST_CASES = [
  {
    file: '01-small-title.png',
    eyebrow: 'VAULTSCOPE.DE / DEPLOY',
    badge: 'Beta',
    title: 'One-Click Deploy',
    description: 'Deploy and migrate self-hosted containers across managed EU nodes or your own servers.',
  },
  {
    file: '02-medium-title.png',
    eyebrow: 'VAULTSCOPE.DE / INFRASTRUCTURE / DEDICATED',
    badge: 'Beta',
    title: 'Dedicated Bare-Metal Servers',
    description: '100% single-tenant physical hardware with full root access in European partner datacentres.',
  },
  {
    file: '03-big-title.png',
    eyebrow: 'VAULTSCOPE.DE / INFRASTRUCTURE / STORAGE',
    title: 'Encrypted SFTP & Enterprise HDD Storage',
    description: 'Chroot-isolated ZFS backup vaults for BorgBackup, Restic, rsync, and automated pipelines with zero egress fees.',
  },
  {
    file: '04-extra-long-title.png',
    eyebrow: 'VAULTSCOPE.DE / GUIDES / EU-CLOUD-VPS',
    title: 'GDPR-Compliant European Cloud Architecture & Autonomous Provisioning in Germany',
    description: 'How VAMOS and CAMOS orchestrate European compute, transparent GoBD billing, and sovereign storage infrastructure.',
  },
  {
    file: '05-minimal-short.png',
    eyebrow: 'VAULTSCOPE.DE',
    title: 'VaultScope',
    description: 'European infrastructure and open-source software, engineered in Germany.',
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
    const width = args.width ? Number(args.width) : undefined;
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
      eyebrow: args.eyebrow || 'VAULTSCOPE.DE',
      badge: args.badge || '',
      outPath,
      width: args.width ? Number(args.width) : undefined,
    });
    console.log(`✓ Generated SEO image (${res.width}x${res.height}) → ${res.outPath}`);
  } else {
    console.log('Usage:');
    console.log('  node scripts/render-seo-card.mjs --test [--out-dir ./seo-test-output] [--width 1200]');
    console.log('  node scripts/render-seo-card.mjs --title "Title" --desc "Description" [--eyebrow "VAULTSCOPE.DE"] [--badge "Beta"] --out ./card.png');
  }
}
