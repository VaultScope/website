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

/** The supplier's words for its options. Names of products stay as they are. */
const OPTIONS: [RegExp, en: string, de: string][] = [
  [/^No GPU$/i, 'None', 'Keine'],
  [/^No Control Panel$/i, 'None', 'Keine'],
  [/^No SQL Server Database$/i, 'None', 'Keiner'],
  [/^No Backup Space$/i, 'None', 'Keiner'],
  [/^No Crypto Mining$/i, 'No', 'Nein'],
  [/^Crypto Mining Fee$/i, 'Yes', 'Ja'],
  [/^1 IP Address$/i, '1 address', '1 Adresse'],
  [/^(\d+) (?:IP Total|Total IP) Addresses$/i, '$1 addresses', '$1 Adressen'],
  [/^Announce IPs and\/or ASN \(1-2 Business Days\)$/i, 'Announce your own IPs or ASN (1 to 2 working days)', 'Eigene IPs oder ASN ankündigen (1 bis 2 Werktage)'],
  [/^Self-Managed\/Unmanaged$/i, 'You manage it yourself', 'Sie verwalten ihn selbst'],
  [/^One Time Migration$/i, 'One-time move of your data', 'Einmaliger Umzug Ihrer Daten'],
  [/^Fully Managed$/i, 'Fully managed', 'Vollständig verwaltet'],
  [/^(\d+) GB Backup Space$/i, '$1 GB', '$1 GB'],
  [/^(\d+) Gbps Unmetered$/i, '$1 Gbit/s, no traffic limit', '$1 Gbit/s ohne Volumenlimit'],
  [/^(\d+)(?: GB)? DDR5 Non-ECC RAM$/i, '$1 GB DDR5', '$1 GB DDR5'],
  [/^(\d+)(?: GB)? DDR5 ECC RAM \(Up to 1 week setup\)$/i, '$1 GB DDR5 with ECC (setup takes up to a week)', '$1 GB DDR5 mit ECC (Einrichtung dauert bis zu einer Woche)'],
  [/^cPanel \((\d+) Accounts\)$/i, 'cPanel ($1 accounts)', 'cPanel ($1 Konten)'],
  [/^Virtualizor \(Linux\) - License Only$/i, 'Virtualizor for Linux, licence only', 'Virtualizor für Linux, nur die Lizenz'],
  [/^Dedicated\/Unshared Port$/i, 'port of its own', 'eigener Port'],
  [/^Dedicated KVM Access with Virtual Media$/i, 'KVM access with virtual media', 'KVM-Zugriff mit virtuellen Medien'],
  [/^DDoS Protection \(NO PROXIES\)$/i, 'DDoS protection', 'DDoS-Schutz'],
];

/** What was chosen of it, such as "Ubuntu 24.04 LTS (64-bit)", in the reader's language. One that isn't known here stays as it is. */
export const optionName = (description?: unknown) => {
  const name = String(description ?? '');
  const known = OPTIONS.find(([words]) => words.test(name));
  return known ? name.replace(known[0], t(known[1], known[2])) : name.replace(/\sEFI\b/, '');
};

/** The server doesn't have it, such as "No GPU". */
export const isNone = (description?: unknown) => /^no\s/i.test(String(description ?? ''));

/** Every server has it, whatever is chosen. */
export const isStandard = (description?: unknown) => /^(dedicated\/unshared port|dedicated kvm|ddos protection)/i.test(String(description ?? ''));

const SYSTEM = /^(alma|arch|centos|cloudlinux|debian|fedora|freebsd|opensuse|oracle linux|proxmox|rocky|ubuntu|vmware|windows)/i;
/** Whether an operating system is chosen here. A form in CAMOS can give the question any name, so its choices count too. */
export const isSystem = (question?: unknown, ...choices: unknown[]) => /^(operating system|betriebssystem|system)$/i.test(String(question ?? '')) || choices.some((one) => SYSTEM.test(String(one ?? '')));
