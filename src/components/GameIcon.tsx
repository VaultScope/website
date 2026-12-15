import { Gamepad2 } from 'lucide-react';
import { gameIconUrl } from '../lib/gameServers';

const SIZES = { xs: 'w-4 h-4 rounded', sm: 'w-5 h-5 rounded', md: 'w-9 h-9 rounded-lg', lg: 'w-12 h-12 rounded-xl' } as const;

/** A game's official icon, or a gamepad for games without one. Decorative: the game's name is next to it. */
export function GameIcon({ game, size = 'sm', className = '' }: { game: string | null | undefined; size?: keyof typeof SIZES; className?: string }) {
  const url = gameIconUrl(game);
  if (!url) {
    return <Gamepad2 aria-hidden="true" className={`${size === 'md' || size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-[var(--fg-muted)] ${className}`} />;
  }
  return <img src={url} alt="" loading="lazy" decoding="async" className={`${SIZES[size]} object-cover shrink-0 ${className}`} />;
}
