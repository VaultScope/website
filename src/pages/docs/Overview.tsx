import { Link } from 'react-router-dom';
import { DocPage, LinkCards, Section } from './components/DocPage';
import { DocTable } from './components/DocTable';
import { DOCS_NAV } from './docsNav';
import { openDocsSearch } from './search/searchEvents';
import { useDocsLocale } from './useDocsLocale';

export const DocsOverview = () => {
  const { de, t, path } = useDocsLocale();
  const label = (l: { en: string; de: string }) => (de ? l.de : l.en);

  const tasks = [
    {
      to: '/docs/getting-started/account',
      title: t('Create an account', 'Konto anlegen'),
      text: t('Register, verify your email and sign in.', 'Registrieren, E-Mail bestätigen und anmelden.'),
    },
    {
      to: '/docs/ocd/deploy',
      title: t('Deploy an app', 'App bereitstellen'),
      text: t('Run a catalog app or your own Compose file.', 'Katalog-App oder eigene Compose-Datei betreiben.'),
    },
    {
      to: '/docs/storage',
      title: t('Connect to SFTP storage', 'Mit SFTP-Speicher verbinden'),
      text: t('Host, port 2022 and ready-to-copy commands.', 'Host, Port 2022 und kopierfertige Befehle.'),
    },
    {
      to: '/docs/api/keys',
      title: t('Create an API key', 'API-Schlüssel erstellen'),
      text: t('With only the permissions it needs.', 'Nur mit den nötigen Berechtigungen.'),
    },
    {
      to: '/docs/mcp/connect',
      title: t('Connect an AI assistant', 'KI-Assistenten verbinden'),
      text: t('Claude, Cursor, VS Code and other MCP clients.', 'Claude, Cursor, VS Code und andere MCP-Clients.'),
    },
    {
      to: '/docs/ocd/domains',
      title: t('Add a domain', 'Domain hinzufügen'),
      text: t('Free *.vaultscope.dev or your own domain with HTTPS.', 'Kostenlos *.vaultscope.dev oder eigene Domain mit HTTPS.'),
    },
    {
      to: '/docs/billing',
      title: t('Pay or download an invoice', 'Rechnung bezahlen oder laden'),
      text: t('Open balance, PDFs and renewals.', 'Offener Betrag, PDFs und Verlängerungen.'),
    },
    {
      to: '/docs/troubleshooting',
      title: t('Fix a problem', 'Problem lösen'),
      text: t('Sign-in, domains, SFTP, servers and API keys.', 'Anmeldung, Domains, SFTP, Server und API-Schlüssel.'),
    },
  ];

  return (
    <DocPage
      title={{ en: 'VaultScope documentation', de: 'VaultScope-Dokumentation' }}
      description={{
        en: 'How to order and run VaultScope services, and how to automate them with the REST API and AI assistants over MCP.',
        de: 'Wie Sie VaultScope-Dienste bestellen und betreiben und sie mit der REST-API und KI-Assistenten über MCP automatisieren.',
      }}
    >
      <Section id="common-tasks" title={t('Common tasks', 'Häufige Aufgaben')}>
        <p className="mt-3">
          {t('Looking for something specific? ', 'Suchen Sie etwas Bestimmtes? ')}
          <button type="button" onClick={openDocsSearch} className="vs-link cursor-pointer">
            {t('Search the docs', 'Dokumentation durchsuchen')}
          </button>{' '}
          {t('or press ', 'oder drücken Sie ')}
          <kbd>Ctrl K</kbd>.
        </p>
        <LinkCards items={tasks} label={t('Common tasks', 'Häufige Aufgaben')} />
      </Section>

      <Section id="sections" title={t('All sections', 'Alle Bereiche')}>
        <div className="vs-doc-cards not-prose" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(18rem, 1fr))' }}>
          {DOCS_NAV.map((group) => (
            <div key={group.id} className="vs-doc-card" style={{ gap: '0.5rem' }}>
              <span className="vs-doc-card-title">{label(group.label)}</span>
              <ul className="space-y-1">
                {group.items
                  .filter((i) => i.path !== '/docs')
                  .map((i) => (
                    <li key={i.path}>
                      <Link to={path(i.path)} className="vs-link text-[0.9375rem]">
                        {label(i.label)}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section id="connection-details" title={t('Connection details', 'Verbindungsdaten')}>
        <p className="mt-3">
          {t(
            'The hostnames and ports you need most. Usernames, passwords and server IPs are on the dashboard page listed for each service.',
            'Die Hostnamen und Ports, die Sie am häufigsten brauchen. Benutzernamen, Passwörter und Server-IPs stehen auf der jeweils genannten Dashboard-Seite.',
          )}
        </p>
        <DocTable label={t('Connection details by service', 'Verbindungsdaten nach Dienst')}>
          <thead>
            <tr>
              <th>{t('Service', 'Dienst')}</th>
              <th>Host</th>
              <th>{t('Port / protocol', 'Port / Protokoll')}</th>
              <th>{t('Credentials', 'Zugangsdaten')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('SFTP storage', 'SFTP-Speicher')}</td>
              <td><code>sftp.vaultscope.de</code></td>
              <td><code>2022</code> SFTP</td>
              <td><Link to={path('/dashboard/sftp')} className="vs-link">/dashboard/sftp</Link></td>
            </tr>
            <tr>
              <td>{t('SFTP web client', 'SFTP-Web-Client')}</td>
              <td><code>sftp.vaultscope.de/web/client</code></td>
              <td>443 HTTPS</td>
              <td>{t('Same as SFTP', 'Wie bei SFTP')}</td>
            </tr>
            <tr>
              <td>{t('OCD panel', 'OCD-Panel')}</td>
              <td><code>ocd.vaultscope.de</code></td>
              <td>443 HTTPS</td>
              <td><Link to={path('/dashboard/odp')} className="vs-link">/dashboard/odp</Link></td>
            </tr>
            <tr>
              <td>{t('OCD app subdomains', 'OCD-App-Subdomains')}</td>
              <td><code>*.vaultscope.dev</code></td>
              <td>443 HTTPS</td>
              <td>{t('Domains & Routing tab of the app', 'Reiter „Domains & Routing“ der App')}</td>
            </tr>
            <tr>
              <td>{t('Cloud VPS, dedicated', 'Cloud VPS, dediziert')}</td>
              <td>{t('Your server’s IPv4', 'IPv4 Ihres Servers')}</td>
              <td><code>22</code> SSH</td>
              <td>
                <Link to={path('/dashboard/vps')} className="vs-link">/dashboard/vps</Link>,{' '}
                <Link to={path('/dashboard/ds')} className="vs-link">/dashboard/ds</Link>
              </td>
            </tr>
            <tr>
              <td>REST API</td>
              <td><code>https://api.vaultscope.de/api</code></td>
              <td>443 HTTPS</td>
              <td><Link to={path('/dashboard/api')} className="vs-link">{t('API key', 'API-Schlüssel')}</Link></td>
            </tr>
            <tr>
              <td>{t('MCP server', 'MCP-Server')}</td>
              <td><code>https://mcp.vaultscope.dev/mcp</code></td>
              <td>Streamable HTTP</td>
              <td>{t('API key (optional for public tools)', 'API-Schlüssel (für öffentliche Tools optional)')}</td>
            </tr>
            <tr>
              <td>{t('Service status', 'Dienststatus')}</td>
              <td><code>status.vaultscope.de</code></td>
              <td>443 HTTPS</td>
              <td>{t('Public', 'Öffentlich')}</td>
            </tr>
          </tbody>
        </DocTable>
      </Section>
    </DocPage>
  );
};
