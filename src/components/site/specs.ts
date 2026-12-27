import type { ReactNode } from 'react';
import type { Translations } from '../../i18n/locales/en';
import type { CatalogProduct } from '../../lib/catalog';
import { fill, serverSpec } from './catalog';
import { hardware, processorName, size, speed, stated } from './hardware';

/** What the catalogue says about a server, line by line. What it doesn't state is left out. */
export function specRows(plan: CatalogProduct, kind: 'dedicated' | 'vps', { hardware: text, home }: Pick<Translations, 'hardware' | 'home'>, isDe: boolean): [name: string, value: ReactNode][] {
  const h = hardware(plan);
  const spec = serverSpec(plan);
  const raw = plan.specs.raw;
  const traffic = stated(raw.traffic) ?? (/unmetered/i.test(String(raw.uplink)) ? 'Unmetered' : null);
  const remote = stated(raw.ipmi);
  // The full drive text, which also names the interface ("4 TB NVMe (PCIe 4.0)").
  const disks = stated(plan.storage)?.replace(/(\d+)(\.\d+)?\s*(GB|TB)/g, (_, whole: string, part = '', unit: string) => `${whole}${isDe ? part.replace('.', ',') : part}\u00a0${unit}`).replace(/(\d)\s*x\s*(\d)/g, '$1\u00a0×\u00a0$2');
  const several = /\d\s*[x×]\s*\d|\+/.test(plan.storage);
  const rows: [string, ReactNode][] = [
    [text.maker, processorName(plan)],
    [kind === 'vps' ? text.vcpu : text.cores, h.cores && (h.threads ? fill(text.coresThreads, { cores: h.cores, threads: h.threads }) : h.cores)],
    [text.ram, stated(spec.memory)],
    [text.storage, disks && (several && h.storageGb ? fill(text.inTotal, { disks, total: size(h.storageGb, isDe) }) : disks)],
    [text.gpu, h.gpu],
    [text.uplink, h.uplinkGbps && speed(h.uplinkGbps, isDe)],
    [text.traffic, traffic && (/^(unmetered|unlimited)\b/i.test(traffic) ? text.unmetered : traffic)],
    [text.remote, remote && (/kvm/i.test(remote) ? text.kvm : remote)],
    [text.location, spec.location],
    [text.delivery, kind === 'dedicated' && plan.inStock && (plan.preorder ? home.dedicated.preorder : home.dedicated.ready)],
  ];
  return rows.filter(([, value]) => value);
}
