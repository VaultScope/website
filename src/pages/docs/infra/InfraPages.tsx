import { Link } from 'react-router-dom';
import { DocPage, Section, Split, Steps, Verify } from '../components/DocPage';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale } from '../useDocsLocale';

/* ───────────────────────── SFTP storage ───────────────────────── */

export const StoragePage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'SFTP storage', de: 'SFTP-Speicher' }}
      description={{
        en: 'Connect to your storage from a terminal, a desktop client, rclone, SSHFS or the browser. Port 2022, not 22.',
        de: 'Verbinden Sie sich per Terminal, Desktop-Client, rclone, SSHFS oder Browser mit Ihrem Speicher. Port 2022, nicht 22.',
      }}
    >
      <Section id="connection-details" title={t('Connection details', 'Verbindungsdaten')}>
        <Split
          aside={
            <dl className="vs-doc-rows">
              <div><dt>Host</dt><dd><code>sftp.vaultscope.de</code></dd></div>
              <div><dt>Port</dt><dd><code>2022</code></dd></div>
              <div><dt>{t('Protocol', 'Protokoll')}</dt><dd>SFTP (SSH File Transfer Protocol)</dd></div>
              <div><dt>{t('Username, password', 'Benutzer, Passwort')}</dt><dd>{t('On the storage card', 'Auf der Speicherkarte')}</dd></div>
            </dl>
          }
        >
          <p>
            {t('Your username and password are on the storage card under ', 'Benutzername und Passwort stehen auf der Speicherkarte unter ')}
            <Link to={path('/dashboard/sftp')} className="vs-link">Dashboard → SFTP</Link>
            {t('. Copy CLI copies a ready sftp command with your username.', '. „Copy CLI“ kopiert einen fertigen sftp-Befehl mit Ihrem Benutzernamen.')}
          </p>
          <p>{t('Plain FTP and SCP are not offered. Always set port 2022; clients default to 22 and then time out.', 'Einfaches FTP und SCP werden nicht angeboten. Setzen Sie immer Port 2022; Clients nutzen standardmäßig 22 und laufen dann in eine Zeitüberschreitung.')}</p>
        </Split>
      </Section>

      <Section id="sftp-clients" title={t('Connect', 'Verbinden')}>
        <CodeBlock
          variants={[
            { label: 'sftp', language: 'bash', code: 'sftp -P 2022 USER@sftp.vaultscope.de' },
            {
              label: 'rclone',
              language: 'bash',
              code: `rclone config create vaultscope sftp \\
  host=sftp.vaultscope.de port=2022 user=USER \\
  pass="$(rclone obscure 'YOUR_PASSWORD')"

rclone lsd vaultscope:`,
            },
            {
              label: 'SSHFS',
              language: 'bash',
              code: `mkdir -p ~/vaultscope
sshfs -p 2022 USER@sftp.vaultscope.de:/ ~/vaultscope
# ${t('unmount', 'aushängen')}
fusermount -u ~/vaultscope`,
            },
            {
              label: t('Desktop client', 'Desktop-Client'),
              language: 'text',
              code: `${t('Protocol', 'Protokoll')}: SFTP
Host:     sftp.vaultscope.de
Port:     2022
${t('User', 'Benutzer')}:     USER
${t('Password', 'Passwort')}: YOUR_PASSWORD`,
            },
          ]}
        />
        <p>{t('Desktop clients such as FileZilla, WinSCP and Cyberduck work with the values above. rsync over SSH may not work because the server offers SFTP only; use rclone for syncing.', 'Desktop-Clients wie FileZilla, WinSCP und Cyberduck funktionieren mit den Werten oben. rsync über SSH funktioniert eventuell nicht, da der Server nur SFTP anbietet; nutzen Sie rclone zum Synchronisieren.')}</p>
        <Verify>{t('rclone lsd vaultscope: or ls in sftp lists your storage without an error.', 'rclone lsd vaultscope: oder ls in sftp listet Ihren Speicher ohne Fehler.')}</Verify>
      </Section>

      <Section id="web-file-manager" title={t('In the browser', 'Im Browser')}>
        <p className="mt-3">
          {t('Open ', 'Öffnen Sie ')}
          <a href="https://sftp.vaultscope.de/web/client" className="vs-link" target="_blank" rel="noreferrer">sftp.vaultscope.de/web/client</a>
          {t(' and sign in with the same username and password to upload, download, rename and delete files without installing anything.', ' und melden Sie sich mit demselben Benutzernamen und Passwort an, um ohne Installation Dateien hoch- und herunterzuladen, umzubenennen und zu löschen.')}
        </p>
      </Section>

      <Section id="fthr-integration" title={t('FTHR preset', 'FTHR-Vorlage')}>
        <p className="mt-3">
          {t('FTHR uploads game clips automatically. On the storage card select ', 'FTHR lädt Spielclips automatisch hoch. Wählen Sie auf der Speicherkarte ')}
          <strong>CONFIGURATIONS</strong> → <strong>FTHR</strong>
          {t(' to copy this to your clipboard:', ', um Folgendes in die Zwischenablage zu kopieren:')}
        </p>
        <CodeBlock
          language="json"
          title={t('FTHR configuration', 'FTHR-Konfiguration')}
          code={`{
  "username": "USER",
  "password": "YOUR_PASSWORD",
  "port": 2022,
  "domain": "sftp.vaultscope.de",
  "providerName": "VaultScope"
}`}
        />
        <Callout type="warning" title={t('Contains your password', 'Enthält Ihr Passwort')}>
          {t('The copied text includes your SFTP password in plain text. Paste it only into FTHR and clear your clipboard afterwards.', 'Der kopierte Text enthält Ihr SFTP-Passwort im Klartext. Fügen Sie ihn nur in FTHR ein und leeren Sie danach die Zwischenablage.')}
        </Callout>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Automated backups ───────────────────────── */

export const BackupsPage = () => {
  const { t } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Automated backups', de: 'Automatische Backups' }}
      description={{
        en: 'Sync a folder to SFTP storage on a schedule with rclone, check that the copy is complete, and restore from it.',
        de: 'Einen Ordner per rclone regelmäßig auf den SFTP-Speicher synchronisieren, die Kopie prüfen und daraus wiederherstellen.',
      }}
    >
      <Section id="sync" title={t('Sync a folder', 'Ordner synchronisieren')}>
        <Split
          aside={
            <CodeBlock
              language="bash"
              code={`# ${t('One-time: create the remote (see SFTP storage)', 'Einmalig: Remote anlegen (siehe SFTP-Speicher)')}
rclone sync ./backups vaultscope:backups --progress

# ${t('Compare source and copy', 'Quelle und Kopie vergleichen')}
rclone check ./backups vaultscope:backups`}
            />
          }
        >
          <p>{t('rclone sync makes the remote folder match the local one, including deletions. Use rclone copy instead if files removed locally should stay in the backup.', 'rclone sync macht den entfernten Ordner zum Abbild des lokalen, inklusive Löschungen. Nutzen Sie stattdessen rclone copy, wenn lokal gelöschte Dateien im Backup bleiben sollen.')}</p>
          <Verify>{t('rclone check reports 0 differences.', 'rclone check meldet 0 Unterschiede.')}</Verify>
        </Split>
      </Section>

      <Section id="schedule" title={t('Run it every night', 'Jede Nacht ausführen')}>
        <CodeBlock
          variants={[
            {
              label: 'cron',
              language: 'bash',
              code: `# crontab -e   (${t('daily at 03:15', 'täglich um 03:15')})
15 3 * * * rclone sync /srv/backups vaultscope:backups --log-file /var/log/rclone-backup.log`,
            },
            {
              label: 'systemd timer',
              language: 'ini',
              code: `# /etc/systemd/system/vs-backup.service
[Service]
Type=oneshot
ExecStart=/usr/bin/rclone sync /srv/backups vaultscope:backups

# /etc/systemd/system/vs-backup.timer
[Timer]
OnCalendar=*-*-* 03:15
Persistent=true
[Install]
WantedBy=timers.target

# systemctl enable --now vs-backup.timer`,
            },
          ]}
        />
        <p>{t('Run the job as the user that owns the rclone config (rclone config file shows where it is).', 'Führen Sie den Job als der Benutzer aus, dem die rclone-Konfiguration gehört (rclone config file zeigt den Ort).')}</p>
      </Section>

      <Section id="restore" title={t('Restore', 'Wiederherstellen')}>
        <CodeBlock language="bash" code={`rclone copy vaultscope:backups/2026-12-01 ./restore --progress`} />
        <Callout type="tip" title={t('Test restores', 'Wiederherstellung testen')}>
          {t('A backup you have never restored is a guess. Restore one folder to a scratch directory once a month.', 'Ein nie wiederhergestelltes Backup ist eine Vermutung. Stellen Sie einmal im Monat einen Ordner in ein Testverzeichnis wieder her.')}
        </Callout>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Dedicated servers ───────────────────────── */

export const DedicatedPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Dedicated servers', de: 'Dedizierte Server' }}
      description={{
        en: 'Find your server’s details, sign in for the first time, and use the IPMI/KVM console.',
        de: 'Serverdaten finden, erstmals anmelden und die IPMI/KVM-Konsole nutzen.',
      }}
    >
      <Section id="hardware-specs" title={t('Your server page', 'Ihre Serverseite')}>
        <p className="mt-3">
          {t('Each server has a page at ', 'Jeder Server hat eine Seite unter ')}<code>/dashboard/ds/:id</code>
          {t(' with its hardware, primary IP, operating system, credentials and billing term. Provisioning takes up to 7 business days; see ', ' mit Hardware, primärer IP, Betriebssystem, Zugangsdaten und Laufzeit. Die Bereitstellung dauert bis zu 7 Werktage; siehe ')}
          <Link to={path('/docs/getting-started/first-order#checkout-and-tracking')} className="vs-link">{t('order statuses', 'Bestellstatus')}</Link>.
        </p>
        <Split aside={<CodeBlock language="bash" code={`ping -c 3 SERVER_IP\nssh root@SERVER_IP`} />}>
          <Steps>
            <li>{t('Copy the IP and root password from the server page.', 'Kopieren Sie IP und Root-Passwort von der Serverseite.')}</li>
            <li>{t('Sign in over SSH, change the password, and add your SSH key.', 'Melden Sie sich per SSH an, ändern Sie das Passwort und hinterlegen Sie Ihren SSH-Schlüssel.')}</li>
            <li>{t('Install updates and set up a firewall before you expose services.', 'Installieren Sie Updates und richten Sie eine Firewall ein, bevor Sie Dienste freigeben.')}</li>
          </Steps>
        </Split>
      </Section>

      <Section id="ipmi-kvm" title={t('IPMI / KVM console', 'IPMI/KVM-Konsole')}>
        <p className="mt-3">
          {t('The console reaches the machine even when the OS does not boot or SSH is blocked. Select ', 'Die Konsole erreicht die Maschine auch, wenn das Betriebssystem nicht startet oder SSH gesperrt ist. Wählen Sie ')}
          <strong>IPMI / KVM</strong>
          {t('. A panel “IPMI / KVM Out-of-Band Session Active” shows a URL, username and password for this session. Through it you can reach the BIOS and GRUB and mount an ISO as virtual media.', '. Ein Bereich „IPMI / KVM Out-of-Band Session Active“ zeigt URL, Benutzer und Passwort für diese Sitzung. Darüber erreichen Sie BIOS und GRUB und können ein ISO als virtuelles Medium einbinden.')}
        </p>
        <Callout type="info" title={t('Browser login only', 'Nur per Browser-Anmeldung')}>
          {t('IPMI credentials are never returned to API keys or assistants.', 'IPMI-Zugangsdaten werden nie an API-Schlüssel oder Assistenten zurückgegeben.')}
        </Callout>
      </Section>
    </DocPage>
  );
};

export const DedicatedMaintenancePage = () => {
  const { t } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Dedicated: maintenance', de: 'Dediziert: Wartung' }}
      description={{
        en: 'Power actions, reinstalling the OS, hardware diagnostics, and network settings such as reverse DNS.',
        de: 'Power-Aktionen, Neuinstallation des Betriebssystems, Hardware-Diagnose und Netzwerkeinstellungen wie Reverse DNS.',
      }}
    >
      <Section id="power-reinstall" title={t('Power and reinstall', 'Power und Neuinstallation')}>
        <p className="mt-3">
          {t('Start, restart and stop are on the server page. ', 'Start, Neustart und Stopp finden Sie auf der Serverseite. ')}
          <strong>Reinstall Bare-Metal OS</strong>
          {t(' installs a fresh operating system.', ' installiert ein frisches Betriebssystem.')}
        </p>
        <Callout type="danger" title={t('Reinstalling erases all disks', 'Neuinstallation löscht alle Festplatten')}>
          {t('Copy everything you need to SFTP storage or elsewhere first. Deleted data cannot be recovered.', 'Kopieren Sie vorher alles Nötige auf den SFTP-Speicher oder anderswohin. Gelöschte Daten lassen sich nicht wiederherstellen.')}
        </Callout>
      </Section>
      <Section id="hardware-diagnostics" title={t('Hardware diagnostics', 'Hardware-Diagnose')}>
        <p className="mt-3">{t('Before you open a ticket about hardware, collect this output and attach it:', 'Bevor Sie ein Hardware-Ticket eröffnen, sammeln Sie diese Ausgaben und hängen Sie sie an:')}</p>
        <CodeBlock
          language="bash"
          code={`smartctl -x /dev/sda            # ${t('disk health and error log', 'Festplattenzustand und Fehlerprotokoll')}
smartctl -t short /dev/sda      # ${t('start a short self-test', 'kurzen Selbsttest starten')}
sensors                         # ${t('temperatures and fans', 'Temperaturen und Lüfter')}
dmesg | grep -iE "edac|mce|error"   # ${t('memory and CPU errors', 'Speicher- und CPU-Fehler')}`}
        />
      </Section>
      <Section id="network-uplinks" title={t('Network and reverse DNS', 'Netzwerk und Reverse DNS')}>
        <p className="mt-3">{t('Reverse DNS (PTR) is set by ticket. Create the forward A record first so it points to the server IP, then open a ticket with the IP and the hostname.', 'Reverse DNS (PTR) wird per Ticket gesetzt. Legen Sie zuerst den A-Eintrag an, der auf die Server-IP zeigt, und eröffnen Sie dann ein Ticket mit IP und Hostnamen.')}</p>
        <Verify><code>dig +short -x SERVER_IP</code> {t('returns your hostname.', 'liefert Ihren Hostnamen.')}</Verify>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Cloud VPS ───────────────────────── */

export const VpsPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Cloud VPS', de: 'Cloud VPS' }}
      description={{
        en: 'Connect over SSH, use the browser console, reinstall, and set reverse DNS.',
        de: 'Per SSH verbinden, die Browser-Konsole nutzen, neu installieren und Reverse DNS setzen.',
      }}
    >
      <Callout type="info" title={t('Not orderable yet', 'Noch nicht bestellbar')}>
        {t('There are no Cloud VPS plans at the moment. ', 'Derzeit gibt es keine Cloud-VPS-Tarife. ')}
        <Link to={path('/infrastructure/cloud#waitlist')} className="vs-link">{t('Join the waitlist', 'Auf die Warteliste')}</Link>
        {t(' to hear when they open. This page describes how servers work once available.', ', um beim Start informiert zu werden. Diese Seite beschreibt, wie Server danach funktionieren.')}
      </Callout>
      <Section id="connecting-ssh" title={t('Connect over SSH', 'Per SSH verbinden')}>
        <Split
          aside={
            <CodeBlock
              variants={[
                { label: t('Create a key', 'Schlüssel erstellen'), language: 'bash', code: 'ssh-keygen -t ed25519 -C "you@example.com"' },
                {
                  label: '~/.ssh/config',
                  language: 'text',
                  code: `Host my-vps
  HostName SERVER_IP
  User root
  IdentityFile ~/.ssh/id_ed25519`,
                },
                { label: t('Test', 'Testen'), language: 'bash', code: `ssh my-vps 'uname -a; uptime'` },
              ]}
            />
          }
        >
          <Steps>
            <li>{t('Create an SSH key if you do not have one.', 'Erstellen Sie einen SSH-Schlüssel, falls Sie keinen haben.')}</li>
            <li>{t('Add the public key when ordering or to ~/.ssh/authorized_keys on the server.', 'Hinterlegen Sie den öffentlichen Schlüssel bei der Bestellung oder in ~/.ssh/authorized_keys auf dem Server.')}</li>
            <li>{t('Add a host entry so ssh my-vps is enough.', 'Legen Sie einen Host-Eintrag an, damit ssh my-vps genügt.')}</li>
          </Steps>
        </Split>
      </Section>
      <Section id="power-management" title={t('Power, console and reinstall', 'Power, Konsole und Neuinstallation')}>
        <DocTable label={t('VPS actions', 'VPS-Aktionen')}>
          <thead><tr><th>{t('Button', 'Schaltfläche')}</th><th>{t('Effect', 'Wirkung')}</th></tr></thead>
          <tbody>
            <tr><td>Start / Restart / Stop</td><td>{t('Power actions on the virtual machine.', 'Power-Aktionen der virtuellen Maschine.')}</td></tr>
            <tr><td>Console</td><td>{t('Browser console; works when SSH or the firewall locks you out.', 'Browser-Konsole; funktioniert, wenn SSH oder die Firewall Sie aussperrt.')}</td></tr>
            <tr><td>Reinstall</td><td>{t('Fresh OS (Debian 12 by default). Erases the disk.', 'Frisches Betriebssystem (Standard Debian 12). Löscht die Festplatte.')}</td></tr>
            <tr><td>Cancel at Period End / Revoke Cancel</td><td>{t('Ends the server when the paid period ends, or undoes that.', 'Beendet den Server mit Ablauf des bezahlten Zeitraums oder macht das rückgängig.')}</td></tr>
            <tr><td>Delete Instance Immediately</td><td>{t('Deletes the server and its data now.', 'Löscht den Server und seine Daten sofort.')}</td></tr>
          </tbody>
        </DocTable>
      </Section>
      <Section id="networking-rdns" title={t('Reverse DNS', 'Reverse DNS')}>
        <p className="mt-3">{t('Create the A record for your hostname first, then open a ticket with the IP and hostname.', 'Legen Sie zuerst den A-Eintrag für Ihren Hostnamen an und eröffnen Sie dann ein Ticket mit IP und Hostnamen.')}</p>
      </Section>
    </DocPage>
  );
};
