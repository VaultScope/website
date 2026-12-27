import { t } from '../i18n/pair';

/** The supplier's names for what can be chosen with a dedicated server, in words that say more. */
const PARTS: [RegExp, en: string, de: string][] = [
  [/crypto/i, 'Crypto mining or staking', 'Krypto-Mining oder Staking'],
  [/graphics/i, 'Graphics card', 'Grafikkarte'],
  [/^total ips/i, 'IP addresses', 'IP-Adressen'],
  [/^operating system/i, 'System', 'Betriebssystem'],
  [/^memory/i, 'Memory', 'Arbeitsspeicher'],
  [/^bandwidth/i, 'Bandwidth', 'Bandbreite'],
  [/^port speed/i, 'Port speed', 'Port-Geschwindigkeit'],
  [/^ddos/i, 'DDoS protection', 'DDoS-Schutz'],
  [/^ftp backup/i, 'FTP backup space', 'FTP-Backup-Speicher'],
  [/^server management/i, 'Server management', 'Server-Verwaltung'],
  [/^control panel/i, 'Control panel', 'Verwaltungsoberfläche'],
  [/^kvm access/i, 'KVM access', 'KVM-Zugriff'],
];

/** One of them in the reader's language. One that isn't known here stays as it is. */
export const partName = (description: string) => {
  const known = PARTS.find(([words]) => words.test(description));
  return known ? t(known[1], known[2]) : description.replace(/\s*\(.*\)\??$/, '').replace(/\s([A-Z])(?=[a-z])/g, (_, c) => ` ${c.toLowerCase()}`);
};

/** What was chosen of it, such as "Ubuntu 24.04 LTS (64-bit)". */
export const optionName = (description?: unknown) => String(description ?? '').replace(/\sEFI\b/, '');
