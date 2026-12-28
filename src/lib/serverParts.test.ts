import { afterEach, describe, expect, it, vi } from 'vitest';
import { isNone, isSystem, optionName, partName } from './serverParts';

let de = false;
vi.mock('../i18n/pair', () => ({ t: (en: string, german: string) => (de ? german : en) }));
afterEach(() => { de = false; });

describe('the parts of a dedicated server', () => {
  it('says the options of the supplier in the language of the reader', () => {
    expect(optionName('5 IP Total Addresses')).toBe('5 addresses');
    expect(optionName('2 Gbps Unmetered')).toBe('2 Gbit/s, no traffic limit');
    de = true;
    expect(optionName('5 IP Total Addresses')).toBe('5 Adressen');
    expect(optionName('256 DDR5 Non-ECC RAM')).toBe('256 GB DDR5');
    expect(partName('Total IPs (Port 25 Blocked)')).toBe('IP-Adressen');
  });

  it('leaves names of products and words of staff alone', () => {
    expect(optionName('Debian 13 EFI')).toBe('Debian 13');
    expect(optionName('SQL Server 2022 Web Edition')).toBe('SQL Server 2022 Web Edition');
    expect(optionName('Memory for games')).toBe('Memory for games');
  });

  it('finds the system, whatever a form calls the question', () => {
    expect(isSystem('Operating System')).toBe(true);
    expect(isSystem('What should run on it?', 'Windows Server 2022 Standard EFI')).toBe(true);
    expect(isSystem('Microsoft SQL Server', 'SQL Server 2022 Web Edition')).toBe(false);
  });

  it('knows what a server does not have', () => {
    expect([isNone('No GPU'), isNone('Nodvard'), isNone('1 IP Address')]).toEqual([true, false, false]);
  });
});
