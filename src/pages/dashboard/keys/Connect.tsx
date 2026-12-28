import { useState, type ReactNode } from 'react';
import { Choice, CopyIcon } from '../../../components/dash';
import { Modal } from '../../../components/Modal';
import { Btn, To } from '../../../components/site';
import { t } from '../../../i18n/pair';
import { MCP_URL, presets, toNumber } from '../../../lib/apiKeys';
import { DISCORD_INVITE } from '../../../lib/discord';
import { DOCS_URL } from '../../../lib/docsSite';
import { useData } from '../../../lib/live';

const APPS = [['claude', 'Claude Code'], ['codex', 'Codex'], ['vscode', 'VS Code'], ['vi', 'Vi in Discord'], ['other', '']] as const;
type App = (typeof APPS)[number][0];

const asFile = (key: boolean) =>
  JSON.stringify({ mcpServers: { vaultscope: { type: 'http', url: MCP_URL, tools: ['*'], ...(key && { headers: { Authorization: 'Bearer ${VAULTSCOPE_API_KEY}' } }) } } }, null, 2);

/** How each app gets connected. The app then leads back here, where the customer decides what it may do. */
export function Connect({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [app, setApp] = useState<App>('claude');
  const { data: config } = useData<{ mcp_sign_in?: boolean }>('/storefront/config');
  /** Without it, MCP clients need a key. */
  const signIn = config?.mcp_sign_in === true;
  const name = APPS.find(([id]) => id === app)![1];

  const steps: Record<App, [text: ReactNode, command?: string][]> = {
    claude: signIn
      ? [
          [t('Enter this in a terminal:', 'Geben Sie das in einem Terminal ein:'), `claude mcp add --transport http vaultscope ${MCP_URL}`],
          [t('Then sign in. Your browser will open this site.', 'Melden Sie sich dann an. Ihr Browser öffnet diese Seite.'), 'claude mcp login vaultscope'],
        ]
      : [[t('Enter this in a terminal with your key:', 'Geben Sie das mit Ihrem Schlüssel in einem Terminal ein:'), `claude mcp add --transport http vaultscope ${MCP_URL} --header "Authorization: Bearer ${t('YOUR_KEY', 'IHR_SCHLÜSSEL')}"`]],
    codex: signIn
      ? [
          [t('Enter this in a terminal:', 'Geben Sie das in einem Terminal ein:'), `codex mcp add vaultscope --url ${MCP_URL}`],
          [t('Then sign in. Your browser will open this site.', 'Melden Sie sich dann an. Ihr Browser öffnet diese Seite.'), 'codex mcp login vaultscope'],
        ]
      : [
          [t('Add this to ~/.codex/config.toml:', 'Ergänzen Sie das in ~/.codex/config.toml:'), `[mcp_servers.vaultscope]\nurl = "${MCP_URL}"\nbearer_token_env_var = "VAULTSCOPE_API_KEY"`],
          [t('Set the environment variable VAULTSCOPE_API_KEY to your key.', 'Setzen Sie die Umgebungsvariable VAULTSCOPE_API_KEY auf Ihren Schlüssel.')],
        ],
    vscode: [
      [t('Save this as .mcp.json in your project:', 'Speichern Sie das als .mcp.json in Ihrem Projekt:'), asFile(!signIn)],
      [signIn ? t('Start the server in VS Code. Your browser will open this site.', 'Starten Sie den Server in VS Code. Ihr Browser öffnet diese Seite.') : t('Set the environment variable VAULTSCOPE_API_KEY to your key.', 'Setzen Sie die Umgebungsvariable VAULTSCOPE_API_KEY auf Ihren Schlüssel.')],
    ],
    vi: [
      [<>{t('Go to ', 'Gehen Sie auf ')}<To href={DISCORD_INVITE} className="s-link">{t('our Discord server', 'unseren Discord-Server')}</To>{t(' and type /connect.', ' und geben Sie /connect ein.')}</>],
      [t('Vi will send you a link that only you can see. It leads back here.', 'Vi schickt Ihnen einen Link, den nur Sie sehen. Er führt hierher zurück.')],
    ],
    other: [
      [t('Add a remote MCP server with this address:', 'Fügen Sie einen Remote-MCP-Server mit dieser Adresse hinzu:'), MCP_URL],
      [signIn ? t('If the app can sign in, your browser will open this site. If it can’t, create a key and enter it there as a bearer token.', 'Wenn die App sich anmelden kann, öffnet Ihr Browser diese Seite. Wenn nicht, erstellen Sie einen Schlüssel und tragen ihn dort als Bearer-Token ein.') : t('Enter your key there as a bearer token.', 'Tragen Sie Ihren Schlüssel dort als Bearer-Token ein.')],
    ],
  };
  const needsKey = app !== 'vi' && !signIn;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={t('Connect an app', 'App verbinden')}
      description={t('Then you can simply say what you want, such as “Restart my game server” or “Do I have any unpaid invoices?”.', 'Danach sagen Sie einfach, was Sie möchten, zum Beispiel „Starte meinen Gameserver neu“ oder „Ist noch eine Rechnung offen?“.')}
      footer={
        <>
          {needsKey && <Btn href={`/dashboard/api?action=new_key&permissions=${toNumber(presets()[0].may)}${name ? `&key_name=${encodeURIComponent(name)}` : ''}`}>{t('Create key', 'Schlüssel erstellen')}</Btn>}
          <Btn soft={needsKey} onClick={onClose}>{t('Done', 'Fertig')}</Btn>
        </>
      }
    >
      <Choice label="App" value={app} onChange={(id) => setApp(id as App)} items={APPS.map(([id, text]) => [id, text || t('Another app', 'Andere App')] as const)} />
      <ol className="d-todo">
        {steps[app].map(([text, command], i) => (
          <li key={`${app}${i}`}>
            <p>{text}</p>
            {command && (
              <div className={command.includes('\n') ? 'd-file' : 'd-file line'}>
                <CopyIcon text={command} what={t('the text', 'Text')} />
                <pre tabIndex={0}>{command}</pre>
              </div>
            )}
          </li>
        ))}
      </ol>
      {app !== 'vi' && <p className="s-note mt-4">{t('More apps, and everything they can do, are in the ', 'Weitere Apps und alles, was damit möglich ist, finden Sie in der ')}<To href={`${DOCS_URL}/mcp/setup`} className="s-link">{t('documentation', 'Dokumentation')}</To>{t('.', ' (auf Englisch).')}</p>}
    </Modal>
  );
}
