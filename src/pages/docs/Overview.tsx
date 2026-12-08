import { Link } from 'react-router-dom';
import { DocHeader } from './components/DocHeader';
import { DocPagination } from './components/DocPagination';
import { DocTable } from './components/DocTable';
import { CUSTOMER_NAV } from './docsNav';
import { useDocsLocale, useDocsTitle } from './useDocsLocale';

/**
 * Old in-page anchors from the previous overview, kept as targets on the matching map row
 * so existing deep links still land on the right topic.
 */
const LEGACY_ROW_ANCHORS: Record<string, string> = {
  '/docs/customer/getting-started': 'user-login',
  '/docs/customer/ocd': 'ocd-overview',
  '/docs/customer/sftp': 'sftp-overview',
  '/docs/customer/mcp': 'mcp-integration',
};

export const DocsOverview = () => {
  const { de, t, path } = useDocsLocale();
  useDocsTitle('Documentation Overview — VaultScope', 'Dokumentation — VaultScope');
  const label = (l: { en: string; de: string }) => (de ? l.de : l.en);

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Overview', 'Überblick') }]}
        title={t('VaultScope Documentation', 'VaultScope-Dokumentation')}
        description={t(
          'Guides for ordering and running VaultScope services, plus the reference for our API and the systems behind it.',
          'Anleitungen zum Bestellen und Betreiben von VaultScope-Diensten sowie die Referenz zu unserer API und den Systemen dahinter.',
        )}
      />

      <section id="welcome" className="scroll-mt-28">
        <h2>{t('Find a guide', 'Anleitung finden')}</h2>
        <p className="mt-3">
          {t('New to VaultScope? Start with ', 'Neu bei VaultScope? Beginnen Sie mit ')}
          <Link to={path('/docs/customer/getting-started')} className="vs-link">
            {t('Get started', 'Loslegen')}
          </Link>
          {t(
            '. It shows which services you can order today and walks you through creating an account. To jump straight to a topic, press ',
            '. Dort sehen Sie, welche Dienste aktuell bestellbar sind, und richten Ihr Konto ein. Um direkt zu einem Thema zu springen, drücken Sie ',
          )}
          <kbd>Ctrl K</kbd>
          {t(' or ', ' oder ')}
          <kbd>/</kbd>.
        </p>

        <div className="mt-8 space-y-8">
          {CUSTOMER_NAV.map((group) => {
            const items = group.items.filter((i) => i.path !== '/docs');
            if (!items.length) return null;
            return (
              <div key={group.id}>
                <h3 className="text-[0.9375rem]">{label(group.label)}</h3>
                <dl className="vs-doc-rows mt-2">
                  {items.map((item) => (
                    <div key={item.path} id={LEGACY_ROW_ANCHORS[item.path]}>
                      <dt>
                        <Link to={path(item.path)} className="vs-link">
                          {label(item.label)}
                        </Link>
                      </dt>
                      {item.summary && <dd>{label(item.summary)}</dd>}
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>

        <p className="mt-8">
          {t('Self-hosting VaultScope or integrating with the API? See ', 'Sie betreiben VaultScope selbst oder nutzen die API? Siehe ')}
          <Link to={path('/docs/systems')} className="vs-link">
            {t('Systems & API', 'Systeme & API')}
          </Link>{' '}
          {t('(English only).', '(nur auf Englisch).')}
        </p>
      </section>

      <section id="connection-details" className="mt-14 scroll-mt-28">
        <h2>{t('Connection details', 'Verbindungsdaten')}</h2>
        <p className="mt-3">
          {t(
            'Hostnames and ports you will need most often. Usernames, passwords, and server IPs are shown in the dashboard page listed for each service.',
            'Die Hostnamen und Ports, die Sie am häufigsten brauchen. Benutzernamen, Passwörter und Server-IPs finden Sie auf der jeweils genannten Dashboard-Seite.',
          )}
        </p>
        <DocTable label={t('Connection details by service', 'Verbindungsdaten nach Dienst')}>
          <thead>
            <tr>
              <th>{t('Service', 'Dienst')}</th>
              <th>{t('Host', 'Host')}</th>
              <th>{t('Port / protocol', 'Port / Protokoll')}</th>
              <th>{t('Credentials in', 'Zugangsdaten unter')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('SFTP Storage', 'SFTP-Speicher')}</td>
              <td>
                <code>sftp.vaultscope.de</code>
              </td>
              <td>
                <code>2022</code> SFTP
              </td>
              <td>
                <Link to={path('/dashboard/sftp')} className="vs-link">
                  /dashboard/sftp
                </Link>
              </td>
            </tr>
            <tr>
              <td>{t('SFTP web client', 'SFTP-Web-Client')}</td>
              <td>
                <a href="https://sftp.vaultscope.de/web/client" className="vs-link" target="_blank" rel="noreferrer">
                  sftp.vaultscope.de/web/client
                </a>
              </td>
              <td>443 HTTPS</td>
              <td>
                {t('Same as SFTP', 'Wie bei SFTP')}
              </td>
            </tr>
            <tr>
              <td>{t('One-Click Deploy (OCD)', 'One-Click Deploy (OCD)')}</td>
              <td>
                <code>ocd.vaultscope.de</code>
              </td>
              <td>443 HTTPS</td>
              <td>
                <Link to={path('/dashboard/odp')} className="vs-link">
                  /dashboard/odp
                </Link>
              </td>
            </tr>
            <tr>
              <td>{t('OCD app subdomains', 'OCD-App-Subdomains')}</td>
              <td>
                <code>*.vaultscope.dev</code>
              </td>
              <td>443 HTTPS</td>
              <td>{t('Domains tab of the app', 'Reiter „Domains“ der App')}</td>
            </tr>
            <tr>
              <td>{t('Cloud VPS, Dedicated', 'Cloud VPS, Dedizierte Server')}</td>
              <td>{t('Your server’s IPv4', 'IPv4 Ihres Servers')}</td>
              <td>
                <code>22</code> SSH
              </td>
              <td>
                <Link to={path('/dashboard/vps')} className="vs-link">
                  /dashboard/vps
                </Link>
                {', '}
                <Link to={path('/dashboard/ds')} className="vs-link">
                  /dashboard/ds
                </Link>
              </td>
            </tr>
            <tr>
              <td>{t('MCP server', 'MCP-Server')}</td>
              <td>
                <code>https://mcp.vaultscope.dev/mcp</code>
              </td>
              <td>Streamable HTTP</td>
              <td>{t('Optional bearer token', 'Optionales Bearer-Token')}</td>
            </tr>
            <tr>
              <td>{t('Service status', 'Dienststatus')}</td>
              <td>
                <a href="https://status.vaultscope.de/status/vs" className="vs-link" target="_blank" rel="noreferrer">
                  status.vaultscope.de
                </a>
              </td>
              <td>443 HTTPS</td>
              <td>{t('Public', 'Öffentlich')}</td>
            </tr>
          </tbody>
        </DocTable>
      </section>

      <DocPagination />
    </article>
  );
};
