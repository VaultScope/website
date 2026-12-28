import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '../../i18n/pair';
import { hideSteps, useFirstSteps } from '../../lib/firstSteps';
import { useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { serverPath } from '../../lib/server';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { backupPath, type BackupList } from './Backups';
import { CopyIcon, Panel } from './index';

export interface Step {
  id: string;
  title: string;
  text: ReactNode;
  /** Not given where nobody can tell from here whether it was done. */
  done?: boolean;
  act?: ReactNode;
}

type Maybe = Step | false | null | undefined;

/** A short list for someone new. It goes once everything in it is done, or when it is hidden. */
export function Steps({ items, service, title, className }: { items: Maybe[]; service?: string; title: string; className?: string }) {
  const { error: failed } = useToast();
  const steps = items.filter((step): step is Step => !!step);
  if (steps.every((step) => step.done)) return null;
  const hide = () => hideSteps(service).catch((e) => failed(problem(e, t('The list could not be hidden.', 'Die Liste konnte nicht ausgeblendet werden.'))));
  // Our team is looking, and must not hide anything for the customer.
  const support = localStorage.getItem('vs_impersonating') === 'true';
  return (
    <Panel title={title} className={`d-start-list ${className ?? ''}`} side={!support && <button type="button" className="d-hide" onClick={() => void hide()}>{t('Hide', 'Ausblenden')}</button>}>
      <ul className="d-lines d-first">
        {steps.map((step) => (
          <li key={step.id} data-done={step.done || undefined}>
            <i aria-hidden="true">{step.done && <Check />}</i>
            <div>
              <b>{step.title}</b>
              {step.done ? <span className="sr-only">{t('Done', 'Erledigt')}</span> : <small>{step.text}</small>}
            </div>
            {!step.done && step.act}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const LIST = () => t('First steps', 'Erste Schritte');

/** For a new account, on the page with all services. */
export function AccountSteps({ className }: { className?: string }) {
  const account = useFirstSteps()?.account;
  if (!account) return null;
  return (
    <Steps
      title={LIST()}
      className={className}
      items={[
        { id: 'service', done: account.service, title: t('Order your first service', 'Ersten Dienst bestellen'), text: t('Choose what you want to run above.', 'Wählen Sie oben, was Sie betreiben möchten.') },
        {
          id: 'secured',
          done: account.secured,
          title: t('Protect your account', 'Konto absichern'),
          text: t('With a passkey you sign in by fingerprint, face or PIN. Or add a code from an app to your password.', 'Mit einem Passkey melden Sie sich per Fingerabdruck, Gesichtserkennung oder PIN an. Oder Sie ergänzen Ihr Passwort um einen Code aus einer App.'),
          act: <Btn small soft href="/dashboard/profile/mfa">{t('Set up', 'Einrichten')}</Btn>,
        },
        {
          id: 'app',
          done: account.app,
          title: t('Connect Claude Code or Vi (optional)', 'Claude Code oder Vi verbinden (optional)'),
          text: t('Manage your services from your editor, or in Discord with our bot Vi. You decide what they can do.', 'Verwalten Sie Ihre Dienste aus dem Editor oder in Discord mit unserem Bot Vi. Sie legen fest, was sie dürfen.'),
          act: <Btn small soft href="https://docs.vaultscope.de/mcp/setup/">{t('How it works', 'So geht’s')}</Btn>,
        },
        account.discord !== undefined && {
          id: 'discord',
          done: account.discord,
          title: t('Link Discord (optional)', 'Discord verknüpfen (optional)'),
          text: t('You’ll get the customer role on our Discord server.', 'Sie erhalten auf unserem Discord-Server die Rolle für Kunden.'),
          act: <Btn small soft href="/dashboard/profile">{t('Link', 'Verknüpfen')}</Btn>,
        },
      ]}
    />
  );
}

const RUNTIMES = new Set(['nodejs', 'python', 'rust', 'go', 'java', 'bun', 'deno', 'dart', 'elixir', 'luvit']);

interface AppProps {
  id: string;
  slug?: string | null;
  game: boolean;
  database: boolean;
  /** Where a browser or a game reaches it. */
  address: string;
  panel: string;
  go: (tab: 'backups' | 'domains' | 'settings') => void;
}

/** For the first app and the first game server. */
export function AppSteps(props: AppProps) {
  return useFirstSteps()?.services.includes(props.id) ? <ForApp {...props} /> : null;
}

function ForApp({ id, slug, game, database, address, panel, go }: AppProps) {
  const { data: backups } = useData<BackupList>(backupPath(id));
  const web = !game && !database;
  const { data: names } = useData<{ domains?: { domain_type: string }[] }>(web ? `/storefront/ocd/domains?service_id=${id}` : null);
  return (
    <Steps
      service={id}
      title={LIST()}
      className="mb-2.5"
      items={[
        game && !!address && {
          id: 'join',
          title: t('Join your server', 'Server beitreten'),
          text: t(`Enter ${address} in the game.`, `Geben Sie im Spiel ${address} ein.`),
          act: <CopyIcon text={address} what={t('the address', 'Adresse')} />,
        },
        game && {
          id: 'settings',
          title: t('Customise your server', 'Server anpassen'),
          text: t('Name, player count, password and more.', 'Name, Spielerzahl, Passwort und mehr.'),
          act: <Btn small soft onClick={() => go('settings')}>{t('Settings', 'Einstellungen')}</Btn>,
        },
        database && { id: 'connect', title: t('Connect your program', 'Programm verbinden'), text: t('The address, user and password are shown below under Details.', 'Adresse, Benutzer und Passwort finden Sie weiter unten bei den Details.') },
        web && RUNTIMES.has(slug ?? '') && {
          id: 'code',
          title: t('Upload your code', 'Code hochladen'),
          text: t('In the OCD panel under Files, or via SFTP. Then restart the app.', 'Im OCD-Panel unter „Files“ oder per SFTP. Starten Sie die App danach neu.'),
          act: <Btn small soft href={panel}>{t('Open the panel', 'Panel öffnen')}</Btn>,
        },
        web && !RUNTIMES.has(slug ?? '') && !!address && {
          id: 'open',
          title: t('Open it and set up your login', 'Öffnen und Zugang einrichten'),
          text: t('Do this right away: with many apps, the first visitor creates the administrator account.', 'Am besten sofort: Bei vielen Apps legt der erste Besucher das Administratorkonto an.'),
          act: <Btn small soft href={`https://${address}`}>{t('Open', 'Öffnen')}</Btn>,
        },
        !!backups?.daily && !backups.unavailable && {
          id: 'backups',
          done: backups.daily.on,
          title: t('Turn on nightly backups', 'Nächtliche Backups einschalten'),
          text: t('They are included in the price.', 'Sie sind im Preis enthalten.'),
          act: <Btn small soft onClick={() => go('backups')}>Backups</Btn>,
        },
        web && !!names?.domains && {
          id: 'domain',
          done: names.domains.some((d) => d.domain_type === 'custom_domain'),
          title: t('Use your own domain (optional)', 'Eigene Domain nutzen (optional)'),
          text: t('This needs the Domain Add-On, which costs extra.', 'Dafür brauchen Sie das Domain-Add-on, das extra kostet.'),
          act: <Btn small soft onClick={() => go('domains')}>Domains</Btn>,
        },
      ]}
    />
  );
}

interface ServerProps {
  id: string;
  address: string;
  windows: boolean;
  /** It has snapshots, which not every server does. */
  snapshots: boolean;
  onSnapshots: () => void;
}

/** For the first VPS and the first dedicated server. */
export function ServerSteps(props: ServerProps) {
  return useFirstSteps()?.services.includes(props.id) ? <ForServer {...props} /> : null;
}

function ForServer({ id, address, windows, snapshots, onSnapshots }: ServerProps) {
  const { data } = useData<{ snapshots?: unknown[]; limit?: number }>(snapshots ? `${serverPath(id)}/snapshots` : null);
  if (!address) return null;
  const copyKey = `ssh-copy-id root@${address}`;
  return (
    <Steps
      service={id}
      title={LIST()}
      className="mb-2.5"
      items={[
        {
          id: 'connect',
          title: t('Sign in', 'Anmelden'),
          text: windows
            ? t('Via remote desktop. The address, user and password are shown below under Connect.', 'Per Remotedesktop. Adresse, Benutzer und Passwort finden Sie weiter unten bei „Verbinden“.')
            : t('Via SSH. The command, user and password are shown below under Connect.', 'Per SSH. Befehl, Benutzer und Passwort finden Sie weiter unten bei „Verbinden“.'),
        },
        !windows && {
          id: 'key',
          title: t('Use an SSH key instead of the password', 'SSH-Schlüssel statt Passwort nutzen'),
          text: <>{t('On your computer, with Linux or macOS: ', 'Auf Ihrem Computer mit Linux oder macOS: ')}<span className="d-code">{copyKey}</span></>,
          act: <CopyIcon text={copyKey} what={t('the command', 'Befehl')} />,
        },
        !!data?.limit && {
          id: 'snapshot',
          done: !!data.snapshots?.length,
          title: t('Take a snapshot once it is set up', 'Nach dem Einrichten einen Snapshot erstellen'),
          text: t('It restores the whole server to that point if something goes wrong.', 'Geht etwas schief, setzen Sie den ganzen Server auf diesen Stand zurück.'),
          act: <Btn small soft onClick={onSnapshots}>Snapshots</Btn>,
        },
      ]}
    />
  );
}

/** For the first storage. */
export function StorageSteps({ id, used, keys }: { id: string; used: boolean; keys: boolean }) {
  if (!useFirstSteps()?.services.includes(id)) return null;
  return (
    <Steps
      service={id}
      title={LIST()}
      className="mb-2.5"
      items={[
        { id: 'connect', done: used, title: t('Sign in for the first time', 'Zum ersten Mal anmelden'), text: t('In the browser via “Open files”, or with a program. Your credentials are shown below.', 'Im Browser über „Dateien öffnen“ oder mit einem Programm. Die Zugangsdaten finden Sie weiter unten.') },
        { id: 'key', done: keys, title: t('Add an SSH key (optional)', 'SSH-Schlüssel hinterlegen (optional)'), text: t('This lets programs access the storage without a password, for example for nightly backups.', 'Damit greifen Programme ohne Passwort auf den Speicher zu, zum Beispiel für nächtliche Backups.') },
      ]}
    />
  );
}
