import { describe, it, expect } from 'vitest';
import { classifyService, managePath } from './serviceKind';

describe('classifyService', () => {
  it('prefers the product kind the API sends with the service', () => {
    expect(classifyService({ product_category: 'dedicated', product_provider: 'reliablesite' })).toBe('dedicated');
    expect(classifyService({ product_category: 'sftp', product_provider: 'sftpgo' })).toBe('storage');
    expect(classifyService({ product_category: 'odp', product_provider: 'ocd_engine' })).toBe('ocd');
    expect(classifyService({ product_category: 'gameserver', product_provider: 'ocd_engine' })).toBe('game');
    expect(classifyService({}, { category: 'gameserver', provider: 'pelican' })).toBe('game');
    expect(classifyService({ product_category: 'vps', product_provider: 'hetzner_cloud' })).toBe('vps');
    expect(classifyService({ product_category: 'vps' }, { category: 'dedicated' })).toBe('vps');
  });

  it('falls back to the catalog product, then refuses to guess', () => {
    expect(classifyService({}, { category: 'ds' })).toBe('dedicated');
    expect(classifyService({}, { provider: 'reliablesite' })).toBe('dedicated');
    // A failed catalog lookup must not turn every service into a VPS.
    expect(classifyService({ name: 'my sftp box' })).toBe('unknown');
    expect(classifyService({ config: { storage_gb: 25 } })).toBe('storage');
  });

  it('maps kinds to their management pages', () => {
    expect(managePath('dedicated', 'x')).toBe('/dashboard/ds/x');
    expect(managePath('storage', 'x')).toBe('/dashboard/sftp/x');
    expect(managePath('ocd', 'x')).toBe('/dashboard/odp/x');
    expect(managePath('game', 'x')).toBe('/dashboard/games/x');
    expect(managePath('unknown', 'x')).toBe('/dashboard/billing');
  });
});
