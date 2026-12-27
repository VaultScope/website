import type { CatalogProduct } from '../../lib/catalog';
import { serverSpec } from './catalog';

/** Reads the catalogue's free-text specs as numbers and kinds, to filter servers by them. */

export const MAKERS = ['AMD', 'Intel', 'ARM'] as const;
export const DISKS = ['NVMe', 'SSD', 'HDD'] as const;
export const DDR = ['DDR4', 'DDR5'] as const;
type Disk = (typeof DISKS)[number];

/** Null or empty where the catalogue doesn't say. */
export interface Hardware {
  cores: number | null;
  threads: number | null;
  ramGb: number | null;
  /** All drives together, as sold (1 TB = 1000 GB). */
  storageGb: number | null;
  disks: Disk[];
  uplinkGbps: number | null;
  maker: (typeof MAKERS)[number] | null;
  ddr: string | null;
  gpu: string | null;
  /** Such as "Amsterdam, NL". */
  location: string | null;
  /** In euros a month, as the list shows it. */
  price: number | null;
}

/**
 * Cores and threads of processors that the catalogue names without them, from the manufacturer's
 * data sheet. A processor that is missing here has no core count until the catalogue states one,
 * such as "AMD Ryzen 7 7700 (8C / 16T)".
 */
const PROCESSORS: [model: RegExp, cores: number, threads: number][] = [
  [/\b4545P\b/i, 16, 32],
  [/\b9950X\b/i, 16, 32],
];

const number = (text: string) => Number(text.replace(',', '.'));
const text = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');
/** The value, or null where it is blank or a placeholder such as "-" or "N/A". */
export const stated = (value: unknown) => (/^([-–—]|n\/a|none|null)?$/i.test(text(value)) ? null : text(value));

/** "2 x 4 TB NVMe + 512 GB SSD" is 8512. What is in brackets only repeats it: "256 GB (8 x 32 GB)". */
function gigabytes(value: string, terabyte = 1000): number | null {
  let sum = 0;
  for (const [, times, size, unit] of value.replace(/\([^)]*\)/g, '').matchAll(/(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(TB|GB)\b/gi)) {
    sum += Number(times ?? 1) * number(size) * (unit.toUpperCase() === 'TB' ? terabyte : 1);
  }
  return sum || null;
}

function processor(cpu: string): [cores: number | null, threads: number | null] {
  const cores = cpu.match(/(\d+)\s*(?:-\s*)?(?:v?CPUs?|v?Cores?|Kerne|C)\b/i);
  const threads = cpu.match(/(\d+)\s*(?:Threads?|T)\b/i);
  if (cores) return [Number(cores[1]), threads && Number(threads[1])];
  const known = PROCESSORS.find(([model]) => model.test(cpu));
  const sockets = /^\s*(2\s*x|dual)\b/i.test(cpu) ? 2 : 1;
  return known ? [known[1] * sockets, known[2] * sockets] : [null, null];
}

/** The processor's name without its cores, or null if only their number is stated ("2 vCPU"). */
export function processorName(plan: CatalogProduct): string | null {
  const inside = /^\s*\d+\s*v?(?:CPUs?|Cores?)\b\s*\(?([^()]*)\)?/i.exec(plan.cpu);
  if (!inside) return stated(serverSpec(plan).cpu.replace(/\s*\([^)]*(?:cores?|\d\s*C|threads?)\b[^)]*\)/i, ''));
  return hardware(plan).maker && stated(inside[1]);
}

export function hardware(plan: CatalogProduct): Hardware {
  const raw = plan.specs.raw;
  const [cores, threads] = processor(plan.cpu);
  const disks = new Set<Disk>();
  for (const part of plan.storage.split(/[+,&]/)) {
    if (/nvme/i.test(part)) disks.add('NVMe');
    else if (/ssd/i.test(part)) disks.add('SSD');
    else if (/hdd|\bsas\b|sata/i.test(part)) disks.add('HDD');
  }
  const uplink = [raw.uplink, raw.port, raw.network, raw.bandwidth].map(text).join(' ').match(/(\d+(?:[.,]\d+)?)\s*(G|M)(?:bps|bit)/i);
  return {
    cores,
    threads,
    ramGb: gigabytes(plan.ram, 1024),
    storageGb: gigabytes(plan.storage),
    disks: DISKS.filter((disk) => disks.has(disk)),
    uplinkGbps: uplink && number(uplink[1]) / (uplink[2].toUpperCase() === 'M' ? 1000 : 1),
    maker: /\barm\b|arm64|ampere|altra|neoverse|graviton/i.test(plan.cpu) ? 'ARM' : /amd|epyc|ryzen/i.test(plan.cpu) ? 'AMD' : /intel|xeon/i.test(plan.cpu) ? 'Intel' : null,
    ddr: plan.ram.match(/DDR\d/i)?.[0].toUpperCase() ?? null,
    gpu: stated(plan.gpu)?.replace(/\s*GPU$/i, '') ?? null,
    location: serverSpec(plan).location,
    price: plan.grossMonthly > 0 ? plan.grossMonthly : null,
  };
}

/** From and to, both included. Null is no limit. */
export type Range = [min: number | null, max: number | null];

export interface HardwareFilter {
  /** In euros a month. */
  price: Range;
  cores: Range;
  /** In GB. */
  ram: Range;
  storage: Range;
  /** Any of the chosen ones; empty means all. `uplink` is in Gbps, `gpu` holds "yes" or "no". */
  maker: string[];
  ddr: string[];
  disk: string[];
  uplink: string[];
  gpu: string[];
  location: string[];
}
export const NO_FILTER: HardwareFilter = { price: [null, null], cores: [null, null], ram: [null, null], storage: [null, null], maker: [], ddr: [], disk: [], uplink: [], gpu: [], location: [] };

const within = (value: number | null, [min, max]: Range) =>
  (min === null && max === null) || (value !== null && (min === null || value >= min) && (max === null || value <= max));
const among = (chosen: string[], ...values: (string | number | null)[]) => !chosen.length || values.some((value) => value !== null && chosen.includes(String(value)));

/** A server whose catalogue entry doesn't state what is asked for doesn't match. */
export function matches(h: Hardware, f: HardwareFilter): boolean {
  return (
    within(h.price, f.price) &&
    within(h.cores, f.cores) &&
    within(h.ramGb, f.ram) &&
    within(h.storageGb, f.storage) &&
    among(f.maker, h.maker) &&
    among(f.ddr, h.ddr) &&
    among(f.disk, ...h.disks) &&
    among(f.uplink, h.uplinkGbps) &&
    among(f.gpu, h.gpu ? 'yes' : 'no') &&
    among(f.location, h.location)
  );
}

/** What there is to choose from while the catalogue has no servers to read it from. */
const USUAL = {
  dedicated: { price: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000], cores: [4, 8, 16, 32, 64], ramGb: [32, 64, 128, 256, 512, 1024], storageGb: [500, 1000, 2000, 4000, 8000, 16000, 32000], uplinkGbps: [1, 10] },
  vps: { price: [5, 10, 20, 30, 40, 50, 75, 100], cores: [1, 2, 4, 6, 8, 12, 16], ramGb: [1, 2, 4, 8, 16, 32, 64], storageGb: [20, 40, 80, 160, 320, 640, 1000], uplinkGbps: [1, 10] },
  /** Where VaultScope runs hardware. */
  places: ['Amsterdam, NL', 'Falkenstein, DE'],
};
type Kind = 'dedicated' | 'vps';

const sorted = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
const values = (all: Hardware[], key: 'cores' | 'ramGb' | 'storageGb' | 'uplinkGbps') => all.map((h) => h[key]).filter((value) => value !== null);

/** Where a slider stops: at the values that occur, smallest first. */
export const steps = (kind: Kind, all: Hardware[], key: 'cores' | 'ramGb' | 'storageGb') => (all.length ? sorted(values(all, key)) : USUAL[kind][key]);
export const uplinkSpeeds = (kind: Kind, all: Hardware[]) => sorted([...USUAL[kind].uplinkGbps, ...values(all, 'uplinkGbps')]);
export const places = (all: Hardware[]) => (all.length ? [...new Set(all.flatMap((h) => h.location ?? []))].sort() : USUAL.places);

/** Round prices from just below the cheapest to just above the dearest server, at most 18 of them. */
export function priceSteps(kind: Kind, all: Hardware[]): number[] {
  if (!all.length) return USUAL[kind].price;
  const prices = sorted(all.flatMap((h) => h.price ?? []));
  if (prices.length < 2) return prices;
  const [min, max] = [prices[0], prices[prices.length - 1]];
  const least = Math.max(1, (max - min) / 16);
  const ten = 10 ** Math.floor(Math.log10(least));
  const step = [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= least)!;
  const first = Math.floor(min / step);
  return Array.from({ length: Math.ceil(max / step) - first + 1 }, (_, i) => (first + i) * step);
}

/** "500 GB", "7.68 TB", or "7,68 TB" in German. Drives count 1000 GB to a TB, memory 1024. */
export function size(gb: number, isDe: boolean, terabyte = 1000): string {
  const [value, unit] = gb >= terabyte ? [gb / terabyte, 'TB'] : [gb, 'GB'];
  return `${value.toLocaleString(isDe ? 'de-DE' : 'en-IE', { maximumFractionDigits: 2 })}\u00a0${unit}`;
}
export const speed = (gbps: number, isDe: boolean) => (gbps < 1 ? `${gbps * 1000}\u00a0Mbps` : `${gbps.toLocaleString(isDe ? 'de-DE' : 'en-IE')}\u00a0Gbps`);
export const euros = (price: number, isDe: boolean) =>
  new Intl.NumberFormat(isDe ? 'de-DE' : 'en-IE', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(price) ? 0 : 2 }).format(price);
