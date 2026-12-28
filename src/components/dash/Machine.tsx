import { useId, useState, type ReactNode } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { prefixOf, serverPath, type Server } from '../../lib/server';
import type { Service } from '../../lib/services';
import { ConfirmModal, Modal, Retype, retyped } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Ask } from './Ask';
import { Firewall } from './Firewall';
import { CopyIcon, Def, Defs, Many, Panel, Wait } from './index';
import { KEYS, type SshKey } from './Keys';
import { Plan } from './Plan';

interface Login {
  username: string;
  /** Missing where only the chosen SSH keys open it. */
  password?: string | null;
}
interface Named {
  id: string;
  name: string;
}
interface Images {
  systems: Named[];
  /** Installation images that can be put into the drive. */
  isos: Named[];
}

interface Props {
  service: Service;
  name: string;
  server?: Server;
  plan: ReactNode;
  /** Something is being done to the server, so nothing else can be. */
  busy: boolean;
  onCancelled: () => void;
}

const askSupport = (s: Service) => `/dashboard/support/new?service=${encodeURIComponent(s.id)}`;

/** What can be changed about a VPS or a dedicated server. */
export function Machine({ service: s, name, server, plan, busy, onCancelled }: Props) {
  const can = new Set(server?.can ?? []);
  const byHand = server?.unavailable === 'not_connected';
  const names = can.has('reverse_dns') && !!server?.addresses.length;
  return (
    <div className="d-two">
      <div className="d-panels">
        {!server ? (
          <Panel title="System"><Wait rows={3} what={t('Loading settings', 'Die Einstellungen werden geladen')} /></Panel>
        ) : byHand ? (
          <Panel
            title={t('Restart or reinstall', 'Neu starten oder neu installieren')}
            text={t('Our team handles this for you. Let us know what should happen and when.', 'Das übernimmt unser Team für Sie. Schreiben Sie uns, was wann passieren soll.')}
            side={<Btn small soft href={askSupport(s)}>{t('Contact support', 'Support kontaktieren')}</Btn>}
          />
        ) : (
          <System service={s} name={name} server={server} busy={busy} />
        )}
        {names && <Names id={s.id} server={server!} />}
        {can.has('firewall') && <Firewall service={s} name={name} console={can.has('usage')} />}
      </div>
      <div className="d-panels">
        <Plan service={s} name={name} plan={plan} onCancelled={onCancelled} />
      </div>
    </div>
  );
}

/** Asks the server's data centre to do something, and shows right away what it does. */
function useDoing(id: string) {
  const { success, error: failed } = useToast();
  const [busy, setBusy] = useState('');
  const run = async <T,>(what: string, work: () => Promise<T>, said?: string): Promise<T | undefined> => {
    setBusy(what);
    try {
      const answer = await work();
      await load(serverPath(id)).catch(() => {});
      if (said) success(said);
      return answer;
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy('');
    }
  };
  return { busy, run };
}

/* ── The system on it ──────────────────────────────────────────────────────── */

function System({ service: s, name, server, busy: working }: { service: Service; name: string; server: Server; busy: boolean }) {
  const can = new Set(server.can);
  const { busy, run } = useDoing(s.id);
  const [asking, setAsking] = useState<'password' | 'rescue' | 'own' | 'iso' | 'reinstall' | null>(null);
  const [shown, setShown] = useState<{ title: string; text: string; login: Login } | null>(null);
  const path = serverPath(s.id);
  const { data: saved } = useData<SshKey[]>(asking === 'rescue' ? KEYS : null);
  const [keys, setKeys] = useState<string[]>([]);
  const close = () => setAsking(null);
  const blocked = working || !!busy;
  const cloud = can.has('usage');

  const password = async () => {
    const login = await run('password', () => api.post<Login>(`${path}/root-password`, {}));
    if (!login) return;
    close();
    setShown({ title: t('New root password', 'Neues Root-Passwort'), text: t('It works immediately. You can also find it in the overview under “Connect”.', 'Es gilt ab sofort. Sie finden es auch in der Übersicht unter „Verbinden“.'), login });
  };
  const rescue = async () => {
    const login = await run('rescue', () => api.post<Login>(`${path}/rescue`, { ssh_key_ids: keys }));
    if (!login) return;
    close();
    setShown({
      title: t('The rescue system is starting', 'Das Rescue-System startet'),
      text: !login.password
        ? t('In about a minute you can sign in via SSH at the same address, with the key you selected.', 'In etwa einer Minute können Sie sich per SSH unter derselben Adresse anmelden, mit dem gewählten Schlüssel.')
        : t('In about a minute you can sign in via SSH at the same address. This password only works in the rescue system and will not be shown again.', 'In etwa einer Minute können Sie sich per SSH unter derselben Adresse anmelden. Dieses Passwort gilt nur im Rescue-System und wird nicht noch einmal angezeigt.'),
      login,
    });
  };

  const lines: { id: string; title: string; text: ReactNode; act: ReactNode }[] = [];
  if (cloud) {
    lines.push({
      id: 'password',
      title: t('Root password', 'Root-Passwort'),
      text: can.has('root_password') ? t('Sets a new one without a restart. The old one stops working.', 'Setzt ohne Neustart ein neues. Das alte gilt dann nicht mehr.') : t('Can be set while the server is running.', 'Lässt sich setzen, während der Server läuft.'),
      act: <Btn small soft disabled={blocked || !can.has('root_password')} onClick={() => setAsking('password')}>{t('Reset password', 'Passwort zurücksetzen')}</Btn>,
    });
  }
  if (can.has('rescue')) {
    lines.push({
      id: 'rescue',
      title: t('Rescue system', 'Rescue-System'),
      text: server.rescue ? t('It is running now. Restart the server to boot back into your own system.', 'Es läuft gerade. Starten Sie den Server neu, um wieder in Ihr eigenes System zu gelangen.') : t('A minimal Linux system that boots instead of yours, to repair a system that no longer starts.', 'Ein kleines Linux, das statt Ihres Systems startet, zum Beispiel wenn dieses nicht mehr bootet.'),
      act: server.rescue ? <Btn small soft disabled={blocked} onClick={() => setAsking('own')}>{t('Start my own system', 'Eigenes System starten')}</Btn> : <Btn small soft disabled={blocked} onClick={() => setAsking('rescue')}>{t('Start', 'Starten')}</Btn>,
    });
  }
  if (can.has('iso')) {
    lines.push({
      id: 'iso',
      title: t('ISO image', 'ISO-Image'),
      text: server.iso ? t(`“${server.iso}” is mounted. The server will boot from it on the next restart.`, `„${server.iso}“ liegt im Laufwerk. Beim nächsten Neustart startet der Server davon.`) : t('An installation disc for a system that is not in our list.', 'Eine Installations-CD für ein System, das nicht in unserer Liste steht.'),
      act: server.iso ? (
        <Btn small soft disabled={blocked} onClick={() => void run('iso', () => api.put(`${path}/iso`, { iso: null }), t('The drive is empty again.', 'Das Laufwerk ist wieder leer.'))}>{t('Unmount', 'Auswerfen')}</Btn>
      ) : (
        <Btn small soft disabled={blocked} onClick={() => setAsking('iso')}>{t('Select', 'Auswählen')}</Btn>
      ),
    });
  }
  if (can.has('reinstall')) {
    lines.push({
      id: 'reinstall',
      title: t('Reinstall', 'Neu installieren'),
      text: t('Deletes everything on the server and installs a fresh system.', 'Löscht alles auf dem Server und installiert ein frisches System.'),
      act: <button type="button" className="vs-btn-secondary s-btn small" data-danger disabled={blocked} onClick={() => setAsking('reinstall')}>{t('Reinstall', 'Neu installieren')}</button>,
    });
  }

  return (
    <Panel title="System">
      {lines.length ? (
        <ul className="d-lines">
          {lines.map((line) => (
            <li key={line.id}>
              <div>
                <b>{line.title}</b>
                <small>{line.text}</small>
              </div>
              {line.act}
            </li>
          ))}
        </ul>
      ) : (
        <p className="s-dim">{t('The data centre isn’t responding right now. Try again in a moment.', 'Das Rechenzentrum antwortet gerade nicht. Bitte versuchen Sie es gleich noch einmal.')}</p>
      )}

      {asking === 'password' && (
        <ConfirmModal open onClose={close} onConfirm={() => void password()} title={t('Reset root password?', 'Root-Passwort zurücksetzen?')} confirmLabel={t('Reset', 'Zurücksetzen')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy === 'password'}>
          {t('We’ll generate one and show it to you. SSH keys and open connections remain unchanged.', 'Wir erzeugen eines und zeigen es Ihnen an. SSH-Schlüssel und offene Verbindungen bleiben, wie sie sind.')}
        </ConfirmModal>
      )}
      {asking === 'rescue' && (
        <ConfirmModal open danger onClose={close} onConfirm={() => void rescue()} title={t('Start the rescue system?', 'Rescue-System starten?')} confirmLabel={t('Restart now', 'Jetzt neu starten')} busyLabel={t('Restarting…', 'Startet neu …')} busy={busy === 'rescue'}>
          {t(`${name} will restart immediately, and your own system will remain stopped until you start it again. Your files remain on the drive, which you can mount.`, `${name} startet sofort neu, und Ihr eigenes System bleibt gestoppt, bis Sie es wieder starten. Ihre Dateien bleiben auf dem Laufwerk, das Sie dort einhängen können.`)}
          {Array.isArray(saved) && saved.length > 0 && (
            <div className="mt-4">
              <Many label={t('Sign in with an SSH key', 'Mit SSH-Schlüssel anmelden')} value={keys} onChange={setKeys} items={saved.map((k) => [k.id, k.name] as const)} />
              <p className="s-note mt-2">{cloud ? t('You also get a password.', 'Ein Passwort erhalten Sie außerdem.') : t('With a key selected, there is no password.', 'Mit einem gewählten Schlüssel gibt es kein Passwort.')}</p>
            </div>
          )}
        </ConfirmModal>
      )}
      {asking === 'own' && (
        <ConfirmModal open onClose={close} onConfirm={() => void run('own', () => api.delete(`${path}/rescue`), t(`${name} is booting into its own system.`, `${name} startet in das eigene System.`)).then(close)} title={t('Start your own system again?', 'Eigenes System wieder starten?')} confirmLabel={t('Restart', 'Neu starten')} busyLabel={t('Restarting…', 'Startet neu …')} busy={busy === 'own'}>
          {t('The rescue system will shut down. Unmount the drives there first so that nothing is lost.', 'Das Rescue-System wird beendet. Hängen Sie dort vorher die Laufwerke aus, damit nichts verloren geht.')}
        </ConfirmModal>
      )}
      {asking === 'iso' && (
        <Choose
          path={path}
          what="isos"
          title={t('Mount an ISO image', 'ISO-Image einlegen')}
          label={t('Image', 'Image')}
          text={t('It will be used on the next restart. The installation itself runs in the console.', 'Es wird beim nächsten Neustart verwendet. Die Installation selbst läuft in der Konsole.')}
          act={t('Mount', 'Einlegen')}
          doing={t('One moment…', 'Einen Moment …')}
          busy={busy === 'iso'}
          onClose={close}
          onChoose={(iso) => void run('iso', () => api.put(`${path}/iso`, { iso: iso.id }), t(`“${iso.name}” is mounted.`, `„${iso.name}“ ist eingelegt.`)).then((done) => done && close())}
        />
      )}
      {asking === 'reinstall' && (
        <Choose
          path={path}
          what="systems"
          danger
          title={t(`Reinstall ${name}`, `${name} neu installieren`)}
          label={t('Operating system', 'Betriebssystem')}
          now={server.system}
          text={
            cloud
              ? t('It takes a minute or two. Afterwards, you can sign in with a new root password, which is shown in the overview, or with the SSH key that the server was ordered with.', 'Das dauert ein bis zwei Minuten. Danach melden Sie sich mit einem neuen Root-Passwort an, das in der Übersicht steht, oder mit dem SSH-Schlüssel, mit dem Sie den Server bestellt haben.')
              : t('It takes up to half an hour. Afterwards, you can sign in with a new root password, which is shown in the overview.', 'Das dauert bis zu einer halben Stunde. Danach melden Sie sich mit einem neuen Root-Passwort an, das in der Übersicht steht.')
          }
          retype={name}
          act={t('Delete everything and reinstall', 'Alles löschen und neu installieren')}
          doing={t('Starting…', 'Wird gestartet …')}
          busy={busy === 'reinstall'}
          onClose={close}
          onChoose={(system) => void run('reinstall', () => api.post(`/storefront/services/${s.id}/reinstall`, { os: system.id }), t(`${system.name} is being installed on ${name}.`, `${system.name} wird auf ${name} installiert.`)).then((done) => done && close())}
        />
      )}
      {shown && (
        <Modal open size="sm" onClose={() => setShown(null)} title={shown.title} description={shown.text} footer={<Btn onClick={() => setShown(null)}>{t('Done', 'Fertig')}</Btn>}>
          <Defs>
            <Def label={t('User', 'Benutzer')} acts={<CopyIcon text={shown.login.username} what={t('the user', 'Benutzer')} />}>{shown.login.username}</Def>
            {shown.login.password && <Def label={t('Password', 'Passwort')} acts={<CopyIcon text={shown.login.password} what={t('the password', 'Passwort')} />}><span className="d-code">{shown.login.password}</span></Def>}
          </Defs>
        </Modal>
      )}
    </Panel>
  );
}

interface ChooseProps {
  path: string;
  what: keyof Images;
  title: string;
  label: string;
  text: string;
  /** The one it has now. */
  now?: string | null;
  /** Its name has to be typed before. */
  retype?: string;
  act: string;
  doing: string;
  danger?: boolean;
  busy: boolean;
  onClose: () => void;
  onChoose: (one: Named) => void;
}

/** Asks for one of the systems or images that the data centre has. */
function Choose({ path, what, title, label, text, now, retype, act, doing, danger, busy, onClose, onChoose }: ChooseProps) {
  const id = useId();
  const { data, error } = useData<Images>(`${path}/images`);
  const list = data?.[what] ?? [];
  const [picked, setPicked] = useState('');
  const [typed, setTyped] = useState('');
  const confirmed = !retype || retyped(retype, typed);
  const chosen = list.find((one) => one.id === picked) ?? list.find((one) => one.name === now) ?? (what === 'systems' ? list[0] : undefined);
  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      busy={busy}
      title={title}
      description={text}
      footer={
        <>
          <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn danger={danger} onClick={() => chosen && onChoose(chosen)} disabled={!chosen || !confirmed || busy}>{busy ? doing : act}</Btn>
        </>
      }
    >
      {!data ? (
        error ? <p role="alert" className="s-wrong !mx-0">{problem(error, t('The list could not be loaded. Try again in a moment.', 'Die Liste konnte nicht geladen werden. Bitte versuchen Sie es gleich noch einmal.'))}</p> : <Wait rows={1} />
      ) : !list.length ? (
        <p className="s-dim">{t('There is nothing to choose from right now.', 'Gerade steht nichts zur Auswahl.')}</p>
      ) : (
        <div className="grid gap-4">
          <div className="s-field">
            <label htmlFor={id}>{label}</label>
            <select id={id} className="vs-input w-full" data-autofocus value={chosen?.id ?? ''} onChange={(e) => setPicked(e.target.value)} disabled={busy}>
              {!chosen && <option value="">{t('Please select', 'Bitte wählen')}</option>}
              {list.map((one) => <option key={one.id} value={one.id}>{one.name}</option>)}
            </select>
          </div>
          {retype && (
            <>
              <p className="s-dim">{t(`All data on ${retype} will be deleted.`, `Alle Daten auf ${retype} werden gelöscht.`)}</p>
              <Retype name={retype} value={typed} onChange={setTyped} />
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ── The names its addresses lead back to ──────────────────────────────────── */

const HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i;

function Names({ id, server }: { id: string; server: Server }) {
  const { success } = useToast();
  const { busy, run } = useDoing(id);
  const [asking, setAsking] = useState<{ address: string; name: string; network?: string } | null>(null);
  const path = `${serverPath(id)}/reverse-dns`;
  const nameField = {
    key: 'name',
    label: t('Name', 'Name'),
    max: 253,
    check: (v: string) => (HOST.test(v.trim().replace(/\.$/, '')) ? undefined : t('Enter a full hostname, such as mail.example.com.', 'Bitte geben Sie einen vollständigen Hostnamen ein, zum Beispiel mail.example.com.')),
    empty: t('Enter the name.', 'Bitte geben Sie den Namen ein.'),
  };
  const rows = server.addresses.flatMap((a) => {
    const network = a.address.includes('/');
    if (!network) return [{ address: a.address, name: a.names[0]?.name ?? '', network: undefined as string | undefined, free: false }];
    return [...a.names.map((n) => ({ ...n, network: undefined as string | undefined, free: false })), { address: a.address, name: '', network: a.address, free: true }];
  });
  return (
    <Panel title="Reverse DNS" text={t('The hostname an address resolves to. Mail servers need one, or others will reject their mail.', 'Der Hostname, auf den eine Adresse verweist. Mailserver brauchen ihn, sonst weisen andere ihre Mails ab.')}>
      <ul className="d-lines">
        {rows.map((row) => (
          <li key={row.address}>
            <div>
              <b className="d-code">{row.address}</b>
              <small className={row.free ? undefined : 'd-cut'}>{row.free ? t('Every address in this network can have a name', 'Jede Adresse in diesem Netz kann einen Namen haben') : row.name || t('No name', 'Kein Name')}</small>
            </div>
            <button type="button" className="s-icon" disabled={!!busy} onClick={() => setAsking({ address: row.address, name: row.name, network: row.network })} aria-label={row.free ? t('Add a name', 'Namen hinzufügen') : t(`Change the name of ${row.address}`, `Namen von ${row.address} ändern`)} title={row.free ? t('Add a name', 'Namen hinzufügen') : t('Change', 'Ändern')}>
              {row.free ? <Plus aria-hidden="true" /> : <Pencil aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
      {asking && (
        <Ask
          title={asking.network ? t('Name for an IPv6 address', 'Name für eine IPv6-Adresse') : t(`Name of ${asking.address}`, `Name von ${asking.address}`)}
          text={t('Also create a DNS record with this name that points to the address. It can take a few hours for the change to propagate.', 'Legen Sie zu diesem Namen auch einen DNS-Eintrag an, der auf die Adresse zeigt. Bis die Änderung überall ankommt, können einige Stunden vergehen.')}
          fields={
            asking.network
              ? [
                  { key: 'address', label: t('Address', 'Adresse'), start: `${prefixOf(asking.network)}1`, max: 45, check: (v) => (/^[0-9a-f:]+$/i.test(v.trim()) && v.includes(':') ? undefined : t(`Enter a single address from ${asking.network}.`, `Bitte geben Sie eine einzelne Adresse aus ${asking.network} ein.`)), empty: t('Enter the address.', 'Bitte geben Sie die Adresse ein.') },
                  nameField,
                ]
              : [{ ...nameField, start: asking.name }]
          }
          act={t('Save', 'Speichern')}
          doing={t('Saving…', 'Wird gespeichert …')}
          failed={t('The name could not be saved.', 'Der Name konnte nicht gespeichert werden.')}
          onClose={() => setAsking(null)}
          onSubmit={async (v) => {
            const name = v.name.trim().replace(/\.$/, '').toLowerCase();
            await api.put(path, { address: (v.address ?? asking.address).trim(), name });
            await load(serverPath(id)).catch(() => {});
            success(t('The name has been saved.', 'Der Name ist gespeichert.'));
            setAsking(null);
          }}
        >
          {!asking.network && asking.name && (
            <p className="s-dim">
              {t('Without a custom name, the data centre’s default applies. ', 'Ohne eigenen Namen gilt der des Rechenzentrums. ')}
              <button type="button" className="s-link" disabled={!!busy} onClick={() => void run('remove', () => api.put(path, { address: asking.address, name: null }), t('The name has been removed.', 'Der Name ist entfernt.')).then(() => setAsking(null))}>{t('Remove custom name', 'Eigenen Namen entfernen')}</button>
            </p>
          )}
        </Ask>
      )}
    </Panel>
  );
}
