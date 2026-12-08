import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const SftpGuide = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('Store backups with SFTP Storage — VaultScope Docs', 'Backups mit SFTP-Speicher — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Store backups (SFTP)', 'Backups speichern (SFTP)') }]}
        title={t('Store backups with SFTP Storage', 'Backups mit SFTP-Speicher')}
        description={t(
          'Connect to your storage from a terminal, a desktop client, or the browser, and set up a backup you can check.',
          'Verbinden Sie sich per Terminal, Desktop-Client oder Browser mit Ihrem Speicher und richten Sie ein überprüfbares Backup ein.',
        )}
      />

      <section id="connection-details">
        <h2>{t('Connection details', 'Verbindungsdaten')}</h2>
        <p>
          {t('When your plan is active, open ', 'Sobald Ihr Tarif aktiv ist, öffnen Sie ')}
          <Link to={path('/dashboard/sftp')} className="vs-link">
            Dashboard → SFTP
          </Link>
          {t(
            '. Each storage card shows the username, password, and quota. Every plan has its own user and home folder.',
            '. Jede Speicherkarte zeigt Benutzername, Passwort und Kontingent. Jeder Tarif hat einen eigenen Benutzer und ein eigenes Home-Verzeichnis.',
          )}
        </p>
        <DocTable label={t('SFTP connection settings', 'SFTP-Verbindungseinstellungen')}>
          <thead>
            <tr>
              <th>{t('Setting', 'Einstellung')}</th>
              <th>{t('Value', 'Wert')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('Host', 'Host')}</td>
              <td>
                <code>sftp.vaultscope.de</code>
              </td>
            </tr>
            <tr>
              <td>{t('Port', 'Port')}</td>
              <td>
                <code>2022</code> {t('(not 22)', '(nicht 22)')}
              </td>
            </tr>
            <tr>
              <td>{t('Protocol', 'Protokoll')}</td>
              <td>SFTP {t('(file transfer over SSH)', '(Dateiübertragung über SSH)')}</td>
            </tr>
            <tr>
              <td>{t('Username, password', 'Benutzername, Passwort')}</td>
              <td>{t('On the storage card in Dashboard → SFTP', 'Auf der Speicherkarte unter Dashboard → SFTP')}</td>
            </tr>
          </tbody>
        </DocTable>
        <Callout type="warning" title={t('Always set port 2022', 'Immer Port 2022 angeben')}>
          {t(
            'Most tools assume port 22 and then time out or are refused. The storage card has a Copy CLI button that copies a ready command with the right port.',
            'Die meisten Programme nehmen Port 22 an und laufen dann in eine Zeitüberschreitung oder werden abgewiesen. Die Speicherkarte hat einen Copy-CLI-Button, der einen fertigen Befehl mit dem richtigen Port kopiert.',
          )}
        </Callout>
      </section>

      <section id="sftp-clients">
        <h2>{t('Connect from a terminal or desktop client', 'Per Terminal oder Desktop-Client verbinden')}</h2>
        <p>
          {t('Replace ', 'Ersetzen Sie ')}
          <code>USER</code>
          {t(' with the username from your storage card.', ' durch den Benutzernamen von Ihrer Speicherkarte.')}
        </p>
        <CodeBlock
          variants={[
            { label: 'sftp', language: 'bash', code: `sftp -P 2022 USER@sftp.vaultscope.de` },
            {
              label: 'rclone',
              language: 'bash',
              code: `# ${t('One-time setup: creates a remote called "vaultscope"', 'Einmalig: legt ein Remote namens "vaultscope" an')}
rclone config create vaultscope sftp \\
  host=sftp.vaultscope.de port=2022 user=USER \\
  pass="$(rclone obscure 'YOUR_PASSWORD')"

# ${t('Copy a folder, then compare both sides', 'Ordner kopieren, dann beide Seiten vergleichen')}
rclone sync ./backups vaultscope:backups --progress
rclone check ./backups vaultscope:backups`,
            },
            {
              label: 'SSHFS',
              language: 'bash',
              code: `mkdir -p ~/vaultscope
sshfs -p 2022 USER@sftp.vaultscope.de:/ ~/vaultscope

# ${t('Unmount when done (macOS: umount ~/vaultscope)', 'Danach aushängen (macOS: umount ~/vaultscope)')}
fusermount -u ~/vaultscope`,
            },
            {
              label: 'rsync',
              language: 'bash',
              code: `rsync -avz -e "ssh -p 2022" ./backups/ USER@sftp.vaultscope.de:/backups/`,
            },
          ]}
        />
        <p>
          {t(
            'rclone is the most reliable choice for repeated backups: it only transfers changes and can verify the result. rsync needs the server to run rsync itself; if it reports a protocol error or a refused command, use rclone instead.',
            'Für wiederkehrende Backups ist rclone die zuverlässigste Wahl: Es überträgt nur Änderungen und kann das Ergebnis prüfen. rsync setzt voraus, dass der Server selbst rsync ausführt; meldet es einen Protokollfehler oder einen abgelehnten Befehl, nutzen Sie rclone.',
          )}
        </p>
        <p>
          <strong>{t('Desktop clients', 'Desktop-Clients')}</strong>{' '}
          {t(
            '(FileZilla, WinSCP, Cyberduck): choose the SFTP protocol, enter host sftp.vaultscope.de, port 2022, and your username and password.',
            '(FileZilla, WinSCP, Cyberduck): Protokoll SFTP wählen, Host sftp.vaultscope.de, Port 2022 sowie Benutzername und Passwort eingeben.',
          )}
        </p>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t('run ', 'führen Sie ')}
          <code>rclone check</code>
          {t(
            ' as shown above, or list the folder with ',
            ' wie oben aus oder listen Sie den Ordner mit ',
          )}
          <code>ls</code>
          {t(' inside an sftp session. The used quota on the storage card also goes up.', ' in einer sftp-Sitzung auf. Auch das belegte Kontingent auf der Speicherkarte steigt.')}
        </p>
      </section>

      <section id="web-file-manager">
        <h2>{t('Use the browser', 'Im Browser arbeiten')}</h2>
        <p>
          {t('To upload, download, or rename files without installing anything, open the web client at ', 'Um Dateien ohne Installation hoch- und herunterzuladen oder umzubenennen, öffnen Sie den Web-Client unter ')}
          <a href="https://sftp.vaultscope.de/web/client" className="vs-link" target="_blank" rel="noreferrer">
            sftp.vaultscope.de/web/client
          </a>
          {t(' and sign in with the same username and password.', ' und melden Sie sich mit demselben Benutzernamen und Passwort an.')}
        </p>
      </section>

      <section id="fthr-integration">
        <h2>{t('FTHR preset', 'FTHR-Vorlage')}</h2>
        <p>
          {t(
            'FTHR is a tool that uploads game clips automatically. To configure it, open Dashboard → SFTP, select ',
            'FTHR ist ein Programm, das Spielclips automatisch hochlädt. Zum Einrichten öffnen Sie Dashboard → SFTP, wählen auf der Speicherkarte ',
          )}
          <strong>CONFIGURATIONS</strong>
          {t(' on the storage card, then ', ' und dann ')}
          <strong>FTHR</strong>
          {t('. This copies the following to your clipboard:', '. Damit wird Folgendes in die Zwischenablage kopiert:')}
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
          {t(
            'The copied text includes your SFTP password in plain text. Paste it only into FTHR and clear your clipboard afterwards.',
            'Der kopierte Text enthält Ihr SFTP-Passwort im Klartext. Fügen Sie ihn nur in FTHR ein und leeren Sie danach die Zwischenablage.',
          )}
        </Callout>
      </section>

      <p className="mt-10">
        {t('Connection refused or timing out? See ', 'Verbindung abgelehnt oder Zeitüberschreitung? Siehe ')}
        <Link to={path('/docs/customer/troubleshooting#sftp-vps-ds-troubleshooting')} className="vs-link">
          {t('SFTP and server access', 'SFTP und Serverzugriff')}
        </Link>
        .
      </p>

      <DocPagination />
    </article>
  );
};
