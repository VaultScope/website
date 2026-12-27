/**
 * Reduces a rendered page to plain semantic HTML: headings, paragraphs, lists, tables and links.
 * Only an allowlist of tags and the `href` attribute survive and all text is escaped, so the
 * result is safe to place inside <noscript>.
 */

const SKIP_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'IMG', 'PICTURE', 'CANVAS', 'VIDEO', 'AUDIO', 'IFRAME',
  'OBJECT', 'EMBED', 'INPUT', 'SELECT', 'TEXTAREA', 'DIALOG', 'HR',
]);
const HEADINGS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
const INLINE_KEEP = new Set(['STRONG', 'B', 'EM', 'I', 'CODE', 'TIME']);
const INLINE_TAGS = new Set([
  ...INLINE_KEEP,
  'A', 'ABBR', 'BUTTON', 'CITE', 'DEL', 'INS', 'KBD', 'LABEL', 'MARK', 'Q', 'S', 'SAMP', 'SMALL', 'SPAN', 'SUB', 'SUP',
  'U', 'VAR', 'BR', 'WBR',
]);
const CONTAINERS = new Set(['UL', 'OL', 'DL', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'BLOCKQUOTE']);
const CELLS = new Set(['LI', 'DT', 'DD', 'TH', 'TD', 'CAPTION']);

const HIDDEN_ON_DESKTOP = /(?:^|\s)(?:sm|md|lg|xl|2xl):hidden(?:\s|$)/;
const HIDDEN = /(?:^|\s)hidden(?:\s|$)/;
const SHOWN_ON_DESKTOP = /(?:^|\s)(?:sm|md|lg|xl|2xl):(?:block|flex|grid|table|inline|contents)/;

export function escapeText(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Mirrors what a desktop visitor sees: Tailwind's responsive classes decide which duplicate is visible. */
function isHidden(el) {
  if (SKIP_TAGS.has(el.tagName.toUpperCase())) return true;
  if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return true;
  const cls = el.getAttribute('class') || '';
  if (HIDDEN_ON_DESKTOP.test(cls)) return true;
  return HIDDEN.test(cls) && !SHOWN_ON_DESKTOP.test(cls);
}

function safeHref(el) {
  const href = (el.getAttribute('href') || '').trim();
  return /^(?:https?:\/\/|mailto:|\/(?![/\\]))/i.test(href) ? href : null;
}

const tidy = (s) => s.replace(/\s+/g, ' ').trim();

function hasBlockDescendant(el) {
  return [...el.querySelectorAll('*')].some((d) => !INLINE_TAGS.has(d.tagName.toUpperCase()) && !SKIP_TAGS.has(d.tagName.toUpperCase()) && !d.closest('svg'));
}

/** Inline content of a node. Neighbouring elements get a space: layouts separate them with CSS gaps. */
function inline(node) {
  let out = '';
  let previousWasElement = false;
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      out += escapeText(child.data);
      previousWasElement = false;
      continue;
    }
    if (child.nodeType !== 1 || isHidden(child)) continue;
    const tag = child.tagName.toUpperCase();
    if (tag === 'WBR') continue;
    if (tag === 'BR') {
      out += ' ';
      continue;
    }
    const body = inline(child);
    if (!body.trim()) {
      out += body ? ' ' : '';
      continue;
    }
    if (previousWasElement) out += ' ';
    const href = tag === 'A' ? safeHref(child) : null;
    if (href) out += `<a href="${escapeText(href)}">${tidy(body)}</a>`;
    else if (INLINE_KEEP.has(tag)) out += `<${tag.toLowerCase()}>${tidy(body)}</${tag.toLowerCase()}>`;
    else out += body;
    previousWasElement = true;
  }
  return out;
}

function blocks(node) {
  const out = [];
  let buffer = '';
  let previousWasElement = false;
  const flush = () => {
    const text = tidy(buffer);
    if (text) out.push(`<p>${text}</p>`);
    buffer = '';
    previousWasElement = false;
  };

  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      buffer += escapeText(child.data);
      previousWasElement = false;
      continue;
    }
    if (child.nodeType !== 1 || isHidden(child)) continue;
    const tag = child.tagName.toUpperCase();
    const name = tag.toLowerCase();

    if (INLINE_TAGS.has(tag) && !hasBlockDescendant(child)) {
      const wrapper = { childNodes: [child] };
      buffer += (previousWasElement ? ' ' : '') + inline(wrapper);
      previousWasElement = true;
      continue;
    }

    flush();
    if (HEADINGS.has(tag)) {
      const text = tidy(inline(child));
      if (text) out.push(`<${name}>${text}</${name}>`);
    } else if (tag === 'PRE') {
      const text = child.textContent.replace(/\s+$/, '');
      if (text.trim()) out.push(`<pre>${escapeText(text)}</pre>`);
    } else if (tag === 'P') {
      const text = tidy(inline(child));
      if (text) out.push(`<p>${text}</p>`);
    } else if (CONTAINERS.has(tag)) {
      const inner = blocks(child).join('');
      if (inner) out.push(`<${name}>${inner}</${name}>`);
    } else if (CELLS.has(tag)) {
      const inner = blocks(child);
      const only = inner.length === 1 ? inner[0].match(/^<p>([\s\S]*)<\/p>$/) : null;
      // An empty table cell still holds its column's place.
      if (inner.length || tag === 'TD' || tag === 'TH') out.push(`<${name}>${only ? only[1] : inner.join('')}</${name}>`);
    } else if (tag === 'A') {
      const inner = blocks(child).join('');
      const href = safeHref(child);
      if (inner) out.push(href ? `<a href="${escapeText(href)}">${inner}</a>` : inner);
    } else {
      out.push(...blocks(child));
    }
  }
  flush();
  return out;
}

export function toPlainHtml(root) {
  return root ? blocks(root).join('') : '';
}

export function countWords(html) {
  return tidy(html.replace(/<[^>]+>/g, ' ')).split(' ').filter(Boolean).length;
}
