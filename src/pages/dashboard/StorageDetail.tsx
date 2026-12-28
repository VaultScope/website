import { useEffect, useState } from 'react';
import { Copy, LifeBuoy, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { CopyIcon, Def, Defs, IdDef, Kind, Menu, None, Page, Panel, SecretDef, Status, Tabs, Wait } from '../../components/dash';
import { Ask } from '../../components/dash/Ask';
import { Affected } from '../../components/dash/Notices';
import { Bands, lifeOf } from '../../components/dash/Bands';
import { Details, waitsForDetails } from '../../components/dash/Details';
import { StorageSteps } from '../../components/dash/FirstSteps';
import { KEYS, keyField, keyText, sameKey, type SshKey } from '../../components/dash/Keys';
import { Plan } from '../../components/dash/Plan';
import { StorageFiles } from '../../components/dash/StorageFiles';
import { Meter } from '../../components/dash/ServerUsage';
import { useTab, Views } from '../../components/dash/Views';
import { LoadError } from '../../components/LoadError';
import { ConfirmModal } from '../../components/Modal';
import { ServiceName } from '../../components/ServiceName';
import { Btn, useCopy } from '../../components/site';
import { useToast } from '../../components/Toast';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { bytes, day, num, percent, time } from '../../lib/format';
import { errorStatus } from '../../lib/httpError';
import { changed, known, put, useData } from '../../lib/live';
import { problem, Told } from '../../lib/problem';
import { managePath } from '../../lib/serviceKind';
import { isNew, isOver, kindOf, parts, serviceState, type Service } from '../../lib/services';

interface Key {
  /** The whole line, as it goes back to the API. */
  key: string;
  kind: string;
  comment: string | null;
  fingerprint: string;
}

/** `GET /storefront/services/{id}/storage` */
interface Storage {
  host: string;
  port: number;
  username: string;
  used_bytes: number | null;
  quota_bytes: number | null;
  files: number | null;
  last_login_at: string | null;
  keys: Key[];
  unavailable: 'not_connected' | 'unreachable' | null;
}

const MOST_KEYS = 10;
const TABS = ['overview', 'files', 'settings'] as const;
type Tab = (typeof TABS)[number];
const BACK: [string, () => string] = ['/dashboard/sftp', () => t('SFTP storage', 'SFTP-Speicher')];

/** Space for files, reached over SFTP. */
export function StorageDetail() {
  const { id = '' } = useParams();
  return <Detail key={id} id={id} />;
}

function Detail({ id }: { id: string }) {
  const { localePath } = useLanguage();
  const navigate = useNavigate();
  const path = `/storefront/services/${encodeURIComponent(id)}`;
  const listed = known<Service[]>('/storefront/services');
  const before = known<Service>(path) ?? (Array.isArray(listed) ? listed.find((one) => one.id === id) : undefined);
  const { data, error, reload } = useData<Service>(path, { every: before && isNew(before) ? 5000 : 60_000 });
  const s = data ?? before;
  const kind = s && kindOf(s);
  const other = kind && kind !== 'storage' && kind !== 'unknown' ? localePath(managePath(kind, id)) : '';
  useEffect(() => {
    if (other) navigate(other, { replace: true });
  }, [other, navigate]);

  const back: [string, string] = [BACK[0], BACK[1]()];
  if (!s) {
    const gone = errorStatus(error) === 404 || errorStatus(error) === 400;
    return (
      <Page title={gone ? t('Service not found', 'Dienst nicht gefunden') : back[1]} back={back}>
        {!error ? (
          <Wait rows={5} what={t('Loading the service', 'Der Dienst wird geladen')} />
        ) : gone ? (
          <None title={t('There is no service at this address', 'Unter dieser Adresse gibt es keinen Dienst')} act={<Btn soft href="/dashboard">{t('All services', 'Alle Dienste')}</Btn>}>
            {t('It may belong to another account.', 'Vielleicht gehört er zu einem anderen Konto.')}
          </None>
        ) : (
          <LoadError one what={t('the service', 'der Dienst')} onRetry={reload} />
        )}
      </Page>
    );
  }
  return <Box service={s} back={back} />;
}

function Box({ service: s, back }: { service: Service; back: [string, string] }) {
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const { name, plan } = parts(s);
  const active = s.status === 'running';
  const [tab, go] = useTab<Tab>(TABS);
  const path = `/storefront/services/${s.id}/storage`;
  const { data: box, error, reload } = useData<Storage>(active ? path : null, { every: 60_000 });
  const state = serviceState(active ? { ...s, status: 'active' } : s);
  const { copy } = useCopy(box?.host ?? '');
  const quota = box?.quota_bytes || (s.quota_gb ? s.quota_gb * 1024 ** 3 : null);
  const planText = <>{plan || s.product_name || '–'}{quota && <small>{bytes(quota)}</small>}</>;
  const support = `/dashboard/support/new?service=${encodeURIComponent(s.id)}`;

  return (
    <Page
      title={name}
      back={back}
      icon={<Kind kind="storage" big />}
      heading={<ServiceName serviceId={s.id} name={s.name} fallback={name} canRename={!isOver(s)} onRenamed={(next) => { put<Service>(`/storefront/services/${s.id}`, (old) => ({ ...old, name: next })); changed('/storefront/services'); }} />}
      text={
        <span className="d-at">
          <Status tone={state.tone}>{state.text}</Status>
          {box && <span>{box.host}</span>}
        </span>
      }
      side={
        active && box && (
          <>
            <Btn href={`https://${box.host}/web/client`}>{t('Open files', 'Dateien öffnen')}</Btn>
            <Menu
              label={t('More', 'Mehr')}
              items={[
                { label: t('Copy address', 'Adresse kopieren'), icon: Copy, onClick: copy },
                { label: t('Contact support', 'Support kontaktieren'), icon: LifeBuoy, href: support },
              ]}
            />
          </>
        )
      }
    >
      <Affected service={s.id} />
      <Bands
        items={[
          ...lifeOf(s, name),
          (box?.unavailable === 'unreachable' || (!!error && !box)) && {
            id: 'unreachable',
            title: t('The storage isn’t responding right now', 'Der Speicher antwortet gerade nicht'),
            text: t('Your files are not affected. Try again in a moment.', 'Ihre Dateien sind davon nicht betroffen. Bitte versuchen Sie es gleich noch einmal.'),
            act: <Btn small soft onClick={reload}>{t('Try again', 'Erneut versuchen')}</Btn>,
          },
        ]}
      />
      {waitsForDetails(s) ? (
        <Details service={s} />
      ) : isNew(s) ? (
        <Panel title={t('Being set up', 'Wird eingerichtet')} text={t('This usually takes a minute. It will appear here as soon as it’s ready.', 'Das dauert meist nur eine Minute. Sobald alles bereit ist, erscheint es hier von selbst.')} />
      ) : !active ? (
        !isOver(s) && (
          <Panel title="Details">
            <Defs>
              <Def label={t('Plan', 'Tarif')}>{planText}</Def>
              <Def label={new Date(s.next_due ?? 0) < new Date() ? t('Paid until', 'Bezahlt bis') : t('Next payment', 'Nächste Zahlung')}>{day(s.next_due)}</Def>
              <IdDef id={s.id} />
            </Defs>
          </Panel>
        )
      ) : !box ? (
        !error && <Wait rows={5} what={t('Loading the storage', 'Der Speicher wird geladen')} />
      ) : (
        <>
        {!box.unavailable && <StorageSteps id={s.id} used={!!box.last_login_at} keys={box.keys.length > 0} />}
        <Views<Tab> tab={tab} go={go} items={[{ id: 'overview', name: t('Overview', 'Übersicht') }, ...(box.unavailable ? [] : [{ id: 'files' as const, name: t('Files', 'Dateien') }]), { id: 'settings', name: t('Settings', 'Einstellungen') }]}>
        {tab === 'files' && !box.unavailable ? (
          <StorageFiles path={path} />
        ) : tab === 'settings' ? (
          <div className="d-grid even">
            {!box.unavailable && <Keys path={path} keys={box.keys} />}
            <Plan service={s} name={name} plan={planText} onCancelled={() => navigate(localePath(back[0]))} />
          </div>
        ) : (
        <div className="d-two">
          <Connect service={s} box={box} />
          <div className="d-panels">
            <Space box={box} quota={quota} />
            <Panel title="Details">
              <Defs>
                <Def label={t('Plan', 'Tarif')}>{planText}</Def>
                {!box.unavailable && <Def label={t('Last sign-in', 'Letzte Anmeldung')}>{box.last_login_at ? time(box.last_login_at) : t('None yet', 'Noch keine')}</Def>}
                <Def label={t('Ordered', 'Bestellt')}>{day(s.created_at)}</Def>
                <IdDef id={s.id} />
              </Defs>
            </Panel>
          </div>
        </div>
        )}
        </Views>
        </>
      )}
    </Page>
  );
}

/** How much of the space is used. */
function Space({ box, quota }: { box: Storage; quota: number | null }) {
  const used = box.used_bytes;
  const share = used !== null && quota ? (used / quota) * 100 : null;
  const left = used !== null && quota ? Math.max(0, quota - used) : null;
  return (
    <Panel className="d-space" title={t('Storage', 'Speicherplatz')}>
      <p>
        <b>{bytes(used)}</b> {quota && <span>{t(`of ${bytes(quota)}`, `von ${bytes(quota)}`)}</span>}
      </p>
      {share !== null && <Meter value={share} label={t(`${percent(share, 1)} used`, `${percent(share, 1)} belegt`)} />}
      <p>
        {left !== null && <span>{share! >= 100 ? t('Full. Delete files to upload more.', 'Voll. Löschen Sie Dateien, um weitere hochzuladen.') : t(`${bytes(left)} free`, `${bytes(left)} frei`)}</span>}
        {box.files !== null && <span>{`${num(box.files)} ${box.files === 1 ? t('file', 'Datei') : t('files', 'Dateien')}`}</span>}
      </p>
    </Panel>
  );
}

type Tool = 'rclone' | 'terminal' | 'sshfs' | 'program' | 'fthr';

/** Its address and login, and the same as commands for the usual programs. */
function Connect({ service: s, box }: { service: Service; box: Storage }) {
  const { success, error: failed } = useToast();
  const [tool, setTool] = useState<Tool>('program');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState('');
  const { host, port, username } = box;
  const at = `${username}@${host}`;

  const password = async () => {
    const login = await api.get<{ password?: string | null }>(`/storefront/services/${s.id}/credentials`);
    if (login?.password) return login.password;
    throw new Told(t('No password is stored for this storage. Reset it to get a new one.', 'Für diesen Speicher ist kein Passwort gespeichert. Setzen Sie es zurück, um ein neues zu erhalten.'));
  };
  const renew = async () => {
    setBusy(true);
    try {
      const login = await api.post<{ password: string }>(`/storefront/services/${s.id}/storage/password`, {});
      setFresh(login.password);
      success(t('The new password is active immediately.', 'Das neue Passwort gilt ab sofort.'));
      setAsking(false);
    } catch (e) {
      failed(problem(e, t('The password could not be changed.', 'Das Passwort konnte nicht geändert werden.')));
    } finally {
      setBusy(false);
    }
  };
  const fthr = async () => {
    try {
      const config = { username, password: fresh || (await password()), port, domain: host, providerName: 'VaultScope' };
      await navigator.clipboard.writeText(JSON.stringify(config, null, 2));
      success(t('Copied, with your password in it. Paste it only into FTHR.', 'Kopiert, mit Ihrem Passwort darin. Fügen Sie das nur in FTHR ein.'));
    } catch (e) {
      failed(problem(e, t('The settings could not be copied.', 'Die Einstellungen konnten nicht kopiert werden.')));
    }
  };

  const commands: Partial<Record<Tool, [string, string]>> = {
    rclone: [
      `rclone config create vaultscope sftp \\\n  host=${host} port=${port} user=${username} \\\n  pass="$(rclone obscure '${t('YOUR_PASSWORD', 'IHR_PASSWORT')}')"\nrclone sync ./backups vaultscope:backups --progress`,
      t('The first command saves the connection. The second syncs the “backups” folder here with yours, and also deletes what you no longer have.', 'Der erste Befehl speichert die Verbindung. Der zweite gleicht den Ordner „backups“ hier an Ihren an und löscht dabei auch, was Sie nicht mehr haben.'),
    ],
    terminal: [`sftp -P ${port} ${at}`, t('For single files. Folders are easier with rclone.', 'Für einzelne Dateien. Mit ganzen Ordnern geht es mit rclone leichter.')],
    sshfs: [`mkdir -p ~/vaultscope\nsshfs -p ${port} ${at}:/ ~/vaultscope`, t('The storage will then appear as a folder on your computer. This works on Linux and macOS.', 'Der Speicher erscheint dann wie ein Ordner auf Ihrem Computer. Das geht unter Linux und macOS.')],
  };
  const command = commands[tool];

  return (
    <Panel title={t('Connect', 'Verbinden')} text={t('Set the port in your program: most of them try 22 otherwise.', 'Stellen Sie den Port in Ihrem Programm ein, sonst versuchen es die meisten mit 22.')}>
      <Defs>
        <Def label="Host" acts={<CopyIcon text={host} what="Host" />}>{host}</Def>
        <Def label="Port" acts={<CopyIcon text={String(port)} what="Port" />}>{port}</Def>
        <Def label={t('User', 'Benutzer')} acts={<CopyIcon text={username} what={t('the user', 'Benutzer')} />}>{username}</Def>
        <SecretDef key={fresh} label={t('Password', 'Passwort')} what={t('the password', 'Passwort')} value={fresh || undefined} load={password} acts={<Btn small soft onClick={() => setAsking(true)} disabled={!!box.unavailable}>{t('Reset password', 'Passwort zurücksetzen')}</Btn>} />
      </Defs>
      <div className="mt-4">
        <Tabs<Tool>
          label={t('Program', 'Programm')}
          value={tool}
          onChange={setTool}
          items={[
            { id: 'program', name: t('Desktop', 'Desktop') },
            { id: 'rclone', name: 'rclone' },
            { id: 'sshfs', name: 'SSHFS' },
            { id: 'terminal', name: 'sftp' },
            { id: 'fthr', name: 'FTHR' },
          ]}
        />
        {command ? (
          <>
            <div className="d-file mt-2">
              <CopyIcon text={command[0]} what={t('the command', 'Befehl')} />
              <pre tabIndex={0}>{command[0]}</pre>
            </div>
            <p className="s-note mt-2">{command[1]}</p>
          </>
        ) : tool === 'fthr' ? (
          <div className="d-inset-box mt-2">
            <div>
              <b>{t('Settings for FTHR', 'Einstellungen für FTHR')}</b>
              <small>{t('FTHR uploads game clips automatically. The settings include your password.', 'FTHR lädt Spielclips automatisch hoch. Die Einstellungen enthalten Ihr Passwort.')}</small>
            </div>
            <Btn small soft onClick={() => void fthr()}>{t('Copy', 'Kopieren')}</Btn>
          </div>
        ) : (
          <p className="s-dim mt-2 px-1">{t('FileZilla, WinSCP and Cyberduck work with the values above. Choose SFTP as the protocol; plain FTP is not supported.', 'FileZilla, WinSCP und Cyberduck funktionieren mit den Werten oben. Wählen Sie als Protokoll SFTP; einfaches FTP wird nicht unterstützt.')}</p>
        )}
      </div>
      {asking && (
        <ConfirmModal open onClose={() => setAsking(false)} onConfirm={() => void renew()} title={t('Reset password?', 'Passwort zurücksetzen?')} confirmLabel={t('Reset', 'Zurücksetzen')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
          {t('The old one stops working immediately, and open connections will be closed. Enter the new one in all programs that use this storage.', 'Das alte gilt ab sofort nicht mehr, und offene Verbindungen werden beendet. Tragen Sie das neue in allen Programmen ein, die diesen Speicher nutzen.')}
        </ConfirmModal>
      )}
    </Panel>
  );
}

/** SSH keys that open the storage without its password. */
function Keys({ path, keys }: { path: string; keys: Key[] }) {
  const { success, error: failed } = useToast();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Key | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (lines: string[]) => {
    const next = await api.put<Storage>(`${path}/keys`, { keys: lines });
    put<Storage>(path, () => next);
  };
  const nameOf = (k: Key) => k.comment || k.kind;
  return (
    <Panel
      title={t('SSH keys', 'SSH-Schlüssel')}
      text={t('With a key, programs open the storage without a password, for example for nightly backups.', 'Damit öffnen Programme den Speicher ohne Passwort, zum Beispiel für nächtliche Backups.')}
      side={keys.length < MOST_KEYS && <Btn small soft onClick={() => setAdding(true)}>{t('Add', 'Hinzufügen')}</Btn>}
    >
      {keys.length > 0 ? (
        <ul className="d-lines">
          {keys.map((k) => (
            <li key={k.fingerprint}>
              <div>
                <b>{nameOf(k)}</b>
                <small className="d-cut" title={k.fingerprint}>{`${k.kind}, ${k.fingerprint}`}</small>
              </div>
              <button type="button" className="s-icon" onClick={() => setRemoving(k)} aria-label={t(`Remove ${nameOf(k)}`, `${nameOf(k)} entfernen`)} title={t('Remove', 'Entfernen')}><Trash2 aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="s-dim">{t('None added yet.', 'Noch keine hinzugefügt.')}</p>
      )}
      {adding && (
        <AddStorageKey
          keys={keys}
          onClose={() => setAdding(false)}
          onAdd={async (key) => {
            await save([...keys.map((k) => k.key), key]);
            success(t('The key has been added.', 'Der Schlüssel wurde hinzugefügt.'));
            setAdding(false);
          }}
        />
      )}
      {removing && (
        <ConfirmModal
          open
          danger
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            setBusy(true);
            save(keys.filter((k) => k !== removing).map((k) => k.key))
              .then(() => { success(t('The key has been removed.', 'Der Schlüssel wurde entfernt.')); setRemoving(null); })
              .catch((e) => failed(problem(e, t('The key could not be removed.', 'Der Schlüssel konnte nicht entfernt werden.'))))
              .finally(() => setBusy(false));
          }}
          title={t(`Remove “${nameOf(removing)}”?`, `„${nameOf(removing)}“ entfernen?`)}
          confirmLabel={t('Remove', 'Entfernen')}
          busyLabel={t('One moment…', 'Einen Moment …')}
          busy={busy}
        >
          {t('Anything using this key will no longer be able to access the storage.', 'Was sich mit diesem Schlüssel anmeldet, erreicht den Speicher dann nicht mehr.')}
        </ConfirmModal>
      )}
    </Panel>
  );
}

/** One of the saved keys, or another that is pasted. */
function AddStorageKey({ keys, onClose, onAdd }: { keys: Key[]; onClose: () => void; onAdd: (line: string) => Promise<void> }) {
  const { data } = useData<SshKey[]>(KEYS);
  const saved = (Array.isArray(data) ? data : []).filter((k) => !keys.some((have) => sameKey(have.key, k.public_key)));
  const [choice, setChoice] = useState<string | null>(null);
  const picked = choice === '' ? undefined : saved.find((k) => k.id === choice) ?? saved[0];
  return (
    <Ask
      title={t('Add an SSH key', 'SSH-Schlüssel hinzufügen')}
      text={picked ? undefined : keyText()}
      fields={picked ? [] : [keyField()]}
      act={t('Add', 'Hinzufügen')}
      doing={t('Saving…', 'Wird gespeichert …')}
      failed={t('The key could not be saved.', 'Der Schlüssel konnte nicht gespeichert werden.')}
      onClose={onClose}
      onSubmit={(v) => onAdd(picked ? picked.public_key : v.key.trim())}
    >
      {saved.length > 0 && (
        <div className="s-field">
          <label htmlFor="storage-key">{t('Key', 'Schlüssel')}</label>
          <select id="storage-key" className="vs-input w-full" value={picked?.id ?? ''} onChange={(e) => setChoice(e.target.value)}>
            {saved.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            <option value="">{t('Another key', 'Ein anderer Schlüssel')}</option>
          </select>
        </div>
      )}
    </Ask>
  );
}
