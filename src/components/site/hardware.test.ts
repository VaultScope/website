import { describe, expect, it } from 'vitest';
import { normalizeCatalogProduct } from '../../lib/catalog';
import { serverBuilds } from './catalog';
import { euros, hardware, matches, NO_FILTER, priceSteps, processorName, size } from './hardware';

const plan = (specs: Record<string, unknown>) => normalizeCatalogProduct({ id: 'x', name: 'x', category: 'dedicated', price: '1', specs });
const read = (specs: Record<string, unknown>) => hardware(plan(specs));

describe('hardware', () => {
  it('reads the specs of a server as the supplier writes them', () => {
    expect(read({ cpu: 'AMD Ryzen 9950X', ram: '256GB DDR5 RAM', disk: '2 x 4 TB NVMe (PCIe 4.0)', uplink: '1 Gbps Unmetered' })).toEqual({
      cores: 16, threads: 32, ramGb: 256, storageGb: 8000, disks: ['NVMe'], uplinkGbps: 1, maker: 'AMD', ddr: 'DDR5', gpu: null, location: null, price: 1,
    });
    expect(read({ cpu: 'AMD Epyc 4545P', disk: '1TB NVMe', gpu: 'NVIDIA RTX PRO 4500 Blackwell GPU' })).toMatchObject({ cores: 16, storageGb: 1000, gpu: 'NVIDIA RTX PRO 4500 Blackwell' });
  });

  it.each([
    ['Intel Core i5-13500 (14 Cores / 20 Threads)', 14, 20, 'Intel', 'Intel Core i5-13500'],
    ['AMD Ryzen 7 7700 (8C / 16T)', 8, 16, 'AMD', 'AMD Ryzen 7 7700'],
    ['4 vCPU (Ampere Altra ARM)', 4, null, 'ARM', 'Ampere Altra ARM'],
    ['2 vCPU (Shared)', 2, null, null, null],
    [8, 8, null, null, null],
    // Not in the list of processors: no guess.
    ['Intel Xeon E-2388G', null, null, 'Intel', 'Intel Xeon E-2388G'],
  ])('reads the processor %j', (cpu, cores, threads, maker, name) => {
    expect(read({ cpu })).toMatchObject({ cores, threads, maker });
    expect(processorName(plan({ cpu }))).toBe(name);
  });

  it('adds up mixed drives and names each kind', () => {
    expect(read({ disk: '2x 512 GB NVMe SSD + 4 x 7.68 TB SATA SSD, 2 x 16 TB SATA HDD' })).toMatchObject({ storageGb: 63744, disks: ['NVMe', 'SSD', 'HDD'] });
  });

  it.each([
    ['1.5 TB DDR4', 1536],
    ['1TB DDR5 RAM', 1024],
    ['256 GB DDR5 RAM (8 x 32 GB)', 256],
    ['4 x 64 GB DDR4', 256],
  ])('reads %j as memory, not as drives', (ram, gb) => {
    expect(read({ ram }).ramGb).toBe(gb);
  });

  it('lists a build once per location', () => {
    const at = (id: string, location?: string) => ({ ...plan({ cpu: 'AMD Ryzen 9950X', ram: '64 GB', disk: '1 TB NVMe', ...(location && { location }) }), id });
    const builds = serverBuilds([at('a', 'Amsterdam, NL'), at('b', 'Falkenstein, DE (DE-FSN1)'), at('c', 'Falkenstein, DE')]);
    expect(builds.map(({ spec }) => spec.location)).toEqual(['Amsterdam, NL', 'Falkenstein, DE']);
  });

  it('knows nothing where the catalogue says nothing', () => {
    expect(read({ cpu: '-', ram: 'N/A', gpu: 'None' })).toEqual({ cores: null, threads: null, ramGb: null, storageGb: null, disks: [], uplinkGbps: null, maker: null, ddr: null, gpu: null, location: null, price: 1 });
  });

  it('takes any of the chosen kinds, includes both ends of a range and leaves out what is not stated', () => {
    const h = read({ cpu: 'Intel Xeon E-2388G', ram: '128 GB DDR4', uplink: '10 Gbit/s' });
    const with_ = (filter: Partial<typeof NO_FILTER>) => matches(h, { ...NO_FILTER, ...filter });
    expect(with_({})).toBe(true);
    expect(with_({ ram: [128, 128], ddr: ['DDR4'], maker: ['AMD', 'Intel'], gpu: ['no'], uplink: ['1', '10'] })).toBe(true);
    expect(with_({ ram: [256, null] })).toBe(false);
    expect(with_({ ram: [null, 64] })).toBe(false);
    expect(with_({ cores: [4, null] })).toBe(false);
    expect(with_({ gpu: ['yes'] })).toBe(false);
  });

  it('tells locations apart, without the name of the data centre', () => {
    const h = read({ location: 'Falkenstein, DE (DE-FSN1)' });
    expect(h.location).toBe('Falkenstein, DE');
    expect(matches(h, { ...NO_FILTER, location: ['Amsterdam, NL', 'Falkenstein, DE'] })).toBe(true);
    expect(matches(h, { ...NO_FILTER, location: ['Amsterdam, NL'] })).toBe(false);
    expect(matches(read({}), { ...NO_FILTER, location: ['Amsterdam, NL'] })).toBe(false);
  });

  it('steps through prices in round numbers that include every server', () => {
    const at = (...prices: number[]) => priceSteps('vps', prices.map((price) => ({ ...read({}), price })));
    expect(at(2.49, 5.99, 9.99)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(at(321.36, 1073.72)).toHaveLength(17);
    expect(at(4, 4)).toEqual([4]);
    expect([euros(600, true), euros(2.5, false)]).toEqual(['600\u00a0€', '€2.50']);
  });

  it('writes sizes in the language of the page', () => {
    expect([size(500, false), size(7680, true), size(1024, false, 1024)]).toEqual(['500\u00a0GB', '7,68\u00a0TB', '1\u00a0TB']);
  });
});
