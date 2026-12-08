import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const McpGuide = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('MCP server — VaultScope Docs', 'MCP-Server — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('MCP server', 'MCP-Server') }]}
        title={t('Connect an AI assistant (MCP)', 'KI-Assistenten verbinden (MCP)')}
        description={t(
          'Let Claude, Cursor, or another MCP client look up VaultScope plans and apps, and optionally list and restart your own OCD apps.',
          'Lassen Sie Claude, Cursor oder einen anderen MCP-Client VaultScope-Tarife und -Apps nachschlagen und optional Ihre eigenen OCD-Apps auflisten und neu starten.',
        )}
      />

      <section id="endpoints">
        <h2>{t('Endpoints', 'Endpunkte')}</h2>
        <p>
          {t(
            'The Model Context Protocol (MCP) is a standard way for AI assistants to call outside tools. VaultScope runs a public MCP server; the code is open source under AGPL-3.0.',
            'Das Model Context Protocol (MCP) ist ein Standard, über den KI-Assistenten externe Werkzeuge aufrufen. VaultScope betreibt einen öffentlichen MCP-Server; der Code ist quelloffen unter AGPL-3.0.',
          )}
        </p>
        <DocTable label={t('MCP endpoints', 'MCP-Endpunkte')}>
          <thead>
            <tr>
              <th>{t('What', 'Was')}</th>
              <th>URL</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('Server (Streamable HTTP)', 'Server (Streamable HTTP)')}</td>
              <td>
                <code>https://mcp.vaultscope.dev/mcp</code>
              </td>
            </tr>
            <tr>
              <td>{t('Discovery manifest', 'Discovery-Manifest')}</td>
              <td>
                <code>https://mcp.vaultscope.dev/.well-known/mcp.json</code>
              </td>
            </tr>
            <tr>
              <td>{t('Source code', 'Quellcode')}</td>
              <td>
                <a href="https://github.com/VaultScope/mcp" className="vs-link" target="_blank" rel="noreferrer">
                  github.com/VaultScope/mcp
                </a>
              </td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <section id="client-setup">
        <h2>{t('Configure your client', 'Client konfigurieren')}</h2>
        <p>
          {t(
            'Catalog and app lookups need no account. To let the assistant see and control your own OCD apps, create an API key under ',
            'Katalog- und App-Abfragen brauchen kein Konto. Damit der Assistent Ihre eigenen OCD-Apps sehen und steuern kann, erstellen Sie unter ',
          )}
          <Link to={path('/dashboard/api')} className="vs-link">
            Dashboard → API
          </Link>
          {t(' with the ', ' einen API-Schlüssel mit dem Bereich ')}
          <strong>Services &amp; OCD</strong>
          {t(' scope, or ', ', oder ')}
          <strong>Read Only</strong>
          {t(
            ' if it should only look. Keys start with ',
            ', wenn er nur lesen soll. Schlüssel beginnen mit ',
          )}
          <code>vs_live_</code>.
        </p>
        <CodeBlock
          title={t('MCP client configuration', 'MCP-Client-Konfiguration')}
          variants={[
            {
              label: t('Hosted (HTTP)', 'Gehostet (HTTP)'),
              language: 'json',
              code: `{
  "mcpServers": {
    "vaultscope": {
      "url": "https://mcp.vaultscope.dev/mcp",
      "headers": {
        "Authorization": "Bearer vs_live_YOUR_KEY"
      }
    }
  }
}`,
            },
            {
              label: t('Local (stdio)', 'Lokal (stdio)'),
              language: 'bash',
              code: `git clone https://github.com/VaultScope/mcp.git
cd mcp
npm install && npm run build

VAULTSCOPE_TOKEN="vs_live_YOUR_KEY" node dist/cli.js`,
            },
          ]}
        />
        <p>
          {t('Leave out the ', 'Lassen Sie den ')}
          <code>Authorization</code>
          {t(' header (or ', '-Header (bzw. ')}
          <code>VAULTSCOPE_TOKEN</code>
          {t(') to use only the public tools. The local version talks to ', ') weg, um nur die öffentlichen Tools zu nutzen. Die lokale Version spricht mit ')}
          <code>https://api.vaultscope.de/api</code>
          {t(' unless you set ', ', außer Sie setzen ')}
          <code>VAULTSCOPE_API_URL</code>.
        </p>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t(
            'ask your assistant “Which VaultScope plans are available?”. It should call vaultscope_list_products. With a key, “List my OCD apps” calls vaultscope_my_ocd_instances.',
            'fragen Sie Ihren Assistenten „Welche VaultScope-Tarife gibt es?“. Er sollte vaultscope_list_products aufrufen. Mit Schlüssel ruft „Liste meine OCD-Apps auf“ vaultscope_my_ocd_instances auf.',
          )}
        </p>
        <Callout type="info" title={t('What the server keeps', 'Was der Server speichert')}>
          {t(
            'Nothing. The hosted server forwards your key to the VaultScope API with each request and does not store keys or sessions. Revoke the key under Dashboard → API at any time.',
            'Nichts. Der gehostete Server leitet Ihren Schlüssel bei jeder Anfrage an die VaultScope-API weiter und speichert weder Schlüssel noch Sitzungen. Widerrufen Sie den Schlüssel jederzeit unter Dashboard → API.',
          )}
        </Callout>
      </section>

      <section id="available-tools">
        <h2>{t('Tools and resources', 'Tools und Ressourcen')}</h2>
        <DocTable label={t('MCP tools', 'MCP-Tools')}>
          <thead>
            <tr>
              <th>Tool</th>
              <th>{t('Needs key', 'Schlüssel nötig')}</th>
              <th>{t('What it does', 'Was es tut')}</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['vaultscope_list_products', false, t('Current plans with specs and EUR prices.', 'Aktuelle Tarife mit Spezifikationen und EUR-Preisen.')],
              ['vaultscope_search_ocd_apps', false, t('Search OCD apps by keyword, category, or minimum plan.', 'OCD-Apps nach Stichwort, Kategorie oder Mindesttarif suchen.')],
              ['vaultscope_check_tier_compatibility', false, t('Check whether an app fits a plan: CPU, memory, disk, license.', 'Prüfen, ob eine App zu einem Tarif passt: CPU, Speicher, Platte, Lizenz.')],
              ['vaultscope_get_platform_info', false, t('Short platform facts: overview, OCD, pricing, domains, MCP, compliance.', 'Kurze Plattform-Infos: Überblick, OCD, Preise, Domains, MCP, Compliance.')],
              ['vaultscope_my_ocd_instances', true, t('List your OCD apps and their addresses.', 'Ihre OCD-Apps und deren Adressen auflisten.')],
              ['vaultscope_manage_ocd_power', true, t('Start, stop, or restart one of your OCD apps.', 'Eine Ihrer OCD-Apps starten, stoppen oder neu starten.')],
              ['vaultscope_list_my_domains', true, t('Your subdomains, custom domains, and domain allowance.', 'Ihre Subdomains, eigenen Domains und Ihr Domain-Kontingent.')],
            ].map(([name, auth, what]) => (
              <tr key={name as string}>
                <td>
                  <code>{name as string}</code>
                </td>
                <td>{auth ? t('Yes', 'Ja') : t('No', 'Nein')}</td>
                <td className="min-w-[16rem]">{what as string}</td>
              </tr>
            ))}
          </tbody>
        </DocTable>
        <p>
          {t('Read-only resources: ', 'Schreibgeschützte Ressourcen: ')}
          <code>vaultscope://catalog/products</code>, <code>vaultscope://ocd/templates</code>
          {t(', and ', ' und ')}
          <code>vaultscope://docs/overview</code>
          {t('. One prompt, ', '. Ein Prompt, ')}
          <code>recommend-ocd-stack</code>
          {t(', guides the assistant through choosing apps and a plan.', ', führt den Assistenten durch die Wahl von Apps und Tarif.')}
        </p>
        <p>
          {t('Running the MCP server yourself? See ', 'Sie betreiben den MCP-Server selbst? Siehe ')}
          <Link to={path('/docs/systems/mcp')} className="vs-link">
            {t('MCP architecture', 'MCP-Architektur')}
          </Link>{' '}
          {t('(English).', '(Englisch).')}
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
