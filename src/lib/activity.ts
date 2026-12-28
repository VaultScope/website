import { language, t } from '../i18n/pair';
import { day } from './format';

export type Area = 'services' | 'billing' | 'support' | 'security' | 'account';

/** One line of what happened, as `GET /storefront/activity` answers it. */
export interface Entry {
  id: string;
  area: Area;
  action: string;
  /** What it was done to: often an id. */
  target?: string | null;
  /** The same in the API's own words, in English. */
  detail?: string | null;
  created_at: string;
  /** The service it is about, by its name today. */
  service_id?: string | null;
  service_name?: string | null;
  /** Name of the API key that did it. */
  api_key?: string | null;
  by_support?: boolean;
  actor?: 'you' | 'api_key' | 'support' | 'system';
}

export interface Answer {
  items: Entry[];
  total: number;
  page: number;
  total_pages: number;
  /** How many entries each area has with the other filters. */
  areas: { area: Area; count: number }[];
}

/** So many entries come at once. */
export const PER_PAGE = 50;
/** What the page asks for before anything is filtered. */
export const ACTIVITY = `/storefront/activity?page=1&per_page=${PER_PAGE}`;

interface Words {
  en: string;
  de: string;
  /** Takes `x` and `y` out of what the API wrote. `name` is the service's name back then, `it` a stand-in for a missing one. */
  from?: RegExp;
  /** What else someone may type to find it. */
  also?: string;
}

const w = (en: string, de: string, from?: RegExp, also?: string): Words => ({ en, de, from, also });

/**
 * Everything the API records, in words. `{it}` is the service. `{x}` is the target when nothing
 * is taken out of the API's own text. What stands in brackets is left out when it isn't known.
 */
const WORDS: Record<string, Words> = {
  /* Services */
  order_placed: w('Ordered {it}[ ({x})]', '{it}[ ({x})] bestellt', /^Ordered (?<x>.+)$/, 'order Bestellung'),
  details_added: w('Added the missing details of an order', 'Fehlende Angaben zu einer Bestellung ergänzt', undefined, 'order Bestellung'),
  email_change_requested: w('Asked to change the email address to {x}', 'Änderung der E-Mail-Adresse auf {x} angefordert', undefined, 'mail'),
  email_changed: w('Changed the email address to {x}', 'E-Mail-Adresse auf {x} geändert', undefined, 'mail'),
  service_renamed: w('Renamed “{x}” to {it}', '„{x}“ in {it} umbenannt', /^Renamed "(?<x>.*)" to "(?<name>.*)"$/, 'rename'),
  service_reinstalled: w('Reinstalled {it}[ with {x}]', '{it}[ mit {x}] neu installiert', /" with (?<x>.+)$/, 'Neuinstallation'),
  service_cancelled: w('Cancelled {it} with immediate effect', '{it} mit sofortiger Wirkung gekündigt', undefined, 'cancellation Kündigung'),
  cancellation_scheduled: w('Cancelled {it} at period end', '{it} zum Laufzeitende gekündigt', undefined, 'cancellation Kündigung'),
  cancellation_withdrawn: w('Withdrew the cancellation of {it}', 'Kündigung von {it} zurückgenommen'),
  power_start: w('Started {it}', '{it} gestartet', undefined, 'Start'),
  power_stop: w('Stopped {it}', '{it} gestoppt', undefined, 'Stopp'),
  power_restart: w('Restarted {it}', '{it} neu gestartet', undefined, 'reboot Neustart'),
  power_kill: w('Force-stopped {it}', '{it} sofort beendet', undefined, 'kill'),
  group_start: w('Started the group {x}', 'Gruppe {x} gestartet'),
  group_stop: w('Stopped the group {x}', 'Gruppe {x} gestoppt'),
  group_restart: w('Restarted the group {x}', 'Gruppe {x} neu gestartet', undefined, 'Neustart'),
  console_opened: w('Opened the console of {it}', 'Konsole von {it} geöffnet', undefined, 'IPMI KVM VNC'),
  rescue_started: w('Started the rescue system of {it}', 'Rescue-System von {it} gestartet', undefined, 'restart Neustart'),
  rescue_ended: w('Restarted {it} into its own system', '{it} wieder mit dem eigenen System gestartet', undefined, 'rescue restart Neustart'),
  root_password_changed: w('Set a new root password for {it}', 'Neues Root-Passwort für {it} gesetzt'),
  iso_inserted: w('Mounted the ISO image “{x}” on {it}', 'ISO-Image „{x}“ in {it} eingelegt', /^Put "(?<x>.*)" into the drive of "/),
  iso_removed: w('Unmounted the ISO image from {it}', 'ISO-Image aus {it} entfernt'),
  reverse_dns_changed: w('Changed the name of {x}, an address of {it}[, to {y}]', 'Namen von {x}, einer Adresse von {it},[ auf {y}] geändert', /^(?<x>\S+) of "(?<name>.*)" (?:leads back to (?<y>\S+)|has no name)/, 'rDNS PTR'),
  remote_access_viewed: w('Viewed the remote access login of {it}', 'Zugangsdaten für den Fernzugriff auf {it} angesehen', undefined, 'IPMI KVM password Passwort'),
  snapshot_created: w('Created the snapshot “{x}” of {it}', 'Snapshot „{x}“ von {it} erstellt', /^Created the snapshot "(?<x>.*)" of "/, 'Sicherung'),
  snapshot_deleted: w('Deleted the snapshot “{x}” of {it}', 'Snapshot „{x}“ von {it} gelöscht', /^Deleted the snapshot "(?<x>.*)" of "/, 'Sicherung'),
  snapshot_restored: w('Restored {it} to the snapshot “{x}”', '{it} auf den Snapshot „{x}“ zurückgesetzt', /^Put "(?<name>.*)" back to the snapshot "(?<x>.*)"$/, 'restore Sicherung wiederhergestellt'),
  storage_password_changed: w('Created a new password for {it}', 'Neues Passwort für {it} erstellt', undefined, 'SFTP'),
  storage_link_added: w('Shared {x} of {it}', '{x} aus {it} geteilt', /^Shared (?<x>.+) of "[^"]*" with a public link$/, 'link share Freigabe'),
  storage_link_removed: w('Deleted the public link to {x} of {it}', 'Öffentlichen Link zu {x} aus {it} gelöscht', /^Deleted the public link to (?<x>.+) of "[^"]*"$/, 'link share Freigabe'),
  storage_keys_changed: w('Changed the SSH keys of {it}', 'SSH-Schlüssel von {it} geändert', undefined, 'SFTP'),
  settings_changed: w('Changed the settings of {it}', 'Einstellungen von {it} geändert', undefined, 'configuration Konfiguration'),
  database_created: w('Created the database {x} for {it}', 'Datenbank {x} für {it} angelegt', /^Created the database (?<x>\S+) for/),
  database_deleted: w('Deleted a database of {it}', 'Eine Datenbank von {it} gelöscht'),
  database_password_reset: w('Set a new password for a database of {it}', 'Passwort einer Datenbank von {it} neu festgelegt'),
  domain_added: w('Added {x} to {it}', '{x} zu {it} hinzugefügt', /^Added (?<x>\S+) to/, 'domain address Adresse'),
  domain_removed: w('Removed the domain {x}', 'Domain {x} entfernt', /^Removed (?<x>\S+)/, 'address Adresse'),
  domain_primary: w('Made {x} the main address[ of {it}]', '{x} als Hauptadresse[ von {it}] festgelegt', /^Made (?<x>\S+) the main/, 'domain'),
  backup_created: w('Started the backup “{x}” of {it}', 'Backup „{x}“ von {it} gestartet', /^Started the backup "(?<x>.*)" of "/, 'Sicherung'),
  backup_deleted: w('Deleted a backup of {it}', 'Ein Backup von {it} gelöscht', undefined, 'Sicherung'),
  backup_restored: w('Restored a backup of {it}', 'Ein Backup von {it} wiederhergestellt', undefined, 'Sicherung'),
  backup_downloaded: w('Downloaded a backup of {it}', 'Ein Backup von {it} heruntergeladen', undefined, 'Sicherung'),
  backup_copied: w('Copied a backup of {it} to {x}', 'Ein Backup von {it} nach {x} kopiert', /to the storage "(?<x>.*)"$/, 'Sicherung SFTP storage Speicher'),
  server_backup_command: w('Created a command to back up {it} to {x}', 'Befehl zum Sichern von {it} nach {x} erstellt', /to the storage "(?<x>.*)"$/, 'Sicherung restic SFTP'),
  server_backup_connected: w('{it} was connected to {x} for backups', '{it} wurde für Backups mit {x} verbunden', /to the storage "(?<x>.*)"$/, 'Sicherung restic SFTP'),
  server_backup_password: w('Viewed the backup password of {it}', 'Backup-Passwort von {it} angesehen', undefined, 'Sicherung restic'),
  server_backup_ended: w('Disconnected {it} from its backup storage', '{it} vom Backup-Speicher getrennt', undefined, 'Sicherung restic SFTP'),
  backup_storage_on: w('Set {x} as the storage for new backups of {it}', '{x} als Speicher für neue Backups von {it} festgelegt', /to the storage "(?<x>.*)"$/, 'Sicherung SFTP copy Kopie'),
  backup_storage_off: w('Stopped copying new backups of {it}', 'Kopieren neuer Backups von {it} beendet', undefined, 'Sicherung SFTP storage Speicher'),
  daily_backup_on: w('Turned on the nightly backup of {it}', 'Nächtliches Backup von {it} eingeschaltet', undefined, 'daily tägliches Sicherung'),
  daily_backup_off: w('Turned off the nightly backup of {it}', 'Nächtliches Backup von {it} ausgeschaltet', undefined, 'daily tägliches Sicherung'),
  auto_update_on: w('Turned on automatic updates of {it}', 'Automatische Updates von {it} eingeschaltet', undefined, 'Aktualisierung'),
  auto_update_changed: w('Changed the automatic updates of {it}', 'Automatische Updates von {it} geändert', undefined, 'Aktualisierung'),
  auto_update_off: w('Turned off automatic updates of {it}', 'Automatische Updates von {it} ausgeschaltet', undefined, 'Aktualisierung'),
  auto_update_started: w('Started the automatic update of {it}[ from {x}][ to {y}]', 'Automatisches Update von {it}[ von {x}][ auf {y}] begonnen', /" from (?<x>.+) to (?<y>.+)$/, 'Aktualisierung'),
  auto_updated: w('Updated {it} automatically[ from {x}][ to {y}]', '{it} automatisch[ von {x}][ auf {y}] aktualisiert', /" automatically from (?<x>.+) to (?<y>.+)$/, 'Aktualisierung'),
  auto_update_undone: w('Undid the automatic update of {it}[ to {x}]', 'Automatisches Update von {it}[ auf {x}] zurückgenommen', /" to (?<x>.+)$/, 'rollback Aktualisierung'),
  auto_update_failed: w('The automatic update of {it}[ to {x}] failed', 'Automatisches Update von {it}[ auf {x}] fehlgeschlagen', /" to (?<x>.+) failed$/, 'Aktualisierung'),
  web_login_set: w('Protected {it} with a password', '{it} mit einem Passwort geschützt', /^Protected "/, 'login password Passwortschutz'),
  web_login_removed: w('Removed the password in front of {it}', 'Passwortschutz von {it} entfernt', /^Removed the password in front of "/, 'login password Passwortschutz'),
  firewall_added: w('Created the firewall “{x}”', 'Firewall „{x}“ erstellt', /^Created the firewall "(?<x>.*)"$/, 'port rule Regel'),
  firewall_changed: w('Changed the firewall “{x}”', 'Firewall „{x}“ geändert', /^Changed the firewall "(?<x>.*)"$/, 'port rule Regel'),
  firewall_deleted: w('Deleted the firewall “{x}”', 'Firewall „{x}“ gelöscht', /^Deleted the firewall "(?<x>.*)"$/, 'port rule Regel'),
  firewall_on: w('Turned on the firewall “{x}” for {it}', 'Firewall „{x}“ für {it} eingeschaltet', /^Put the firewall "(?<x>.*)" onto "/, 'port rule Regel'),
  firewall_off: w('Took the firewall “{x}” off {it}', 'Firewall „{x}“ von {it} entfernt', /^Took the firewall "(?<x>.*)" off "/, 'port rule Regel'),
  transfer_started: w('Created a code to hand over {it}', 'Code zur Übergabe von {it} erstellt', undefined, 'transfer owner Besitzer Konto'),
  transfer_withdrawn: w('Withdrew the code to hand over {it}', 'Code zur Übergabe von {it} zurückgezogen', undefined, 'transfer owner Besitzer Konto'),
  transfer_done: w('Handed over {it} to {x}', '{it} an {x} übergeben', /" to (?<x>\S+)$/, 'transfer owner Besitzer Konto'),
  transfer_accepted: w('Took over {it}', '{it} übernommen', undefined, 'transfer owner Besitzer Konto'),
  transfer_code_failed: w('Entered a transfer code that doesn’t exist', 'Einen ungültigen Übergabe-Code eingegeben', undefined, 'transfer'),
  transfer_password_failed: w('Wrong password while handing over a service', 'Falsches Passwort bei der Übergabe eines Dienstes', undefined, 'transfer'),
  guest_invited: w('Invited {x} to {it}', '{x} zu {it} eingeladen', /^Invited (?<x>\S+) to "/, 'shared access guest Zugriff Gast Freigabe'),
  guest_accepted: w('{x} now has access to {it}', '{x} hat jetzt Zugriff auf {it}', /^(?<x>\S+) accepted/, 'shared access guest Zugriff Gast Freigabe'),
  guest_changed: w('Changed the permissions of {x} for {it}', 'Berechtigungen von {x} für {it} geändert', /^Changed what (?<x>\S+) may do/, 'shared access guest Zugriff Gast Freigabe'),
  guest_removed: w('Removed the access of {x} to {it}', '{x} den Zugriff auf {it} entzogen', /^Took the access of (?<x>\S+) away/, 'shared access guest Zugriff Gast Freigabe'),
  runtime_changed: w('Switched {it} to {x}', '{it} auf {x} umgestellt', /^Switched ".*" to (?<x>.+)$/, 'version java node'),
  schedule_created: w('Created the schedule “{x}” for {it}', 'Zeitplan „{x}“ für {it} erstellt', /^Created the schedule "(?<x>.*)" of "/, 'cron automatic automatisch'),
  schedule_changed: w('Changed the schedule “{x}” of {it}', 'Zeitplan „{x}“ von {it} geändert', /^Changed the schedule "(?<x>.*)" of "/, 'cron automatic automatisch'),
  schedule_deleted: w('Deleted the schedule “{x}” of {it}', 'Zeitplan „{x}“ von {it} gelöscht', /^Deleted the schedule "(?<x>.*)" of "/, 'cron automatic automatisch'),
  schedule_run: w('Ran the schedule “{x}” of {it}', 'Zeitplan „{x}“ von {it} ausgeführt', /^Ran the schedule "(?<x>.*)" of "/, 'cron automatic automatisch'),
  file_saved: w('Saved the file {x} of {it}', 'Datei {x} von {it} gespeichert', /^Saved "(?<x>.*)" on "/, 'upload edit hochgeladen bearbeitet'),
  file_renamed: w('Renamed “{x}” to “{y}” on {it}', '„{x}“ auf {it} in „{y}“ umbenannt', /^Renamed "(?<x>.*)" to "(?<y>.*)" on "/, 'file Datei'),
  files_deleted: w('Deleted files of {it}: {x}', 'Dateien von {it} gelöscht: {x}', /^Deleted (?<x>.*) in ".*" on "/, 'file Datei'),
  file_extracted: w('Extracted “{x}” on {it}', '„{x}“ auf {it} entpackt', /^Unpacked "(?<x>.*)" on "/, 'archive Archiv Datei'),
  command_sent: w('Sent a command to {it}', 'Befehl an {it} gesendet', undefined, 'console Konsole'),
  app_version_update: w('Updated {it} from {x} to {y}', '{it} von {x} auf {y} aktualisiert', /from (?<x>(?:Build )?\S+) to (?<y>(?:Build )?\S+) started/, 'version update'),
  ocd_move_command: w('Created a command to move {x} to another server', 'Befehl für den Umzug von {x} auf einen anderen Server erstellt', /that moves (?<x>.+) to another server$/, 'Umzug migration'),
  ocd_move_started: w('The move to the server {x} started', 'Umzug auf den Server {x} begonnen', /server "(?<x>.*)" started$/, 'Umzug migration'),
  ocd_moved: w('Moved apps to the server {x}', 'Apps auf den Server {x} umgezogen', /server "(?<x>.*)"$/, 'Umzug migration'),
  ocd_move_failed: w('The move to the server {x} failed', 'Umzug auf den Server {x} fehlgeschlagen', /server "(?<x>.*)" failed$/, 'Umzug migration'),
  ocd_move_cancelled: w('Cancelled the move of apps to another server', 'Umzug von Apps auf einen anderen Server abgebrochen', undefined, 'Umzug migration'),
  ocd_bundle_exported: w('Exported {x} as Docker Compose files', '{x} als Docker-Compose-Dateien exportiert'),

  /* Billing */
  invoice_paid: w('Paid invoice {x}', 'Rechnung {x} bezahlt', undefined, 'payment Zahlung'),
  invoice_due_7d_warning: w('Sent a reminder: invoice {x} is due soon', 'Erinnerung verschickt: Rechnung {x} wird bald fällig', undefined, 'payment Zahlung'),
  invoice_overdue: w('Invoice {x} is overdue', 'Rechnung {x} ist überfällig', undefined, 'late payment Zahlung'),
  upcoming_payment_7d_notice: w('Sent a reminder: {it} renews on {x}', 'Erinnerung verschickt: {it} verlängert sich am {x}', /\(due (?<x>\d{4}-\d{2}-\d{2})\)/, 'payment Zahlung'),
  service_paused: w('Paused {it} because of an unpaid invoice', '{it} wegen einer offenen Rechnung pausiert', undefined, 'suspended gesperrt'),
  service_resumed: w('Started {it} again after the payment', '{it} nach der Zahlung wieder gestartet'),
  domain_addon_booked: w('Added the Domain Add-On', 'Domain-Add-on gebucht'),
  domain_addon_cancelled: w('Cancelled the Domain Add-On at period end', 'Domain-Add-on zum Laufzeitende gekündigt', undefined, 'cancellation Kündigung'),

  /* Support, and the forum */
  ticket_created: w('Opened the ticket “{x}”', 'Ticket „{x}“ eröffnet'),
  ticket_offer_accepted: w('Accepted the offer “{x}”', 'Angebot „{x}“ angenommen', undefined, 'ticket quote approve order Ticket Freigabe zustimmen'),
  ticket_offer_declined: w('Declined the offer “{x}”', 'Angebot „{x}“ abgelehnt', undefined, 'ticket quote reject Ticket Freigabe'),
  ticket_closed: w('Closed the ticket “{x}”', 'Ticket „{x}“ geschlossen', undefined, 'solved gelöst'),
  ticket_replied: w('Replied to the ticket “{x}”', 'Auf das Ticket „{x}“ geantwortet', undefined, 'answer Antwort'),
  post_removed: w('Your post in “{x}” was removed from the forum: {y}', 'Ihr Beitrag in „{x}“ wurde aus dem Forum entfernt: {y}', /^[^:]+: (?<x>.+?) \((?<y>.+)\)$/),
  thread_removed: w('Your discussion “{x}” was removed from the forum: {y}', 'Ihre Diskussion „{x}“ wurde aus dem Forum entfernt: {y}', /^[^:]+: (?<x>.+?) \((?<y>.+)\)$/),

  /* Security */
  login: w('Signed in', 'Angemeldet', undefined, 'login sign-in Anmeldung eingeloggt'),
  login_passkey: w('Signed in with a passkey', 'Mit einem Passkey angemeldet', undefined, 'login sign-in Anmeldung eingeloggt'),
  '2fa_recovery_used': w('Signed in with a recovery code', 'Mit einem Wiederherstellungscode angemeldet', undefined, 'login sign-in 2FA Anmeldung'),
  credentials_deleted: w('Deleted the stored password of {it}', 'Gespeichertes Passwort von {it} gelöscht', undefined, 'password Passwort'),
  credentials_viewed: w('Viewed the sign-in details of {it}', 'Zugangsdaten von {it} angesehen', undefined, 'password Passwort'),
  database_password_viewed: w('Viewed a database password of {it}', 'Datenbankpasswort von {it} angesehen'),
  session_ended: w('Signed out one device', 'Ein Gerät abgemeldet', undefined, 'session logout Sitzung Abmeldung'),
  sessions_ended: w('Signed out all other devices', 'Alle anderen Geräte abgemeldet', undefined, 'session logout Sitzung Abmeldung'),
  password_changed: w('Changed the password', 'Passwort geändert'),
  password_reset: w('Set a new password with a link from an email', 'Passwort über einen Link aus einer E-Mail neu festgelegt', undefined, 'forgot vergessen zurückgesetzt'),
  '2fa_enabled': w('Turned on two-factor authentication', 'Zwei-Faktor-Authentifizierung eingeschaltet', undefined, '2FA TOTP'),
  '2fa_disabled': w('Turned off two-factor authentication', 'Zwei-Faktor-Authentifizierung ausgeschaltet', undefined, '2FA TOTP'),
  'security.passkey_added': w('Added the passkey “{x}”', 'Passkey „{x}“ hinzugefügt', /^Passkey added: (?<x>.+)$/),
  'security.passkey_removed': w('Removed the passkey “{x}”', 'Passkey „{x}“ entfernt', /^Passkey removed: (?<x>.+)$/),
  alert_added: w('Added an alert', 'Warnung eingerichtet', undefined, 'notification webhook discord ntfy email Benachrichtigung'),
  alert_changed: w('Changed an alert', 'Warnung geändert', undefined, 'notification webhook discord ntfy email Benachrichtigung'),
  alert_removed: w('Deleted an alert', 'Warnung gelöscht', undefined, 'notification webhook discord ntfy email Benachrichtigung'),
  ssh_key_added: w('Added the SSH key “{x}”', 'SSH-Schlüssel „{x}“ hinzugefügt', /^Saved the SSH key "(?<x>.*)" \(/),
  ssh_key_removed: w('Deleted the SSH key “{x}”', 'SSH-Schlüssel „{x}“ gelöscht', /^Removed the SSH key "(?<x>.*)"$/),
  script_added: w('Added the start script “{x}”', 'Startskript „{x}“ hinzugefügt', /^Saved the start script "(?<x>.*)"$/, 'cloud-init'),
  script_removed: w('Deleted the start script “{x}”', 'Startskript „{x}“ gelöscht', /^Deleted the start script "(?<x>.*)"$/, 'cloud-init'),
  'security.passkey_failed': w('Wrong password while adding a passkey', 'Falsches Passwort beim Hinzufügen eines Passkeys'),
  'security.sftp_password': w('Set a new SFTP password', 'SFTP-Passwort neu festgelegt'),
  'security.sftp_password_failed': w('Wrong password while changing the SFTP password', 'Falsches Passwort beim Ändern des SFTP-Passworts'),
  api_key_created: w('Created the API key “{x}”', 'API-Schlüssel „{x}“ erstellt', /^Created API key '(?<x>.*)' \(/),
  app_connected: w('Connected {x}[ for the Discord account {y}]', '{x}[ für das Discord-Konto {y}] verbunden', /^Connected (?<x>.+?)(?: for the Discord account (?<y>.+?))? \(permissions: /, 'app MCP Vi AI KI access Zugriff'),
  app_removed: w('Removed the access of {x}', '{x} den Zugriff entzogen', undefined, 'app MCP Vi AI KI revoked getrennt'),
  approval_allowed: w('Allowed a request from {x}', 'Anfrage von {x} erlaubt', undefined, 'app MCP AI KI approval Freigabe'),
  approval_refused: w('Refused a request from {x}', 'Anfrage von {x} abgelehnt', undefined, 'app MCP AI KI approval Freigabe'),
  app_left: w('{x} gave up its access', '{x} hat den eigenen Zugriff beendet', undefined, 'app MCP Vi AI KI disconnected getrennt'),
  app_blocked: w('Shut out {x}: an old sign-in was used a second time', 'Zugriff von {x} gesperrt: Eine alte Anmeldung wurde ein zweites Mal benutzt', undefined, 'app MCP AI KI blocked gesperrt'),
  api_key_revoked: w('Revoked the API key {x}…', 'API-Schlüssel {x}… widerrufen', /^Revoked API key (?<x>[^\s…]+)/, 'deleted gelöscht'),

  /* Account */
  registered: w('Created the account', 'Konto erstellt', undefined, 'sign-up Registrierung'),
  'Account Initialized': w('Created the account', 'Konto erstellt', undefined, 'sign-up Registrierung'),
  profile_updated: w('Changed the account details', 'Kontodaten geändert', undefined, 'address Adresse Anschrift name'),
  billing_email_added: w('Added {x} as a recipient of invoices', '{x} als Rechnungsempfänger hinzugefügt'),
  billing_email_removed: w('Removed {x} as a recipient of invoices', '{x} als Rechnungsempfänger entfernt'),
  discord_linked: w('Linked Discord', 'Discord verknüpft'),
  discord_unlinked: w('Unlinked Discord', 'Discord getrennt'),
  partner_flag_changed: w('Got the partner role', 'Partnerrolle erhalten'),
  partner_role_removed: w('Lost the partner role', 'Partnerrolle verloren'),
  'account.data_export': w('Requested a data export', 'Datenexport angefordert'),
  account_closed: w('Deleted the account', 'Konto gelöscht'),
};

/** One action that means two things: which one it is only stands in the details. */
const APART: [action: string, detail: RegExp, words: string][] = [
  ['login', /\(passkey\)$/, 'login_passkey'],
  ['credentials_viewed', /database/, 'database_password_viewed'],
  ['partner_flag_changed', /removed/, 'partner_role_removed'],
];

/** A part of a sentence: words, or the service that it is about. */
export type Piece = string | { service: string; id: string | null };

/** What happened, in the reader's language. What isn't known here stands as the API wrote it. */
export function say(e: Entry): Piece[] {
  const detail = e.detail ?? '';
  const words = WORDS[APART.find(([action, form]) => action === e.action && form.test(detail))?.[2] ?? e.action];
  const plain = [detail || e.action];
  if (!words) return plain;

  const taken: Record<string, string | undefined> = words.from ? { ...words.from.exec(detail)?.groups } : { x: e.target ?? undefined };
  const last = [...detail.matchAll(/"([^"]+)"/g)].pop()?.[1];
  const it = taken.name || e.service_name || last || (words.en.includes('({x})') ? taken.x : undefined);
  // "Ordered CX22 (CX22)" says nothing more than "Ordered CX22".
  const twice = words.en.includes('{it}') && taken.x === it;
  const known: Record<string, string | undefined> = { it, x: twice ? undefined : date(taken.x), y: taken.y };
  const complete = (part: string) => [...part.matchAll(/\{(\w+)\}/g)].every(([, key]) => known[key]);

  const text = (language() === 'de' ? words.de : words.en).replace(/\[([^\]]*)\]/g, (_, part: string) => (complete(part) ? part : ''));
  if (!complete(text)) return plain;
  return text
    .split(/(\{\w+\})/)
    .filter(Boolean)
    .map((part) => (part === '{it}' ? { service: it!, id: e.service_id ?? null } : part.replace(/^\{(\w+)\}$/, (_, key: string) => known[key]!)));
}

const date = (value?: string) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? day(value) : value);

const simple = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/**
 * The actions whose words, as shown here, have this in them. The API searches its own English text,
 * and finds these as well.
 */
export function actionsFor(word: string): string[] {
  const wanted = simple(word);
  if (!wanted) return [];
  const found = Object.keys(WORDS).filter((action) => {
    const { en, de, also } = WORDS[action];
    const shown = (t(en, de)).replace(/[[\]]|\{\w+\}/g, ' ');
    return simple(`${shown} ${also ?? ''}`).includes(wanted);
  });
  return [...new Set(found.map((words) => APART.find(([, , name]) => name === words)?.[0] ?? words))];
}
