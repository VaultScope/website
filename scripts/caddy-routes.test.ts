import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { DOCS_MOVED, docsTarget } from '../src/lib/docsSite';
import { BASE_ROUTES } from './generate-static-pages.js';

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), 'utf8');
const caddyfile = read('Caddyfile');
const app = read('src/App.tsx');

/** The `map {path} {moved_to}` table; the first matching line wins, as in Caddy. */
const table = [...caddyfile.matchAll(/^\t\t~(\^\S+\$) "([^"]+)"$/gm)].map(([, pattern, target]) => ({
  pattern: new RegExp(pattern),
  target,
}));

function movedTo(pathname: string): string | null {
  for (const { pattern, target } of table) {
    const match = pathname.match(pattern);
    if (match) return target.replace(/\$\{(\d)\}/g, (_all, group) => match[Number(group)] ?? '');
  }
  return null;
}

const appRoute = new RegExp(caddyfile.match(/@app_route path_regexp (\S+)/)![1]);

describe('Caddyfile redirects', () => {
  const appRedirects = [...app.matchAll(/\{ path: '(\/[^']*)', element: <Navigate to="([^"]+)" replace \/> \}/g)].map(
    ([, from, to]) => [from, to] as const,
  );

  it('reads both sources', () => {
    expect(table.length).toBeGreaterThan(20);
    expect(appRedirects.length).toBeGreaterThan(40);
  });

  it.each(appRedirects)('%s goes to %s like in the app', (from, to) => {
    expect(movedTo(from)).toBe(to);
    expect(movedTo(`${from}/`)).toBe(to);
  });

  it.each(['', '/nope', ...Object.keys(DOCS_MOVED).map((p) => `/${p}`)])('old docs address /docs%s goes where the app sends it', (page) => {
    for (const locale of ['', '/de']) expect(movedTo(`${locale}/docs${page}`)).toBe(docsTarget(`${locale}/docs${page}`));
  });

  it('never redirects a page that exists', () => {
    for (const page of ['/', '/de', '/infrastructure', '/company/open-source', '/apps', '/legal/terms', '/report/dmca']) {
      expect(movedTo(page)).toBeNull();
    }
  });
});

describe('Caddyfile app routes', () => {
  const paths = [...app.matchAll(/^ {2}\{ ?\n? *path: '(\/[^']*)'/gm)].map(([, p]) => p);

  it('no page of the app returns 404', () => {
    // A new page belongs in BASE_ROUTES (scripts/generate-static-pages.js), a dynamic one in @app_route.
    const generated = new Set(BASE_ROUTES.map((route) => route.path));
    const forgotten = paths
      .filter((p) => !p.includes(':'))
      .flatMap((p) => (p.startsWith('/de/') ? [p] : [p, p === '/' ? '/de' : `/de${p}`]))
      .filter((p) => !generated.has(p) && movedTo(p) === null && !appRoute.test(p));
    expect(forgotten).toEqual([]);
  });

  it('covers every dynamic or account route of the app', () => {
    const dynamic = paths.filter((p) => p.includes(':') || p === '/dashboard');
    expect(dynamic.length).toBeGreaterThan(6);
    for (const route of [...dynamic, '/login', '/register', '/verify-email', '/reset-password', '/discord/link', '/dashboard/vps/1']) {
      const sample = route.replace(/:\w+/g, 'sample');
      expect(movedTo(sample) !== null || appRoute.test(sample), sample).toBe(true);
      expect(movedTo(`/de${sample}`) !== null || appRoute.test(`/de${sample}`), `/de${sample}`).toBe(true);
    }
  });

  it('does not claim unknown addresses', () => {
    for (const page of ['/nope', '/de/nope', '/dashboards', '/infrastructure/nope']) expect(page).not.toMatch(appRoute);
  });
});
