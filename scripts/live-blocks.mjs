/**
 * Fills the live parts of public/llms.txt and public/llms-full.txt from the public API.
 *
 *   <!-- live:NAME -->text used when the API is unavailable<!-- /live -->
 *
 * The markers are removed from the published file.
 */

const LIVE_BLOCK = /<!-- live:([a-z-]+) -->([\s\S]*?)<!-- \/live -->/g;

/** API texts are data: keep them on one line and out of the document's structure. */
const plain = (value) => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/[\s`<>]+/g, ' ').trim();

const details = (specs) => {
  const lines = String(specs?.detail ?? '').split(/<br\s*\/?>/i).map(plain).filter(Boolean);
  if (lines.length === 0) lines.push(...[specs?.storage, specs?.protocols, specs?.traffic, specs?.location].map(plain).filter(Boolean));
  return lines.join(' · ');
};

function plans(catalog, category) {
  const lines = (catalog ?? [])
    // stock: -1 is unlimited, 0 is sold out
    .filter((p) => String(p.category).toLowerCase() === category && !p.hidden && p.stock !== 0 && Number(p.price) > 0)
    .sort((a, b) => Number(a.price) - Number(b.price))
    .map((p) => `  - ${plain(p.name)}: €${Number(p.price).toFixed(2)}/mo · ${details(p.specs)}`);
  return lines.length ? lines.join('\n') : null;
}

const names = (list) => {
  const available = (list ?? []).filter((item) => item.deployable !== false).map((item) => plain(item.name));
  return available.length ? available.sort((a, b) => a.localeCompare(b, 'en')).join(', ') : null;
};

const BLOCKS = {
  'ocd-app-count': ({ apps }) => (apps?.length ? String(apps.filter((app) => app.deployable !== false).length) : null),
  'ocd-apps': ({ apps }) => names(apps),
  'ocd-plans': ({ catalog }) => plans(catalog, 'odp'),
  'game-types': ({ games }) => names(games),
  'game-plans': ({ catalog }) => plans(catalog, 'gameserver'),
  'storage-plans': ({ catalog }) => plans(catalog, 'storage'),
  'dedicated-plans': ({ catalog }) => plans(catalog, 'dedicated'),
};

/** @param {{ catalog?: object[] | null, apps?: object[] | null, games?: object[] | null }} live */
export function fillLiveBlocks(text, live) {
  return text.replace(LIVE_BLOCK, (_match, name, fallback) => {
    if (!BLOCKS[name]) throw new Error(`Unknown live block: ${name}`);
    return BLOCKS[name](live) ?? fallback;
  });
}
