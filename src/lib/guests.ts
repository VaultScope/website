import { t } from '../i18n/pair';

/** Other people on an app or a game server. They work in the OCD panel, with the rights they were given. */
export type Right = 'console' | 'files' | 'backups' | 'schedules' | 'databases' | 'settings';

export interface Guest {
  id: string;
  email: string;
  rights: Right[];
  /** Empty until they accept. */
  accepted_at?: string | null;
}

/** A server of someone else that this account may work on, or is invited to. */
export interface SharedServer {
  id: string;
  name: string;
  owner: string;
  app?: string | null;
  slug?: string | null;
  rights: Right[];
  accepted: boolean;
  panel_url?: string | null;
}
export const SHARED = '/storefront/ocd/shared';

export const rights = (game: boolean): [Right, string][] => [
  ['console', t('Console, start and stop', 'Konsole, Starten und Stoppen')],
  ['files', t('Files', 'Dateien')],
  ['backups', 'Backups'],
  ['schedules', t('Schedules', 'Zeitpläne')],
  ...(game ? [] : [['databases', t('Databases', 'Datenbanken')] as [Right, string]]),
  ['settings', t('Settings', 'Einstellungen')],
];

export const rightsText = (all: Right[]) => rights(false).filter(([id]) => all.includes(id)).map(([, name]) => name).join(', ');

/** What the panel's log calls something, in words. The longest fitting start counts. */
const EVENTS: [string, en: string, de: string][] = [
  ['server:console.command', 'Command sent', 'Befehl gesendet'],
  ['server:power.start', 'Started', 'Gestartet'],
  ['server:power.stop', 'Stopped', 'Gestoppt'],
  ['server:power.restart', 'Restarted', 'Neu gestartet'],
  ['server:power.kill', 'Force stopped', 'Sofort beendet'],
  ['server:file.read', 'File opened', 'Datei geöffnet'],
  ['server:file.write', 'File saved', 'Datei gespeichert'],
  ['server:file.delete', 'File deleted', 'Datei gelöscht'],
  ['server:file.rename', 'File renamed or moved', 'Datei umbenannt oder verschoben'],
  ['server:file.copy', 'File copied', 'Datei kopiert'],
  ['server:file.compress', 'Archive created', 'Archiv erstellt'],
  ['server:file.decompress', 'Archive unpacked', 'Archiv entpackt'],
  ['server:file.download', 'File downloaded', 'Datei heruntergeladen'],
  ['server:file.create-directory', 'Folder created', 'Ordner erstellt'],
  ['server:file.uploaded', 'File uploaded', 'Datei hochgeladen'],
  ['server:file.pull', 'File downloaded from an address', 'Datei von einer Adresse geladen'],
  ['server:sftp', 'File changed by SFTP', 'Datei per SFTP geändert'],
  ['server:backup.start', 'Backup started', 'Backup gestartet'],
  ['server:backup.complete', 'Backup finished', 'Backup fertig'],
  ['server:backup.fail', 'Backup failed', 'Backup fehlgeschlagen'],
  ['server:backup.restore', 'Backup restored', 'Backup eingespielt'],
  ['server:backup.delete', 'Backup deleted', 'Backup gelöscht'],
  ['server:backup.download', 'Backup downloaded', 'Backup heruntergeladen'],
  ['server:backup', 'Backup changed', 'Backup geändert'],
  ['server:database', 'Database changed', 'Datenbank geändert'],
  ['server:schedule.execute', 'Schedule run', 'Zeitplan ausgeführt'],
  ['server:schedule', 'Schedule changed', 'Zeitplan geändert'],
  ['server:task', 'Schedule changed', 'Zeitplan geändert'],
  ['server:startup.image', 'Version changed', 'Version geändert'],
  ['server:startup', 'Setting changed', 'Einstellung geändert'],
  ['server:settings', 'Name or description changed', 'Name oder Beschreibung geändert'],
  ['server:reinstall', 'Reinstalled', 'Neu installiert'],
  ['server:allocation', 'Port changed', 'Port geändert'],
  ['server:subuser.create', 'Access granted', 'Zugriff erlaubt'],
  ['server:subuser.delete', 'Access removed', 'Zugriff entzogen'],
  ['server:subuser', 'Access changed', 'Zugriff geändert'],
];
export function eventText(event: string): string {
  const found = EVENTS.filter(([start]) => event.startsWith(start)).sort((a, b) => b[0].length - a[0].length)[0];
  return found ? t(found[1], found[2]) : t('Something else changed', 'Sonstige Änderung');
}
