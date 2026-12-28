import { afterEach, describe, expect, it } from 'vitest';
import { speak } from '../i18n/pair';
import { clientMark, clientName, fromNumber, inWords, permissionsOf, PERMISSIONS, presets, toNumber, toScopes } from './apiKeys';

describe('permissions of API keys', () => {
  afterEach(() => speak('en'));

  it('reads the number of a link as the API does, and leaves out what it doesn’t know', () => {
    expect(fromNumber('262')).toEqual(['services:read', 'services:power', 'billing:read']);
    expect(toNumber(['services:read', 'services:power', 'billing:read'])).toBe(262);
    expect(fromNumber('213432')).toEqual(['services:manage', 'ocd:read', 'ocd:manage', 'orders:create', 'billing:read']);
    expect(toNumber(PERMISSIONS)).toBe(4095);
    for (const wrong of [null, '', '-1', '1e3', '99999999999', 'abc']) expect(fromNumber(wrong)).toEqual([]);
  });

  it('knows the bundles of older keys', () => {
    expect(permissionsOf(['full'])).toEqual([...PERMISSIONS]);
    expect(permissionsOf(['read', 'support'])).toEqual(['account:read', 'services:read', 'ocd:read', 'billing:read', 'tickets:read', 'tickets:write']);
    expect(permissionsOf(['services', 'unknown'])).toEqual(['account:read', 'services:read', 'services:power', 'services:manage', 'ocd:read', 'ocd:manage', 'billing:read', 'tickets:read']);
  });

  it('writes everything as one word, so it also covers what comes later', () => {
    expect(toScopes(PERMISSIONS)).toEqual(['full']);
    expect(toScopes(['billing:read', 'services:read'])).toEqual(['services:read', 'billing:read']);
  });

  it('puts permissions into words', () => {
    for (const preset of presets()) expect(inWords(preset.may)).toBe(preset.name);
    expect(inWords(['billing:read', 'services:read'])).toBe('View services, view invoices');
    // What only looks is one of them, so that the rest stands out.
    expect(inWords([...presets()[0].may, 'services:power', 'ocd:manage'])).toBe('View everything, start and stop, change settings');
    speak('de');
    expect(inWords([...presets()[0].may, 'services:power', 'ocd:manage'])).toBe('Alles ansehen, starten und stoppen, Einstellungen ändern');
  });

  it('calls MCP clients what people call them', () => {
    expect(clientName('codex-mcp-client')).toBe('Codex');
    expect(clientName('Visual Studio Code')).toBe('VS Code');
    expect(clientName('my-agent')).toBe('my-agent');
    expect(['Claude Code', 'Codex', 'VS Code', 'my-agent', 'amazed'].map(clientMark)).toEqual(['claude', 'codex', 'vscode', undefined, undefined]);
  });
});
