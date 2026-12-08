import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { searchDocs, DOCS_INDEX } from './search/docsIndex';
import { HighlightText } from './components/HighlightText';
import { ALL_NAV_ITEMS } from './docsNav';

describe('searchDocs', () => {
  it('returns empty array when query is empty or whitespace', () => {
    expect(searchDocs('')).toEqual([]);
    expect(searchDocs('   ')).toEqual([]);
  });

  it('indexes every documentation page exactly once', () => {
    expect(DOCS_INDEX.map((a) => a.path).sort()).toEqual(ALL_NAV_ITEMS.map((i) => i.path).sort());
  });

  it('finds SFTP storage by port and tool names', () => {
    expect(searchDocs('2022')[0].article.path).toBe('/docs/storage');
    expect(searchDocs('fthr').some((r) => r.matchedSection?.id === 'fthr-integration')).toBe(true);
  });

  it('finds API permissions by RBAC terms', () => {
    expect(searchDocs('rbac')[0].article.path).toBe('/docs/api/permissions');
    expect(searchDocs('mcp only').some((r) => r.article.path === '/docs/api/permissions')).toBe(true);
  });

  it('finds MCP pages and tools', () => {
    expect(searchDocs('model context protocol')[0].article.path).toBe('/docs/mcp');
    expect(searchDocs('order_ocd_app').some((r) => r.article.path === '/docs/mcp/tools')).toBe(true);
  });

  it('finds the checkout link flow by status code', () => {
    expect(searchDocs('402').some((r) => r.article.path === '/docs/api/orders')).toBe(true);
  });

  it('returns German titles for German queries', () => {
    const res = searchDocs('Zwei-Faktor', 'de');
    expect(res[0].article.path).toBe('/docs/getting-started/security');
    expect(res[0].article.title).toBe('Konto absichern');
  });

  it('no longer indexes internal systems pages', () => {
    expect(searchDocs('runbooks')).toEqual([]);
    expect(DOCS_INDEX.some((a) => /systems|architecture|vamos|camos/.test(a.path))).toBe(false);
  });
});

describe('HighlightText', () => {
  it('renders raw text when query is empty', () => {
    const { container } = render(<HighlightText text="Hello VaultScope" query="" />);
    expect(container.textContent).toBe('Hello VaultScope');
    expect(container.querySelector('mark')).toBeNull();
  });

  it('wraps matching words in <mark> tags', () => {
    render(<HighlightText text="VaultScope Storefront documentation" query="storefront" />);
    expect(screen.getByText('Storefront').tagName.toLowerCase()).toBe('mark');
  });

  it('matches case-insensitively and handles multi-word queries', () => {
    const { container } = render(<HighlightText text="PostgreSQL database backup with pg_dump" query="postgresql dump" />);
    const marks = container.querySelectorAll('mark');
    expect(marks.length).toBe(2);
    expect(marks[0].textContent).toBe('PostgreSQL');
    expect(marks[1].textContent).toBe('dump');
  });
});
