import { describe, expect, it } from 'vitest';
import { serviceOptions } from './ticketServices';

describe('serviceOptions', () => {
  it('starts with "no specific service", then live services grouped by kind and named', () => {
    const options = serviceOptions([
      { id: 'g', name: 'Survival', hostname: 'survival.vaultscope.dev', status: 'running', product_category: 'gameserver' },
      { id: 'v2', name: 'web-prod', status: 'running', product_category: 'vps' },
      { id: 'v1', name: 'build-runner', hostname: 'build.example', status: 'running', product_category: 'vps' },
      { id: 'x', name: 'gone', status: 'terminated', product_category: 'vps' },
    ]);
    expect(options.map((o) => o.value)).toEqual(['', 'v1', 'v2', 'g']);
    expect(options[0].label).toBe('No specific service');
    expect(options[1]).toEqual({ value: 'v1', label: 'build-runner', description: 'Cloud VPS, build.example' });
    expect(options[3].description).toBe('Game server, survival.vaultscope.dev');
  });
});
