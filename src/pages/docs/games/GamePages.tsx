import { Link } from 'react-router-dom';
import { DocPage, Section, SectionCards, Steps, Verify } from '../components/DocPage';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale } from '../useDocsLocale';

const SFTP_HOST = 'fsn1.ocd.vaultscope.de';
const SFTP_PORT = '2022';

/* ───────────────────────── The OCD Panel ───────────────────────── */

export const OcdPanelPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'The OCD Panel', de: 'Das OCD Panel' }}
      description={{
        en: 'Console, files, SFTP and schedules for your OCD apps and game servers at ocd.vaultscope.de, signed in with your VaultScope account.',
        de: 'Konsole, Dateien, SFTP und Zeitpläne für Ihre OCD-Apps und Gameserver unter ocd.vaultscope.de, angemeldet mit Ihrem VaultScope-Konto.',
      }}
    >
      <Section id="what-it-is" title={t('What the OCD Panel is for', 'Wofür das OCD Panel da ist')}>
        <p className="mt-3">
          {t(
            'The VaultScope dashboard covers ordering, billing, power, variables and domains. The OCD Panel at ',
            'Das VaultScope-Dashboard deckt Bestellung, Abrechnung, Power, Variablen und Domains ab. Das OCD Panel unter ',
          )}
          <code>ocd.vaultscope.de</code>
          {t(
            ' adds the hands-on tools: a live console, a file manager, SFTP access, scheduled tasks and the startup settings of each server.',
            ' ergänzt die praktischen Werkzeuge: Live-Konsole, Dateimanager, SFTP-Zugang, geplante Aufgaben und die Starteinstellungen jedes Servers.',
          )}
        </p>
        <DocTable label={t('Where to do what', 'Was wo erledigt wird')}>
          <thead>
            <tr>
              <th>{t('Task', 'Aufgabe')}</th>
              <th>{t('Where', 'Wo')}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>{t('Order, upgrade, cancel, invoices', 'Bestellen, upgraden, kündigen, Rechnungen')}</td><td>{t('VaultScope dashboard', 'VaultScope-Dashboard')}</td></tr>
            <tr><td>{t('Start, stop, restart, reinstall', 'Starten, stoppen, neu starten, neu installieren')}</td><td>{t('Dashboard or OCD Panel', 'Dashboard oder OCD Panel')}</td></tr>
            <tr><td>{t('Domains and HTTPS', 'Domains und HTTPS')}</td><td>{t('VaultScope dashboard', 'VaultScope-Dashboard')}</td></tr>
            <tr><td>{t('Console commands, live output', 'Konsolenbefehle, Live-Ausgabe')}</td><td>OCD Panel</td></tr>
            <tr><td>{t('Upload, edit and download files', 'Dateien hochladen, bearbeiten, herunterladen')}</td><td>{t('OCD Panel or SFTP', 'OCD Panel oder SFTP')}</td></tr>
            <tr><td>{t('Scheduled restarts and commands', 'Geplante Neustarts und Befehle')}</td><td>OCD Panel</td></tr>
            <tr><td>{t('Password, username, email, 2FA', 'Passwort, Benutzername, E-Mail, 2FA')}</td><td>{t('VaultScope dashboard only', 'Nur VaultScope-Dashboard')}</td></tr>
          </tbody>
        </DocTable>
      </Section>

      <Section id="sign-in" title={t('Sign in', 'Anmelden')}>
        <p className="mt-3">
          {t(
            'Your OCD Panel account is created for you the first time you sign in to VaultScope or order an OCD app or game server. There is no separate registration.',
            'Ihr OCD-Panel-Konto wird automatisch angelegt, sobald Sie sich bei VaultScope anmelden oder eine OCD-App bzw. einen Gameserver bestellen. Eine eigene Registrierung gibt es nicht.',
          )}
        </p>
        <Steps>
          <li>
            {t('Open the app or game server in the dashboard and select ', 'Öffnen Sie die App oder den Gameserver im Dashboard und wählen Sie ')}
            <strong>View in OCD</strong>.
          </li>
          <li>
            {t(
              'If you are not signed in to VaultScope yet, sign in with your password and, if enabled, your 2FA code.',
              'Falls Sie noch nicht bei VaultScope angemeldet sind, melden Sie sich mit Passwort und, falls aktiviert, Ihrem 2FA-Code an.',
            )}
          </li>
          <li>{t('The OCD Panel opens and you are signed in.', 'Das OCD Panel öffnet sich und Sie sind angemeldet.')}</li>
        </Steps>
        <p className="mt-4">
          {t('On the OCD Panel login page itself, choose ', 'Auf der Anmeldeseite des OCD Panels wählen Sie ')}
          <strong>{t('Sign in with VaultScope', 'Mit VaultScope anmelden')}</strong>
          {t(' for the same result.', ' für dasselbe Ergebnis.')}
        </p>
        <Verify>{t('the OCD Panel lists your OCD apps and game servers.', 'Das OCD Panel listet Ihre OCD-Apps und Gameserver.')}</Verify>
        <Callout type="info" title={t('Confirm your email first', 'Zuerst E-Mail bestätigen')}>
          {t(
            'The OCD Panel signs you in with your email address, so it must be confirmed in your VaultScope account.',
            'Das OCD Panel meldet Sie über Ihre E-Mail-Adresse an, daher muss sie in Ihrem VaultScope-Konto bestätigt sein.',
          )}
        </Callout>
      </Section>

      <Section id="account-sync" title={t('One account, managed by VaultScope', 'Ein Konto, verwaltet von VaultScope')}>
        <p className="mt-3">
          {t(
            'Your OCD Panel account is managed by VaultScope. Your username, email and password always match your VaultScope account; change them under ',
            'Ihr OCD-Panel-Konto wird von VaultScope verwaltet. Benutzername, E-Mail und Passwort entsprechen immer Ihrem VaultScope-Konto; ändern Sie sie unter ',
          )}
          <Link to={path('/dashboard/profile')} className="vs-link">{t('Account settings', 'Kontoeinstellungen')}</Link>
          {t(' and the OCD Panel follows within seconds. The OCD Panel does not let you change them itself.', ' und das OCD Panel übernimmt sie in Sekunden. Im OCD Panel selbst lassen sie sich nicht ändern.')}
        </p>
        <ul className="mt-3">
          <li>
            <strong>2FA</strong>
            {t(
              ': signing in with VaultScope asks for your VaultScope 2FA code, so the same authenticator protects both. Set it up under Account settings → Security.',
              ': Bei der Anmeldung über VaultScope wird Ihr VaultScope-2FA-Code abgefragt, derselbe Authenticator schützt also beides. Einrichten unter Kontoeinstellungen → Sicherheit.',
            )}
          </li>
          <li>
            <strong>{t('Deleting your account', 'Konto löschen')}</strong>
            {t(': deleting your VaultScope account also deletes your OCD Panel account.', ': Wenn Sie Ihr VaultScope-Konto löschen, wird auch Ihr OCD-Panel-Konto gelöscht.')}
          </li>
        </ul>
      </Section>

      <Section id="sftp" title={t('Files over SFTP', 'Dateien per SFTP')}>
        <p className="mt-3">
          {t(
            'For large uploads (worlds, modpacks, plugins) use SFTP. Your exact username for each server is shown in the OCD Panel under Settings → SFTP Details.',
            'Für große Uploads (Welten, Modpacks, Plugins) nutzen Sie SFTP. Ihren genauen Benutzernamen pro Server zeigt das OCD Panel unter Settings → SFTP Details.',
          )}
        </p>
        <DocTable label="SFTP">
          <tbody>
            <tr><td>{t('Host', 'Host')}</td><td><code>{SFTP_HOST}</code></td></tr>
            <tr><td>{t('Port', 'Port')}</td><td><code>{SFTP_PORT}</code></td></tr>
            <tr><td>{t('Username', 'Benutzername')}</td><td><code>{t('your-username', 'ihr-benutzername')}.{t('server-id', 'server-id')}</code> {t('(for example', '(zum Beispiel')} <code>alex.1a2b3c4d</code>)</td></tr>
            <tr><td>{t('Password', 'Passwort')}</td><td>{t('your SFTP password: set it in the dashboard under Account → Security → SFTP password', 'Ihr SFTP-Passwort: festlegen im Dashboard unter Konto → Security → SFTP-Passwort')}</td></tr>
          </tbody>
        </DocTable>
        <CodeBlock language="bash" title={t('Command line', 'Kommandozeile')} code={`sftp -P ${SFTP_PORT} alex.1a2b3c4d@${SFTP_HOST}`} />
        <p className="mt-4">
          {t(
            'Desktop clients such as FileZilla or WinSCP work the same way: protocol SFTP, the host, port and username above.',
            'Desktop-Clients wie FileZilla oder WinSCP funktionieren genauso: Protokoll SFTP, Host, Port und Benutzername wie oben.',
          )}
        </p>
      </Section>

      <Section id="console-files-schedules" title={t('Console, files and schedules', 'Konsole, Dateien und Zeitpläne')}>
        <ul className="mt-3">
          <li><strong>Console</strong>{t(': live output; type commands such as ', ': Live-Ausgabe; Befehle wie ')}<code>say</code>, <code>op</code>, <code>whitelist add</code>{t(' and press Enter.', ' eingeben und Enter drücken.')}</li>
          <li><strong>Files</strong>{t(': browse, edit text files, upload, compress and extract archives.', ': durchsuchen, Textdateien bearbeiten, hochladen, Archive packen und entpacken.')}</li>
          <li><strong>Schedules</strong>{t(': run restarts or console commands on a timetable, for example a nightly restart at 05:00.', ': Neustarts oder Konsolenbefehle nach Zeitplan, zum Beispiel ein nächtlicher Neustart um 05:00.')}</li>
          <li><strong>Startup</strong>{t(': the same settings you chose when ordering (version, modpack, server name). Change them, then restart.', ': dieselben Einstellungen wie bei der Bestellung (Version, Modpack, Servername). Ändern und danach neu starten.')}</li>
        </ul>
        <Callout type="warning" title={t('Stop before big file changes', 'Vor großen Dateiänderungen stoppen')}>
          {t(
            'Stop the server before you replace a world or a modpack, otherwise it may overwrite your files when it saves.',
            'Stoppen Sie den Server, bevor Sie eine Welt oder ein Modpack ersetzen, sonst kann er Ihre Dateien beim Speichern überschreiben.',
          )}
        </Callout>
      </Section>
      <SectionCards />
    </DocPage>
  );
};

/* ───────────────────────── Game servers ───────────────────────── */

const GAMES: { name: string; notes: { en: string; de: string } }[] = [
  { name: 'Minecraft: Paper, Purpur', notes: { en: 'Plugins (Bukkit/Spigot/Paper). Choose the Minecraft version and build.', de: 'Plugins (Bukkit/Spigot/Paper). Minecraft-Version und Build wählbar.' } },
  { name: 'Minecraft: Vanilla', notes: { en: 'The official server, any release version.', de: 'Der offizielle Server, jede Release-Version.' } },
  { name: 'Minecraft: Fabric, Forge, NeoForge', notes: { en: 'Mod loaders. Choose the Minecraft and loader version.', de: 'Mod-Loader. Minecraft- und Loader-Version wählbar.' } },
  { name: 'Minecraft: Modrinth, FTB, CurseForge', notes: { en: 'Installs a whole modpack by its project ID (and optionally a version).', de: 'Installiert ein ganzes Modpack über die Projekt-ID (optional eine Version).' } },
  { name: 'Rust', notes: { en: 'Map, world size and seed, Oxide/Carbon framework, RCON.', de: 'Karte, Weltgröße und Seed, Oxide/Carbon-Framework, RCON.' } },
  { name: 'Satisfactory', notes: { en: 'Dedicated server with autosaves; claim it in-game with the server address.', de: 'Dedicated Server mit Autosaves; im Spiel über die Serveradresse beanspruchen.' } },
  { name: 'Palworld', notes: { en: 'Server name, password, admin password, crossplay.', de: 'Servername, Passwort, Admin-Passwort, Crossplay.' } },
  { name: 'FiveM', notes: { en: 'GTA V roleplay server with txAdmin. Needs your own Cfx.re license key.', de: 'GTA-V-Roleplay-Server mit txAdmin. Benötigt Ihren eigenen Cfx.re-Lizenzschlüssel.' } },
];

export const GameServersOverviewPage = () => {
  const { t, path, lang } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Game servers', de: 'Gameserver' }}
      description={{
        en: 'Order a game server, pick the game and version, and connect with the address shown in your dashboard.',
        de: 'Gameserver bestellen, Spiel und Version wählen und mit der Adresse aus dem Dashboard verbinden.',
      }}
    >
      <Section id="games" title={t('Available games', 'Verfügbare Spiele')}>
        <DocTable label={t('Games', 'Spiele')}>
          <thead>
            <tr>
              <th>{t('Game', 'Spiel')}</th>
              <th>{t('Notes', 'Hinweise')}</th>
            </tr>
          </thead>
          <tbody>
            {GAMES.map((g) => (
              <tr key={g.name}>
                <td>{g.name}</td>
                <td>{lang === 'de' ? g.notes.de : g.notes.en}</td>
              </tr>
            ))}
          </tbody>
        </DocTable>
        <p className="mt-4">
          {t(
            'Plans differ by memory (RAM). The order page marks games that need more memory than the chosen plan.',
            'Die Tarife unterscheiden sich im Arbeitsspeicher (RAM). Die Bestellseite markiert Spiele, die mehr Speicher brauchen als der gewählte Tarif.',
          )}
        </p>
      </Section>

      <Section id="order" title={t('Order a game server', 'Gameserver bestellen')}>
        <Steps>
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/infrastructure/gameservers')} className="vs-link">{t('Game Servers', 'Gameserver')}</Link>
            {t(' and choose a plan.', ' und wählen Sie einen Tarif.')}
          </li>
          <li>{t('Pick the game and its type, for example Minecraft → Paper.', 'Wählen Sie das Spiel und den Typ, zum Beispiel Minecraft → Paper.')}</li>
          <li>
            {t(
              'Fill in the settings (version, modpack ID, server name). Leave a field empty to use its default, usually the latest version. For Minecraft, accept the Minecraft EULA.',
              'Füllen Sie die Einstellungen aus (Version, Modpack-ID, Servername). Leere Felder nutzen den Standard, meist die neueste Version. Für Minecraft akzeptieren Sie die Minecraft-EULA.',
            )}
          </li>
          <li>{t('Complete checkout. Setup starts right after payment.', 'Schließen Sie die Bestellung ab. Die Einrichtung startet direkt nach der Zahlung.')}</li>
        </Steps>
        <p className="mt-4">
          {t(
            'The first start downloads the game. Most servers are ready in a few minutes; big modpacks and Rust can take 10–20 minutes. The console in the OCD Panel shows the progress.',
            'Der erste Start lädt das Spiel herunter. Die meisten Server sind nach wenigen Minuten bereit; große Modpacks und Rust brauchen 10–20 Minuten. Die Konsole im OCD Panel zeigt den Fortschritt.',
          )}
        </p>
        <Verify>{t('the server appears under Dashboard → Game Servers and its status turns to running.', 'Der Server erscheint unter Dashboard → Game Servers und sein Status wechselt auf „running“.')}</Verify>
      </Section>

      <Section id="connect" title={t('Connect', 'Verbinden')}>
        <p className="mt-3">
          {t(
            'Open the server in the dashboard. The Connect card shows the address to enter in the game, as host name and as IP, each with its port, plus any extra ports (query, RCON). Select Copy and paste it into the game.',
            'Öffnen Sie den Server im Dashboard. Die Karte „Connect“ zeigt die Adresse für das Spiel, als Hostname und als IP, jeweils mit Port, sowie weitere Ports (Query, RCON). Wählen Sie „Copy“ und fügen Sie sie im Spiel ein.',
          )}
        </p>
        <CodeBlock language="text" title={t('Example address', 'Beispieladresse')} code="fsn1.ocd.vaultscope.de:6012" />
        <Callout type="info" title={t('Ports are assigned for you', 'Ports werden zugewiesen')}>
          {t(
            'Every server gets its own port, which is reserved for as long as the server exists. Don’t change the port in the game’s config files; the server only listens on the port it was given.',
            'Jeder Server erhält einen eigenen Port, der reserviert bleibt, solange der Server existiert. Ändern Sie den Port nicht in den Konfigurationsdateien des Spiels; der Server lauscht nur auf dem zugewiesenen Port.',
          )}
        </Callout>
      </Section>
      <SectionCards />
    </DocPage>
  );
};

export const GameServersManagePage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Run and manage a game server', de: 'Gameserver betreiben und verwalten' }}
      description={{
        en: 'Power, settings, mods and plugins, worlds, backups, and what happens when you cancel.',
        de: 'Power, Einstellungen, Mods und Plugins, Welten, Backups und was bei einer Kündigung passiert.',
      }}
    >
      <Section id="power" title={t('Start, stop, restart', 'Starten, stoppen, neu starten')}>
        <p className="mt-3">
          {t(
            'Use the buttons on the server page in the dashboard or in the OCD Panel. Stop lets the game save and shut down cleanly; Kill ends it at once and can lose unsaved progress.',
            'Nutzen Sie die Schaltflächen auf der Serverseite im Dashboard oder im OCD Panel. „Stop“ lässt das Spiel speichern und sauber beenden; „Kill“ beendet sofort und kann ungespeicherten Fortschritt verlieren.',
          )}
        </p>
      </Section>

      <Section id="settings" title={t('Change version and settings', 'Version und Einstellungen ändern')}>
        <Steps>
          <li>
            {t('Open the server in the dashboard and select ', 'Öffnen Sie den Server im Dashboard und wählen Sie ')}
            <strong>View in OCD</strong>
            {t(', then the Startup tab.', ', dann den Reiter „Startup“.')}
          </li>
          <li>{t('Change the value, for example the Minecraft version.', 'Ändern Sie den Wert, zum Beispiel die Minecraft-Version.')}</li>
          <li>
            {t(
              'For a new game version or modpack, select Reinstall in the dashboard so the new files are downloaded; otherwise a restart is enough.',
              'Für eine neue Spielversion oder ein neues Modpack wählen Sie im Dashboard „Reinstall“, damit die neuen Dateien geladen werden; sonst genügt ein Neustart.',
            )}
          </li>
        </Steps>
        <Callout type="warning" title={t('Reinstall and your files', 'Reinstall und Ihre Dateien')}>
          {t(
            'Reinstall runs the game installer again. Worlds and configs usually stay, but a modpack reinstall can replace mod and config folders. Download a copy of your world first.',
            'Reinstall führt den Installer des Spiels erneut aus. Welten und Konfigurationen bleiben meist erhalten, ein Modpack-Reinstall kann aber Mod- und Konfigurationsordner ersetzen. Laden Sie vorher eine Kopie Ihrer Welt herunter.',
          )}
        </Callout>
        <p className="mt-4">
          {t(
            'A server stays the game it was ordered as. To play a different game, order a new server; you can cancel the old one afterwards.',
            'Ein Server bleibt das Spiel, für das er bestellt wurde. Für ein anderes Spiel bestellen Sie einen neuen Server; den alten können Sie danach kündigen.',
          )}
        </p>
      </Section>

      <Section id="mods" title={t('Plugins, mods and worlds', 'Plugins, Mods und Welten')}>
        <ul className="mt-3">
          <li>{t('Paper/Purpur plugins go into ', 'Paper/Purpur-Plugins gehören in ')}<code>plugins/</code>{t('; Fabric, Forge and NeoForge mods into ', '; Fabric-, Forge- und NeoForge-Mods in ')}<code>mods/</code>.</li>
          <li>{t('Upload them in the OCD Panel file manager or over ', 'Laden Sie sie im Dateimanager des OCD Panels oder per ')}<Link to={path('/docs/ocd/panel#sftp')} className="vs-link">SFTP</Link>{t(', then restart.', ' hoch und starten Sie neu.')}</li>
          <li>{t('To bring your own world: stop the server, upload the world folder (for Minecraft ', 'Eigene Welt mitbringen: Server stoppen, Weltordner hochladen (für Minecraft ')}<code>world/</code>{t('), start again.', '), wieder starten.')}</li>
          <li>{t('Rust: choose Oxide or Carbon under Startup; plugins go into the folder that framework creates.', 'Rust: Oxide oder Carbon unter „Startup“ wählen; Plugins kommen in den Ordner, den das Framework anlegt.')}</li>
        </ul>
      </Section>

      <Section id="backups" title={t('Keep a copy of your world', 'Eine Kopie Ihrer Welt behalten')}>
        <p className="mt-3">
          {t(
            'Download your world folder regularly over SFTP or compress it in the file manager and download the archive. You can also store copies on ',
            'Laden Sie Ihren Weltordner regelmäßig per SFTP herunter oder packen Sie ihn im Dateimanager und laden Sie das Archiv herunter. Kopien können Sie auch auf ',
          )}
          <Link to={path('/docs/storage')} className="vs-link">{t('SFTP storage', 'SFTP-Speicher')}</Link>
          {t('.', ' ablegen.')}
        </p>
      </Section>

      <Section id="cancel" title={t('Cancel or delete', 'Kündigen oder löschen')}>
        <p className="mt-3">
          {t(
            'Cancel in the dashboard. When the server is deleted, its files are removed and its ports are released for other customers, so download anything you want to keep before the end date.',
            'Kündigen Sie im Dashboard. Wenn der Server gelöscht wird, werden seine Dateien entfernt und seine Ports für andere Kunden freigegeben. Laden Sie alles, was Sie behalten möchten, vor dem Enddatum herunter.',
          )}
        </p>
      </Section>

      <Section id="troubleshooting" title={t('If something doesn’t work', 'Wenn etwas nicht funktioniert')}>
        <DocTable label={t('Troubleshooting', 'Fehlerbehebung')}>
          <thead>
            <tr>
              <th>{t('Problem', 'Problem')}</th>
              <th>{t('What to do', 'Was zu tun ist')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('Can’t connect', 'Keine Verbindung')}</td>
              <td>{t('Check the console: the server must say it is ready (Minecraft: "Done"). Use the address and port from the Connect card exactly.', 'Prüfen Sie die Konsole: Der Server muss bereit sein (Minecraft: „Done“). Verwenden Sie Adresse und Port aus der Karte „Connect“ genau so.')}</td>
            </tr>
            <tr>
              <td>{t('Stops with "out of memory"', 'Stoppt mit „out of memory“')}</td>
              <td>{t('Remove heavy mods or upgrade to a plan with more RAM.', 'Schwere Mods entfernen oder auf einen Tarif mit mehr RAM wechseln.')}</td>
            </tr>
            <tr>
              <td>{t('Modpack install fails', 'Modpack-Installation scheitert')}</td>
              <td>{t('Check the project ID and that the pack offers a server version, then Reinstall.', 'Prüfen Sie die Projekt-ID und ob das Pack eine Serverversion anbietet, dann „Reinstall“.')}</td>
            </tr>
            <tr>
              <td>{t('Anything else', 'Alles andere')}</td>
              <td>
                <Link to={path('/dashboard/support')} className="vs-link">{t('Open a support ticket', 'Support-Ticket eröffnen')}</Link>
                {t(' with the server name and what the console shows.', ' mit Servernamen und der Konsolenausgabe.')}
              </td>
            </tr>
          </tbody>
        </DocTable>
      </Section>
      <SectionCards />
    </DocPage>
  );
};
