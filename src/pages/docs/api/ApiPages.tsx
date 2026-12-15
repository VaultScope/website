import { Link } from 'react-router-dom';
import { DocPage, Section, SectionCards, Split, Steps, Verify } from '../components/DocPage';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale } from '../useDocsLocale';

export const API_BASE = 'https://api.vaultscope.de/api/storefront';
export const OPENAPI_URL = 'https://api.vaultscope.de/api/openapi/storefront.json';

/* ─────────────────────────── shared data ─────────────────────────── */

type Bi = { en: string; de: string };

const PERMISSIONS: Array<{ area: Bi; id: string; allows: Bi }> = [
  { area: { en: 'Account', de: 'Konto' }, id: 'account:read', allows: { en: 'Profile, activity log and the list of API keys (read only).', de: 'Profil, Aktivitätsprotokoll und Liste der API-Schlüssel (nur lesen).' } },
  { area: { en: 'Services', de: 'Dienste' }, id: 'services:read', allows: { en: 'List services and read status, plan and network details. OCD variable values and Compose files are redacted unless the key also has ocd:manage.', de: 'Dienste auflisten und Status, Tarif und Netzwerkdaten lesen. OCD-Variablenwerte und Compose-Dateien werden geschwärzt, sofern der Schlüssel nicht auch ocd:manage hat.' } },
  { area: { en: 'Services', de: 'Dienste' }, id: 'services:power', allows: { en: 'Start, stop, restart and force-kill services.', de: 'Dienste starten, stoppen, neu starten und hart beenden.' } },
  { area: { en: 'Services', de: 'Dienste' }, id: 'services:manage', allows: { en: 'Reinstall, cancel, resume and delete services.', de: 'Dienste neu installieren, kündigen, fortsetzen und löschen.' } },
  { area: { en: 'OCD', de: 'OCD' }, id: 'ocd:read', allows: { en: 'Logs, groups, own nodes, the database list and domains.', de: 'Logs, Gruppen, eigene Nodes, Datenbankliste und Domains.' } },
  { area: { en: 'OCD', de: 'OCD' }, id: 'ocd:manage', allows: { en: 'Environment variables, domains, groups, nodes, databases, migrations and export.', de: 'Umgebungsvariablen, Domains, Gruppen, Nodes, Datenbanken, Migrationen und Export.' } },
  { area: { en: 'Orders', de: 'Bestellungen' }, id: 'orders:ocd', allows: { en: 'Order OCD apps only. Other products are refused.', de: 'Nur OCD-Apps bestellen. Andere Produkte werden abgelehnt.' } },
  { area: { en: 'Orders', de: 'Bestellungen' }, id: 'orders:create', allows: { en: 'Order any product, and request dedicated server quotes.', de: 'Jedes Produkt bestellen und Angebote für dedizierte Server anfordern.' } },
  { area: { en: 'Billing', de: 'Abrechnung' }, id: 'billing:read', allows: { en: 'Invoices, invoice PDFs and the billing overview.', de: 'Rechnungen, Rechnungs-PDFs und Abrechnungsübersicht.' } },
  { area: { en: 'Billing', de: 'Abrechnung' }, id: 'billing:pay', allows: { en: 'Start invoice payments, submit payments already confirmed in Stripe, and cancel the Domain Add-On. A key can never charge a card itself.', de: 'Rechnungszahlungen starten, bereits in Stripe bestätigte Zahlungen einreichen und das Domain-Add-on kündigen. Ein Schlüssel kann nie selbst eine Karte belasten.' } },
  { area: { en: 'Support', de: 'Support' }, id: 'tickets:read', allows: { en: 'List tickets and read their messages.', de: 'Tickets auflisten und Nachrichten lesen.' } },
  { area: { en: 'Support', de: 'Support' }, id: 'tickets:write', allows: { en: 'Open tickets, reply and upload attachments.', de: 'Tickets eröffnen, antworten und Anhänge hochladen.' } },
];

const PRESETS: Array<{ name: Bi; scopes: string; channels: string; use: Bi }> = [
  { name: { en: 'Read only', de: 'Nur lesen' }, scopes: 'account:read billing:read ocd:read services:read tickets:read', channels: 'api, mcp', use: { en: 'Dashboards, reports, an assistant that only answers questions.', de: 'Dashboards, Berichte, ein Assistent, der nur Fragen beantwortet.' } },
  { name: { en: 'Order OCD apps', de: 'OCD-Apps bestellen' }, scopes: 'ocd:read orders:ocd services:read', channels: 'api, mcp', use: { en: 'An assistant that deploys apps for you; you still approve payment.', de: 'Ein Assistent, der Apps für Sie bereitstellt; die Zahlung bestätigen weiterhin Sie.' } },
  { name: { en: 'Operate services', de: 'Dienste betreiben' }, scopes: 'ocd:manage ocd:read services:power services:read', channels: 'api, mcp', use: { en: 'CI/CD and on-call tooling: restart, logs, variables, domains.', de: 'CI/CD und Bereitschafts-Tools: Neustart, Logs, Variablen, Domains.' } },
  { name: { en: 'Support only', de: 'Nur Support' }, scopes: 'services:read tickets:read tickets:write', channels: 'api, mcp', use: { en: 'Helpdesk integrations.', de: 'Helpdesk-Integrationen.' } },
  { name: { en: 'MCP only (full)', de: 'Nur MCP (voll)' }, scopes: 'full', channels: 'mcp', use: { en: 'An assistant with full access that cannot be reused in scripts.', de: 'Ein Assistent mit Vollzugriff, der nicht in Skripten wiederverwendbar ist.' } },
  { name: { en: 'API only (full)', de: 'Nur API (voll)' }, scopes: 'full', channels: 'api', use: { en: 'Your own scripts and servers; refused by the hosted MCP server.', de: 'Eigene Skripte und Server; vom gehosteten MCP-Server abgelehnt.' } },
  { name: { en: 'Full access', de: 'Vollzugriff' }, scopes: 'full', channels: 'api, mcp', use: { en: 'Only when you really need everything.', de: 'Nur wenn Sie wirklich alles brauchen.' } },
];

/** Endpoint reference rows: [method, path, permission, description]. */
type Row = [string, string, string, Bi];
const ENDPOINTS: Array<{ id: string; title: Bi; rows: Row[] }> = [
  {
    id: 'key',
    title: { en: 'Key and account', de: 'Schlüssel und Konto' },
    rows: [
      ['GET', '/api-keys/self', 'any key', { en: 'Name, permissions, types (where the key may be used: api, mcp or both), via (how this call arrived) and expiry of the calling key.', de: 'Name, Berechtigungen, Typen (wo der Schlüssel nutzbar ist: api, mcp oder beides), via (wie dieser Aufruf ankam) und Ablauf des aufrufenden Schlüssels.' }],
      ['GET', '/profile', 'account:read', { en: 'Your profile (also /profile/billing-emails and /profile/passkeys).', de: 'Ihr Profil (auch /profile/billing-emails und /profile/passkeys).' }],
      ['GET', '/activity', 'account:read', { en: 'Activity log.', de: 'Aktivitätsprotokoll.' }],
      ['GET', '/api-keys', 'account:read', { en: 'Your API keys (no secrets).', de: 'Ihre API-Schlüssel (ohne Geheimnisse).' }],
    ],
  },
  {
    id: 'catalog',
    title: { en: 'Catalog (any key)', de: 'Katalog (jeder Schlüssel)' },
    rows: [
      ['GET', '/catalog', 'any key', { en: 'Orderable products with prices.', de: 'Bestellbare Produkte mit Preisen.' }],
      ['GET', '/ocd/apps', 'any key', { en: 'OCD app catalog.', de: 'OCD-App-Katalog.' }],
      ['GET', '/ocd/apps/{slug}', 'any key', { en: 'One app with its variables and minimum tier.', de: 'Eine App mit Variablen und Mindesttarif.' }],
      ['GET', '/dedicated/products/{id}/options', 'any key', { en: 'Hardware options of a dedicated product.', de: 'Hardware-Optionen eines dedizierten Produkts.' }],
      ['GET', '/ocd/games', 'any key', { en: 'Game server types with minimum specs.', de: 'Gameserver-Typen mit Mindestanforderungen.' }],
      ['GET', '/config', 'any key', { en: 'Public storefront settings, such as the tax rule.', de: 'Öffentliche Shop-Einstellungen, etwa die Steuerregel.' }],
      ['GET', '/options', 'any key', { en: 'OS images and order form fields.', de: 'OS-Images und Felder der Bestellformulare.' }],
    ],
  },
  {
    id: 'services',
    title: { en: 'Services', de: 'Dienste' },
    rows: [
      ['GET', '/services', 'services:read', { en: 'All your services.', de: 'Alle Ihre Dienste.' }],
      ['GET', '/services/{id}', 'services:read', { en: 'One service.', de: 'Ein Dienst.' }],
      ['PATCH', '/services/{id}', 'services:manage', { en: 'Rename. JSON body with "name", 1 to 64 characters.', de: 'Umbenennen. JSON-Body mit „name“, 1 bis 64 Zeichen.' }],
      ['GET', '/services/{id}/ports', 'services:read', { en: 'Ports assigned to a game server or OCD app.', de: 'Ports, die einem Gameserver oder einer OCD-App zugewiesen sind.' }],
      ['POST', '/services/{id}/start', 'services:power', { en: 'Start.', de: 'Starten.' }],
      ['POST', '/services/{id}/stop', 'services:power', { en: 'Graceful stop.', de: 'Geordnet stoppen.' }],
      ['POST', '/services/{id}/restart', 'services:power', { en: 'Restart.', de: 'Neu starten.' }],
      ['POST', '/services/{id}/kill', 'services:power', { en: 'Force stop.', de: 'Hart beenden.' }],
      ['POST', '/services/{id}/reinstall', 'services:manage', { en: 'Reinstall (erases data).', de: 'Neu installieren (löscht Daten).' }],
      ['POST', '/services/{id}/cancel', 'services:manage', { en: 'Cancel at period end.', de: 'Zum Laufzeitende kündigen.' }],
      ['POST', '/services/{id}/uncancel', 'services:manage', { en: 'Revoke the cancellation.', de: 'Kündigung zurücknehmen.' }],
      ['DELETE', '/services/{id}', 'services:manage', { en: 'Delete immediately.', de: 'Sofort löschen.' }],
    ],
  },
  {
    id: 'ocd',
    title: { en: 'OCD', de: 'OCD' },
    rows: [
      ['GET', '/ocd/instances/{id}/logs', 'ocd:read', { en: 'Recent container logs.', de: 'Aktuelle Container-Logs.' }],
      ['GET', '/ocd/instances/{id}/pelican', 'ocd:read', { en: 'Panel server details, panel link and port allocations.', de: 'Panel-Serverdaten, Panel-Link und Port-Zuweisungen.' }],
      ['GET', '/ocd/instances/{id}/version', 'ocd:read', { en: 'Installed version and whether a newer one is available.', de: 'Installierte Version und ob eine neuere verfügbar ist.' }],
      ['POST', '/ocd/instances/{id}/update', 'ocd:manage', { en: 'Update to the latest version. Files in data/ and public/ are kept.', de: 'Auf die neueste Version aktualisieren. Dateien in data/ und public/ bleiben erhalten.' }],
      ['PUT', '/ocd/instances/{id}/env', 'ocd:manage', { en: 'Save environment variables (applies after restart).', de: 'Umgebungsvariablen speichern (wirkt nach Neustart).' }],
      ['POST', '/ocd/instances/{id}/reinstall', 'ocd:manage', { en: 'Reinstall the app container.', de: 'App-Container neu installieren.' }],
      ['POST', '/ocd/instances/{id}/assign-group', 'ocd:manage', { en: 'Move to a group.', de: 'In eine Gruppe verschieben.' }],
      ['GET', '/ocd/instances/{id}/databases', 'ocd:read', { en: 'List databases.', de: 'Datenbanken auflisten.' }],
      ['POST', '/ocd/instances/{id}/databases', 'ocd:manage', { en: 'Create a database.', de: 'Datenbank anlegen.' }],
      ['DELETE', '/ocd/instances/{id}/databases/{db_id}', 'ocd:manage', { en: 'Delete a database.', de: 'Datenbank löschen.' }],
      ['GET', '/ocd/groups', 'ocd:read', { en: 'List groups.', de: 'Gruppen auflisten.' }],
      ['POST', '/ocd/groups', 'ocd:manage', { en: 'Create a group (also PUT, DELETE /ocd/groups/{id}).', de: 'Gruppe anlegen (auch PUT, DELETE /ocd/groups/{id}).' }],
      ['POST', '/ocd/groups/{id}/action', 'ocd:manage', { en: 'Power action for a whole group.', de: 'Power-Aktion für eine ganze Gruppe.' }],
      ['GET', '/ocd/nodes', 'ocd:read', { en: 'Your own nodes.', de: 'Ihre eigenen Nodes.' }],
      ['POST', '/ocd/nodes', 'ocd:manage', { en: 'Register a server as a bundle target (also DELETE). Automatic server checks are not available yet.', de: 'Server als Bundle-Ziel registrieren (auch DELETE). Automatische Serverprüfungen gibt es noch nicht.' }],
      ['GET', '/ocd/domains', 'ocd:read', { en: 'Domains and add-on status.', de: 'Domains und Add-on-Status.' }],
      ['POST', '/ocd/domains', 'ocd:manage', { en: 'Add a domain.', de: 'Domain hinzufügen.' }],
      ['POST', '/ocd/domains/{domain_id}/verify', 'ocd:manage', { en: 'Verify DNS and activate.', de: 'DNS prüfen und aktivieren.' }],
      ['DELETE', '/ocd/domains/{domain_id}', 'ocd:manage', { en: 'Remove a domain.', de: 'Domain entfernen.' }],
      ['POST', '/ocd/domains/addon', 'billing:pay', { en: 'Activate the Domain Add-On (also DELETE to cancel).', de: 'Domain-Add-on aktivieren (DELETE zum Kündigen).' }],
      ['POST', '/ocd/domains/addon/payment-intent', 'billing:pay', { en: 'Start the Domain Add-On payment; the card is confirmed in the browser.', de: 'Zahlung für das Domain-Add-on starten; die Karte wird im Browser bestätigt.' }],
      ['POST', '/ocd/parse-compose', 'ocd:read | orders:*', { en: 'Validate a Compose file before ordering.', de: 'Compose-Datei vor der Bestellung prüfen.' }],
      ['POST', '/ocd/migrate', 'ocd:manage', { en: 'Generate a portable Compose bundle (destination_type: export_bundle; list: GET /ocd/migrations). Direct VPS migration is not available yet.', de: 'Portables Compose-Bundle erzeugen (destination_type: export_bundle; Liste: GET /ocd/migrations). Direkte VPS-Migration gibt es noch nicht.' }],
      ['GET', '/ocd/migrations/{id}', 'ocd:read', { en: 'Status and bundle of one migration.', de: 'Status und Bundle einer Migration.' }],
      ['GET', '/ocd/export', 'ocd:manage', { en: 'Download the export bundle.', de: 'Export-Paket herunterladen.' }],
    ],
  },
  {
    id: 'orders',
    title: { en: 'Orders', de: 'Bestellungen' },
    rows: [
      ['POST', '/orders', 'orders:create | orders:ocd', { en: 'Place an order. Paid orders from a key return 402 with a checkout link.', de: 'Bestellung aufgeben. Bezahlte Bestellungen per Schlüssel liefern 402 mit Checkout-Link.' }],
      ['POST', '/orders/coupon-preview', 'orders:create | orders:ocd', { en: 'Check a discount code for a product and see the price with it. Reserves nothing.', de: 'Rabattcode für ein Produkt prüfen und den Preis damit sehen. Reserviert nichts.' }],
      ['POST', '/dedicated/products/{id}/quote', 'orders:create', { en: 'Price a dedicated configuration.', de: 'Preis einer dedizierten Konfiguration.' }],
    ],
  },
  {
    id: 'billing',
    title: { en: 'Billing', de: 'Abrechnung' },
    rows: [
      ['GET', '/billing', 'billing:read', { en: 'Balance and billing overview.', de: 'Saldo und Abrechnungsübersicht.' }],
      ['GET', '/invoices', 'billing:read', { en: 'Invoices.', de: 'Rechnungen.' }],
      ['GET', '/invoices/{id}/pdf', 'billing:read', { en: 'Invoice PDF.', de: 'Rechnungs-PDF.' }],
      ['POST', '/invoices/{id}/create-payment-intent', 'billing:pay', { en: 'Start paying an open invoice; the card is confirmed in the browser with Stripe.', de: 'Zahlung einer offenen Rechnung starten; die Karte wird im Browser mit Stripe bestätigt.' }],
      ['POST', '/invoices/{id}/pay', 'billing:pay', { en: 'Submit a payment already confirmed in Stripe; marks the invoice paid.', de: 'Eine bereits in Stripe bestätigte Zahlung einreichen; markiert die Rechnung als bezahlt.' }],
    ],
  },
  {
    id: 'tickets',
    title: { en: 'Support tickets', de: 'Support-Tickets' },
    rows: [
      ['GET', '/tickets', 'tickets:read', { en: 'Your tickets.', de: 'Ihre Tickets.' }],
      ['GET', '/tickets/{id}', 'tickets:read', { en: 'A ticket with its messages.', de: 'Ein Ticket mit Nachrichten.' }],
      ['POST', '/tickets', 'tickets:write', { en: 'Open a ticket.', de: 'Ticket eröffnen.' }],
      ['POST', '/tickets/{id}/messages', 'tickets:write', { en: 'Reply.', de: 'Antworten.' }],
      ['POST', '/tickets/{id}/attachments', 'tickets:write', { en: 'Upload an attachment.', de: 'Anhang hochladen.' }],
    ],
  },
];

/* ─────────────────────────── API quickstart ─────────────────────────── */

export const ApiOverviewPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'REST API quickstart', de: 'REST-API-Schnellstart' }}
      description={{
        en: 'Automate VaultScope with plain HTTPS and JSON. Create a key, make your first request, and learn the rules every endpoint follows.',
        de: 'VaultScope mit einfachem HTTPS und JSON automatisieren. Schlüssel erstellen, erste Anfrage senden und die Regeln aller Endpunkte kennenlernen.',
      }}
      meta={['HTTPS + JSON', 'Bearer vs_live_…', t('120 requests/min', '120 Anfragen/Min.')]}
    >
      <Section id="first-request" title={t('Your first request', 'Ihre erste Anfrage')}>
        <Split
          aside={
            <CodeBlock
              variants={[
                {
                  label: 'curl',
                  language: 'bash',
                  code: `export VAULTSCOPE_API_KEY="vs_live_..."

curl -s ${API_BASE}/api-keys/self \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY"`,
                },
                {
                  label: 'JavaScript',
                  language: 'javascript',
                  code: `const res = await fetch('${API_BASE}/api-keys/self', {
  headers: { Authorization: \`Bearer \${process.env.VAULTSCOPE_API_KEY}\` },
});
console.log(await res.json());`,
                },
                {
                  label: 'Python',
                  language: 'python',
                  code: `import os, requests

r = requests.get(
    "${API_BASE}/api-keys/self",
    headers={"Authorization": f"Bearer {os.environ['VAULTSCOPE_API_KEY']}"},
)
print(r.json())`,
                },
              ]}
            />
          }
        >
          <Steps>
            <li>
              {t('Create a key under ', 'Erstellen Sie einen Schlüssel unter ')}
              <Link to={path('/dashboard/api')} className="vs-link">Dashboard → API</Link>
              {t(' with the Read only preset. Copy the token; it is shown once.', ' mit der Vorlage „Read only“. Kopieren Sie das Token; es wird nur einmal angezeigt.')}
            </li>
            <li>{t('Call GET /api-keys/self. It works for every key and shows what the key may do.', 'Rufen Sie GET /api-keys/self auf. Das funktioniert mit jedem Schlüssel und zeigt, was er darf.')}</li>
            <li>{t('Then list your services with GET /services.', 'Listen Sie dann Ihre Dienste mit GET /services auf.')}</li>
          </Steps>
          <Verify>{t('the response has "auth_type": "api_key" and lists the key’s permissions and channels.', 'Die Antwort enthält "auth_type": "api_key" und listet Berechtigungen und Kanäle des Schlüssels.')}</Verify>
        </Split>
        <CodeBlock
          language="json"
          title={t('Response', 'Antwort')}
          code={`{
  "auth_type": "api_key",
  "id": "5b0f…",
  "name": "reporting",
  "scopes": ["account:read", "billing:read", "ocd:read", "services:read", "tickets:read"],
  "permissions": ["account:read", "billing:read", "ocd:read", "services:read", "tickets:read"],
  "channels": ["api", "mcp"],
  "expires_at": "2027-03-08T00:00:00Z"
}`}
        />
      </Section>

      <Section id="conventions" title={t('Conventions', 'Konventionen')}>
        <dl className="vs-doc-rows">
          <div><dt>{t('Base URL', 'Basis-URL')}</dt><dd><code>{API_BASE}</code></dd></div>
          <div><dt>{t('Authentication', 'Authentifizierung')}</dt><dd><code>Authorization: Bearer vs_live_…</code></dd></div>
          <div><dt>{t('Format', 'Format')}</dt><dd>{t('JSON request and response bodies; send Content-Type: application/json on writes. IDs are UUIDs, times are ISO 8601 in UTC, amounts are EUR.', 'JSON in Anfragen und Antworten; bei Schreibzugriffen Content-Type: application/json senden. IDs sind UUIDs, Zeiten ISO 8601 in UTC, Beträge in EUR.')}</dd></div>
          <div><dt>{t('Errors', 'Fehler')}</dt><dd>{t('Non-2xx status with {"error": "…"}. ', 'Nicht-2xx-Status mit {"error": "…"}. ')}<Link to={path('/docs/api/errors')} className="vs-link">{t('Error reference', 'Fehlerreferenz')}</Link></dd></div>
          <div><dt>{t('OpenAPI spec', 'OpenAPI-Spezifikation')}</dt><dd><a href={OPENAPI_URL} className="vs-link [overflow-wrap:anywhere]">{OPENAPI_URL}</a>{t(' — every key-callable endpoint with its schemas; x-required-permission names the permission.', ' – alle für Schlüssel aufrufbaren Endpunkte mit Schemas; x-required-permission nennt die Berechtigung.')}</dd></div>
          <div><dt>{t('Rate limit', 'Ratenlimit')}</dt><dd>{t('120 requests per minute per IP address, then 429.', '120 Anfragen pro Minute und IP-Adresse, danach 429.')}</dd></div>
          <div><dt>{t('What keys cannot do', 'Was Schlüssel nicht können')}</dt><dd>{t('Create or revoke keys, change the profile, password or 2FA, read service passwords, open IPMI or consoles, reset database passwords, or charge a card. These need a browser login.', 'Schlüssel erstellen oder widerrufen, Profil, Passwort oder 2FA ändern, Dienstpasswörter lesen, IPMI oder Konsolen öffnen, Datenbank-Passwörter zurücksetzen oder eine Karte belasten. Dafür ist eine Browser-Anmeldung nötig.')}</dd></div>
        </dl>
      </Section>

      <Section id="pages" title={t('In this section', 'In diesem Bereich')}>
        <SectionCards />
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── API keys ─────────────────────────── */

export const ApiKeysPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'API keys', de: 'API-Schlüssel' }}
      description={{
        en: 'Create, store, rotate and revoke keys. Each key carries its own permissions, channels and expiry.',
        de: 'Schlüssel erstellen, aufbewahren, rotieren und widerrufen. Jeder Schlüssel hat eigene Berechtigungen, Kanäle und ein Ablaufdatum.',
      }}
    >
      <Section id="create-key" title={t('Create a key', 'Schlüssel erstellen')}>
        <Steps>
          <li>
            {t('Sign in and open ', 'Melden Sie sich an und öffnen Sie ')}
            <Link to={path('/dashboard/api')} className="vs-link">Dashboard → API</Link>.
          </li>
          <li>{t('Name the key after where it will live, for example “grafana” or “claude-desktop”.', 'Benennen Sie den Schlüssel nach seinem Einsatzort, etwa „grafana“ oder „claude-desktop“.')}</li>
          <li>
            {t('Pick a preset or choose permissions one by one, then the channels: REST API, MCP or both. ', 'Wählen Sie eine Vorlage oder einzelne Berechtigungen, dann die Kanäle: REST-API, MCP oder beides. ')}
            <Link to={path('/docs/api/permissions')} className="vs-link">{t('Which ones?', 'Welche?')}</Link>
          </li>
          <li>{t('Set an expiry (1 to 3650 days) unless the key must live forever.', 'Setzen Sie ein Ablaufdatum (1 bis 3650 Tage), sofern der Schlüssel nicht unbegrenzt gelten muss.')}</li>
          <li>{t('Copy the token. It starts with vs_live_ and is shown only once; we store only a hash.', 'Kopieren Sie das Token. Es beginnt mit vs_live_ und wird nur einmal angezeigt; wir speichern nur einen Hash.')}</li>
        </Steps>
        <p>{t('An account can have up to 25 active keys. Creating and revoking keys needs a browser login; keys cannot manage keys.', 'Ein Konto kann bis zu 25 aktive Schlüssel haben. Erstellen und Widerrufen erfordert eine Browser-Anmeldung; Schlüssel können keine Schlüssel verwalten.')}</p>
      </Section>

      <Section id="store-key" title={t('Store it safely', 'Sicher aufbewahren')}>
        <Split
          aside={
            <CodeBlock
              variants={[
                { label: '.env', language: 'bash', code: `VAULTSCOPE_API_KEY=vs_live_...` },
                { label: 'GitHub Actions', language: 'yaml', code: `env:\n  VAULTSCOPE_API_KEY: \${{ secrets.VAULTSCOPE_API_KEY }}` },
              ]}
            />
          }
        >
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{t('Keep keys in environment variables or a secret manager, never in source code or screenshots.', 'Bewahren Sie Schlüssel in Umgebungsvariablen oder einem Secret-Manager auf, nie im Quellcode oder auf Screenshots.')}</li>
            <li>{t('Use one key per tool so you can revoke one without breaking the others.', 'Nutzen Sie einen Schlüssel pro Werkzeug, damit Sie einen widerrufen können, ohne die anderen zu brechen.')}</li>
            <li>{t('Keys bypass 2FA by design. Protect them like passwords.', 'Schlüssel umgehen 2FA absichtlich. Schützen Sie sie wie Passwörter.')}</li>
          </ul>
        </Split>
      </Section>

      <Section id="rotate-revoke" title={t('Rotate and revoke', 'Rotieren und widerrufen')}>
        <Steps>
          <li>{t('Create a new key with the same permissions.', 'Erstellen Sie einen neuen Schlüssel mit denselben Berechtigungen.')}</li>
          <li>{t('Deploy it where the old key was used and confirm it works (GET /api-keys/self).', 'Setzen Sie ihn dort ein, wo der alte genutzt wurde, und prüfen Sie ihn (GET /api-keys/self).')}</li>
          <li>{t('Revoke the old key in Dashboard → API. Revocation takes effect on the next request.', 'Widerrufen Sie den alten Schlüssel unter Dashboard → API. Der Widerruf greift ab der nächsten Anfrage.')}</li>
        </Steps>
        <p>{t('Every key creation and revocation appears in the activity log, with the key’s permissions and channels.', 'Jede Erstellung und jeder Widerruf erscheint im Aktivitätsprotokoll, mit Berechtigungen und Kanälen des Schlüssels.')}</p>
        <Callout type="warning" title={t('Leaked a key?', 'Schlüssel geleakt?')}>
          {t('Revoke it immediately, then check the activity log for actions you did not take.', 'Widerrufen Sie ihn sofort und prüfen Sie dann das Aktivitätsprotokoll auf Aktionen, die nicht von Ihnen stammen.')}
        </Callout>
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Permissions and channels ─────────────────────────── */

export const ApiPermissionsPage = () => {
  const { de, t } = useDocsLocale();
  const L = (b: Bi) => (de ? b.de : b.en);
  return (
    <DocPage
      title={{ en: 'Permissions and channels', de: 'Berechtigungen und Kanäle' }}
      description={{
        en: 'Role-based access for API keys: give each key only the permissions it needs, and decide whether it works on the REST API, through MCP, or both.',
        de: 'Rollenbasierter Zugriff für API-Schlüssel: Geben Sie jedem Schlüssel nur die nötigen Berechtigungen und legen Sie fest, ob er über die REST-API, über MCP oder beides funktioniert.',
      }}
    >
      <Section id="permissions" title={t('Permissions', 'Berechtigungen')}>
        <p className="mt-3">{t('A request is allowed only if the key has the permission the endpoint needs. Anything not listed is refused with 403. Catalog data and GET /api-keys/self work with every key.', 'Eine Anfrage ist nur erlaubt, wenn der Schlüssel die vom Endpunkt verlangte Berechtigung hat. Alles nicht Gelistete wird mit 403 abgelehnt. Katalogdaten und GET /api-keys/self funktionieren mit jedem Schlüssel.')}</p>
        <DocTable label={t('Permissions', 'Berechtigungen')}>
          <thead><tr><th>{t('Area', 'Bereich')}</th><th>{t('Permission', 'Berechtigung')}</th><th>{t('Allows', 'Erlaubt')}</th></tr></thead>
          <tbody>
            {PERMISSIONS.map((p) => (
              <tr key={p.id}><td>{L(p.area)}</td><td><code>{p.id}</code></td><td>{L(p.allows)}</td></tr>
            ))}
          </tbody>
        </DocTable>
        <p>{t('Read permissions never include write access: services:power does not let a key see services unless it also has services:read.', 'Leseberechtigungen enthalten nie Schreibzugriff, und umgekehrt: services:power lässt einen Schlüssel Dienste nur sehen, wenn er auch services:read hat.')}</p>
      </Section>

      <Section id="presets" title={t('Presets', 'Vorlagen')}>
        <DocTable label={t('Key presets', 'Schlüsselvorlagen')}>
          <thead><tr><th>{t('Preset', 'Vorlage')}</th><th>{t('Permissions', 'Berechtigungen')}</th><th>{t('Channels', 'Kanäle')}</th><th>{t('Good for', 'Gut für')}</th></tr></thead>
          <tbody>
            {PRESETS.map((p) => (
              <tr key={p.name.en}>
                <td>{L(p.name)}</td>
                <td><span className="flex flex-wrap gap-1">{p.scopes.split(' ').map((s) => <code key={s}>{s}</code>)}</span></td>
                <td>{p.channels}</td>
                <td>{L(p.use)}</td>
              </tr>
            ))}
          </tbody>
        </DocTable>
      </Section>

      <Section id="channels" title={t('Channels: REST API, MCP, or both', 'Kanäle: REST-API, MCP oder beides')}>
        <Split
          aside={
            <DocTable label={t('Channel behaviour', 'Kanalverhalten')}>
              <thead><tr><th>{t('Channels', 'Kanäle')}</th><th>{t('Direct REST call', 'Direkter REST-Aufruf')}</th><th>{t('Hosted MCP', 'Gehosteter MCP')}</th></tr></thead>
              <tbody>
                <tr><td><code>api, mcp</code></td><td>✓</td><td>✓</td></tr>
                <tr><td><code>api</code></td><td>✓</td><td>✗ 403</td></tr>
                <tr><td><code>mcp</code></td><td>✗ 403</td><td>✓</td></tr>
              </tbody>
            </DocTable>
          }
        >
          <p>{t('Channels say where a key may be used. An MCP-only key is useless if it leaks from your assistant’s config into a script: the API refuses it unless the request comes through the hosted VaultScope MCP server, which proves itself with a server-side secret.', 'Kanäle legen fest, wo ein Schlüssel genutzt werden darf. Ein Nur-MCP-Schlüssel ist wertlos, wenn er aus der Assistenten-Konfiguration in ein Skript gelangt: Die API lehnt ihn ab, sofern die Anfrage nicht über den gehosteten VaultScope-MCP-Server kommt, der sich mit einem serverseitigen Geheimnis ausweist.')}</p>
          <p>{t('Running the MCP server yourself with the CLI (stdio)? It calls the API directly, so the key needs the api channel.', 'Betreiben Sie den MCP-Server selbst per CLI (stdio)? Er ruft die API direkt auf, der Schlüssel braucht also den Kanal api.')}</p>
        </Split>
      </Section>

      <Section id="examples" title={t('Examples', 'Beispiele')}>
        <DocTable label={t('Example keys', 'Beispielschlüssel')}>
          <thead><tr><th>{t('You want', 'Sie möchten')}</th><th>{t('Permissions', 'Berechtigungen')}</th><th>{t('Channels', 'Kanäle')}</th></tr></thead>
          <tbody>
            <tr><td>{t('An assistant that can order OCD apps and nothing else', 'Einen Assistenten, der nur OCD-Apps bestellen kann')}</td><td><code>orders:ocd</code></td><td><code>mcp</code></td></tr>
            <tr><td>{t('A deploy pipeline that restarts an app after pushing config', 'Eine Pipeline, die nach Konfig-Änderungen eine App neu startet')}</td><td><code>ocd:manage</code> <code>services:power</code></td><td><code>api</code></td></tr>
            <tr><td>{t('A Grafana panel for invoices and service status', 'Ein Grafana-Panel für Rechnungen und Dienststatus')}</td><td><code>billing:read</code> <code>services:read</code></td><td><code>api</code></td></tr>
            <tr><td>{t('An assistant that reads logs and files tickets', 'Einen Assistenten, der Logs liest und Tickets anlegt')}</td><td><code>ocd:read</code> <code>services:read</code> <code>tickets:write</code></td><td><code>mcp</code></td></tr>
          </tbody>
        </DocTable>
      </Section>

      <Section id="legacy-scopes" title={t('Older keys', 'Ältere Schlüssel')}>
        <p className="mt-3">{t('Keys created before granular permissions carry a bundle. They keep working and expand like this:', 'Vor den granularen Berechtigungen erstellte Schlüssel tragen ein Bündel. Sie funktionieren weiter und werden so erweitert:')}</p>
        <dl className="vs-doc-rows">
          <div><dt><code>read</code></dt><dd>account:read, services:read, ocd:read, billing:read, tickets:read</dd></div>
          <div><dt><code>services</code></dt><dd>read + services:power, services:manage, ocd:manage</dd></div>
          <div><dt><code>support</code></dt><dd>tickets:read, tickets:write, services:read</dd></div>
          <div><dt><code>full</code></dt><dd>{t('every permission', 'alle Berechtigungen')}</dd></div>
        </dl>
        <p>{t('Older keys have both channels.', 'Ältere Schlüssel haben beide Kanäle.')}</p>
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Orders and checkout links ─────────────────────────── */

export const ApiOrdersPage = () => {
  const { t } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Orders and checkout links', de: 'Bestellungen und Checkout-Links' }}
      description={{
        en: 'Keys can place orders but never pay. Free and trial orders start immediately; paid orders return a checkout link a person opens to pay.',
        de: 'Schlüssel können bestellen, aber nie bezahlen. Kostenlose und Test-Bestellungen starten sofort; bezahlte liefern einen Checkout-Link, über den eine Person bezahlt.',
      }}
      meta={['orders:ocd', 'orders:create']}
    >
      <Section id="flow" title={t('How it works', 'Ablauf')}>
        <Steps>
          <li>{t('Find the product: GET /catalog (and for OCD, GET /ocd/apps to check the app’s minimum tier).', 'Produkt finden: GET /catalog (bei OCD zusätzlich GET /ocd/apps für den Mindesttarif der App).')}</li>
          <li>{t('POST /orders with product_id, billing_cycle and the product’s config.', 'POST /orders mit product_id, billing_cycle und der Konfiguration des Produkts.')}</li>
          <li>{t('Total €0 (trial, full discount): 200 with the new service, provisioning starts.', 'Gesamt 0 € (Test, voller Rabatt): 200 mit dem neuen Dienst, die Bereitstellung beginnt.')}</li>
          <li>{t('Total above €0: 402 with checkout_url. Open it in a browser signed in to the same account, review and pay. The service is created when payment succeeds.', 'Gesamt über 0 €: 402 mit checkout_url. Öffnen Sie ihn im Browser mit demselben angemeldeten Konto, prüfen und bezahlen Sie. Der Dienst wird nach erfolgreicher Zahlung angelegt.')}</li>
        </Steps>
      </Section>

      <Section id="request" title={t('Request', 'Anfrage')}>
        <Split
          aside={
            <CodeBlock
              language="bash"
              title="POST /orders"
              code={`curl -s -X POST ${API_BASE}/orders \\
  -H "Authorization: Bearer $VAULTSCOPE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "product_id": "0b6c…",
    "billing_cycle": "monthly",
    "promo_code": "WELCOME10",
    "config": {
      "app_slug": "uptime-kuma",
      "env": {},
      "ocd_group_id": null,
      "ocd_target_node_id": null
    }
  }'`}
            />
          }
        >
          <dl className="vs-doc-rows">
            <div><dt><code>product_id</code></dt><dd>{t('UUID from GET /catalog. For OCD, pick the tier product whose target is ocd-starter, ocd-standard or ocd-pro.', 'UUID aus GET /catalog. Für OCD das Tarifprodukt mit target ocd-starter, ocd-standard oder ocd-pro wählen.')}</dd></div>
            <div><dt><code>billing_cycle</code></dt><dd><code>monthly</code>, <code>quarterly</code>, <code>semiannually</code>, <code>annually</code>, <code>triennially</code> {t('(if the product offers it)', '(sofern angeboten)')}</dd></div>
            <div><dt><code>promo_code</code></dt><dd>{t('Optional discount code. Codes that are not valid for this order fail with 400 and the reason. Check one first with POST /orders/coupon-preview. The checkout link shows the discounted price.', 'Optionaler Rabattcode. Codes, die für diese Bestellung nicht gelten, scheitern mit 400 und dem Grund. Vorher prüfen mit POST /orders/coupon-preview. Der Checkout-Link zeigt den rabattierten Preis.')}</dd></div>
            <div><dt><code>config</code></dt><dd>{t('Product-specific. OCD: app_slug (or custom_compose_yaml on your own node), env, ocd_group_id, ocd_target_node_id.', 'Produktspezifisch. OCD: app_slug (oder custom_compose_yaml auf eigenem Node), env, ocd_group_id, ocd_target_node_id.')}</dd></div>
          </dl>
        </Split>
      </Section>

      <Section id="payment-required" title={t('The 402 response', 'Die 402-Antwort')}>
        <Split
          aside={
            <CodeBlock
              language="json"
              title="402 Payment Required"
              code={`{
  "status": "payment_required",
  "error": "Payment required. Open checkout_url in a browser to pay; provisioning starts after payment.",
  "checkout_id": "e3a1…",
  "checkout_url": "https://vaultscope.de/dashboard/checkout/e3a1…",
  "product": { "id": "0b6c…", "name": "OCD Container Starter" },
  "amount_net": "4.99",
  "amount_gross": "4.99",
  "currency": "EUR",
  "expires_at": "2026-12-09T10:00:00Z"
}`}
            />
          }
        >
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{t('402 is not a failure: the order is waiting for payment. Treat it as a normal result and hand checkout_url to a person.', '402 ist kein Fehler: Die Bestellung wartet auf Zahlung. Behandeln Sie sie als normales Ergebnis und geben Sie checkout_url an eine Person weiter.')}</li>
            <li>{t('The link is valid for 24 hours and can be used once. After that, place the order again. An account can have at most 20 open links.', 'Der Link ist 24 Stunden gültig und einmal nutzbar. Danach die Bestellung erneut aufgeben. Ein Konto kann höchstens 20 offene Links haben.')}</li>
            <li>{t('Keys cannot attach a payment_intent_id; such requests are refused with 403, so every paid key order goes through a checkout link.', 'Schlüssel können keine payment_intent_id anhängen; solche Anfragen werden mit 403 abgelehnt, jede bezahlte Schlüssel-Bestellung läuft also über einen Checkout-Link.')}</li>
            <li>{t('The checkout page shows the product, app, variable names, any custom Compose file, target node, promo code, totals and the key that created it. Only pay orders you recognise.', 'Die Checkout-Seite zeigt Produkt, App, Variablennamen, eine eigene Compose-Datei, Ziel-Node, Gutscheincode, Beträge und den erzeugenden Schlüssel. Bezahlen Sie nur Bestellungen, die Sie kennen.')}</li>
            <li>{t('The order payload, including environment variables, is stored with the pending checkout until it is completed or expires.', 'Die Bestelldaten, einschließlich Umgebungsvariablen, werden mit dem offenen Checkout gespeichert, bis er abgeschlossen ist oder abläuft.')}</li>
          </ul>
        </Split>
      </Section>

      <Section id="narrowing" title={t('orders:ocd vs orders:create', 'orders:ocd vs. orders:create')}>
        <p className="mt-3">{t('orders:ocd can order OCD tier products only; any other product returns 403. orders:create can order everything, including dedicated servers and storage.', 'orders:ocd kann nur OCD-Tarifprodukte bestellen; jedes andere Produkt liefert 403. orders:create kann alles bestellen, einschließlich dedizierter Server und Speicher.')}</p>
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Endpoint reference ─────────────────────────── */

export const ApiReferencePage = () => {
  const { de, t } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Endpoint reference', de: 'Endpunkt-Referenz' }}
      description={{
        en: `Every endpoint an API key can call, with the permission it needs. Paths are relative to ${API_BASE}.`,
        de: `Jeder Endpunkt, den ein API-Schlüssel aufrufen kann, mit der nötigen Berechtigung. Pfade relativ zu ${API_BASE}.`,
      }}
    >
      <p className="mt-3">
        {t('Request and response schemas for every endpoint are in the OpenAPI spec: ', 'Anfrage- und Antwortschemas aller Endpunkte stehen in der OpenAPI-Spezifikation: ')}
        <a href={OPENAPI_URL} className="vs-link [overflow-wrap:anywhere]">{OPENAPI_URL}</a>
        {t('. Import it into Postman, Insomnia or a client generator.', '. Importieren Sie sie in Postman, Insomnia oder einen Client-Generator.')}
      </p>
      {ENDPOINTS.map((group) => (
        <Section key={group.id} id={group.id} title={de ? group.title.de : group.title.en}>
          <DocTable label={de ? group.title.de : group.title.en}>
            <thead><tr><th>{t('Method', 'Methode')}</th><th>{t('Path', 'Pfad')}</th><th>{t('Permission', 'Berechtigung')}</th><th>{t('Description', 'Beschreibung')}</th></tr></thead>
            <tbody>
              {group.rows.map(([m, p, perm, d]) => (
                <tr key={m + p}>
                  <td><code>{m}</code></td>
                  <td><code>{p}</code></td>
                  <td>{perm === 'any key' ? t('any key', 'jeder Schlüssel') : <code>{perm}</code>}</td>
                  <td>{de ? d.de : d.en}</td>
                </tr>
              ))}
            </tbody>
          </DocTable>
        </Section>
      ))}
      <Section id="browser-only" title={t('Browser login only', 'Nur per Browser-Anmeldung')}>
        <p className="mt-3">{t('These endpoints exist but refuse API keys with 403: creating and revoking keys, all profile changes (password, 2FA, VAT, invoice recipients, account deletion), service credentials, IPMI and console sessions, database password resets, checkout links, and starting order payments.', 'Diese Endpunkte existieren, lehnen API-Schlüssel aber mit 403 ab: Schlüssel erstellen und widerrufen, alle Profiländerungen (Passwort, 2FA, USt-IdNr., Rechnungsempfänger, Kontolöschung), Dienst-Zugangsdaten, IPMI- und Konsolensitzungen, Zurücksetzen von Datenbank-Passwörtern, Checkout-Links und das Starten von Bestellzahlungen.')}</p>
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Errors ─────────────────────────── */

export const ApiErrorsPage = () => {
  const { t, path } = useDocsLocale();
  const rows: Array<[string, string, string]> = [
    ['400', t('Bad request: invalid input, unknown product, invalid promo code, reserved variable name.', 'Ungültige Anfrage: falsche Eingabe, unbekanntes Produkt, ungültiger Gutscheincode, reservierter Variablenname.'), t('Fix the request; the message says what is wrong.', 'Anfrage korrigieren; die Meldung nennt das Problem.')],
    ['401', t('No key, malformed key, revoked or expired.', 'Kein, fehlerhafter, widerrufener oder abgelaufener Schlüssel.'), t('Check the Authorization header and the key in Dashboard → API.', 'Authorization-Header und Schlüssel unter Dashboard → API prüfen.')],
    ['402', t('Paid order placed with a key.', 'Bezahlte Bestellung per Schlüssel.'), t('Open checkout_url in a browser.', 'checkout_url im Browser öffnen.')],
    ['403', t('Missing permission, wrong channel, browser-only endpoint, or orders:ocd used for a non-OCD product.', 'Fehlende Berechtigung, falscher Kanal, Nur-Browser-Endpunkt oder orders:ocd für ein Nicht-OCD-Produkt.'), t('Read the message; see Permissions and channels.', 'Meldung lesen; siehe Berechtigungen und Kanäle.')],
    ['404', t('The resource does not exist or belongs to another account.', 'Die Ressource existiert nicht oder gehört einem anderen Konto.'), t('Check the ID.', 'ID prüfen.')],
    ['429', t('More than 120 requests per minute from your IP.', 'Mehr als 120 Anfragen pro Minute von Ihrer IP.'), t('Wait and retry with backoff.', 'Warten und mit Backoff erneut versuchen.')],
    ['5xx', t('Our side or an upstream system failed.', 'Unsere Seite oder ein Upstream-System ist ausgefallen.'), t('Retry later; check status.vaultscope.de.', 'Später erneut versuchen; status.vaultscope.de prüfen.')],
  ];
  return (
    <DocPage
      title={{ en: 'Errors and limits', de: 'Fehler und Limits' }}
      description={{
        en: 'Status codes, the error body, permission messages, and how to retry.',
        de: 'Statuscodes, Fehlerformat, Berechtigungsmeldungen und Wiederholungsstrategie.',
      }}
    >
      <Section id="format" title={t('Error format', 'Fehlerformat')}>
        <CodeBlock language="json" code={`HTTP/1.1 403 Forbidden\n\n{ "error": "This API key does not have the permission required for this request." }`} />
      </Section>
      <Section id="status-codes" title={t('Status codes', 'Statuscodes')}>
        <DocTable label={t('Status codes', 'Statuscodes')}>
          <thead><tr><th>Status</th><th>{t('Meaning', 'Bedeutung')}</th><th>{t('What to do', 'Was tun')}</th></tr></thead>
          <tbody>{rows.map(([c, m, d]) => <tr key={c}><td><code>{c}</code></td><td>{m}</td><td>{d}</td></tr>)}</tbody>
        </DocTable>
      </Section>
      <Section id="forbidden-messages" title={t('403 messages', '403-Meldungen')}>
        <dl className="vs-doc-rows">
          <div><dt>does not have the permission required</dt><dd>{t('Add the permission from the ', 'Ergänzen Sie die Berechtigung aus der ')}<Link to={path('/docs/api/reference')} className="vs-link">{t('reference', 'Referenz')}</Link>{t(' by creating a new key.', ' mit einem neuen Schlüssel.')}</dd></div>
          <div><dt>restricted to the VaultScope MCP server</dt><dd>{t('The key has only the mcp channel but was used directly.', 'Der Schlüssel hat nur den Kanal mcp, wurde aber direkt genutzt.')}</dd></div>
          <div><dt>not enabled for MCP</dt><dd>{t('The key has only the api channel but was used through the hosted MCP server.', 'Der Schlüssel hat nur den Kanal api, wurde aber über den gehosteten MCP-Server genutzt.')}</dd></div>
          <div><dt>cannot attach payments</dt><dd>{t('A key sent payment_intent_id with an order. Leave it out; you get a checkout link.', 'Ein Schlüssel hat payment_intent_id mitgesendet. Weglassen; Sie erhalten einen Checkout-Link.')}</dd></div>
          <div><dt>may only order OCD products</dt><dd>{t('The key has orders:ocd and tried another product.', 'Der Schlüssel hat orders:ocd und versuchte ein anderes Produkt.')}</dd></div>
        </dl>
      </Section>
      <Section id="retries" title={t('Retries', 'Wiederholungen')}>
        <p className="mt-3">{t('Retry 429 and 5xx with exponential backoff (for example 1 s, 2 s, 4 s, up to a minute). Do not retry 400, 401, 403 or 404 unchanged. Orders are not idempotent: before retrying a failed POST /orders, check GET /services so you do not order twice.', '429 und 5xx mit exponentiellem Backoff wiederholen (etwa 1 s, 2 s, 4 s, bis zu einer Minute). 400, 401, 403 und 404 nicht unverändert wiederholen. Bestellungen sind nicht idempotent: Prüfen Sie vor dem Wiederholen eines fehlgeschlagenen POST /orders mit GET /services, dass Sie nicht doppelt bestellen.')}</p>
      </Section>
    </DocPage>
  );
};
