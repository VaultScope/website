import { language, t } from '../i18n/pair';
import { errorStatus, Told } from './httpError';

export { Told };

/**
 * What went wrong, for the person at the screen and in their language.
 *
 * The API explains itself in English. What customers can run into is known here: as the German
 * text, or as [English, German] where the API's own words are meant for developers. Everything
 * else is shown as the API wrote it, so no reason is ever lost.
 */
type Known = string | [en: string, de: string];

const PASSWORD_WRONG = 'Das aktuelle Passwort stimmt nicht.';
const NOT_THIS_SERVICE = 'Dieser Dienst wurde nicht gefunden.';
const NOT_THIS_GROUP = 'Diese Gruppe wurde nicht gefunden.';
const NOT_THIS_DOMAIN = 'Diese Domain wurde nicht gefunden.';
const SETTING_UP: Known = ['This service is still being set up.', 'Dieser Dienst wird noch eingerichtet.'];
const ONLY_RUNNING: Known = ['This only works while the service is active.', 'Das geht nur, solange der Dienst aktiv ist.'];
const USED_LINK = 'Dieser Bestelllink wurde bereits verwendet oder ist abgelaufen.';
const OTHER_PAYMENT: Known = ['This payment belongs to another order.', 'Diese Zahlung gehört zu einer anderen Bestellung.'];
const CHECK_VAT: Known = ['Check the VAT ID. It starts with the country code, such as DE123456789.', 'Bitte prüfen Sie die USt-IdNr. Sie beginnt mit dem Ländercode, zum Beispiel DE123456789.'];
const DOMAIN_FORM: Known = ['Enter a valid domain, such as app.example.com.', 'Bitte geben Sie eine gültige Domain ein, zum Beispiel app.example.com.'];
const NOT_AN_IMAGE = 'Nur Bilder im Format PNG, JPEG oder WebP sind möglich.';
const NOT_CONFIGURED: Known = ['Online payment is not available right now. Please contact support.', 'Die Online-Zahlung ist gerade nicht verfügbar. Bitte schreiben Sie dem Support.'];

const KNOWN: Record<string, Known> = {
  /* Moving to another server */
  'choose between 1 and 20 apps': 'Bitte wählen Sie 1 bis 20 Apps.',
  'one of these apps is being moved right now': 'Eine dieser Apps zieht gerade um.',
  'this move is over already': 'Dieser Umzug ist schon beendet.',
  /* Automatic updates */
  "the server doesn't answer right now. try again in a minute": 'Der Server antwortet gerade nicht. Bitte versuchen Sie es in einer Minute noch einmal.',
  "this time zone isn't known": 'Diese Zeitzone ist nicht bekannt.',
  'choose at least one day, a time, and 1 to 12 hours': 'Bitte wählen Sie mindestens einen Tag, eine Uhrzeit und 1 bis 12 Stunden.',
  "this app can't update itself": 'Diese App kann sich nicht selbst aktualisieren.',
  'an automatic update is under way. wait until it is done': 'Gerade läuft ein automatisches Update. Bitte warten Sie, bis es fertig ist.',
  /* A password in front of an app */
  "passwords can't be set right now. try again later": 'Passwörter lassen sich gerade nicht setzen. Bitte versuchen Sie es später noch einmal.',
  'game servers have a password of their own': 'Gameserver haben ein eigenes Passwort.',
  'the name can have letters, digits, dots, hyphens and underscores, up to 32 characters': 'Der Name darf aus Buchstaben ohne Umlaute, Ziffern, Punkten, Binde- und Unterstrichen bestehen und höchstens 32 Zeichen lang sein.',
  'the password needs 8 to 72 characters': 'Das Passwort braucht 8 bis 72 Zeichen.',
  /* Firewalls */
  "this firewall doesn't exist any more": 'Diese Firewall gibt es nicht mehr.',
  'enter a port from 1 to 65535, or a range such as 8000-8100': 'Bitte geben Sie einen Port von 1 bis 65535 oder einen Bereich wie 8000-8100 ein.',
  'take this firewall off your servers first': 'Bitte entfernen Sie diese Firewall zuerst von Ihren Servern.',
  'on a dedicated server, a rule can only be limited to ipv4 addresses': 'Auf einem dedizierten Server lässt sich eine Regel nur auf IPv4-Adressen beschränken.',
  /* Handing a service over */
  'too many wrong passwords. try again in an hour': 'Zu viele falsche Passwörter. Bitte versuchen Sie es in einer Stunde noch einmal.',
  'too many wrong attempts. please wait 15 minutes and try again': 'Zu viele falsche Versuche. Bitte warten Sie 15 Minuten und versuchen Sie es dann noch einmal.',
  'you already have as many of this product as one account can have': 'Von diesem Produkt gibt es nicht mehr pro Konto, als Sie schon haben.',
  'too many wrong codes. try again in an hour': 'Zu viele falsche Codes. Bitte versuchen Sie es in einer Stunde noch einmal.',
  'something has to be settled before this service can be handed over. load the page again': 'Bevor Sie diesen Dienst übergeben können, muss noch etwas erledigt werden. Bitte laden Sie die Seite neu.',
  "this code doesn't exist, or it is no longer valid": 'Diesen Code gibt es nicht, oder er gilt nicht mehr.',
  'this service is already in your account. enter the code in the account that takes it over': 'Dieser Dienst ist schon in Ihrem Konto. Geben Sie den Code in dem Konto ein, das ihn übernimmt.',
  'please agree to the terms first': 'Bitte stimmen Sie zuerst den Bedingungen zu.',
  'complete the billing address in your account first': ['Add your name and address under Account first. The invoices need them.', 'Bitte tragen Sie zuerst unter „Konto“ Ihren Namen und Ihre Adresse ein. Die Rechnungen brauchen sie.'],
  'the current owner still has to settle something before you can take this service over': 'Der bisherige Besitzer muss noch etwas erledigen, bevor Sie den Dienst übernehmen können.',
  'the price has changed. enter the code again to see the new one': 'Der Preis hat sich geändert. Geben Sie den Code noch einmal ein, um den neuen zu sehen.',
  /* Alerts */
  "this alert doesn't exist any more": 'Diese Warnung gibt es nicht mehr.',
  'choose what you want to be told about': 'Bitte wählen Sie, worüber wir Sie benachrichtigen sollen.',
  'you already have this alert': 'Diese Warnung haben Sie schon eingerichtet.',
  "messages on discord aren't available right now": 'Nachrichten auf Discord sind gerade nicht verfügbar.',
  'link your discord account first': 'Bitte verknüpfen Sie zuerst Ihr Discord-Konto.',
  "that isn't the address of a discord webhook. it begins with https://discord.com/api/webhooks/": 'Das ist nicht die Adresse eines Discord-Webhooks. Sie beginnt mit https://discord.com/api/webhooks/.',
  "that isn't the address of an ntfy topic. it looks like https://ntfy.sh/my-topic": 'Das ist nicht die Adresse eines ntfy-Topics. Sie sieht so aus: https://ntfy.sh/mein-topic.',
  "that isn't an access token of ntfy": 'Das ist kein Zugriffstoken von ntfy.',
  "this address can't be used. it has to begin with https:// and be reachable from the internet": 'Diese Adresse geht nicht. Sie muss mit https:// beginnen und aus dem Internet erreichbar sein.',
  'a test message was sent just now. wait ten seconds': 'Gerade wurde schon eine Testnachricht gesendet. Bitte warten Sie zehn Sekunden.',
  /* Files and commands */
  "files aren't available for this server yet": 'Dateien sind für diesen Dienst noch nicht verfügbar.',
  "files aren't available right now. please contact support": 'Die Dateien sind gerade nicht verfügbar. Bitte wenden Sie sich an den Support.',
  "this file or folder doesn't exist any more": 'Diese Datei oder diesen Ordner gibt es nicht mehr.',
  "that isn't possible with this file or folder": 'Das geht mit dieser Datei oder diesem Ordner nicht.',
  "that isn't a path on this server": 'Diesen Pfad gibt es auf dem Server nicht.',
  'a name can have up to 255 characters, without a slash': 'Ein Name darf höchstens 255 Zeichen lang sein und keinen Schrägstrich enthalten.',
  'choose between 1 and 200 files': 'Bitte wählen Sie 1 bis 200 Dateien aus.',
  'this file is too large to edit here. download it instead': 'Diese Datei ist zu groß, um sie hier zu bearbeiten. Laden Sie sie stattdessen herunter.',
  "this isn't a text file. download it instead": 'Das ist keine Textdatei. Laden Sie sie stattdessen herunter.',
  'the server is off. start it to send commands': 'Der Server ist aus. Starten Sie ihn, um Befehle zu senden.',
  'a command is one line with up to 1000 characters': 'Ein Befehl besteht aus einer Zeile mit höchstens 1000 Zeichen.',
  'this session has already ended': 'Diese Sitzung ist bereits beendet.',
  'this notification no longer exists': 'Diese Mitteilung gibt es nicht mehr.',
  /* Services */
  'service not found': NOT_THIS_SERVICE,
  'ocd service not found': [ 'Service not found.', NOT_THIS_SERVICE],
  'service not yet provisioned': SETTING_UP,
  'service is not yet provisioned': SETTING_UP,
  'power actions are not available on suspended or terminated services': ['A paused or ended service can’t be started or stopped.', 'Ein pausierter oder beendeter Dienst lässt sich nicht starten oder stoppen.'],
  'power actions are only available on active running services': ONLY_RUNNING,
  'ocd instance must be running to perform this action': ONLY_RUNNING,
  'service must be running to access the console': ONLY_RUNNING,
  'service must be running to request ipmi access': ONLY_RUNNING,
  'service must be running to reinstall the operating system': ONLY_RUNNING,
  'name cannot be empty': ['Enter a name.', 'Bitte geben Sie einen Namen ein.'],
  'name cannot contain control characters': 'Der Name enthält unzulässige Zeichen.',
  'a terminated service cannot be renamed': 'Ein beendeter Dienst lässt sich nicht umbenennen.',
  'suspended or already terminated services cannot be self-deleted. please contact support': ['A paused service can’t be deleted here. Please contact support.', 'Einen pausierten Dienst können Sie hier nicht löschen. Bitte schreiben Sie dem Support.'],
  'cannot delete a running, suspended, or already terminated service': ['This service can’t be deleted in its current state.', 'Dieser Dienst lässt sich in seinem jetzigen Zustand nicht löschen.'],
  'this service has a provisioning or lifecycle job currently in progress. please wait for it to finish and try again': ['Another action is still in progress for this service. Wait until it finishes, then try again.', 'Für diesen Dienst läuft gerade noch ein anderer Vorgang. Bitte warten Sie, bis er abgeschlossen ist, und versuchen Sie es dann noch einmal.'],
  'service is already terminated': ['This service has already ended.', 'Dieser Dienst ist bereits beendet.'],
  'suspended services cannot be self-cancelled. please contact support': ['A paused service can’t be cancelled here. Please contact support.', 'Einen pausierten Dienst können Sie hier nicht kündigen. Bitte schreiben Sie dem Support.'],
  'cannot restore a terminated service': ['An ended service can’t be restored.', 'Ein beendeter Dienst lässt sich nicht wiederherstellen.'],

  /* Apps and game servers */
  'ocd group not found': ['This group was not found.', NOT_THIS_GROUP],
  'target ocd group not found': ['This group was not found.', NOT_THIS_GROUP],
  'invalid ocd application group': ['This group was not found.', NOT_THIS_GROUP],
  'group name must be 1..80 characters': ['The name of a group can have up to 80 characters.', 'Der Name einer Gruppe kann höchstens 80 Zeichen lang sein.'],
  'this app isn\'t on the managed cluster, so it can\'t be reinstalled here': ['This app doesn’t run on our platform, so it can’t be reinstalled here.', 'Diese App läuft nicht auf unserer Plattform und lässt sich hier nicht neu installieren.'],
  'this app isn\'t on the managed cluster': ['This app doesn’t run on our platform.', 'Diese App läuft nicht auf unserer Plattform.'],
  'please confirm that you understand the update risks and have considered a backup': 'Bitte bestätigen Sie, dass Sie die Risiken kennen und an ein Backup gedacht haben.',
  'the app is being installed right now. try again when it\'s done': 'Die App wird gerade installiert. Bitte versuchen Sie es danach noch einmal.',
  'this app can\'t be updated in place': 'Diese App lässt sich hier nicht aktualisieren.',
  'select at least one of your apps to export': 'Bitte wählen Sie mindestens eine App.',
  'database name must contain 1..48 alphanumeric or underscore characters': ['The name of a database can have up to 48 letters, digits and underscores.', 'Der Name einer Datenbank kann aus höchstens 48 Buchstaben, Ziffern und Unterstrichen bestehen.'],
  'no managed shared database host is attached to this pelican node yet. deploy postgresql or mariadb from the ocd app store instead': ['Databases can’t be created for this app yet. Order PostgreSQL or MariaDB as a separate app instead.', 'Für diese App lassen sich noch keine Datenbanken anlegen. Bestellen Sie PostgreSQL oder MariaDB stattdessen als eigene App.'],
  'container database not found': ['This database was not found.', 'Diese Datenbank wurde nicht gefunden.'],
  'backups aren\'t available for this server yet': 'Für diesen Server gibt es noch keine Backups.',
  'backups aren\'t available right now. please contact support': 'Backups sind gerade nicht verfügbar. Bitte schreiben Sie dem Support.',
  'this backup doesn\'t exist any more': 'Dieses Backup gibt es nicht mehr.',
  'the server is being installed or restored right now. try again once that is done': 'Der Server wird gerade installiert oder wiederhergestellt. Bitte versuchen Sie es danach noch einmal.',
  'give the schedule a name of up to 100 characters in one line': 'Geben Sie dem Zeitplan einen Namen mit höchstens 100 Zeichen.',
  'this isn\'t a valid time': 'Das ist keine gültige Zeitangabe.',
  'a schedule can run every five minutes at most': 'Ein Zeitplan kann höchstens alle fünf Minuten laufen.',
  'this day doesn\'t exist in the chosen month': 'Diesen Tag gibt es im gewählten Monat nicht.',
  'a schedule has one to ten steps': 'Ein Zeitplan hat einen bis zehn Schritte.',
  'a step can wait up to 15 minutes': 'Ein Schritt kann höchstens 15 Minuten warten.',
  'enter a command of up to 500 characters in one line': 'Geben Sie einen Befehl mit höchstens 500 Zeichen in einer Zeile ein.',
  'this server can\'t keep backups yet. please contact support': 'Für diesen Server sind noch keine Backups freigeschaltet. Bitte schreiben Sie dem Support.',
  'this server has as many schedules as it can have. delete one first': 'Dieser Server hat bereits die maximale Anzahl an Zeitplänen. Bitte löschen Sie zuerst einen.',
  'this schedule doesn\'t exist any more': 'Diesen Zeitplan gibt es nicht mehr.',
  'only the customer can let others in': 'Zugriff vergeben kann nur der Kunde selbst.',
  'only the customer can accept this': 'Annehmen kann das nur der Kunde selbst.',
  'choose at least one permission': 'Bitte wählen Sie mindestens eine Berechtigung.',
  'enter a valid email address': 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
  'this is your own address': 'Das ist Ihre eigene Adresse.',
  'you have sent many invitations today. try again tomorrow': 'Sie haben heute schon viele Einladungen gesendet. Versuchen Sie es morgen wieder.',
  'this person is invited already': 'Diese Person ist bereits eingeladen.',
  'up to 10 people can have access to a server': 'Auf einen Server können bis zu 10 Personen Zugriff haben.',
  'this person doesn\'t have access any more': 'Diese Person hat keinen Zugriff mehr.',
  'this invitation doesn\'t exist any more': 'Diese Einladung gibt es nicht mehr.',
  'please confirm your email address first': 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse.',
  'access for others isn\'t available right now. please contact support': 'Zugriff für andere ist gerade nicht verfügbar. Bitte schreiben Sie dem Support.',
  'the ocd panel did not answer. try again in a minute': 'Das OCD-Panel hat nicht geantwortet. Bitte versuchen Sie es in einer Minute noch einmal.',
  'this version isn\'t available for this server': 'Diese Version gibt es für diesen Server nicht.',
  'the version is set, but the restart failed. restart the server yourself': 'Die Version ist gesetzt, aber der Neustart hat nicht geklappt. Bitte starten Sie den Server selbst neu.',
  'schedules aren\'t available for this server yet': 'Zeitpläne sind für diesen Server noch nicht verfügbar.',
  'schedules aren\'t available right now. please contact support': 'Zeitpläne sind gerade nicht verfügbar. Bitte schreiben Sie dem Support.',
  'this only works for vps and dedicated servers': 'Das geht nur bei VPS und dedizierten Servern.',
  'the server isn\'t active right now': 'Der Server ist gerade nicht aktiv.',
  'this offer doesn\'t exist': 'Dieses Angebot gibt es nicht.',
  'this offer was already decided or withdrawn': 'Über dieses Angebot wurde schon entschieden, oder es wurde zurückgezogen.',
  'this offer has expired. reply to the ticket and we\'ll make you a new one': 'Dieses Angebot ist abgelaufen. Antworten Sie im Ticket, dann machen wir Ihnen ein neues.',
  'the price of this offer is a different one. load the page again': 'Der Preis dieses Angebots ist ein anderer. Bitte laden Sie die Seite neu.',
  'backups of this server were not set up': 'Für diesen Server sind keine Backups eingerichtet.',
  'only a finished backup can be copied': 'Nur ein fertiges Backup lässt sich kopieren.',
  'this backup is being copied already': 'Dieses Backup wird bereits kopiert.',
  'between 1 and 365 copies can be kept': 'Es lassen sich zwischen 1 und 365 Kopien behalten.',
  'all backup slots of this server are used. delete a backup first': 'Alle Backup-Plätze dieses Servers sind belegt. Bitte löschen Sie zuerst ein Backup.',
  'backups are only made for servers on our platform': 'Backups gibt es nur für Server auf unserer Plattform.',
  'the name can have up to 100 characters in one line': 'Der Name darf höchstens 100 Zeichen lang sein und muss in einer Zeile stehen.',

  /* VPS, dedicated servers and storage */
  'something is still being done to this server. try again in a minute': 'An diesem Server wird gerade noch gearbeitet. Bitte versuchen Sie es in einer Minute noch einmal.',
  'the operating system is being installed. wait until that is done': 'Das Betriebssystem wird gerade installiert. Bitte warten Sie, bis das fertig ist.',
  'stop the server first': 'Bitte stoppen Sie zuerst den Server.',
  'start the server first': 'Bitte starten Sie zuerst den Server.',
  'that isn\'t possible in the state the server is in': 'In dem Zustand, in dem der Server gerade ist, geht das nicht.',
  'that was too often in a short time. try again in a few minutes': 'Das war in kurzer Zeit zu oft. Bitte versuchen Sie es in ein paar Minuten noch einmal.',
  'that isn\'t possible right now. please write to support': 'Das ist gerade nicht möglich. Bitte schreiben Sie dem Support.',
  'the data centre didn\'t accept that. check what you entered': 'Das Rechenzentrum hat das nicht angenommen. Bitte prüfen Sie Ihre Eingabe.',
  'the data centre doesn\'t know this any more. please write to support': 'Das gibt es im Rechenzentrum nicht mehr. Bitte schreiben Sie dem Support.',
  'this can\'t be done from here for this server. write to support and we\'ll do it for you': 'Bei diesem Server geht das nicht von hier aus. Schreiben Sie dem Support, dann erledigen wir es für Sie.',
  'this iso image isn\'t available': 'Dieses ISO-Image gibt es nicht.',
  'enter a single address, without a network size': 'Bitte geben Sie eine einzelne Adresse ohne Netzgröße ein.',
  'enter a full name, such as mail.example.com': 'Bitte geben Sie einen vollständigen Namen ein, zum Beispiel mail.example.com.',
  'this address doesn\'t belong to this server': 'Diese Adresse gehört nicht zu diesem Server.',
  'this operating system isn\'t available for this server': 'Dieses Betriebssystem gibt es für diesen Server nicht.',
  'all snapshots of this server are used. delete one first': 'Alle Snapshot-Plätze dieses Servers sind belegt. Bitte löschen Sie zuerst einen.',
  'this snapshot doesn\'t exist any more': 'Diesen Snapshot gibt es nicht mehr.',
  'remote access isn\'t set up for this server yet. write to support and we\'ll set it up': 'Der Fernzugriff ist für diesen Server noch nicht eingerichtet. Schreiben Sie dem Support, dann richten wir ihn ein.',
  'this only works for sftp storage': 'Das geht nur bei SFTP-Speicher.',
  'the storage isn\'t active right now': 'Der Speicher ist gerade nicht aktiv.',
  'that is a private key, which should never leave your computer. paste the public one: the file that ends in .pub': 'Das ist ein privater Schlüssel, der Ihren Rechner nie verlassen sollte. Fügen Sie den öffentlichen ein: aus der Datei, die auf .pub endet.',
  'you have saved this key already': 'Diesen Schlüssel haben Sie schon gespeichert.',
  'you can save 50 ssh keys at most': 'Sie können höchstens 50 SSH-Schlüssel speichern.',
  'you can save 20 start scripts at most': 'Sie können höchstens 20 Startskripte speichern.',
  'give it a name of up to 60 characters': 'Der Name darf höchstens 60 Zeichen haben.',
  'a start script can have 32 kb at most': 'Ein Startskript darf höchstens 32 KB groß sein.',
  'a start script begins with #cloud-config or #!/bin/bash': 'Ein Startskript beginnt mit #cloud-config oder #!/bin/bash.',
  'only a vps can run a start script': 'Nur ein VPS kann ein Startskript ausführen.',
  'this ssh key doesn\'t exist any more': ['This SSH key no longer exists.', 'Diesen SSH-Schlüssel gibt es nicht mehr.'],
  'this start script doesn\'t exist any more': ['This start script no longer exists.', 'Dieses Startskript gibt es nicht mehr.'],
  'that isn\'t a public ssh key. it is one line that begins with ssh-ed25519 or ssh-rsa': 'Das ist kein öffentlicher SSH-Schlüssel. Er steht in einer Zeile und beginnt mit ssh-ed25519 oder ssh-rsa.',
  'there is no file or folder with this path': 'Unter diesem Pfad gibt es keine Datei und keinen Ordner.',
  'this path doesn\'t work. it has to start with a slash, for example /videos/clip.mp4': 'Dieser Pfad geht nicht. Er muss mit einem Schrägstrich beginnen, zum Beispiel /videos/clip.mp4.',
  'choose a file or a folder': 'Bitte wählen Sie eine Datei oder einen Ordner.',
  'the link has to end in the future, within ten years': 'Der Link muss in der Zukunft enden, innerhalb von zehn Jahren.',
  'a storage can have 200 links at most. delete one first': 'Mehr als 200 Links sind pro Speicher nicht möglich. Löschen Sie zuerst einen.',
  'this link no longer exists': 'Diesen Link gibt es nicht mehr.',
  'a storage can have 10 keys at most': 'Mehr als 10 Schlüssel sind pro Speicher nicht möglich.',
  'the request isn\'t valid json': ['That did not work. Reload the page and try again.', 'Das hat nicht geklappt. Bitte laden Sie die Seite neu und versuchen Sie es noch einmal.'],

  /* Domains */
  'your domain add-on is suspended due to an unpaid invoice. please pay the open invoice in billing to reactivate it': ['Your Domain Add-On is paused because of an unpaid invoice. It will resume once you pay it under Billing.', 'Ihr Domain-Add-on ist wegen einer offenen Rechnung pausiert. Es läuft weiter, sobald Sie sie unter „Abrechnung“ bezahlt haben.'],
  'no active ocd domain add-on found on this account': ['This account has no Domain Add-On.', 'Für dieses Konto ist kein Domain-Add-on gebucht.'],
  'invalid domain name. please enter a valid hostname (e.g. app.example.com)': DOMAIN_FORM,
  'vaultscope subdomain prefix must be 2..48 lowercase alphanumeric characters or hyphens (e.g. \'my-cloud\')': ['A subdomain has 2 to 48 lowercase letters, digits or hyphens.', 'Eine Subdomain besteht aus 2 bis 48 Kleinbuchstaben, Ziffern oder Bindestrichen.'],
  'this game server has no port yet. try again once it has finished installing': 'Dieser Gameserver hat noch keinen Port. Bitte versuchen Sie es nach der Installation noch einmal.',
  'this ocd instance does not have an assigned container port yet. please wait for provisioning to complete': ['This app has no port yet. Wait until it is set up.', 'Diese App hat noch keinen Port. Bitte warten Sie, bis sie eingerichtet ist.'],
  'requested target_port is not allocated to this ocd instance': ['This port doesn’t belong to the app.', 'Dieser Port gehört nicht zu dieser App.'],
  'ocd domain configuration not found': ['This domain was not found.', NOT_THIS_DOMAIN],
  'ocd domain not found': ['This domain was not found.', NOT_THIS_DOMAIN],
  'verify this domain\'s dns first; only a working address can be the main one': ['Check the DNS records for this domain first. Only a working address can be the primary address.', 'Bitte prüfen Sie zuerst die DNS-Einträge dieser Domain. Nur eine Adresse, die funktioniert, kann die Hauptadresse sein.'],

  /* Orders, codes and payments */
  'product not found': ['This plan is no longer available.', 'Diesen Tarif gibt es nicht mehr.'],
  'selected product is currently out of stock': ['This plan is sold out.', 'Dieser Tarif ist ausverkauft.'],
  'selected dedicated server is currently out of stock': ['This server is sold out.', 'Dieser Server ist ausverkauft.'],
  'selected ocd application template was not found': ['This app is no longer available.', 'Diese App gibt es nicht mehr.'],
  'ocd application template not found': ['This app is no longer available.', 'Diese App gibt es nicht mehr.'],
  'unknown ocd application template slug': ['This app is no longer available.', 'Diese App gibt es nicht mehr.'],
  'nodvard deck is limited to one instance per customer, and you already have one': 'Nodvard Deck gibt es nur einmal pro Konto, und Sie haben es bereits.',
  'only one active nodvard deck instance is allowed per customer account': 'Nodvard Deck gibt es nur einmal pro Konto, und Sie haben es bereits.',
  'please accept the minecraft eula (https://aka.ms/minecrafteula) to order a minecraft server': 'Bitte stimmen Sie der EULA von Minecraft zu.',
  'product purchase limit reached for this account': ['You have reached the account limit for this plan.', 'Mehr Dienste mit diesem Tarif sind pro Konto nicht möglich.'],
  'invalid hostname format (must be a valid rfc 1123 hostname up to 253 characters)': ['This name can’t be used as a host name.', 'Dieser Name lässt sich nicht als Hostname verwenden.'],
  'this partner campaign can only be claimed once per user. you have already claimed a promotional trial': 'Dieses Partnerangebot gibt es nur einmal pro Konto, und Sie haben es bereits genutzt.',
  'this partner campaign can only be claimed once per user': 'Dieses Partnerangebot gibt es nur einmal pro Konto.',
  'this partner campaign is restricted to a specific ocd application/egg': ['This partner offer is for another app.', 'Dieses Partnerangebot gilt für eine andere App.'],
  'checkout not found': ['This order was not found.', 'Diese Bestellung wurde nicht gefunden.'],
  'this checkout link has already been used': USED_LINK,
  'this checkout link has already been used or has expired': USED_LINK,
  'this payment was started for a different order. please start checkout again': ['This payment was started for another order. Please start over.', 'Diese Zahlung wurde für eine andere Bestellung begonnen. Bitte starten Sie den Vorgang neu.'],
  'payment intent does not match this order': OTHER_PAYMENT,
  'payment intent does not match selected product': OTHER_PAYMENT,
  'this payment intent has already been used': ['This payment has already been used.', 'Diese Zahlung wurde bereits verwendet.'],
  'invalid or unverified payment intent': ['The payment could not be confirmed.', 'Die Zahlung konnte nicht bestätigt werden.'],
  'payment verification failed': ['The payment could not be confirmed.', 'Die Zahlung konnte nicht bestätigt werden.'],
  'payment provider unavailable': NOT_CONFIGURED,
  'stripe payment processing is not configured': NOT_CONFIGURED,
  'failed to initialize stripe payment': NOT_CONFIGURED,
  'stripe payment verification is not configured on this server': NOT_CONFIGURED,
  'invoice not found': 'Diese Rechnung wurde nicht gefunden.',
  'invoice is already paid': 'Diese Rechnung ist bereits bezahlt.',
  'only pending or overdue invoices can be paid': ['This invoice does not require payment.', 'Diese Rechnung ist nicht offen.'],
  'this code is not valid': 'Dieser Code ist nicht gültig.',
  'too many code attempts. please wait a few minutes and try again': 'Zu viele Versuche. Bitte warten Sie ein paar Minuten.',
  'this code can\'t be used for this product': 'Dieser Code gilt nicht für diesen Tarif.',
  'this code gives no discount on this order': 'Dieser Code bringt bei dieser Bestellung keinen Rabatt.',
  'you have already used this code': 'Sie haben diesen Code bereits verwendet.',
  'this code is already held for your open payments. finish or wait a while before trying again': ['This code is reserved for a payment you have started. Finish that payment, or wait a moment.', 'Dieser Code ist für eine bereits begonnene Zahlung reserviert. Schließen Sie sie ab oder warten Sie einen Moment.'],
  'this code is only for your first order': 'Dieser Code gilt nur für die erste Bestellung.',
  'this code just changed. please try again': 'Dieser Code wurde gerade geändert. Bitte versuchen Sie es noch einmal.',
  'codes can\'t be used on free trials': 'Auf eine kostenlose Testphase lässt sich kein Code anwenden.',

  /* Support */
  'ticket not found': 'Dieses Ticket wurde nicht gefunden.',
  'the selected service does not belong to your account': 'Der gewählte Dienst gehört nicht zu Ihrem Konto.',
  'no file uploaded': 'Es wurde keine Datei hochgeladen.',
  'file is empty': 'Die Datei ist leer.',
  'unsupported image format. only png, jpeg, and webp are accepted': NOT_AN_IMAGE,
  'only image files (png, jpeg, webp) are accepted': NOT_AN_IMAGE,
  'file content does not match a valid image format': NOT_AN_IMAGE,
  'svg, xml, and html payloads are not allowed': NOT_AN_IMAGE,
  'only images (png, jpeg, webp), text files (such as log, txt or conf) and zip archives are accepted': 'Möglich sind Bilder (PNG, JPEG, WebP), Textdateien und ZIP-Archive.',
  'the content of this file does not match its type': 'Der Inhalt dieser Datei passt nicht zu ihrer Endung.',
  'file exceeds the 10mb size limit': 'Die Datei ist größer als 10 MB.',
  'an entry with these details already exists': 'Einen Eintrag mit diesen Angaben gibt es bereits.',
  'this refers to something that doesn\'t exist, or is still in use elsewhere': 'Das bezieht sich auf etwas, das es nicht gibt oder das noch verwendet wird.',
  'image file exceeds the 10mb size limit': 'Das Bild ist größer als 10 MB.',
  'invalid, corrupted, or oversized image (max 8192x8192, 64mb decode memory)': ['This image is corrupted or larger than 8192 × 8192 pixels.', 'Dieses Bild ist beschädigt oder größer als 8192 × 8192 Pixel.'],

  /* Account */
  'customer not found': ['Your account was not found.', 'Ihr Konto wurde nicht gefunden.'],
  'this is already your email address': 'Das ist bereits Ihre E-Mail-Adresse.',
  'this email address already belongs to an account': 'Zu dieser E-Mail-Adresse gibt es bereits ein Konto.',
  'this account belongs to a staff member. its email address is changed in camos': 'Dieses Konto gehört einem Mitarbeiter. Die E-Mail-Adresse wird in CAMOS geändert.',
  'you have asked for several links already. try again in an hour': 'Sie haben schon mehrere Links angefordert. Bitte versuchen Sie es in einer Stunde noch einmal.',
  'this request is no longer waiting': 'Diese Anfrage ist nicht mehr offen.',
  'choose at least one service or group': 'Bitte wählen Sie mindestens einen Dienst oder eine Gruppe.',
  'choose at most 100 services and groups': 'Bitte wählen Sie höchstens 100 Dienste und Gruppen.',
  'a key for single services can only get permissions for services and apps': 'Ein Schlüssel für einzelne Dienste kann nur Berechtigungen für Dienste und Apps bekommen.',
  'one of these services or groups no longer exists': 'Einen dieser Dienste oder eine dieser Gruppen gibt es nicht mehr.',
  'only the stored password of a server can be deleted': 'Löschen lässt sich nur das gespeicherte Passwort eines Servers.',
  'confirm this with your password': 'Bitte bestätigen Sie das mit Ihrem Passwort.',
  'confirm this with a code from your authenticator app': 'Bitte bestätigen Sie das mit einem Code aus Ihrer Authenticator-App.',
  'that code is wrong or was already used': 'Dieser Code ist falsch oder wurde schon verwendet.',
  'invalid email format': ['Enter a valid email address.', 'Bitte geben Sie eine gültige E-Mail-Adresse ein.'],
  'an account with this email or username already exists': 'Diese E-Mail-Adresse oder dieser Benutzername ist bereits vergeben.',
  'temporary or disposable email domains are not allowed': 'Wegwerf-Adressen sind nicht erlaubt.',
  'this username is already taken': 'Dieser Benutzername ist bereits vergeben.',
  'username cannot be empty': ['Enter a username.', 'Bitte geben Sie einen Benutzernamen ein.'],
  'username cannot contain \'@\'': 'Der Benutzername darf kein „@“ enthalten.',
  'password must be at least 8 characters': 'Das Passwort muss mindestens 8 Zeichen lang sein.',
  'password must be at most 72 bytes': ['The password is too long.', 'Das Passwort ist zu lang.'],
  'new password must be at least 8 characters': 'Das neue Passwort muss mindestens 8 Zeichen lang sein.',
  'new password must be at most 72 bytes': ['The new password is too long.', 'Das neue Passwort ist zu lang.'],
  'current password is incorrect': PASSWORD_WRONG,
  'service accounts are restricted to european union (eu) member states': ['Accounts are only available in countries of the European Union.', 'Konten gibt es nur für Länder der Europäischen Union.'],
  'vat id exceeds maximum length of 32 characters': CHECK_VAT,
  'vat id must contain only ascii characters (e.g. de123456789)': CHECK_VAT,
  'vat id must be between 4 and 17 characters (2-letter country code + 2..15 alphanumeric characters)': CHECK_VAT,
  'vat id must start with a 2-letter ascii country code (e.g. de)': CHECK_VAT,
  'vat number must be 2 to 15 ascii alphanumeric characters': CHECK_VAT,
  'additional billing email recipients are only available for business customers. please add a company name to your profile first': ['Only companies can add more recipients. Add a company name to your account first.', 'Weitere Empfänger gibt es nur für Unternehmen. Bitte tragen Sie zuerst einen Firmennamen in Ihrem Konto ein.'],
  'this email address is already your primary account email': ['This is already the address of your account.', 'Das ist bereits die Adresse Ihres Kontos.'],
  'maximum limit of 5 billing email recipients reached': ['You can add up to 5 recipients.', 'Mehr als 5 Empfänger sind nicht möglich.'],
  'billing email not found': ['This address was not found.', 'Diese Adresse wurde nicht gefunden.'],
  'two-factor authentication is already enabled. disable it first before reconfiguring': 'Die Zwei-Faktor-Authentifizierung ist bereits eingeschaltet. Schalten Sie sie aus, um sie neu einzurichten.',
  'two-factor authentication is already enabled': 'Die Zwei-Faktor-Authentifizierung ist bereits eingeschaltet.',
  'two-factor authentication is not currently enabled': ['Two-factor authentication is off.', 'Die Zwei-Faktor-Authentifizierung ist ausgeschaltet.'],
  'mfa setup was not initiated. please generate a setup key first': ['The setup was interrupted. Please start over.', 'Die Einrichtung wurde unterbrochen. Bitte beginnen Sie noch einmal.'],
  'invalid 6-digit verification code. please check your authenticator app and system clock': ['This code is wrong. Check your authenticator app and your device’s clock.', 'Der Code stimmt nicht. Bitte prüfen Sie Ihre Authenticator-App und die Uhrzeit Ihres Geräts.'],
  'invalid two-factor authentication code': ['This code is wrong.', 'Der Code stimmt nicht.'],
  'invalid two-factor authentication or recovery code': ['This code is wrong.', 'Der Code stimmt nicht.'],
  'this verification code was already used. please wait for the next 30-second code': ['This code has been used already. Wait for the next one.', 'Dieser Code wurde bereits verwendet. Bitte warten Sie auf den nächsten.'],
  'current password and a valid 2fa or recovery code are required to disable two-factor authentication': ['Enter your password and a code.', 'Bitte geben Sie Ihr Passwort und einen Code ein.'],
  'a valid 2fa code or unused recovery code is required to disable two-factor authentication': ['Enter a code from your app, or a recovery code.', 'Bitte geben Sie einen Code aus Ihrer App oder einen Wiederherstellungscode ein.'],
  'invalid account password, 2fa code, or recovery code to disable two-factor authentication': ['The password or the code is wrong.', 'Das Passwort oder der Code stimmt nicht.'],
  'recovery code has already been used': 'Dieser Wiederherstellungscode wurde bereits verwendet.',
  'current password is required to delete your account': 'Bitte geben Sie Ihr Passwort ein, um das Konto zu löschen.',
  'cannot delete account while you have active running, pending, or suspended services. please terminate your services first': ['Your account can only be deleted once all your services have ended.', 'Ihr Konto lässt sich erst löschen, wenn alle Ihre Dienste beendet sind.'],
  'request your data export while signed in yourself': ['Only the customer can request the export, not support.', 'Den Export kann nur der Kunde selbst anfordern, nicht der Support.'],
  'please confirm your email address first. the ocd panel signs you in with it': ['Please confirm your email address first. The panel signs you in with it.', 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Das Panel meldet Sie damit an.'],
  'sign in to the ocd panel with your own vaultscope login, not an api key or a staff view': ['That isn’t possible in a support session.', 'Das geht in einer Support-Sitzung nicht.'],
  'unknown ocd panel login request': ['The OCD panel’s request isn’t valid. In the panel, choose “Sign in with VaultScope” again.', 'Die Anfrage des OCD-Panels ist ungültig. Wählen Sie im Panel noch einmal „Mit VaultScope anmelden“.'],
  'ocd single sign-on is not enabled': ['Signing in to the panel with VaultScope isn’t available at the moment.', 'Die Anmeldung im Panel mit VaultScope ist gerade nicht verfügbar.'],
  'the ocd panel is not available right now': ['The OCD panel can’t be reached at the moment. Try again later.', 'Das OCD-Panel ist gerade nicht erreichbar. Versuchen Sie es später noch einmal.'],
  'your ocd panel account could not be prepared. please contact support': ['Your account in the OCD panel couldn’t be set up. Please contact support.', 'Ihr Konto im OCD-Panel konnte nicht eingerichtet werden. Bitte schreiben Sie unserem Support.'],
  'your ocd panel account could not be matched. please contact support': ['The account in the OCD panel doesn’t match yours. Please contact support.', 'Das Konto im OCD-Panel passt nicht zu Ihrem. Bitte schreiben Sie unserem Support.'],
  'please confirm your email address first; the export is sent there': 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Der Export wird dorthin geschickt.',
  'an export was requested less than an hour ago. please check your inbox, or try again later': 'Ein Export wurde vor weniger als einer Stunde angefordert. Bitte sehen Sie in Ihrem Postfach nach.',
  'set your sftp password while signed in yourself': ['Only the customer can set the SFTP password, not support.', 'Das SFTP-Passwort kann nur der Kunde selbst festlegen, nicht der Support.'],
  'set a vaultscope password first': 'Bitte legen Sie zuerst ein VaultScope-Passwort fest.',
  'too many sftp password changes. please try again in an hour': 'Das SFTP-Passwort wurde zu oft geändert. Bitte versuchen Sie es in einer Stunde noch einmal.',
  'the passkey could not be verified. please try again': 'Der Passkey konnte nicht geprüft werden. Bitte versuchen Sie es noch einmal.',
  'manage passkeys while signed in yourself': ['Only the customer can manage passkeys, not support.', 'Passkeys kann nur der Kunde selbst verwalten, nicht der Support.'],
  'too many attempts. please try again in an hour': 'Zu viele Versuche. Bitte versuchen Sie es in einer Stunde noch einmal.',
  'this request expired. please start again': ['That took too long. Please start over.', 'Das hat zu lange gedauert. Bitte beginnen Sie noch einmal.'],
  'this passkey is already registered': 'Dieser Passkey ist bereits eingerichtet.',
  'passkey not found': 'Dieser Passkey wurde nicht gefunden.',
  'this support session is only for looking. nothing was changed': ['This support session is view only. Nothing was changed.', 'Diese Support-Sitzung ist nur zum Ansehen. Es wurde nichts geändert.'],
  'invalid or expired impersonation code': ['This support session code is invalid or has expired.', 'Der Code dieser Support-Sitzung ist falsch oder abgelaufen.'],

  /* Forum */
  'this category does not exist': 'Diese Kategorie gibt es nicht.',
  'the title must have 5 to 140 characters': 'Der Titel muss 5 bis 140 Zeichen lang sein.',
  'your post is empty': 'Ihr Beitrag ist leer.',
  'a post can have at most 10000 characters': ['A post can have up to 10,000 characters.', 'Ein Beitrag kann höchstens 10.000 Zeichen lang sein.'],
  'this discussion does not exist or was removed': 'Diese Diskussion gibt es nicht oder nicht mehr.',
  'forum posts can only be written by a customer who signed in on the website': ['Sign in to post in the forum.', 'Bitte melden Sie sich an, um im Forum zu schreiben.'],
  'choose a username in your account first. your posts show it instead of your name': 'Bitte wählen Sie zuerst in Ihrem Konto einen Benutzernamen. Er steht bei Ihren Beiträgen, nicht Ihr Name.',
  'only the vaultscope team can write under a username with “vaultscope” in it. change yours in your account': 'Unter einem Benutzernamen mit „VaultScope“ schreibt nur unser Team. Bitte ändern Sie Ihren in Ihrem Konto.',
  'that was a lot of posts in a short time. please wait a few minutes': 'Das waren viele Beiträge in kurzer Zeit. Bitte warten Sie ein paar Minuten.',
  'this discussion is closed': 'Diese Diskussion ist geschlossen.',
  'only whoever opened a discussion can choose its solution': 'Nur wer eine Diskussion eröffnet hat, kann die Lösung auswählen.',
  'this reply does not exist or was removed': 'Diese Antwort gibt es nicht oder nicht mehr.',
  'this post does not exist or was removed': 'Diesen Beitrag gibt es nicht oder nicht mehr.',
  'this post was written by someone else': 'Dieser Beitrag ist nicht von Ihnen.',
  'others have replied, so the discussion stays. you can change your post, or ask support to remove it': 'Es gibt schon Antworten, deshalb bleibt die Diskussion stehen. Sie können Ihren Beitrag ändern oder den Support bitten, ihn zu entfernen.',

  /* API keys */
  'api key not found': 'Dieser API-Schlüssel wurde nicht gefunden.',
  'maximum of 25 active api keys reached; revoke an unused key first': ['You can have up to 25 keys. Delete one you no longer use first.', 'Es sind höchstens 25 Schlüssel möglich. Löschen Sie zuerst einen, den Sie nicht mehr brauchen.'],

  /* Apps that ask for access */
  'this link has expired or was already used. start again in the app': 'Dieser Link ist abgelaufen oder wurde schon benutzt. Bitte beginnen Sie in der App noch einmal.',
  'this request is not complete. start again in the app': 'Diese Anfrage ist unvollständig. Bitte beginnen Sie in der App noch einmal.',
  'signing in with mcp clients is not set up here. use an api key': ['Apps can’t sign in here at the moment. Use an API key instead.', 'Apps können sich hier gerade nicht anmelden. Bitte verwenden Sie stattdessen einen API-Schlüssel.'],
  'this app is not known here. remove its connection in the app and add it again': ['VaultScope doesn’t know this app. Remove its connection in the app, and add it again.', 'VaultScope kennt diese App nicht. Entfernen Sie die Verbindung in der App und fügen Sie sie neu hinzu.'],
  'this app wants the answer at an address it did not name before. nothing was connected': 'Diese App möchte die Antwort an eine Adresse erhalten, die sie vorher nicht genannt hat. Es wurde nichts verbunden.',
  'this app asks for access to a different server. nothing was connected': 'Diese App möchte auf einen anderen Server zugreifen. Es wurde nichts verbunden.',
  'choose at least one of the permissions that are offered': ['Choose at least one permission.', 'Bitte wählen Sie mindestens eine Berechtigung.'],
  '25 apps are connected, which is the most. remove one that you no longer use first': 'Es sind bereits 25 Apps verbunden, mehr sind nicht möglich. Entziehen Sie zuerst einer App den Zugriff, die Sie nicht mehr brauchen.',
  'api key name must be between 1 and 80 characters': ['The name of a key can have up to 80 characters.', 'Der Name eines Schlüssels kann höchstens 80 Zeichen lang sein.'],
  'select at least one permission for the api key': ['Choose at least one permission.', 'Bitte wählen Sie mindestens eine Berechtigung.'],
  'select at least one channel (api or mcp) for the api key': ['Choose where the key can be used.', 'Bitte wählen Sie, wo der Schlüssel gelten soll.'],

  /* Discord */
  'discord linking isn\'t available right now': 'Die Verknüpfung mit Discord ist gerade nicht verfügbar.',
  'this discord link has expired. please start again': 'Dieser Link ist abgelaufen. Bitte beginnen Sie noch einmal.',
  'discord didn\'t accept the authorization. please try again': 'Discord hat die Freigabe nicht angenommen. Bitte versuchen Sie es noch einmal.',
  'please allow vaultscope to update your linked roles on discord': 'Bitte erlauben Sie VaultScope bei Discord, Ihre verknüpften Rollen zu aktualisieren.',
  'this discord account is already linked to another vaultscope account': 'Dieses Discord-Konto ist bereits mit einem anderen VaultScope-Konto verknüpft.',
};

/** The same for messages with something of the customer's in them. `$1` is the first of it. */
const WITH: [RegExp, Known][] = [
  [/^Name can be at most (\d+) characters/, 'Der Name kann höchstens $1 Zeichen lang sein.'],
  [/^(?:Name|Username) exceeds maximum length of (\d+) characters/, ['The name can have up to $1 characters.', 'Der Name kann höchstens $1 Zeichen lang sein.']],
  [/exceeds maximum length of (\d+) characters/, ['One entry is too long: it can have up to $1 characters.', 'Eine Angabe ist zu lang. Möglich sind höchstens $1 Zeichen.']],
  [/contains invalid control characters/, ['One entry contains invalid characters.', 'Eine Angabe enthält unzulässige Zeichen.']],
  [/^Application '(.+)' requires at least (\S+) vCPU cores, but '(.+)' provides (\S+)\.$/, ['$1 needs at least $2 vCPU, and $3 has $4.', '$1 braucht mindestens $2 vCPU, $3 hat $4.']],
  [/^Application '(.+)' requires at least (\d+) MB RAM, but '(.+)' provides (\d+) MB/, ['$1 needs at least $2 MB RAM, and $3 has $4 MB.', '$1 braucht mindestens $2 MB RAM, $3 hat $4 MB.']],
  [/^Application '(.+)' requires at least (\d+) GB disk storage, but '(.+)' provides (\d+) GB/, ['$1 needs at least $2 GB of disk, and $3 has $4 GB.', '$1 braucht mindestens $2 GB Speicher, $3 hat $4 GB.']],
  [/^(.+) needs: (.+)\.$/, '$1 braucht noch: $2.'],
  [/^(.+) \((\S+)\) can't be changed for this app\.$/, ['“$1” can’t be changed for this app.', '„$1“ lässt sich bei dieser App nicht ändern.']],
  [/^Environment variable '(.+)' is (?:reserved or invalid|not defined in the selected application template schema)\.$/, ['“$1” can’t be changed here.', '„$1“ lässt sich hier nicht ändern.']],
  [/^(\w+) is a setting of this app\./, ['“$1” is a setting of this app. Change it under “Settings”.', '„$1“ ist eine Einstellung dieser App. Ändern Sie sie unter „Einstellungen“.']],
  [/^"(.*)" can't be used as a name\./, ['“$1” can’t be used as a name.', '„$1“ ist als Name nicht möglich.']],
  [/^The value of (\w+) (?:is longer|contains a character)/, ['The value of “$1” is too long or contains invalid characters.', 'Der Wert von „$1“ ist zu lang oder enthält unzulässige Zeichen.']],
  [/^At most (\d+) variables are possible/, 'Möglich sind höchstens $1 Variablen.'],
  [/^\.vs-variables was changed by hand/, ['The file .vs-variables was changed by hand. Correct or delete it under “Files”.', 'Die Datei .vs-variables wurde von Hand geändert. Korrigieren oder löschen Sie sie unter „Dateien“.']],
  [/^Value for environment variable '(.+)' exceeds (\d+) characters/, ['The value of “$1” is too long.', 'Der Wert von „$1“ ist zu lang.']],
  [/^(.+) can't be deployed on managed hosting yet\.$/, ['$1 can’t be ordered yet.', '$1 ist noch nicht bestellbar.']],
  [/^(.+) isn't available on managed hosting right now/, ['$1 can’t be ordered right now.', '$1 ist zurzeit nicht bestellbar.']],
  [/^Unsupported OS image/, ['This system is no longer available.', 'Dieses System steht nicht mehr zur Auswahl.']],
  [/^Payment has not succeeded yet/, ['The payment has not been received yet.', 'Die Zahlung ist noch nicht eingegangen.']],
  [/^Payment (?:amount insufficient|currency must)/, ['The amount paid doesn’t match. Please contact support.', 'Der gezahlte Betrag passt nicht. Bitte schreiben Sie dem Support.']],
  [/^Payment intent (?:is not valid|does not belong)/, OTHER_PAYMENT],
  [/^This code needs an order of at least €(\S+)/, 'Dieser Code gilt erst ab einem Bestellwert von $1 € (ohne Steuern).'],
  [/^Too many open checkout links/, ['Too many orders are waiting for a payment. Pay one, or let some expire.', 'Zu viele Bestellungen warten auf eine Zahlung. Bezahlen Sie eine davon, oder lassen Sie einige verfallen.']],
  [/^Invalid domain label/, DOMAIN_FORM],
  [/^Routing your own custom domain requires/, ['For your own domains you need the Domain Add-On.', 'Für eigene Domains brauchen Sie das Domain-Add-on.']],
  [/^You have used all \d+ free VaultScope subdomain/, ['All your subdomains are in use. The Domain Add-On includes 5 more, plus your own domains.', 'Alle Ihre Subdomains sind vergeben. Mit dem Domain-Add-on kommen 5 weitere und eigene Domains dazu.']],
  [/^You have reached your account's maximum of (\d+) VaultScope subdomains/, ['All $1 subdomains of your account are in use. You can still add your own domains.', 'Alle $1 Subdomains Ihres Kontos sind vergeben. Eigene Domains können Sie weiterhin hinzufügen.']],
  [/^Subdomain prefix '(.+)' is reserved/, ['“$1” is reserved. Please choose another name.', '„$1“ ist reserviert. Bitte wählen Sie einen anderen Namen.']],
  [/^For \*\.(\S+) addresses, please select/, ['Add addresses under $1 as a subdomain.', 'Adressen unter $1 fügen Sie bitte als Subdomain hinzu.']],
  [/^Domain '(.+)' is already registered/, ['$1 is taken. Please choose another name.', '$1 ist bereits vergeben. Bitte wählen Sie einen anderen Namen.']],
  [/^Your Account-Level OCD Domain Add-On .+ is no longer active/, ['Your Domain Add-On has ended. Subscribe again to use your own domains.', 'Ihr Domain-Add-on ist beendet. Für eigene Domains müssen Sie es wieder buchen.']],
  [/^Domain '(.+)' is already verified on another account/, ['$1 already belongs to another account.', '$1 gehört bereits zu einem anderen Konto.']],
  [/^All backup slots of "(.+)" are used, but the move needs one/, 'Alle Backup-Plätze von „$1“ sind belegt, der Umzug braucht aber einen. Bitte löschen Sie zuerst ein Backup.'],
  [/^A firewall has at most (\d+) rules/, 'Eine Firewall hat höchstens $1 Regeln.'],
  [/^A rule has at most (\d+) addresses/, 'Eine Regel hat höchstens $1 Adressen.'],
  [/^You can have up to (\d+) firewalls/, 'Mehr als $1 Firewalls sind nicht möglich. Bitte löschen Sie zuerst eine.'],
  [/^"(.*)" isn't an address or a network/, '„$1“ ist keine Adresse und kein Netz.'],
  [/^A dedicated server takes at most (\d+) rules, and this would be (\d+)/, 'Auf einem dedizierten Server sind höchstens $1 Regeln möglich, hier wären es $2. Ein Port, der für alle offen ist, zählt doppelt (IPv4 und IPv6), sonst zählt jede Adresse.'],
  [/^You can have up to (\d+) alerts/, 'Mehr als $1 Warnungen sind nicht möglich. Bitte löschen Sie zuerst eine.'],
  [/^You can have up to (\d+) passkeys/, 'Mehr als $1 Passkeys sind nicht möglich. Bitte entfernen Sie zuerst einen.'],
  [/^expires_in_days must be between 1 and (\d+)/, ['A key can be valid for up to $1 days.', 'Ein Schlüssel kann höchstens $1 Tage gültig sein.']],
  [/^Maximum of (\d+) active API keys reached/, ['You can have up to $1 active keys. Revoke one you no longer use.', 'Mehr als $1 aktive Schlüssel sind nicht möglich. Bitte widerrufen Sie einen, den Sie nicht mehr brauchen.']],
];

/** Says nothing to a customer: the API keeps the reason to itself, or there was no answer at all. */
const EMPTY = /^(internal server error|database error|upstream provider (communication )?error|api error \d+|bad gateway|service unavailable|gateway timeout|too many requests|)$/i;
const OFFLINE = /failed to fetch|networkerror|network request failed|load failed/i;

const say = (known: Known) => (typeof known === 'string' ? null : t(known[0], known[1]));

/** `fallback` says what did not work. It is shown when the reason is unknown. */
export function problem(error: unknown, fallback?: string): string {
  if (error instanceof Told) return error.message;
  const said = String((error as Error | null)?.message ?? (typeof error === 'string' ? error : '')).trim();
  const lead = fallback ?? t('That did not work. Please try again.', 'Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.');
  if (OFFLINE.test(said)) return t('VaultScope can’t be reached right now. Check your connection, and try again.', 'VaultScope ist gerade nicht erreichbar. Bitte prüfen Sie Ihre Verbindung und versuchen Sie es noch einmal.');
  if (/^unauthorized$/i.test(said)) return t('You are signed out. Please sign in again.', 'Sie sind abgemeldet. Bitte melden Sie sich neu an.');
  if (errorStatus(error) === 429 && EMPTY.test(said)) return t('Too many requests. Wait a minute, then try again.', 'Das waren zu viele Anfragen. Bitte warten Sie eine Minute und versuchen Sie es dann noch einmal.');
  if (/^forbidden$/i.test(said)) return t('Your account is not allowed to do that.', 'Das ist mit Ihrem Konto nicht möglich.');
  if (EMPTY.test(said)) return lead;

  const known = KNOWN[said.toLowerCase().replace(/’/g, "'").replace(/\.$/, '')];
  if (known) return say(known) ?? (language() === 'de' ? (known as string) : sentence(said));
  for (const [words, text] of WITH) {
    const found = said.match(words);
    if (!found) continue;
    const template = say(text) ?? (language() === 'de' ? (text as string) : said);
    return sentence(template.replace(/\$(\d)/g, (_, n) => found[Number(n)] ?? ''));
  }
  // Better a reason in English than none.
  return language() === 'de' && fallback ? `${fallback} (${said})` : sentence(said);
}

const sentence = (text: string) => {
  const begun = text.replace(/^[a-z]/, (c) => c.toUpperCase());
  return /[.!?…)”“]$/.test(begun) ? begun : `${begun}.`;
};
