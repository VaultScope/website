import { describe, expect, it } from 'vitest';
import { docsTarget, DOCS_URL } from './docsSite';

describe('docsTarget', () => {
  it('forwards old docs pages, in both languages', () => {
    expect(docsTarget('/docs/api/keys')).toBe(`${DOCS_URL}/api/keys`);
    expect(docsTarget('/de/docs/ocd/deploy/')).toBe(`${DOCS_URL}/ocd/overview`);
  });
  it('sends unknown pages to the docs home page', () => {
    for (const page of ['/docs', '/de/docs', '/docs/nope', '/docs/constructor']) expect(docsTarget(page)).toBe(`${DOCS_URL}/`);
  });
});
