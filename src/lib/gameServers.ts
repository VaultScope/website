/**
 * Game Servers: the server types from `/storefront/ocd/games` and the universal plans
 * (products with category `gameserver`). Every plan runs every type whose minimums it meets.
 */

export interface GameEnvField {
  key: string;
  label?: string;
  default?: string;
  secret?: boolean;
  required?: boolean;
  options?: string[];
  help?: string;
}

export interface GameType {
  slug: string;
  name: string;
  description: string;
  category: string;
  min_cpu_cores: string | number;
  min_ram_mb: number;
  min_disk_gb: number;
  env_schema: GameEnvField[] | null;
  logo_url?: string | null;
  deployable: boolean;
  unavailable_reason: string | null;
  game: {
    game: string;
    variant: string;
    eula?: string | null;
    min_disk_gb?: number | null;
    ports: number;
    /** SRV service the game looks up (Minecraft: `_minecraft._tcp`): players join with the name alone. */
    srv?: string | null;
  };
}

/** Display order and names of the games; types are grouped under these. */
export const GAMES: { id: string; name: string; blurb: { en: string; de: string } }[] = [
  {
    id: 'minecraft',
    name: 'Minecraft: Java Edition',
    blurb: {
      en: 'Paper, Purpur, Vanilla, Fabric, Forge, NeoForge and modpacks from Modrinth, FTB and CurseForge.',
      de: 'Paper, Purpur, Vanilla, Fabric, Forge, NeoForge und Modpacks von Modrinth, FTB und CurseForge.',
    },
  },
  {
    id: 'fivem',
    name: 'FiveM',
    blurb: { en: 'GTA V roleplay servers with txAdmin.', de: 'GTA-V-Roleplay-Server mit txAdmin.' },
  },
  {
    id: 'rust',
    name: 'Rust',
    blurb: { en: 'Dedicated Rust server with RCON and Rust+.', de: 'Dedizierter Rust-Server mit RCON und Rust+.' },
  },
  {
    id: 'palworld',
    name: 'Palworld',
    blurb: { en: 'Palworld dedicated server with RCON.', de: 'Palworld-Dedicated-Server mit RCON.' },
  },
  {
    id: 'satisfactory',
    name: 'Satisfactory',
    blurb: { en: 'Satisfactory 1.x dedicated server.', de: 'Satisfactory-1.x-Dedicated-Server.' },
  },
];

/** Official icon of a game (served from `public/games/`), or null for games without one. */
export function gameIconUrl(game: string | null | undefined): string | null {
  return game && GAMES.some((g) => g.id === game) ? `/games/${game}.png` : null;
}

/** The game of a server from its template slug (`game-minecraft-paper` -> `minecraft`). */
export function gameFromSlug(slug: string | null | undefined): string | null {
  const rest = (slug || '').replace(/^game-/, '');
  return GAMES.find((g) => rest === g.id || rest.startsWith(`${g.id}-`))?.id ?? null;
}

/**
 * What players type to join: the server's name alone when its game finds the port through an
 * SRV record (Minecraft), else `name:port`. A name that already has a port is kept.
 */
export function joinAddress(name: string | null | undefined, port: number | null | undefined, srv?: string | null): string {
  const host = (name || '').trim();
  if (!host) return '';
  if (host.includes(':') || !port) return host;
  return srv && /[a-z]/i.test(host) ? host : `${host}:${port}`;
}

export function gameName(id: string): string {
  return GAMES.find((g) => g.id === id)?.name ?? id;
}

/** Groups types by game in GAMES order; unknown games go last. */
export function groupGameTypes(types: GameType[]): { id: string; name: string; types: GameType[] }[] {
  const order = new Map(GAMES.map((g, i) => [g.id, i]));
  const groups = new Map<string, GameType[]>();
  for (const type of types) {
    const id = type.game?.game || 'other';
    groups.set(id, [...(groups.get(id) ?? []), type]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (order.get(a) ?? 99) - (order.get(b) ?? 99))
    .map(([id, list]) => ({ id, name: gameName(id), types: list }));
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
}

/** RAM (MB), vCPU and disk (GB) of a `gameserver` plan, from its specs. */
export function planSpecs(plan: { specs?: Record<string, unknown> | null }): { ramMb: number; cpuCores: number; diskGb: number } {
  const s = plan?.specs ?? {};
  return {
    ramMb: num(s.ram_mb),
    cpuCores: num(s.cpu_cores) || num(s.cpu_pct) / 100,
    diskGb: num(s.disk_gb),
  };
}

/** Whether a plan meets a type's minimums, and what's missing (same rule as the API). */
export function checkGameOnPlan(
  type: Pick<GameType, 'min_ram_mb' | 'min_cpu_cores' | 'min_disk_gb'>,
  plan: { specs?: Record<string, unknown> | null },
): { ok: boolean; missing: string[] } {
  const p = planSpecs(plan);
  const missing: string[] = [];
  if (p.ramMb < num(type.min_ram_mb)) missing.push(`${Math.round(num(type.min_ram_mb) / 1024)} GB RAM`);
  if (p.cpuCores < num(type.min_cpu_cores)) missing.push(`${num(type.min_cpu_cores)} vCPU`);
  // Disk is not checked: a game server gets at least the game's disk on any plan.
  return { ok: missing.length === 0, missing };
}

/** Fields the customer fills in at order time (`secret` ones are masked). */
export function editableFields(type: GameType | null): GameEnvField[] {
  return Array.isArray(type?.env_schema) ? type!.env_schema.filter((f) => f && f.key) : [];
}

export const MINECRAFT_EULA_URL = 'https://aka.ms/MinecraftEULA';

/** First missing required field, or the EULA, for the order's validation. */
export function gameOrderProblem(type: GameType | null, env: Record<string, string>, eulaAccepted: boolean): string | null {
  if (!type) return 'Choose a game.';
  if (!type.deployable) return type.unavailable_reason || `${type.name} can't be ordered yet.`;
  for (const f of editableFields(type)) {
    if (f.required && !(env[f.key] ?? '').trim()) return `Please fill in: ${f.label || f.key}`;
  }
  if (type.game?.eula === 'minecraft' && !eulaAccepted) return 'Please accept the Minecraft EULA.';
  return null;
}
