import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

const BLOCKED_KEYS = [
  'PATH', 'HOME', 'SHELL', 'USER', 'STARTUP', 'STARTUP_COMMAND', 'APP_IMAGE', 'OCD_APP_SLUG',
  'DOCKER_HOST', 'DOCKER_TLS_VERIFY', 'DOCKER_CERT_PATH', 'LD_PRELOAD', 'LD_LIBRARY_PATH',
];
const BLOCKED_PREFIXES = ['VAULTSCOPE_', 'PELICAN_', 'P_SERVER_', 'SERVER_', 'ALLOCATION_', 'NODE_'];

export const OcdGuide = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('Deploy apps with One-Click Deploy (OCD) — VaultScope Docs', 'Apps mit One-Click Deploy (OCD) bereitstellen — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Deploy apps (OCD)', 'Apps bereitstellen (OCD)') }]}
        title={t('Deploy apps with OCD', 'Apps mit OCD bereitstellen')}
        description={t(
          'Run an app from the catalog in a managed container, give it a web address, manage its variables and databases, and take the whole stack with you whenever you want.',
          'Betreiben Sie eine App aus dem Katalog in einem verwalteten Container, geben Sie ihr eine Webadresse, verwalten Sie Variablen und Datenbanken und nehmen Sie den ganzen Stack jederzeit mit.',
        )}
      />

      <section id="what-is-ocd">
        <h2>{t('How OCD works', 'So funktioniert OCD')}</h2>
        <p>
          {t(
            'One-Click Deploy (OCD) runs each app in its own container. Containers are managed by Pelican, an open-source game and app server panel, at ',
            'One-Click Deploy (OCD) betreibt jede App in einem eigenen Container. Verwaltet werden die Container von Pelican, einem quelloffenen Panel für Spiele- und App-Server, unter ',
          )}
          <code>ocd.vaultscope.de</code>
          {t(
            ' in Falkenstein, Germany. You can also run OCD apps on a Linux server of your own. Everything is managed from ',
            ' in Falkenstein. Sie können OCD-Apps auch auf einem eigenen Linux-Server betreiben. Verwaltet wird alles unter ',
          )}
          <Link to={path('/dashboard/odp')} className="vs-link">
            Dashboard → OCD
          </Link>{' '}
          (<code>/dashboard/odp</code>).
        </p>
        <p>
          {t(
            'Every app can be exported as a standard Docker Compose project, so you are never locked in. See ',
            'Jede App lässt sich als Standard-Docker-Compose-Projekt exportieren, Sie sind also nie gebunden. Siehe ',
          )}
          <a href="#groups-nodes-migration" className="vs-link">
            {t('Groups, your own server, and export', 'Gruppen, eigener Server und Export')}
          </a>
          .
        </p>
      </section>

      <section id="apps-compose-partners">
        <h2>{t('Deploy an app', 'App bereitstellen')}</h2>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/new')} className="vs-link">
              Deploy Infrastructure
            </Link>
            {t(' and choose ', ' und wählen Sie ')}
            <strong>One-Click Deploy</strong>.
          </li>
          <li>
            {t(
              'Choose an app. Each catalog entry shows its license (as an SPDX identifier such as MIT or AGPL-3.0) and a link to the upstream source.',
              'Wählen Sie eine App. Jeder Katalogeintrag zeigt seine Lizenz (als SPDX-Kennung wie MIT oder AGPL-3.0) und einen Link zur Originalquelle.',
            )}
          </li>
          <li>
            {t(
              'Choose a plan. The plan must meet the app’s minimum CPU, memory, and disk. Smaller plans are rejected.',
              'Wählen Sie einen Tarif. Er muss die Mindestwerte der App für CPU, Arbeitsspeicher und Speicherplatz erfüllen. Kleinere Tarife werden abgelehnt.',
            )}
          </li>
          <li>
            {t('Complete checkout as described in ', 'Schließen Sie die Bestellung wie unter ')}
            <Link to={path('/docs/customer/ordering#checkout-and-tracking')} className="vs-link">
              {t('Pay and track the order', 'Bezahlen und Bestellung verfolgen')}
            </Link>
            {t('.', ' beschrieben ab.')}
          </li>
        </ol>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t(
            'the app appears under Dashboard → OCD. Open it; the Overview & Runtime tab shows it running, and Container Logs show its startup output.',
            'die App erscheint unter Dashboard → OCD. Öffnen Sie sie; der Reiter Overview & Runtime zeigt sie als laufend, und Container Logs zeigen die Startausgabe.',
          )}
        </p>
        <h3>{t('Your own Docker Compose file', 'Eigene Docker-Compose-Datei')}</h3>
        <p>
          {t(
            'Custom Compose files (up to 256 KB) run only on a server you registered under My Nodes, not on the managed VaultScope cluster. Variables used in the file are detected automatically so you can fill them in.',
            'Eigene Compose-Dateien (bis 256 KB) laufen nur auf einem Server, den Sie unter My Nodes registriert haben, nicht im verwalteten VaultScope-Cluster. Verwendete Variablen werden automatisch erkannt, damit Sie sie ausfüllen können.',
          )}
        </p>
        <h3>{t('Partner links', 'Partner-Links')}</h3>
        <p>
          {t(
            'A partner link can preselect the app and lock it, change the trial, and include the Domain Add-On. Details in ',
            'Ein Partner-Link kann die App vorwählen und festlegen, den Testzeitraum ändern und das Domain-Add-on enthalten. Details unter ',
          )}
          <Link to={path('/docs/customer/ordering#partner-campaigns')} className="vs-link">
            {t('Partner links', 'Partner-Links')}
          </Link>
          .
        </p>
      </section>

      <section id="instance-management">
        <h2>{t('Manage a running app', 'Laufende App verwalten')}</h2>
        <p>
          {t('Each app at ', 'Jede App unter ')}
          <code>/dashboard/odp/:id</code>
          {t(' has these tabs:', ' hat diese Reiter:')}
        </p>
        <dl className="vs-doc-rows">
          <div>
            <dt>Overview &amp; Runtime</dt>
            <dd>
              {t('Power actions ', 'Power-Aktionen ')}
              <strong>Start</strong>, <strong>Restart</strong>, <strong>Stop</strong>, <strong>Kill</strong>{' '}
              {t('(force stop) and ', '(sofort beenden) und ')}
              <strong>Reinstall</strong>
              {t(
                '; group assignment; and the Pelican panel login details.',
                '; Gruppenzuordnung; und die Zugangsdaten zum Pelican-Panel.',
              )}
            </dd>
          </div>
          <div>
            <dt>Domains &amp; Routing</dt>
            <dd>
              {t('Web addresses for the app. See ', 'Webadressen der App. Siehe ')}
              <a href="#domains-addon" className="vs-link">
                {t('Add a domain', 'Domain hinzufügen')}
              </a>
              .
            </dd>
          </div>
          <div>
            <dt>Portable Docker Compose &amp; Migration</dt>
            <dd>
              {t('View and edit the Compose definition, and move or export the app.', 'Compose-Definition ansehen und bearbeiten, App verschieben oder exportieren.')}
            </dd>
          </div>
          <div>
            <dt>Environment Variables (.env)</dt>
            <dd>
              {t('Runtime settings for the container. Some names are reserved; see ', 'Laufzeiteinstellungen des Containers. Manche Namen sind reserviert; siehe ')}
              <a href="#dns-and-security-guardrails" className="vs-link">
                {t('blocked variables', 'gesperrte Variablen')}
              </a>
              .
            </dd>
          </div>
          <div>
            <dt>Pelican Databases</dt>
            <dd>
              {t(
                'Create a database for the app, see its host and username, rotate the password with Reset Password, or delete it.',
                'Datenbank für die App anlegen, Host und Benutzernamen sehen, Passwort mit Reset Password erneuern oder löschen.',
              )}
            </dd>
          </div>
          <div>
            <dt>Container Logs</dt>
            <dd>{t('Recent output from the container. Your first stop when an app does not start.', 'Aktuelle Ausgabe des Containers. Erste Anlaufstelle, wenn eine App nicht startet.')}</dd>
          </div>
        </dl>
      </section>

      <section id="domains-addon">
        <h2>{t('Add a domain', 'Domain hinzufügen')}</h2>
        <p>
          {t(
            'Every OCD app can have one free address under ',
            'Jede OCD-App kann eine kostenlose Adresse unter ',
          )}
          <code>*.vaultscope.dev</code>
          {t(
            '. For more, or to use a domain you own, add the account-wide Domain Add-On.',
            ' erhalten. Für weitere Adressen oder eine eigene Domain buchen Sie das kontoweite Domain-Add-on.',
          )}
        </p>
        <DocTable label={t('Domain allowances', 'Domain-Kontingente')}>
          <thead>
            <tr>
              <th />
              <th>
                <code>*.vaultscope.dev</code>
              </th>
              <th>{t('Your own domains', 'Eigene Domains')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('Included', 'Inklusive')}</td>
              <td>{t('1 per active OCD app', '1 pro aktiver OCD-App')}</td>
              <td>{t('None', 'Keine')}</td>
            </tr>
            <tr>
              <td>{t('Domain Add-On, €1.99/month per account', 'Domain-Add-on, 1,99 €/Monat pro Konto')}</td>
              <td>{t('5 more', '5 weitere')}</td>
              <td>{t('Unlimited', 'Unbegrenzt')}</td>
            </tr>
          </tbody>
        </DocTable>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            {t('Open the app and go to ', 'Öffnen Sie die App und wechseln Sie zu ')}
            <strong>Domains &amp; Routing</strong>.
          </li>
          <li>
            {t('Choose ', 'Wählen Sie ')}
            <strong>VaultScope Subdomain</strong>
            {t(' and enter a prefix such as ', ' und geben Sie ein Präfix wie ')}
            <code>my-cloud</code>
            {t(', or choose ', ' ein, oder wählen Sie ')}
            <strong>Route Own Custom Domain</strong>
            {t(' and enter the full name, such as ', ' und geben Sie den vollständigen Namen ein, etwa ')}
            <code>cloud.example.com</code>.
          </li>
          <li>
            {t(
              'Optionally set the container port to route to. Leave it empty to detect it automatically. Select ',
              'Optional den Container-Port angeben, auf den geroutet wird. Leer lassen für automatische Erkennung. Wählen Sie ',
            )}
            <strong>Add Domain Setup</strong>.
          </li>
          <li>
            {t(
              'A VaultScope subdomain is created for you. For your own domain, add the DNS records below at your DNS provider, then select ',
              'Eine VaultScope-Subdomain wird automatisch angelegt. Für eine eigene Domain legen Sie die DNS-Einträge unten bei Ihrem DNS-Anbieter an und wählen dann ',
            )}
            <strong>Verify &amp; Activate Route</strong>.
          </li>
        </ol>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t(
            'the domain no longer shows Pending Setup Verification, and the address opens your app over HTTPS.',
            'die Domain zeigt nicht mehr Pending Setup Verification, und die Adresse öffnet Ihre App per HTTPS.',
          )}
        </p>
        <Callout type="info" title={t('When the add-on ends', 'Wenn das Add-on endet')}>
          {t(
            'If the Domain Add-On is cancelled or suspended, or a partner grant runs out, verified domains stay listed until you remove them. You cannot verify new custom domains or go above the included subdomain until the add-on is active again.',
            'Wird das Domain-Add-on gekündigt oder gesperrt oder läuft eine Partner-Freischaltung ab, bleiben bestätigte Domains gelistet, bis Sie sie entfernen. Neue eigene Domains können Sie erst wieder bestätigen und das Inklusiv-Kontingent überschreiten, wenn das Add-on wieder aktiv ist.',
          )}
        </Callout>
      </section>

      <section id="dns-and-security-guardrails">
        <h2>{t('Custom domain DNS and blocked variables', 'DNS für eigene Domains und gesperrte Variablen')}</h2>
        <h3>{t('DNS records', 'DNS-Einträge')}</h3>
        <p>
          {t(
            'A custom domain is activated only when both records resolve: the TXT record proves you own the domain, the CNAME (or A record) sends traffic to us. The exact token is shown on the Domains & Routing tab.',
            'Eine eigene Domain wird erst aktiviert, wenn beide Einträge auflösen: Der TXT-Eintrag belegt, dass Ihnen die Domain gehört, der CNAME- (oder A-)Eintrag leitet den Verkehr zu uns. Das genaue Token steht im Reiter Domains & Routing.',
          )}
        </p>
        <CodeBlock
          language="dns"
          title={t('DNS records for cloud.example.com', 'DNS-Einträge für cloud.example.com')}
          code={`_vaultscope-challenge.cloud.example.com.  TXT    "<token from the Domains & Routing tab>"
cloud.example.com.                        CNAME  fsn1.vaultscope.dev.

; At the zone apex (example.com itself), where CNAME is not allowed:
example.com.                              A      176.9.0.167`}
        />
        <p>
          {t('Check from your machine before verifying:', 'Vor dem Bestätigen auf Ihrem Rechner prüfen:')}
        </p>
        <CodeBlock
          language="bash"
          code={`dig +short TXT _vaultscope-challenge.cloud.example.com
dig +short CNAME cloud.example.com`}
        />
        <h3>{t('Blocked environment variables', 'Gesperrte Umgebungsvariablen')}</h3>
        <p>
          {t(
            'These names are reserved for the platform and rejected when you save. Names must also start with a letter or underscore and contain only letters, digits, and underscores.',
            'Diese Namen sind für die Plattform reserviert und werden beim Speichern abgelehnt. Namen müssen außerdem mit einem Buchstaben oder Unterstrich beginnen und dürfen nur Buchstaben, Ziffern und Unterstriche enthalten.',
          )}
        </p>
        <dl className="vs-doc-rows">
          <div>
            <dt>{t('Exact names', 'Exakte Namen')}</dt>
            <dd className="flex flex-wrap gap-x-2 gap-y-1.5">
              {BLOCKED_KEYS.map((k) => (
                <code key={k}>{k}</code>
              ))}
            </dd>
          </div>
          <div>
            <dt>{t('Any name starting with', 'Alle Namen, die beginnen mit')}</dt>
            <dd className="flex flex-wrap gap-x-2 gap-y-1.5">
              {BLOCKED_PREFIXES.map((k) => (
                <code key={k}>{k}</code>
              ))}
            </dd>
          </div>
        </dl>
      </section>

      <section id="groups-nodes-migration">
        <h2>{t('Groups, your own server, and export', 'Gruppen, eigener Server und Export')}</h2>
        <dl className="vs-doc-rows">
          <div>
            <dt>{t('OCD groups', 'OCD-Gruppen')}</dt>
            <dd>
              {t(
                'Put related apps, for example an app, its cache, and a worker, in one group. They share a private network and reach each other by service name without extra public ports.',
                'Fassen Sie zusammengehörige Apps, etwa App, Cache und Worker, in einer Gruppe zusammen. Sie teilen ein privates Netzwerk und erreichen sich über den Dienstnamen, ohne zusätzliche öffentliche Ports.',
              )}
            </dd>
          </div>
          <div>
            <dt>My Nodes</dt>
            <dd>
              {t(
                'Register a VaultScope Cloud VPS or any Linux server you control as a target. The dashboard gives you a one-time setup and verification script to run on it.',
                'Registrieren Sie einen VaultScope Cloud VPS oder einen beliebigen eigenen Linux-Server als Ziel. Das Dashboard liefert ein einmaliges Einrichtungs- und Prüfskript, das Sie dort ausführen.',
              )}
            </dd>
          </div>
          <div>
            <dt>{t('Migrate or export', 'Verschieben oder exportieren')}</dt>
            <dd>
              {t(
                'Move one app, a group, or everything to a VaultScope VPS or an external server over SSH, or download an export bundle.',
                'Verschieben Sie eine App, eine Gruppe oder alles auf einen VaultScope VPS oder per SSH auf einen externen Server, oder laden Sie ein Export-Paket herunter.',
              )}
            </dd>
          </div>
        </dl>
        <p>{t('The export bundle contains:', 'Das Export-Paket enthält:')}</p>
        <CodeBlock
          language="text"
          title={t('Export bundle', 'Export-Paket')}
          code={`docker-compose.yml   ${t('# all services, networks, and volumes', '# alle Dienste, Netzwerke und Volumes')}
.env                 ${t('# your environment variables', '# Ihre Umgebungsvariablen')}
restore.sh           ${t('# installs Docker if missing, then starts the stack', '# installiert Docker bei Bedarf und startet den Stack')}
README.md            ${t('# the same steps, written out', '# dieselben Schritte als Text')}`}
        />
        <p>{t('To bring the stack up on another Linux host:', 'So starten Sie den Stack auf einem anderen Linux-Host:')}</p>
        <CodeBlock
          language="bash"
          code={`less restore.sh        ${t('# read it first', '# zuerst lesen')}
chmod +x restore.sh
sudo ./restore.sh`}
        />
        <Callout type="warning" title={t('Keep the bundle private', 'Paket vertraulich behandeln')}>
          {t(
            'The .env file contains your variables, including any passwords or API keys you set. restore.sh installs Docker from get.docker.com when it is missing and copies files to /opt/vaultscope-ocd/.',
            'Die .env-Datei enthält Ihre Variablen, einschließlich gesetzter Passwörter oder API-Schlüssel. restore.sh installiert Docker von get.docker.com, falls es fehlt, und kopiert die Dateien nach /opt/vaultscope-ocd/.',
          )}
        </Callout>
      </section>

      <DocPagination />
    </article>
  );
};
