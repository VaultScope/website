import { Link } from 'react-router-dom';
import { DocPage, Section, SectionCards, Split, Steps, Verify } from '../components/DocPage';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { OCD_TIER_SPECS } from '../../../lib/ocdTiers';
import { useDocsLocale } from '../useDocsLocale';

const BLOCKED_KEYS = [
  'PATH', 'HOME', 'SHELL', 'USER', 'STARTUP', 'STARTUP_COMMAND', 'APP_IMAGE', 'OCD_APP_SLUG',
  'DOCKER_HOST', 'DOCKER_TLS_VERIFY', 'DOCKER_CERT_PATH', 'LD_PRELOAD', 'LD_LIBRARY_PATH',
];
const BLOCKED_PREFIXES = ['VAULTSCOPE_', 'PELICAN_', 'P_SERVER_', 'SERVER_', 'ALLOCATION_', 'NODE_'];

/* ───────────────────────── How OCD works ───────────────────────── */

export const OcdOverviewPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'How OCD works', de: 'So funktioniert OCD' }}
      description={{
        en: 'One-Click Deploy (OCD) runs each app in its own container, on VaultScope’s managed nodes or on a Linux server of your own, and lets you export everything as Docker Compose.',
        de: 'One-Click Deploy (OCD) betreibt jede App in einem eigenen Container, auf verwalteten VaultScope-Nodes oder auf Ihrem eigenen Linux-Server, und lässt Sie alles als Docker Compose exportieren.',
      }}
    >
      <Section id="what-is-ocd" title={t('The model', 'Das Modell')}>
        <p className="mt-3">
          {t(
            'Containers run on our OCD nodes in Falkenstein, Germany, and are managed in the OCD Panel at ocd.vaultscope.de. You manage your apps from ',
            'Container laufen auf unseren OCD-Nodes in Falkenstein und werden im OCD Panel unter ocd.vaultscope.de verwaltet. Ihre Apps verwalten Sie unter ',
          )}
          <Link to={path('/dashboard/odp')} className="vs-link">Dashboard → OCD</Link> (<code>/dashboard/odp</code>)
          {t(', through the REST API, or with an AI assistant over MCP.', ', über die REST-API oder mit einem KI-Assistenten über MCP.')}
        </p>
        <DocTable label={t('Where an OCD app can run', 'Wo eine OCD-App laufen kann')}>
          <thead>
            <tr>
              <th>{t('Target', 'Ziel')}</th>
              <th>{t('Apps', 'Apps')}</th>
              <th>{t('You manage', 'Sie verwalten')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('Managed VaultScope nodes', 'Verwaltete VaultScope-Nodes')}</td>
              <td>{t('Catalog apps marked for managed hosting', 'Katalog-Apps mit Freigabe für verwaltetes Hosting')}</td>
              <td>{t('Configuration and data only', 'Nur Konfiguration und Daten')}</td>
            </tr>
            <tr>
              <td>{t('Your own server (“My Nodes”)', 'Eigener Server („My Nodes“)')}</td>
              <td>{t('Any catalog app, plus your own Docker Compose files', 'Jede Katalog-App plus eigene Docker-Compose-Dateien')}</td>
              <td>{t('The server itself', 'Den Server selbst')}</td>
            </tr>
          </tbody>
        </DocTable>
      </Section>

      <Section id="tiers" title={t('Tiers', 'Tarife')}>
        <p className="mt-3">
          {t(
            'Each app needs a tier that meets its minimum CPU, memory and disk. Smaller tiers are rejected at checkout. Current prices are on ',
            'Jede App braucht einen Tarif, der ihre Mindestwerte für CPU, Arbeitsspeicher und Speicher erfüllt. Kleinere Tarife werden beim Bestellen abgelehnt. Aktuelle Preise stehen unter ',
          )}
          <Link to={path('/deploy')} className="vs-link">/deploy</Link>.
        </p>
        <DocTable label={t('OCD tiers', 'OCD-Tarife')}>
          <thead>
            <tr>
              <th>{t('Tier', 'Tarif')}</th>
              <th>{t('API key', 'API-Kennung')}</th>
              <th>vCPU</th>
              <th>RAM</th>
              <th>{t('Disk', 'Speicher')}</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(OCD_TIER_SPECS).map((tier) => (
              <tr key={tier.key}>
                <td>{tier.label}</td>
                <td><code>{tier.key}</code></td>
                <td>{tier.cpuCores} {t('(shared)', '(geteilt)')}</td>
                <td>{tier.ramMb / 1024} GB</td>
                <td>{tier.diskGb} GB</td>
              </tr>
            ))}
          </tbody>
        </DocTable>
        <p>
          {t('Every app shows its licence (SPDX identifier) and a link to the upstream source. Every app can be exported as a standard Docker Compose project, so you are not locked in.', 'Jede App zeigt ihre Lizenz (SPDX-Kennung) und einen Link zur Upstream-Quelle. Jede App lässt sich als Standard-Docker-Compose-Projekt exportieren, Sie sind also nicht gebunden.')}
        </p>
      </Section>

      <Section id="pages" title={t('In this section', 'In diesem Bereich')}>
        <SectionCards />
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Deploy an app ───────────────────────── */

export const OcdDeployPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Deploy an app', de: 'App bereitstellen' }}
      description={{
        en: 'Deploy a catalog app or your own Docker Compose file in the dashboard, with the API, or through an AI assistant.',
        de: 'Eine Katalog-App oder eigene Docker-Compose-Datei im Dashboard, per API oder über einen KI-Assistenten bereitstellen.',
      }}
    >
      <Section id="catalog" title={t('From the catalog', 'Aus dem Katalog')}>
        <Steps>
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/new?category=odp')} className="vs-link">Deploy Infrastructure</Link>
            {t(' and choose ', ' und wählen Sie ')}<strong>One-Click Deploy</strong>.
          </li>
          <li>{t('Choose an app. The entry shows its licence, source link and minimum tier.', 'Wählen Sie eine App. Der Eintrag zeigt Lizenz, Quelllink und Mindesttarif.')}</li>
          <li>{t('Choose a tier that meets the minimum, and fill in the app’s required variables (for example an admin password).', 'Wählen Sie einen Tarif, der das Minimum erfüllt, und füllen Sie die Pflichtvariablen der App aus (etwa ein Admin-Passwort).')}</li>
          <li>
            {t('Complete checkout as described in ', 'Schließen Sie die Bestellung ab wie unter ')}
            <Link to={path('/docs/getting-started/first-order#checkout-and-tracking')} className="vs-link">{t('Pay and track the order', 'Bezahlen und Bestellung verfolgen')}</Link>
            {t('.', ' beschrieben.')}
          </li>
        </Steps>
        <Verify>
          {t('the app appears under Dashboard → OCD. On its Overview & Runtime tab it is running, and Container Logs show its startup output.', 'Die App erscheint unter Dashboard → OCD. Auf dem Reiter „Overview & Runtime“ läuft sie, und „Container Logs“ zeigen die Startausgabe.')}
        </Verify>
      </Section>

      <Section id="compose" title={t('Your own Docker Compose file', 'Eigene Docker-Compose-Datei')}>
        <p className="mt-3">
          {t(
            'Custom Compose files (.yml or .yaml, up to 256 KB) run only on a server you registered under My Nodes, not on the managed nodes. Variables used in the file are detected so you can fill them in, and secret-looking ones are masked.',
            'Eigene Compose-Dateien (.yml oder .yaml, bis 256 KB) laufen nur auf einem unter „My Nodes“ registrierten Server, nicht auf den verwalteten Nodes. In der Datei verwendete Variablen werden erkannt, damit Sie sie ausfüllen können; geheim wirkende werden maskiert.',
          )}
        </p>
        <Split
          aside={
            <CodeBlock
              language="yaml"
              title="docker-compose.yml"
              code={`services:
  web:
    image: ghcr.io/example/app:1.4
    ports:
      - "8080:8080"
    environment:
      DATABASE_URL: \${DATABASE_URL}
      ADMIN_PASSWORD: \${ADMIN_PASSWORD}
    volumes:
      - data:/var/lib/app
volumes:
  data:`}
            />
          }
        >
          <Steps>
            <li>
              {t('Register a server under ', 'Registrieren Sie einen Server unter ')}
              <Link to={path('/docs/ocd/own-server#my-nodes')} className="vs-link">My Nodes</Link>.
            </li>
            <li>{t('In Deploy Infrastructure choose One-Click Deploy, then Custom Compose, and paste or upload the file.', 'Wählen Sie in „Deploy Infrastructure“ One-Click Deploy, dann „Custom Compose“, und fügen Sie die Datei ein oder laden Sie sie hoch.')}</li>
            <li>{t('Check the detected services, images, ports and variables, fill in the variables, and choose your node as target.', 'Prüfen Sie erkannte Dienste, Images, Ports und Variablen, füllen Sie die Variablen aus und wählen Sie Ihren Node als Ziel.')}</li>
          </Steps>
        </Split>
      </Section>

      <Section id="automate" title={t('With the API or an assistant', 'Per API oder Assistent')}>
        <p className="mt-3">
          {t('A key with ', 'Ein Schlüssel mit ')}<code>orders:ocd</code>
          {t(' can order OCD apps and nothing else. Paid orders return a checkout link instead of charging a card.', ' kann OCD-Apps bestellen und sonst nichts. Bezahlte Bestellungen liefern einen Checkout-Link, statt eine Karte zu belasten.')}
        </p>
        <CodeBlock
          variants={[
            {
              label: 'curl',
              language: 'bash',
              code: `curl -s -X POST https://api.vaultscope.de/api/storefront/orders \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "product_id": "PRODUCT_ID_OF_THE_TIER",
    "billing_cycle": "monthly",
    "config": {
      "app_slug": "postgres",
      "env": { "POSTGRES_PASSWORD": "change-me" }
    }
  }'`,
            },
            {
              label: t('Assistant prompt', 'Assistenten-Prompt'),
              language: 'text',
              code: t(
                'Deploy PostgreSQL on VaultScope OCD on the smallest tier that supports it and give me the checkout link.',
                'Stelle PostgreSQL auf VaultScope OCD im kleinsten passenden Tarif bereit und gib mir den Checkout-Link.',
              ),
            },
          ]}
        />
        <p>
          <Link to={path('/docs/api/orders')} className="vs-link">{t('Orders and checkout links', 'Bestellungen und Checkout-Links')}</Link>
          {' · '}
          <Link to={path('/docs/mcp/tools#orders')} className="vs-link">{t('MCP order tools', 'MCP-Bestell-Tools')}</Link>
        </p>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Configure and run ───────────────────────── */

export const OcdManagePage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Configure and run an app', de: 'App konfigurieren und betreiben' }}
      description={{
        en: 'The tabs of a running app: power actions, environment variables, Compose definition, databases and logs.',
        de: 'Die Reiter einer laufenden App: Power-Aktionen, Umgebungsvariablen, Compose-Definition, Datenbanken und Logs.',
      }}
    >
      <Section id="instance-management" title={t('The app page', 'Die App-Seite')}>
        <p className="mt-3">
          {t('Each app at ', 'Jede App unter ')}<code>/dashboard/odp/:id</code>{t(' has these tabs:', ' hat diese Reiter:')}
        </p>
        <DocTable label={t('App tabs', 'App-Reiter')}>
          <thead>
            <tr>
              <th>{t('Tab', 'Reiter')}</th>
              <th>{t('What it does', 'Was er tut')}</th>
              <th>{t('API permission', 'API-Berechtigung')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Overview &amp; Runtime</td>
              <td>{t('Start, Restart, Stop, Kill (force stop), Reinstall; group assignment; View in OCD (signs you in to the OCD Panel).', 'Start, Restart, Stop, Kill (erzwungener Stopp), Reinstall; Gruppenzuordnung; „View in OCD“ (meldet Sie im OCD Panel an).')}</td>
              <td><code>services:power</code>, <code>services:manage</code></td>
            </tr>
            <tr>
              <td>Domains &amp; Routing</td>
              <td><Link to={path('/docs/ocd/domains')} className="vs-link">{t('Web addresses for the app', 'Webadressen der App')}</Link></td>
              <td><code>ocd:manage</code></td>
            </tr>
            <tr>
              <td>Portable Docker Compose &amp; Migration</td>
              <td>{t('View and edit the Compose definition; move or export the app.', 'Compose-Definition ansehen und bearbeiten; App verschieben oder exportieren.')}</td>
              <td><code>ocd:manage</code></td>
            </tr>
            <tr>
              <td>Environment Variables (.env)</td>
              <td>{t('Runtime settings for the container.', 'Laufzeiteinstellungen des Containers.')}</td>
              <td><code>ocd:manage</code></td>
            </tr>
            <tr>
              <td>{t('Databases', 'Datenbanken')}</td>
              <td><Link to={path('/docs/ocd/databases')} className="vs-link">{t('Databases for the app', 'Datenbanken der App')}</Link></td>
              <td><code>ocd:read</code>, <code>ocd:manage</code></td>
            </tr>
            <tr>
              <td>Container Logs</td>
              <td>{t('Recent output of the container. Your first stop when an app does not start.', 'Aktuelle Ausgabe des Containers. Erste Anlaufstelle, wenn eine App nicht startet.')}</td>
              <td><code>ocd:read</code></td>
            </tr>
          </tbody>
        </DocTable>
      </Section>

      <Section id="environment" title={t('Change environment variables', 'Umgebungsvariablen ändern')}>
        <Steps>
          <li>{t('Open the app and the Environment Variables (.env) tab.', 'Öffnen Sie die App und den Reiter „Environment Variables (.env)“.')}</li>
          <li>{t('Edit or add variables (at most 64 per container) and save.', 'Bearbeiten oder ergänzen Sie Variablen (höchstens 64 pro Container) und speichern Sie.')}</li>
          <li>{t('Select Restart. Saved values take effect when the container restarts.', 'Wählen Sie „Restart“. Gespeicherte Werte wirken nach dem Neustart des Containers.')}</li>
        </Steps>
        <Verify>{t('Container Logs show the app starting with the new setting, without errors about it.', '„Container Logs“ zeigen den Start der App mit der neuen Einstellung, ohne Fehler dazu.')}</Verify>
        <p className="mt-4">{t('The app must be running to save variables.', 'Die App muss laufen, um Variablen zu speichern.')}</p>
      </Section>

      <Section id="blocked-variables" title={t('Reserved variable names', 'Reservierte Variablennamen')}>
        <p className="mt-3">
          {t('These names belong to the platform and are rejected when you save. Names must start with a letter or underscore and contain only letters, digits and underscores.', 'Diese Namen gehören der Plattform und werden beim Speichern abgelehnt. Namen müssen mit Buchstabe oder Unterstrich beginnen und dürfen nur Buchstaben, Ziffern und Unterstriche enthalten.')}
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
            <dt>{t('Any name starting with', 'Jeder Name beginnend mit')}</dt>
            <dd className="flex flex-wrap gap-x-2 gap-y-1.5">
              {BLOCKED_PREFIXES.map((k) => (
                <code key={k}>{k}</code>
              ))}
            </dd>
          </div>
        </dl>
      </Section>

      <Section id="logs" title={t('When an app does not start', 'Wenn eine App nicht startet')}>
        <Steps>
          <li>{t('Open Container Logs and read the last lines before the exit.', 'Öffnen Sie „Container Logs“ und lesen Sie die letzten Zeilen vor dem Beenden.')}</li>
          <li>{t('Most failures are a missing or wrong variable, a tier that is too small, or a port the app does not listen on.', 'Die meisten Fehler sind eine fehlende oder falsche Variable, ein zu kleiner Tarif oder ein Port, auf dem die App nicht lauscht.')}</li>
          <li>{t('Fix the cause, then Restart. Use Reinstall only as a last resort: it reruns the installation.', 'Beheben Sie die Ursache und wählen Sie „Restart“. „Reinstall“ nur als letzte Möglichkeit: es führt die Installation erneut aus.')}</li>
        </Steps>
        <Callout type="tip" title={t('Let an assistant read the logs', 'Logs von einem Assistenten lesen lassen')}>
          {t('With a key that has ocd:read, the MCP prompt “troubleshoot-service” reads logs and state and suggests a fix before it changes anything. ', 'Mit einem Schlüssel mit ocd:read liest der MCP-Prompt „troubleshoot-service“ Logs und Status und schlägt eine Lösung vor, bevor er etwas ändert. ')}
          <Link to={path('/docs/mcp/examples#troubleshoot')} className="vs-link">{t('Example', 'Beispiel')}</Link>
        </Callout>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Domains and HTTPS ───────────────────────── */

export const OcdDomainsPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Domains and HTTPS', de: 'Domains und HTTPS' }}
      description={{
        en: 'Give an app a free *.vaultscope.dev address or connect a domain you own. Certificates are issued automatically.',
        de: 'Geben Sie einer App eine kostenlose *.vaultscope.dev-Adresse oder verbinden Sie eine eigene Domain. Zertifikate werden automatisch ausgestellt.',
      }}
    >
      <Section id="domains-addon" title={t('What is included', 'Was enthalten ist')}>
        <DocTable label={t('Domain quotas', 'Domain-Kontingente')}>
          <thead>
            <tr>
              <th />
              <th><code>*.vaultscope.dev</code></th>
              <th>{t('Your own domains', 'Eigene Domains')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('Included', 'Enthalten')}</td>
              <td>{t('1 per active OCD app', '1 pro aktiver OCD-App')}</td>
              <td>{t('None', 'Keine')}</td>
            </tr>
            <tr>
              <td>{t('Domain Add-On, €1.99/month per account', 'Domain-Add-on, 1,99 €/Monat pro Konto')}</td>
              <td>{t('5 more', '5 zusätzliche')}</td>
              <td>{t('Unlimited', 'Unbegrenzt')}</td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          {t('If the add-on is cancelled or suspended, or a partner grant runs out, verified domains stay listed until you remove them. You cannot verify new custom domains or exceed the included subdomain until the add-on is active again.', 'Wird das Add-on gekündigt oder gesperrt oder läuft eine Partner-Freischaltung aus, bleiben verifizierte Domains gelistet, bis Sie sie entfernen. Neue eigene Domains lassen sich nicht verifizieren und das Inklusiv-Kontingent nicht überschreiten, bis das Add-on wieder aktiv ist.')}
        </p>
      </Section>

      <Section id="add-domain" title={t('Add a domain', 'Domain hinzufügen')}>
        <Steps>
          <li>{t('Open the app and go to Domains & Routing.', 'Öffnen Sie die App und gehen Sie zu „Domains & Routing“.')}</li>
          <li>
            {t('Choose ', 'Wählen Sie ')}<strong>VaultScope Subdomain</strong>{t(' and enter a prefix such as ', ' und geben Sie ein Präfix wie ')}<code>my-cloud</code>
            {t(', or ', ' ein, oder ')}<strong>Route Own Custom Domain</strong>{t(' and enter the full name, such as ', ' und den vollständigen Namen, etwa ')}<code>cloud.example.com</code>.
          </li>
          <li>{t('Optionally set the container port. Leave it empty to detect it. Select Add Domain Setup.', 'Optional den Container-Port setzen; leer lassen zur automatischen Erkennung. Wählen Sie „Add Domain Setup“.')}</li>
          <li>{t('A VaultScope subdomain is ready right away. For your own domain, create the DNS records below, then select Verify & Activate Route.', 'Eine VaultScope-Subdomain ist sofort bereit. Für eine eigene Domain legen Sie die DNS-Einträge unten an und wählen dann „Verify & Activate Route“.')}</li>
        </Steps>
        <Verify>{t('the domain no longer shows Pending Setup Verification, and the address opens your app over HTTPS.', 'Die Domain zeigt nicht mehr „Pending Setup Verification“, und die Adresse öffnet Ihre App per HTTPS.')}</Verify>
      </Section>

      <Section id="dns-records" title={t('DNS records for your own domain', 'DNS-Einträge für eigene Domains')}>
        <Split
          aside={
            <>
              <CodeBlock
                language="dns"
                title={t('Zone file', 'Zonendatei')}
                code={`_vaultscope-challenge.cloud.example.com.  TXT    "<token from the Domains & Routing tab>"
cloud.example.com.                        CNAME  fsn1.vaultscope.dev.

; At the zone apex (example.com itself), where CNAME is not allowed:
example.com.                              A      176.9.0.167`}
              />
              <CodeBlock
                language="bash"
                title={t('Check before verifying', 'Vor dem Verifizieren prüfen')}
                code={`dig +short TXT _vaultscope-challenge.cloud.example.com
dig +short CNAME cloud.example.com`}
              />
            </>
          }
        >
          <p>
            {t('A custom domain is activated only when both records resolve: the TXT record proves you own the domain, the CNAME (or A record at the apex) sends traffic to us. The exact token is on the Domains & Routing tab.', 'Eine eigene Domain wird nur aktiviert, wenn beide Einträge auflösen: Der TXT-Eintrag belegt den Besitz, der CNAME (oder A-Eintrag an der Zonenwurzel) leitet den Verkehr zu uns. Das genaue Token steht im Reiter „Domains & Routing“.')}
          </p>
          <p>
            {t('Both dig commands must print a value before you select Verify & Activate Route. DNS changes can take a few minutes to an hour to appear, depending on your provider’s TTL.', 'Beide dig-Befehle müssen einen Wert ausgeben, bevor Sie „Verify & Activate Route“ wählen. DNS-Änderungen können je nach TTL Ihres Anbieters einige Minuten bis eine Stunde dauern.')}
          </p>
          <p>
            {t('Assistants can do this with ', 'Assistenten erledigen das mit ')}
            <Link to={path('/docs/mcp/tools#ocd')} className="vs-link">vaultscope_add_ocd_domain</Link>
            {t(' and ', ' und ')}<code>vaultscope_verify_ocd_domain</code>.
          </p>
        </Split>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Databases ───────────────────────── */

export const OcdDatabasesPage = () => {
  const { t } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Databases', de: 'Datenbanken' }}
      description={{
        en: 'Create a MySQL/MariaDB database next to an app, connect to it from the app, and rotate its password.',
        de: 'Eine MySQL/MariaDB-Datenbank neben einer App anlegen, aus der App verbinden und das Passwort rotieren.',
      }}
    >
      <Section id="create" title={t('Create a database', 'Datenbank anlegen')}>
        <Steps>
          <li>{t('Open the app and the Databases tab.', 'Öffnen Sie die App und den Reiter „Databases“.')}</li>
          <li>{t('Enter a database name and create it.', 'Geben Sie einen Datenbanknamen ein und legen Sie sie an.')}</li>
          <li>{t('Copy host, port, database name, username and password into the app’s environment variables, then Restart the app.', 'Übernehmen Sie Host, Port, Datenbankname, Benutzer und Passwort in die Umgebungsvariablen der App und starten Sie sie neu.')}</li>
        </Steps>
        <Verify>{t('Container Logs show the app connecting to the database without authentication errors.', '„Container Logs“ zeigen, dass die App sich ohne Authentifizierungsfehler mit der Datenbank verbindet.')}</Verify>
      </Section>
      <Section id="rotate" title={t('Rotate or delete', 'Rotieren oder löschen')}>
        <p className="mt-3">
          {t('Reset Password issues a new password immediately; the old one stops working, so update the app’s variables and restart it right after. Deleting a database removes its data permanently.', '„Reset Password“ vergibt sofort ein neues Passwort; das alte funktioniert nicht mehr, aktualisieren Sie also direkt die Variablen der App und starten Sie sie neu. Das Löschen einer Datenbank entfernt ihre Daten dauerhaft.')}
        </p>
        <Callout type="info" title={t('Not available to API keys', 'Nicht für API-Schlüssel verfügbar')}>
          {t('Resetting a database password returns the new password, so it needs a browser login. Keys with ocd:read can list databases; keys with ocd:manage can create and delete them.', 'Das Zurücksetzen eines Datenbank-Passworts gibt das neue Passwort zurück und braucht deshalb eine Browser-Anmeldung. Schlüssel mit ocd:read können Datenbanken auflisten, Schlüssel mit ocd:manage sie anlegen und löschen.')}
        </Callout>
      </Section>
      <Section id="backup" title={t('Back up a database', 'Datenbank sichern')}>
        <p className="mt-3">{t('Export a dump from a container or machine that can reach the database host, and copy it to SFTP storage:', 'Erstellen Sie einen Dump von einem Container oder Rechner, der den Datenbank-Host erreicht, und kopieren Sie ihn auf den SFTP-Speicher:')}</p>
        <CodeBlock
          language="bash"
          code={`mysqldump -h DB_HOST -P 3306 -u DB_USER -p DB_NAME | gzip > db-$(date +%F).sql.gz
rclone copy db-$(date +%F).sql.gz vaultscope:backups/db/`}
        />
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Groups, own servers, export ───────────────────────── */

export const OcdOwnServerPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Groups, own servers and export', de: 'Gruppen, eigene Server und Export' }}
      description={{
        en: 'Bundle related apps into groups, run OCD on a Linux server you control, migrate apps between targets, or export everything.',
        de: 'Zusammengehörige Apps gruppieren, OCD auf einem eigenen Linux-Server betreiben, Apps zwischen Zielen migrieren oder alles exportieren.',
      }}
    >
      <Section id="groups" title={t('Groups', 'Gruppen')}>
        <p className="mt-3">
          {t('Put related apps, for example an app, its cache and a worker, in one group. They share a private network and reach each other by service name without extra public ports.', 'Legen Sie zusammengehörige Apps, etwa App, Cache und Worker, in eine Gruppe. Sie teilen ein privates Netzwerk und erreichen sich über den Dienstnamen ohne zusätzliche öffentliche Ports.')}
        </p>
      </Section>
      <Section id="my-nodes" title={t('Your own server (My Nodes)', 'Eigener Server (My Nodes)')}>
        <Steps>
          <li>{t('Open Dashboard → OCD → My Nodes and add a node: a VaultScope Cloud VPS or any Linux server you control.', 'Öffnen Sie Dashboard → OCD → My Nodes und fügen Sie einen Node hinzu: einen VaultScope-Cloud-VPS oder einen beliebigen eigenen Linux-Server.')}</li>
          <li>{t('Run the one-time setup and verification script the dashboard shows on that server.', 'Führen Sie das einmalige Einrichtungs- und Prüfskript aus dem Dashboard auf diesem Server aus.')}</li>
          <li>{t('Select Verify. The node can now be chosen as a deployment target.', 'Wählen Sie „Verify“. Der Node kann jetzt als Ziel gewählt werden.')}</li>
        </Steps>
        <Verify>{t('the node shows as verified, and it appears as a target when you deploy.', 'Der Node wird als verifiziert angezeigt und erscheint beim Bereitstellen als Ziel.')}</Verify>
      </Section>
      <Section id="groups-nodes-migration" title={t('Migrate or export', 'Migrieren oder exportieren')}>
        <p className="mt-3">
          {t('Move one app, a group, or everything to a VaultScope VPS or an external server over SSH, or download an export bundle. The bundle contains:', 'Verschieben Sie eine App, eine Gruppe oder alles per SSH auf einen VaultScope-VPS oder externen Server, oder laden Sie ein Export-Paket herunter. Das Paket enthält:')}
        </p>
        <Split
          aside={
            <>
              <CodeBlock
                language="text"
                title={t('Bundle contents', 'Paketinhalt')}
                code={`docker-compose.yml   # services, images, ports, volumes
.env                 # your variables, including secrets
restore.sh           # brings the stack up on a new host
README.md`}
              />
              <CodeBlock
                language="bash"
                title={t('On the new host', 'Auf dem neuen Host')}
                code={`chmod +x restore.sh
sudo ./restore.sh`}
              />
            </>
          }
        >
          <p>
            {t('restore.sh installs Docker from get.docker.com when it is missing and copies files to /opt/vaultscope-ocd/. The .env file contains passwords and API keys you set: store the bundle like a secret.', 'restore.sh installiert Docker von get.docker.com, falls es fehlt, und kopiert die Dateien nach /opt/vaultscope-ocd/. Die .env-Datei enthält gesetzte Passwörter und API-Schlüssel: Bewahren Sie das Paket wie ein Geheimnis auf.')}
          </p>
          <p>
            {t('Exporting through the API needs ', 'Der Export über die API braucht ')}<code>ocd:manage</code>
            {t('. See the ', '. Siehe ')}
            <Link to={path('/docs/api/reference#ocd')} className="vs-link">{t('endpoint reference', 'Endpunkt-Referenz')}</Link>.
          </p>
        </Split>
      </Section>
    </DocPage>
  );
};
