// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { blogRoutes, generateHtml, generateSitemapXml } from './generate-static-pages.js';
import { fillLiveBlocks } from './live-blocks.mjs';
import { toPlainHtml } from './plain-html.mjs';

const TEMPLATE =
  '<!doctype html><html lang="en"><head><title>x</title><meta name="description" content="x" /></head><body><div id="root"></div></body></html>';
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([, body]) => JSON.parse(body));

const rendered = {
  title: 'Rendered title — VaultScope',
  description: 'Rendered description',
  robots: 'index, follow',
  type: 'website',
  html: '<h1>Heading</h1><p>From €2.49</p>',
  footer: '<p>Footer</p>',
  words: 3,
  jsonLd: [{ '@type': 'Organization' }, { '@type': 'FAQPage', text: '</script><b>' }],
};

describe('static pages', () => {
  it('uses the metadata and text of the rendered page', () => {
    const html = generateHtml(TEMPLATE, { path: '/de/deploy', title: 'Old', description: 'Old' }, rendered);
    const head = parse(html).head;
    expect(head.querySelector('title')?.textContent).toBe(rendered.title);
    expect(head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://vaultscope.de/de/deploy');
    expect(html).toContain('<noscript><main><h1>Heading</h1><p>From €2.49</p></main>');
    expect(html).not.toContain('Old');
  });

  it('keeps structured data valid and free of duplicates', () => {
    const html = generateHtml(TEMPLATE, { path: '/deploy', title: 'T', description: 'D' }, rendered);
    const types = jsonLd(html).map((schema) => schema['@type']);
    expect(types.sort()).toEqual(['FAQPage', 'Organization', 'WebSite']);
    expect(html.match(/<\/noscript>/g)).toHaveLength(1);
  });

  it('falls back to a short text when a page could not be rendered', () => {
    const html = generateHtml(TEMPLATE, { path: '/deploy', title: 'T', description: 'D' });
    expect(html).toContain('<h1>T — VaultScope</h1>');
  });

  it('names the English post as the original of its German URL', () => {
    const [, german] = blogRoutes([{ slug: 'post', title: 'Post', excerpt: 'E', content: 'C', published_at: '2026-12-01T00:00:00Z' }]);
    const head = parse(generateHtml(TEMPLATE, german)).head;
    expect(german.path).toBe('/de/resources/blog/post');
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://vaultscope.de/resources/blog/post');
    expect(head.querySelector('link[hreflang]')).toBeNull();
  });

  it('lists only canonical, indexable pages with known dates', () => {
    const xml = generateSitemapXml([
      { path: '/deploy', title: 'T', description: 'D' },
      { path: '/report/abuse', title: 'T', description: 'D', sitemap: false },
      { path: '/resources/forum', title: 'T', description: 'D', noindex: true },
      ...blogRoutes([{ slug: 'post', title: 'Post', excerpt: 'E', content: 'C', published_at: '2026-12-01T00:00:00Z' }]),
    ]);
    expect([...xml.matchAll(/<loc>([^<]+)/g)].map((m) => m[1])).toEqual([
      'https://vaultscope.de/deploy',
      'https://vaultscope.de/resources/blog/post',
    ]);
    expect(xml.match(/<lastmod>/g)).toHaveLength(1);
    expect(xml).toContain('<lastmod>2026-12-01</lastmod>');
  });
});

describe('plain HTML', () => {
  const plain = (html: string) => toPlainHtml(parse(`<main>${html}</main>`).querySelector('main'));

  it('keeps structure and drops presentation', () => {
    expect(plain('<div class="x"><h2><button>Question</button></h2><div><span>€2.49</span><span>/mo</span></div><svg><text>no</text></svg></div>')).toBe(
      '<h2>Question</h2><p>€2.49 /mo</p>',
    );
    expect(plain('<table><tbody><tr><td><p>1</p></td><td></td></tr></tbody></table>')).toBe('<table><tbody><tr><td>1</td><td></td></tr></tbody></table>');
  });

  it('shows what a desktop visitor sees once', () => {
    expect(plain('<p class="md:hidden">phone</p><p class="hidden md:block">desktop</p><p class="hidden">closed</p>')).toBe('<p>desktop</p>');
  });

  it('never lets markup or unsafe links through', () => {
    const out = plain('<p>&lt;/noscript&gt;&lt;script&gt;</p><a href="javascript:alert(1)">x</a><a href="//evil.example">y</a><a href="/ok" onclick="x()">z</a><script>bad()</script>');
    expect(out).toBe('<p>&lt;/noscript&gt;&lt;script&gt;</p><p>x y <a href="/ok">z</a></p>');
  });
});

describe('live blocks', () => {
  const text = 'Apps: <!-- live:ocd-app-count -->9<!-- /live -->\n<!-- live:ocd-plans -->fallback<!-- /live -->';

  it('fills in current data', () => {
    const catalog = [
      { name: 'Pro', category: 'odp', price: '9.99', stock: -1, specs: { detail: '4 vCPU<br />8 GB RAM' } },
      { name: 'Starter', category: 'odp', price: '2.49', stock: -1, specs: { detail: '1 vCPU' } },
      { name: 'Sold out', category: 'odp', price: '1.00', stock: 0, specs: {} },
    ];
    expect(fillLiveBlocks(text, { catalog, apps: [{ deployable: true }, { deployable: false }] })).toBe(
      'Apps: 1\n  - Starter: €2.49/mo · 1 vCPU\n  - Pro: €9.99/mo · 4 vCPU · 8 GB RAM',
    );
  });

  it('keeps the written text when the API is unavailable', () => {
    expect(fillLiveBlocks(text, { catalog: null, apps: null })).toBe('Apps: 9\nfallback');
  });
});
