import type { RawCatalogProduct } from '../lib/catalog';
import type { GameType } from '../lib/gameServers';

/** A small catalogue in the shape the API returns it, for tests of the landing page. */
const row = (id: string, name: string, category: string, price: string, specs: Record<string, unknown>, stock = -1): RawCatalogProduct => ({
  id,
  name,
  category,
  provider: { dedicated: 'vaultscope_dedicated', Storage: 'sftpgo' }[category] ?? 'ocd_engine',
  price,
  specs,
  stock,
  hidden: false,
});

const FSN = 'Falkenstein, DE (DE-FSN1)';
const EPYC = { cpu: 'AMD Epyc 4545P', ram: '128 GB DDR5 RAM', disk: '2 TB NVMe', location: 'Amsterdam, NL' };
const RYZEN = { cpu: 'AMD Ryzen 9950X', ram: '256GB DDR5 RAM', disk: '2 x 4 TB NVMe (PCIe 4.0)', location: 'Amsterdam, NL' };

export const catalog: RawCatalogProduct[] = [
  row('epyc-preorder', 'Pre-Order - AMD Epyc 4545P 128GB (EU)', 'dedicated', '299.00', { ...EPYC, preorder: true }),
  row('epyc', 'Rapid Deploy Server - AMD Epyc 4545P 128GB (NL)', 'dedicated', '321.28', EPYC, 3),
  row('ryzen-preorder', 'Pre-Order - AMD Ryzen 9950X 256GB (EU)', 'dedicated', '643.64', { ...RYZEN, preorder: true }),
  row('gpu', 'Rapid Deploy Server - AMD Epyc 4545P GPU (NL)', 'dedicated', '1057.39', { ...EPYC, gpu: 'NVIDIA RTX PRO 4500 Blackwell GPU' }, 0),
  row('starter', 'OCD Container Starter', 'odp', '2.49', { tier_key: 'starter', cpu_cores: '1', ram_mb: '1024', disk_gb: '15', location: FSN }),
  row('standard', 'OCD Container Standard', 'odp', '5.99', { tier_key: 'standard', cpu_cores: '2', ram_mb: '4096', disk_gb: '40', location: FSN }),
  row('domains', 'Domain Add-On', 'addon', '1.99', {}),
  row('g2', 'Game Server 2 GB', 'gameserver', '3.00', { cpu_cores: '1', ram_mb: '2048', disk_gb: '15', location: FSN }),
  row('g12', 'Game Server 12 GB', 'gameserver', '18.00', { cpu_cores: '4', ram_mb: '12288', disk_gb: '60', location: FSN }),
  row('sftp-150', 'SFTP - Basic', 'Storage', '8.40', { storage: '150 GB Storage', storage_gb: '150', location: 'Falkenstein, DE' }),
  row('sftp-500', 'SFTP - Pro', 'Storage', '11.99', { storage: '500 GB Storage', storage_gb: '500', location: 'Falkenstein, DE' }),
];

const app = (slug: string, name: string, tier = 'starter', deployable = true) => ({
  id: slug,
  slug,
  name,
  deployable,
  compose_template: { tier_verification: { verified_min_tier: tier } },
});

export const apps = [
  app('forgejo', 'Forgejo Git'),
  app('postgres', 'PostgreSQL', 'standard'),
  app('nodejs', 'Node.js Runtime'),
  app('wordpress', 'WordPress'),
  app('gitea', 'Gitea', 'starter', false),
];

const game = (id: string, variant: string, name: string, ram: number, cpu: number): GameType => ({
  slug: `game-${id}-${variant}`,
  name,
  description: '',
  category: 'Game Servers',
  min_cpu_cores: cpu,
  min_ram_mb: ram,
  min_disk_gb: 10,
  env_schema: [],
  deployable: true,
  unavailable_reason: null,
  game: { game: id, variant, ports: 1 },
});

export const games = [
  game('rust', 'vanilla', 'Rust', 10240, 3),
  game('minecraft', 'modrinth', 'Modrinth modpack', 6144, 2),
  game('minecraft', 'paper', 'Paper', 2048, 1),
];

/** Answers the landing page's requests; a list that is missing can't be loaded. */
export function serve(lists: { catalog?: unknown[]; apps?: unknown[]; games?: unknown[] } = { catalog, apps, games }) {
  const answers: Record<string, unknown[] | undefined> = {
    '/storefront/catalog': lists.catalog,
    '/storefront/ocd/apps': lists.apps,
    '/storefront/ocd/games': lists.games,
  };
  return async (endpoint: string): Promise<unknown> => {
    if (!answers[endpoint]) throw new Error(`Can't be loaded: ${endpoint}`);
    return answers[endpoint];
  };
}
