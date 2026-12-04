/**
 * Generates public/og-image.png (1200x675) from public/assets/seo/seo-template.png
 * using the centered OpenGraph card renderer.
 *
 * Run: node scripts/generate-og.mjs
 */

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSeoCard } from './render-seo-card.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(__dirname, '..', 'public', 'og-image.png');

const result = await renderSeoCard({
  eyebrow: '/',
  title: 'Infrastructure and Software, Engineered Together',
  description:
    'Cloud VPS, Dedicated Servers, and managed open-source containers on sovereign European infrastructure.',
  outPath,
  width: 1200,
});

console.log(`✓ og-image.png generated (${result.width}x${result.height}) -> public/og-image.png`);
