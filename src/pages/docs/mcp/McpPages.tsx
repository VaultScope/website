import { Link } from 'react-router-dom';
import { DocPage, Section, SectionCards, Split, Steps, Verify } from '../components/DocPage';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale } from '../useDocsLocale';

export const MCP_URL = 'https://mcp.vaultscope.dev/mcp';

type Bi = { en: string; de: string };
interface Tool {
  name: string;
  perm: string;
  params: string;
  does: Bi;
  confirm?: boolean;
}

const TOOL_GROUPS: Array<{ id: string; title: Bi; tools: Tool[] }> = [
  {
    id: 'public',
    title: { en: 'Catalog and platform (no key needed)', de: 'Katalog und Plattform (ohne Schlüssel)' },
    tools: [
      { name: 'vaultscope_list_products', perm: '—', params: 'category?', does: { en: 'Orderable products with prices.', de: 'Bestellbare Produkte mit Preisen.' } },
      { name: 'vaultscope_search_ocd_apps', perm: '—', params: 'query?, category?, min_tier?, managed_only?, limit?', does: { en: 'Search the OCD app catalog.', de: 'Den OCD-App-Katalog durchsuchen.' } },
      { name: 'vaultscope_check_tier_compatibility', perm: '—', params: 'slug, tier?', does: { en: 'Smallest tier an app runs on, or whether a given tier fits.', de: 'Kleinster Tarif für eine App oder ob ein Tarif passt.' } },
      { name: 'vaultscope_get_platform_info', perm: '—', params: 'topic?', does: { en: 'Platform facts: tiers, domains, MCP permissions, licensing.', de: 'Plattformfakten: Tarife, Domains, MCP-Berechtigungen, Lizenzen.' } },
      { name: 'vaultscope_get_dedicated_options', perm: '—', params: 'product_id', does: { en: 'Hardware options of a dedicated product.', de: 'Hardware-Optionen eines dedizierten Produkts.' } },
    ],
  },
  {
    id: 'account',
    title: { en: 'Account', de: 'Konto' },
    tools: [
      { name: 'vaultscope_whoami', perm: 'any key', params: '—', does: { en: 'The key’s name, permissions, channels and expiry.', de: 'Name, Berechtigungen, Kanäle und Ablauf des Schlüssels.' } },
      { name: 'vaultscope_recent_activity', perm: 'account:read', params: 'limit?', does: { en: 'Recent account activity.', de: 'Letzte Kontoaktivität.' } },
    ],
  },
  {
    id: 'services',
    title: { en: 'Services', de: 'Dienste' },
    tools: [
      { name: 'vaultscope_list_services', perm: 'services:read', params: 'status?, query?', does: { en: 'Your services, filterable.', de: 'Ihre Dienste, filterbar.' } },
      { name: 'vaultscope_get_service', perm: 'services:read', params: 'service_id', does: { en: 'One service. Passwords and credentials are removed.', de: 'Ein Dienst. Passwörter und Zugangsdaten werden entfernt.' } },
      { name: 'vaultscope_service_power', perm: 'services:power', params: 'service_id, action, confirm?', does: { en: 'start, stop, restart or kill. stop and kill need confirm.', de: 'start, stop, restart oder kill. stop und kill brauchen confirm.' }, confirm: true },
      { name: 'vaultscope_cancel_service', perm: 'services:manage', params: 'service_id, action, confirm?', does: { en: 'Cancel at period end, or resume. cancel needs confirm.', de: 'Zum Laufzeitende kündigen oder fortsetzen. cancel braucht confirm.' }, confirm: true },
      { name: 'vaultscope_reinstall_service', perm: 'services:manage', params: 'service_id, os, confirm', does: { en: 'Reinstall a VPS or dedicated server with a fresh OS. Erases all data; not for OCD apps or storage.', de: 'VPS oder dedizierten Server mit frischem Betriebssystem neu installieren. Löscht alle Daten; nicht für OCD-Apps oder Speicher.' }, confirm: true },
    ],
  },
  {
    id: 'ocd',
    title: { en: 'OCD apps and domains', de: 'OCD-Apps und Domains' },
    tools: [
      { name: 'vaultscope_my_ocd_instances', perm: 'services:read', params: '—', does: { en: 'Your OCD apps.', de: 'Ihre OCD-Apps.' } },
      { name: 'vaultscope_manage_ocd_power', perm: 'services:power', params: 'service_id, action', does: { en: 'start, stop or restart an OCD app.', de: 'OCD-App starten, stoppen oder neu starten.' } },
      { name: 'vaultscope_get_ocd_logs', perm: 'ocd:read', params: 'service_id, tail?', does: { en: 'Last lines of the container log (default 200).', de: 'Letzte Zeilen des Container-Logs (Standard 200).' } },
      { name: 'vaultscope_update_ocd_env', perm: 'ocd:manage', params: 'service_id, env, confirm', does: { en: 'Save environment variables (max 64); restart afterwards to apply.', de: 'Umgebungsvariablen speichern (max. 64); danach neu starten.' }, confirm: true },
      { name: 'vaultscope_list_ocd_groups', perm: 'ocd:read', params: '—', does: { en: 'Your groups.', de: 'Ihre Gruppen.' } },
      { name: 'vaultscope_list_ocd_nodes', perm: 'ocd:read', params: '—', does: { en: 'Your own nodes.', de: 'Ihre eigenen Nodes.' } },
      { name: 'vaultscope_list_my_domains', perm: 'ocd:read', params: 'service_id?', does: { en: 'Domains and Domain Add-On status.', de: 'Domains und Status des Domain-Add-ons.' } },
      { name: 'vaultscope_add_ocd_domain', perm: 'ocd:manage', params: 'service_id, domain_type, domain, target_port?', does: { en: 'Add a subdomain or custom domain; returns the DNS records to create.', de: 'Subdomain oder eigene Domain hinzufügen; liefert die anzulegenden DNS-Einträge.' } },
      { name: 'vaultscope_verify_ocd_domain', perm: 'ocd:manage', params: 'domain_id, set_as_primary_hostname?', does: { en: 'Check DNS and activate the route.', de: 'DNS prüfen und Route aktivieren.' } },
    ],
  },
  {
    id: 'orders',
    title: { en: 'Orders', de: 'Bestellungen' },
    tools: [
      { name: 'vaultscope_order_ocd_app', perm: 'orders:ocd', params: 'app_slug, tier, env?, hostname?, group_id?, target_node_id?, promo_code?', does: { en: 'Order an OCD app. Paid orders return a checkout link.', de: 'OCD-App bestellen. Bezahlte Bestellungen liefern einen Checkout-Link.' } },
      { name: 'vaultscope_order_product', perm: 'orders:create', params: 'product_id, billing_cycle?, config_options?, config?, hostname?, promo_code?, order_notes?', does: { en: 'Order any product. Paid orders return a checkout link.', de: 'Beliebiges Produkt bestellen. Bezahlte Bestellungen liefern einen Checkout-Link.' } },
      { name: 'vaultscope_check_coupon', perm: 'orders:create | orders:ocd', params: 'product_id, promo_code, billing_cycle?, config_options?', does: { en: 'Check a discount code and see the price with it. Reserves nothing.', de: 'Rabattcode prüfen und den Preis damit sehen. Reserviert nichts.' } },
      { name: 'vaultscope_quote_dedicated', perm: 'orders:create', params: 'product_id, billing_cycle?, config_options?', does: { en: 'Exact price of a dedicated configuration (setup, recurring, tax) before ordering.', de: 'Genauer Preis einer dedizierten Konfiguration (Einrichtung, laufend, Steuer) vor der Bestellung.' } },
    ],
  },
  {
    id: 'billing',
    title: { en: 'Billing', de: 'Abrechnung' },
    tools: [
      { name: 'vaultscope_list_invoices', perm: 'billing:read', params: 'status?', does: { en: 'Invoices.', de: 'Rechnungen.' } },
      { name: 'vaultscope_billing_overview', perm: 'billing:read', params: '—', does: { en: 'Balance and billing overview.', de: 'Saldo und Abrechnungsübersicht.' } },
    ],
  },
  {
    id: 'support',
    title: { en: 'Support', de: 'Support' },
    tools: [
      { name: 'vaultscope_list_tickets', perm: 'tickets:read', params: 'status?', does: { en: 'Your tickets.', de: 'Ihre Tickets.' } },
      { name: 'vaultscope_get_ticket', perm: 'tickets:read', params: 'ticket_id', does: { en: 'A ticket with its messages.', de: 'Ein Ticket mit Nachrichten.' } },
      { name: 'vaultscope_create_ticket', perm: 'tickets:write', params: 'subject, content, priority?, related_service_id?', does: { en: 'Open a support ticket.', de: 'Support-Ticket eröffnen.' } },
      { name: 'vaultscope_reply_ticket', perm: 'tickets:write', params: 'ticket_id, content', does: { en: 'Reply to a ticket.', de: 'Auf ein Ticket antworten.' } },
    ],
  },
];

export const MCP_TOOL_COUNT = TOOL_GROUPS.reduce((n, g) => n + g.tools.length, 0);

/* ─────────────────────────── What MCP is ─────────────────────────── */

export const McpOverviewPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'AI assistants (MCP)', de: 'KI-Assistenten (MCP)' }}
      description={{
        en: 'The Model Context Protocol (MCP) lets an AI assistant use VaultScope as a tool: look up apps and prices, check your services, read logs, deploy apps and file tickets, within the permissions of the key you give it.',
        de: 'Das Model Context Protocol (MCP) lässt einen KI-Assistenten VaultScope als Werkzeug nutzen: Apps und Preise nachschlagen, Dienste prüfen, Logs lesen, Apps bereitstellen und Tickets anlegen, im Rahmen der Berechtigungen des übergebenen Schlüssels.',
      }}
      meta={[MCP_URL, `${MCP_TOOL_COUNT} ${t('tools', 'Tools')}`, 'Streamable HTTP']}
    >
      <Section id="how-it-works" title={t('How it works', 'So funktioniert es')}>
        <Split
          aside={
            <dl className="vs-doc-rows">
              <div><dt>{t('Endpoint', 'Endpunkt')}</dt><dd><code>{MCP_URL}</code></dd></div>
              <div><dt>{t('Transport', 'Transport')}</dt><dd>Streamable HTTP</dd></div>
              <div><dt>{t('Discovery', 'Erkennung')}</dt><dd><code>https://mcp.vaultscope.dev/.well-known/mcp.json</code></dd></div>
              <div><dt>{t('Authentication', 'Authentifizierung')}</dt><dd>{t('Optional: Authorization: Bearer vs_live_…', 'Optional: Authorization: Bearer vs_live_…')}</dd></div>
            </dl>
          }
        >
          <p>{t('Your assistant connects to the hosted VaultScope MCP server. Without a key it can use the public catalog tools. With a key it acts on your account, and the API checks every call against the key’s permissions and channels, the same as a direct request.', 'Ihr Assistent verbindet sich mit dem gehosteten VaultScope-MCP-Server. Ohne Schlüssel kann er die öffentlichen Katalog-Tools nutzen. Mit Schlüssel handelt er in Ihrem Konto, und die API prüft jeden Aufruf gegen Berechtigungen und Kanäle des Schlüssels, genau wie bei einer direkten Anfrage.')}</p>
          <p>{t('The MCP server keeps no tokens or sessions. It never pays: orders that cost money come back as a checkout link for you to open.', 'Der MCP-Server speichert keine Tokens oder Sitzungen. Er bezahlt nie: Kostenpflichtige Bestellungen kommen als Checkout-Link zurück, den Sie öffnen.')}</p>
        </Split>
      </Section>
      <Section id="start" title={t('Start here', 'Hier beginnen')}>
        <Steps>
          <li>
            {t('Create a key with the ', 'Erstellen Sie einen Schlüssel mit der Vorlage ')}
            <strong>MCP only</strong>
            {t(' channel and only the permissions the assistant needs. ', ' als Kanal und nur den Berechtigungen, die der Assistent braucht. ')}
            <Link to={path('/docs/api/permissions#examples')} className="vs-link">{t('Examples', 'Beispiele')}</Link>
          </li>
          <li>
            <Link to={path('/docs/mcp/connect')} className="vs-link">{t('Connect your client', 'Client verbinden')}</Link>
            {t(' with the URL and the key.', ' mit URL und Schlüssel.')}
          </li>
          <li>{t('Ask: “Who am I on VaultScope?” The assistant calls vaultscope_whoami.', 'Fragen Sie: „Wer bin ich bei VaultScope?“ Der Assistent ruft vaultscope_whoami auf.')}</li>
        </Steps>
        <SectionCards />
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Connect a client ─────────────────────────── */

export const McpConnectPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Connect a client', de: 'Client verbinden' }}
      description={{
        en: 'Configuration for Claude Code, Claude Desktop, Cursor, VS Code and other MCP clients, plus running the server yourself.',
        de: 'Konfiguration für Claude Code, Claude Desktop, Cursor, VS Code und andere MCP-Clients sowie Selbstbetrieb des Servers.',
      }}
    >
      <Section id="client-setup" title={t('Client configuration', 'Client-Konfiguration')}>
        <p className="mt-3">{t('Replace vs_live_… with your key. Leave the Authorization header out to use only the public tools.', 'Ersetzen Sie vs_live_… durch Ihren Schlüssel. Ohne Authorization-Header stehen nur die öffentlichen Tools zur Verfügung.')}</p>
        <CodeBlock
          variants={[
            {
              label: 'Claude Code',
              language: 'bash',
              code: `claude mcp add --transport http vaultscope ${MCP_URL} \\
  --header "Authorization: Bearer vs_live_..."`,
            },
            {
              label: 'Claude Desktop',
              language: 'json',
              code: `{
  "mcpServers": {
    "vaultscope": {
      "command": "npx",
      "args": [
        "-y", "mcp-remote", "${MCP_URL}",
        "--header", "Authorization: Bearer \${VAULTSCOPE_API_KEY}"
      ],
      "env": { "VAULTSCOPE_API_KEY": "vs_live_..." }
    }
  }
}`,
            },
            {
              label: 'Cursor',
              language: 'json',
              code: `// .cursor/mcp.json
{
  "mcpServers": {
    "vaultscope": {
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer vs_live_..." }
    }
  }
}`,
            },
            {
              label: 'VS Code',
              language: 'json',
              code: `// .vscode/mcp.json
{
  "servers": {
    "vaultscope": {
      "type": "http",
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer \${input:vaultscope-key}" }
    }
  },
  "inputs": [
    { "id": "vaultscope-key", "type": "promptString", "description": "VaultScope API key", "password": true }
  ]
}`,
            },
          ]}
        />
        <Verify>{t('your client lists the vaultscope tools, and asking “Who am I on VaultScope?” returns your key’s name and permissions.', 'Ihr Client listet die vaultscope-Tools, und „Wer bin ich bei VaultScope?“ liefert Name und Berechtigungen Ihres Schlüssels.')}</Verify>
        <Callout type="info" title={t('Clients without custom headers', 'Clients ohne eigene Header')}>
          {t('Some clients, such as web-based connector settings, only take a URL. There the public catalog tools work; account tools need a client that can send the Authorization header.', 'Manche Clients, etwa webbasierte Connector-Einstellungen, nehmen nur eine URL. Dort funktionieren die öffentlichen Katalog-Tools; Konto-Tools brauchen einen Client, der den Authorization-Header senden kann.')}
        </Callout>
      </Section>

      <Section id="endpoints" title={t('Self-hosting (stdio)', 'Selbst betreiben (stdio)')}>
        <Split
          aside={
            <CodeBlock
              language="bash"
              code={`VAULTSCOPE_API_URL=https://api.vaultscope.de/api \\
VAULTSCOPE_TOKEN=vs_live_... \\
node dist/cli.js`}
            />
          }
        >
          <p>{t('The MCP server is open source and also runs locally over stdio. In that mode it calls the REST API directly, so the key needs the api channel; an MCP-only key is refused.', 'Der MCP-Server ist Open Source und läuft auch lokal über stdio. In diesem Modus ruft er die REST-API direkt auf, der Schlüssel braucht also den Kanal api; ein Nur-MCP-Schlüssel wird abgelehnt.')}</p>
          <p>
            <Link to={path('/company/open-source')} className="vs-link">{t('Source code', 'Quellcode')}</Link>
          </p>
        </Split>
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Tool reference ─────────────────────────── */

export const McpToolsPage = () => {
  const { de, t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Tool reference', de: 'Tool-Referenz' }}
      description={{
        en: `All ${MCP_TOOL_COUNT} tools, the permission each one needs, and their parameters. A tool whose permission the key lacks returns a clear error instead of acting.`,
        de: `Alle ${MCP_TOOL_COUNT} Tools, die jeweils nötige Berechtigung und ihre Parameter. Fehlt dem Schlüssel die Berechtigung, liefert das Tool eine klare Fehlermeldung, statt zu handeln.`,
      }}
    >
      {TOOL_GROUPS.map((g) => (
        <Section key={g.id} id={g.id} title={de ? g.title.de : g.title.en}>
          <DocTable label={de ? g.title.de : g.title.en}>
            <thead><tr><th>Tool</th><th>{t('Permission', 'Berechtigung')}</th><th>{t('Parameters', 'Parameter')}</th><th>{t('What it does', 'Was es tut')}</th></tr></thead>
            <tbody>
              {g.tools.map((tool) => (
                <tr key={tool.name}>
                  <td><code>{tool.name}</code></td>
                  <td>{tool.perm === 'any key' ? t('any key', 'jeder Schlüssel') : tool.perm === '—' ? '—' : <code>{tool.perm}</code>}</td>
                  <td><code className="whitespace-normal">{tool.params}</code></td>
                  <td>
                    {de ? tool.does.de : tool.does.en}
                    {tool.confirm && <strong className="ml-1">{t('(confirm)', '(Bestätigung)')}</strong>}
                  </td>
                </tr>
              ))}
            </tbody>
          </DocTable>
        </Section>
      ))}
      <Section id="available-tools" title={t('Confirmation and safety', 'Bestätigung und Sicherheit')}>
        <p className="mt-3">
          {t('Tools marked (confirm) refuse to act unless called with confirm: true, so the assistant has to ask you first. Clients also see MCP hints that mark these tools as destructive. Payments, keys, passwords and consoles are never available. See ', 'Mit (Bestätigung) markierte Tools handeln nur mit confirm: true, der Assistent muss Sie also vorher fragen. Clients sehen zudem MCP-Hinweise, die diese Tools als destruktiv kennzeichnen. Zahlungen, Schlüssel, Passwörter und Konsolen sind nie verfügbar. Siehe ')}
          <Link to={path('/docs/mcp/security')} className="vs-link">{t('Security', 'Sicherheit')}</Link>.
        </p>
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Resources and prompts ─────────────────────────── */

export const McpResourcesPage = () => {
  const { t } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Resources and prompts', de: 'Ressourcen und Prompts' }}
      description={{
        en: 'Read-only data the assistant can load as context, and ready-made prompts for common jobs.',
        de: 'Nur lesbare Daten, die der Assistent als Kontext laden kann, und fertige Prompts für häufige Aufgaben.',
      }}
    >
      <Section id="resources" title={t('Resources', 'Ressourcen')}>
        <DocTable label={t('Resources', 'Ressourcen')}>
          <thead><tr><th>URI</th><th>{t('Contents', 'Inhalt')}</th><th>{t('Needs', 'Benötigt')}</th></tr></thead>
          <tbody>
            <tr><td><code>vaultscope://catalog/products</code></td><td>{t('Orderable products and prices.', 'Bestellbare Produkte und Preise.')}</td><td>—</td></tr>
            <tr><td><code>vaultscope://ocd/templates</code></td><td>{t('OCD app catalog with tier verification.', 'OCD-App-Katalog mit Tarifprüfung.')}</td><td>—</td></tr>
            <tr><td><code>vaultscope://docs/overview</code></td><td>{t('Platform overview, tiers, domains, MCP permissions, licensing.', 'Plattformüberblick, Tarife, Domains, MCP-Berechtigungen, Lizenzen.')}</td><td>—</td></tr>
            <tr><td><code>vaultscope://account/services</code></td><td>{t('Your services.', 'Ihre Dienste.')}</td><td><code>services:read</code></td></tr>
          </tbody>
        </DocTable>
      </Section>
      <Section id="prompts" title={t('Prompts', 'Prompts')}>
        <DocTable label={t('Prompts', 'Prompts')}>
          <thead><tr><th>{t('Prompt', 'Prompt')}</th><th>{t('Arguments', 'Argumente')}</th><th>{t('What it does', 'Was er tut')}</th><th>{t('Useful permissions', 'Nützliche Berechtigungen')}</th></tr></thead>
          <tbody>
            <tr><td><code>recommend-ocd-stack</code></td><td><code>workload</code></td><td>{t('Picks apps and the right tier for a workload, then offers to order it.', 'Wählt Apps und den passenden Tarif für eine Last und bietet dann die Bestellung an.')}</td><td>{t('none; orders:ocd to order', 'keine; orders:ocd zum Bestellen')}</td></tr>
            <tr><td><code>troubleshoot-service</code></td><td><code>service</code>, <code>symptom</code></td><td>{t('Reads state and logs, suggests a fix, drafts a ticket if needed.', 'Liest Status und Logs, schlägt eine Lösung vor, entwirft bei Bedarf ein Ticket.')}</td><td><code>services:read</code> <code>ocd:read</code> <code>tickets:write</code></td></tr>
            <tr><td><code>monthly-cost-review</code></td><td>—</td><td>{t('Summarises spend, renewals and unpaid invoices; flags services that look unused.', 'Fasst Ausgaben, Verlängerungen und offene Rechnungen zusammen; markiert scheinbar ungenutzte Dienste.')}</td><td><code>billing:read</code> <code>services:read</code></td></tr>
          </tbody>
        </DocTable>
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Security ─────────────────────────── */

export const McpSecurityPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Security for assistants', de: 'Sicherheit für Assistenten' }}
      description={{
        en: 'What an assistant can and cannot do with your key, and how to keep it narrow.',
        de: 'Was ein Assistent mit Ihrem Schlüssel tun kann und was nicht, und wie Sie ihn eng halten.',
      }}
    >
      <Section id="layers" title={t('Layers of protection', 'Schutzebenen')}>
        <dl className="vs-doc-rows">
          <div><dt>{t('Permissions', 'Berechtigungen')}</dt><dd>{t('The API enforces the key’s permissions on every call. The assistant cannot exceed them, whatever it is told.', 'Die API setzt die Berechtigungen des Schlüssels bei jedem Aufruf durch. Der Assistent kann sie nicht überschreiten, egal was man ihm sagt.')}</dd></div>
          <div><dt>{t('Channel', 'Kanal')}</dt><dd>{t('An MCP-only key works only through the hosted MCP server; copied into a script, it is refused.', 'Ein Nur-MCP-Schlüssel funktioniert nur über den gehosteten MCP-Server; in ein Skript kopiert, wird er abgelehnt.')}</dd></div>
          <div><dt>{t('Never available', 'Nie verfügbar')}</dt><dd>{t('Payments, creating or revoking keys, profile, password and 2FA changes, service passwords, IPMI and consoles, database password resets.', 'Zahlungen, Schlüssel erstellen oder widerrufen, Profil-, Passwort- und 2FA-Änderungen, Dienstpasswörter, IPMI und Konsolen, Zurücksetzen von Datenbank-Passwörtern.')}</dd></div>
          <div><dt>{t('Confirmation', 'Bestätigung')}</dt><dd>{t('Stopping, killing, cancelling and changing variables require confirm: true.', 'Stoppen, hartes Beenden, Kündigen und Variablenänderungen erfordern confirm: true.')}</dd></div>
          <div><dt>{t('Checkout links', 'Checkout-Links')}</dt><dd>{t('Paid orders wait for you to review and pay in the browser; links expire after 24 hours.', 'Bezahlte Bestellungen warten, bis Sie im Browser prüfen und bezahlen; Links laufen nach 24 Stunden ab.')}</dd></div>
          <div><dt>{t('Redaction', 'Schwärzung')}</dt><dd>{t('Service details returned to the assistant have passwords and credentials removed. OCD variable values are redacted unless the key has ocd:manage, and the assistant cannot save a redacted placeholder over a real value.', 'An den Assistenten gelieferte Dienstdetails enthalten keine Passwörter und Zugangsdaten. OCD-Variablenwerte werden geschwärzt, sofern der Schlüssel nicht ocd:manage hat, und der Assistent kann keinen Platzhalter über einen echten Wert speichern.')}</dd></div>
          <div><dt>{t('Audit', 'Nachvollziehbarkeit')}</dt><dd>{t('Key changes and actions appear in your activity log.', 'Schlüsseländerungen und Aktionen erscheinen im Aktivitätsprotokoll.')}</dd></div>
        </dl>
      </Section>
      <Section id="prompt-injection" title={t('Untrusted content', 'Nicht vertrauenswürdige Inhalte')}>
        <p className="mt-3">{t('Logs, ticket replies and web pages can contain text that tries to instruct the assistant. Keep keys narrow so that even a misled assistant can only do what you allowed, and read confirmation requests before approving them.', 'Logs, Ticketantworten und Webseiten können Text enthalten, der versucht, den Assistenten zu steuern. Halten Sie Schlüssel eng, damit auch ein fehlgeleiteter Assistent nur Erlaubtes tun kann, und lesen Sie Bestätigungsanfragen, bevor Sie zustimmen.')}</p>
      </Section>
      <Section id="checklist" title={t('Checklist', 'Checkliste')}>
        <Steps>
          <li>{t('One key per assistant or machine, named after it.', 'Ein Schlüssel pro Assistent oder Rechner, danach benannt.')}</li>
          <li>{t('MCP channel only, unless you run the server yourself.', 'Nur Kanal MCP, außer Sie betreiben den Server selbst.')}</li>
          <li>{t('Only the permissions for the job; start with Read only.', 'Nur die Berechtigungen für die Aufgabe; mit „Read only“ beginnen.')}</li>
          <li>{t('An expiry, for example 90 days.', 'Ein Ablaufdatum, zum Beispiel 90 Tage.')}</li>
          <li>
            {t('Revoke it in ', 'Widerrufen Sie ihn unter ')}
            <Link to={path('/dashboard/api')} className="vs-link">Dashboard → API</Link>
            {t(' when you stop using it.', ', wenn Sie ihn nicht mehr nutzen.')}
          </li>
        </Steps>
      </Section>
    </DocPage>
  );
};

/* ─────────────────────────── Examples ─────────────────────────── */

export const McpExamplesPage = () => {
  const { t } = useDocsLocale();
  const examples: Array<{ id: string; title: string; perms: string; prompt: string; does: string }> = [
    {
      id: 'deploy',
      title: t('Deploy an app', 'App bereitstellen'),
      perms: 'orders:ocd',
      prompt: t('Deploy Uptime Kuma on VaultScope on the smallest tier that runs it.', 'Stelle Uptime Kuma auf VaultScope im kleinsten passenden Tarif bereit.'),
      does: t('search_ocd_apps → check_tier_compatibility → order_ocd_app → returns the checkout link for you to pay.', 'search_ocd_apps → check_tier_compatibility → order_ocd_app → liefert den Checkout-Link zum Bezahlen.'),
    },
    {
      id: 'troubleshoot',
      title: t('Find out why an app is down', 'Herausfinden, warum eine App ausgefallen ist'),
      perms: 'services:read ocd:read',
      prompt: t('My Nextcloud returns 502 since this morning. What is wrong?', 'Meine Nextcloud liefert seit heute Morgen 502. Was ist los?'),
      does: t('list_services → get_service → get_ocd_logs → explains the cause and the fix.', 'list_services → get_service → get_ocd_logs → erklärt Ursache und Lösung.'),
    },
    {
      id: 'env',
      title: t('Change a setting and restart', 'Einstellung ändern und neu starten'),
      perms: 'ocd:manage services:power',
      prompt: t('Set SMTP_HOST to mail.example.com on my Ghost app and restart it.', 'Setze SMTP_HOST auf mail.example.com bei meiner Ghost-App und starte sie neu.'),
      does: t('Asks you to confirm → update_ocd_env (confirm) → service_power restart.', 'Fragt nach Bestätigung → update_ocd_env (confirm) → service_power restart.'),
    },
    {
      id: 'domain',
      title: t('Connect a domain', 'Domain verbinden'),
      perms: 'ocd:read ocd:manage',
      prompt: t('Put my Ghost app on blog.example.com.', 'Bring meine Ghost-App auf blog.example.com.'),
      does: t('add_ocd_domain → tells you the TXT and CNAME records → after you add them, verify_ocd_domain.', 'add_ocd_domain → nennt TXT- und CNAME-Einträge → nach dem Anlegen verify_ocd_domain.'),
    },
    {
      id: 'costs',
      title: t('Review costs', 'Kosten prüfen'),
      perms: 'billing:read services:read',
      prompt: t('What am I paying for each month, and is anything unpaid?', 'Wofür zahle ich monatlich, und ist etwas offen?'),
      does: t('billing_overview → list_invoices → list_services → summary with unused services flagged.', 'billing_overview → list_invoices → list_services → Zusammenfassung mit markierten ungenutzten Diensten.'),
    },
    {
      id: 'ticket',
      title: t('File a ticket with evidence', 'Ticket mit Belegen anlegen'),
      perms: 'ocd:read tickets:write',
      prompt: t('Open a ticket about my Postgres app crashing and include the last log lines.', 'Eröffne ein Ticket zu meiner abstürzenden Postgres-App mit den letzten Logzeilen.'),
      does: t('get_ocd_logs → create_ticket with the log excerpt and related service.', 'get_ocd_logs → create_ticket mit Log-Auszug und zugehörigem Dienst.'),
    },
  ];
  return (
    <DocPage
      title={{ en: 'Examples', de: 'Beispiele' }}
      description={{
        en: 'Things to ask your assistant, the permissions they need, and the tools it will call.',
        de: 'Was Sie Ihren Assistenten fragen können, welche Berechtigungen das braucht und welche Tools er aufruft.',
      }}
    >
      {examples.map((e) => (
        <Section key={e.id} id={e.id} title={e.title}>
          <Split aside={<CodeBlock language="text" title={t('Ask', 'Fragen')} code={e.prompt} />}>
            <dl className="vs-doc-rows">
              <div><dt>{t('Key needs', 'Schlüssel braucht')}</dt><dd className="flex flex-wrap gap-1.5">{e.perms.split(' ').map((p) => <code key={p}>{p}</code>)}</dd></div>
              <div><dt>{t('Tools called', 'Aufgerufene Tools')}</dt><dd>{e.does}</dd></div>
            </dl>
          </Split>
        </Section>
      ))}
    </DocPage>
  );
};
