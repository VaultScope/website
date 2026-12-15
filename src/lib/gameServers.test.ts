import { describe, it, expect } from 'vitest';
import { gameFromSlug, gameIconUrl, joinAddress } from './gameServers';

describe('game helpers', () => {
  it('finds the game of a template slug', () => {
    expect(gameFromSlug('game-minecraft-paper')).toBe('minecraft');
    expect(gameFromSlug('game-rust')).toBe('rust');
    expect(gameFromSlug('game-palworld')).toBe('palworld');
    expect(gameFromSlug('nextcloud')).toBeNull();
    expect(gameFromSlug(null)).toBeNull();
  });

  it('serves icons only for known games', () => {
    expect(gameIconUrl('minecraft')).toBe('/games/minecraft.png');
    expect(gameIconUrl('satisfactory')).toBe('/games/satisfactory.png');
    expect(gameIconUrl('doom')).toBeNull();
    expect(gameIconUrl(undefined)).toBeNull();
  });

  it('leaves the port out only when the game finds it through SRV', () => {
    expect(joinAddress('mc.vaultscope.dev', 25570, '_minecraft._tcp')).toBe('mc.vaultscope.dev');
    expect(joinAddress('rust.vaultscope.dev', 28015, null)).toBe('rust.vaultscope.dev:28015');
    // An IP never has SRV records.
    expect(joinAddress('203.0.113.5', 25570, '_minecraft._tcp')).toBe('203.0.113.5:25570');
    expect(joinAddress('203.0.113.5:25570', 25570, null)).toBe('203.0.113.5:25570');
    expect(joinAddress('', 25570, null)).toBe('');
  });
});
