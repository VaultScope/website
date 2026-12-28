import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Copy, LifeBuoy, RotateCw, Square, Trash2, Zap } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CopyIcon, Def, Defs, IdDef, Kind, Menu, None, Page, Panel, SecretDef, Status, Wait } from '../../components/dash';
import { Bands, lifeOf } from '../../components/dash/Bands';
import { Affected } from '../../components/dash/Notices';
import { Details, waitsForDetails } from '../../components/dash/Details';
import { ServerSteps } from '../../components/dash/FirstSteps';
import { chosenOf, Hardware } from '../../components/dash/Hardware';
import { ServerUsage, type ServerRange } from '../../components/dash/ServerUsage';
import { Period, useTab, Views } from '../../components/dash/Views';
import { LoadError } from '../../components/LoadError';
import { ConfirmModal } from '../../components/Modal';
import { ServiceName } from '../../components/ServiceName';
import { Btn, useCopy } from '../../components/site';
import { useToast } from '../../components/Toast';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { bytes, day, num } from '../../lib/format';
import { errorStatus } from '../../lib/httpError';
import { changed, known, load, put, useData } from '../../lib/live';
import { power, tellRunning, type Power } from '../../lib/power';
import { problem, Told } from '../../lib/problem';
import { mainAddress, placeOf, serverPath, serverState, useServer, type Server } from '../../lib/server';
import { isSystem } from '../../lib/serverParts';
import { managePath } from '../../lib/serviceKind';
import { isNew, isOver, kindOf, parts, serviceState, type Service } from '../../lib/services';
import { POWER_SAID, stopText } from './Services';

const Console = lazy(() => import('../../components/dash/Console').then((m) => ({ default: m.Console })));
const Machine = lazy(() => import('../../components/dash/Machine').then((m) => ({ default: m.Machine })));
const Remote = lazy(() => import('../../components/dash/Remote').then((m) => ({ default: m.Remote })));
const Snapshots = lazy(() => import('../../components/dash/Snapshots').then((m) => ({ default: m.Snapshots })));
const ServerBackup = lazy(() => import('../../components/dash/ServerBackup').then((m) => ({ default: m.ServerBackup })));
const Network = lazy(() => import('../../components/dash/Network').then((m) => ({ default: m.Network })));

type Tab = 'overview' | 'console' | 'network' | 'backups' | 'settings';

/** A VPS or a dedicated server. */
export function ServerDetail() {
  const { id = '' } = useParams();
  return <Detail key={id} id={id} />;
}

function Detail({ id }: { id: string }) {
  const { pathname, search } = useLocation();
  const { localePath } = useLanguage();
  const navigate = useNavigate();
  const path = `/storefront/services/${encodeURIComponent(id)}`;
  // Coming from the list, everything that stands there is known already.
  const listed = known<Service[]>('/storefront/services');
  const before = known<Service>(path) ?? (Array.isArray(listed) ? listed.find((one) => one.id === id) : undefined);
  const { data, error, reload } = useData<Service>(path, { every: before && isNew(before) ? 5000 : 60_000 });
  const s = data ?? before;
  const kind = s ? kindOf(s) : pathname.includes('/ds/') ? 'dedicated' : 'vps';
  const right = s && kind !== 'unknown' ? localePath(managePath(kind, id)) : '';

  // Every kind of service has its own address, whichever one was opened.
  useEffect(() => {
    if (right && right.replace(/^\/de/, '') !== pathname.replace(/^\/de/, '')) navigate(`${right}${search}`, { replace: true });
  }, [right, pathname, search, navigate]);

  const back: [string, string] = kind === 'dedicated' ? ['/dashboard/ds', t('Dedicated servers', 'Dedizierte Server')] : ['/dashboard/vps', 'Cloud VPS'];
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
  return <Machinery service={s} loading={!data && !error} vps={kind === 'vps'} back={back} />;
}

/** `loading`: there is only what the list of services says so far. */
function Machinery({ service: s, loading, vps, back }: { service: Service; loading: boolean; vps: boolean; back: [string, string] }) {
  const { success, error: failed } = useToast();
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const { name, plan } = parts(s);
  // Everything else about it can only be asked for while it is paid for and set up.
  const active = s.status === 'running';
  const { data: server, busy: working } = useServer(active ? s.id : null, vps ? 10_000 : 60_000);
  const can = new Set(server?.can ?? []);
  const cloud = can.has('usage');
  const robot = can.has('traffic');
  const tabs: Tab[] = ['overview', ...(vps ? ['console' as const] : []), ...(!server || can.has('firewall') ? ['network' as const] : []), 'backups', 'settings'];
  const [tab, go] = useTab(tabs);
  const [range, setRange] = useState<ServerRange>('day');
  const [table, setTable] = useState(false);
  const [asking, setAsking] = useState<'stop' | 'restart' | 'kill' | null>(null);
  const [busy, setBusy] = useState(false);

  // The lists show the same.
  const state = server?.state;
  useEffect(() => {
    if (vps && !working && (state === 'running' || state === 'off')) tellRunning(s.id, state === 'running');
  }, [vps, working, state, s.id]);

  const run = async (action: Power) => {
    setBusy(true);
    try {
      await power(s.id, action);
      await load(serverPath(s.id)).catch(() => {});
      success(POWER_SAID[action === 'kill' ? 'restart' : action](name));
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy(false);
      setAsking(null);
    }
  };

  const shown = (active && serverState(server)) || serviceState(active ? { ...s, status: 'active' } : s);
  const address = isNew(s) ? '' : (mainAddress(server) ?? s.ip ?? '');
  const { copy, done } = useCopy(address);
  const size = server?.cores ? [`${num(server.cores)} vCPU`, server.memory_bytes && `${bytes(server.memory_bytes)} RAM`, server.disk_bytes && t(`${bytes(server.disk_bytes)} storage`, `${bytes(server.disk_bytes)} Speicher`)].filter(Boolean).join(', ') : '';
  const planText = <>{plan || s.product_name || '–'}{size && <small>{size}</small>}</>;
  const off = state === 'off' && !working;
  const still = busy || working;
  const support = `/dashboard/support/new?service=${encodeURIComponent(s.id)}`;
  const place = placeOf(server, s.product_specs?.location as string | undefined);
  // The left side is for what a dedicated server is made of. Without that, it is for how to reach it.
  const sheet = !vps && (robot || loading || !!s.product_specs || chosenOf(s).length > 0);
  const connect = <Connect service={s} server={server} vps={vps} />;

  return (
    <Page
      title={name}
      back={back}
      icon={<Kind kind={vps ? 'vps' : 'dedicated'} big />}
      heading={<ServiceName serviceId={s.id} name={s.name} fallback={name} canRename={!isOver(s)} onRenamed={(next) => { put<Service>(`/storefront/services/${s.id}`, (old) => ({ ...old, name: next })); changed('/storefront/services'); }} />}
      text={
        <span className="d-at">
          <Status tone={shown.tone}>{shown.text}</Status>
          {address && <button type="button" onClick={copy} title={t('Copy address', 'Adresse kopieren')} aria-label={t(`Copy address ${address}`, `Adresse ${address} kopieren`)}>{done ? t('Copied', 'Kopiert') : address}</button>}
        </span>
      }
      side={
        active && (
          <>
            {off && can.has('start') && <Btn onClick={() => void run('start')} disabled={still}>{t('Start', 'Starten')}</Btn>}
            {!off && (cloud || can.has('restart')) && <Btn soft onClick={() => (vps ? void run('restart') : setAsking('restart'))} disabled={still || !can.has('restart')}><RotateCw aria-hidden="true" />{t('Restart', 'Neu starten')}</Btn>}
            {!off && (cloud || can.has('stop')) && <Btn soft onClick={() => setAsking('stop')} disabled={still || !can.has('stop')}><Square aria-hidden="true" />{t('Stop', 'Stoppen')}</Btn>}
            <Menu
              label={t('More', 'Mehr')}
              items={[
                !!address && { label: t('Copy address', 'Adresse kopieren'), icon: Copy, onClick: copy },
                { label: t('Contact support', 'Support kontaktieren'), icon: LifeBuoy, href: support },
                can.has('kill') && !still && 'line',
                can.has('kill') && !still && { label: t('Force restart', 'Neustart erzwingen'), icon: Zap, danger: true, onClick: () => setAsking('kill') },
              ]}
            />
          </>
        )
      }
    >
      <Affected service={s.id} />
      <Notes service={s} name={name} server={server} vps={vps} working={working} />

      {isNew(s) ? (
        <SettingUp service={s} loading={loading} vps={vps} plan={planText} />
      ) : !active ? (
        !isOver(s) && (
          <div className="d-two">
            <Panel title="Details">
              <Defs>
                {address && <Def label={t('Address', 'Adresse')} acts={<CopyIcon text={address} what={t('the address', 'Adresse')} />}>{address}</Def>}
                <Def label={t('Plan', 'Tarif')}>{planText}</Def>
                <Def label={new Date(s.next_due ?? 0) < new Date() ? t('Paid until', 'Bezahlt bis') : t('Next payment', 'Nächste Zahlung')}>{day(s.next_due)}</Def>
                <IdDef id={s.id} />
              </Defs>
            </Panel>
            {!vps && <Hardware service={s} loading={loading} />}
          </div>
        )
      ) : (
        <Views<Tab>
          tab={tab}
          go={go}
          items={tabs.map((id) => ({ id, name: { overview: t('Overview', 'Übersicht'), console: t('Console', 'Konsole'), network: t('Network', 'Netzwerk'), backups: 'Backups', settings: t('Settings', 'Einstellungen') }[id] }))}
          side={
            tab === 'overview' && cloud && (
              <Period<ServerRange>
                value={range}
                onChange={setRange}
                items={[['hour', t('1 hour', '1 Stunde')], ['day', t('24 hours', '24 Stunden')], ['week', t('7 days', '7 Tage')], ['month', t('30 days', '30 Tage')]]}
                table={table}
                onTable={setTable}
              />
            )
          }
        >
          <Suspense fallback={<Wait rows={4} />}>
            {tab === 'console' ? (
              !server ? (
                <Wait rows={1} height={320} />
              ) : off ? (
                <None title={t('The server is off', 'Der Server ist aus')} act={<Btn onClick={() => void run('start')} disabled={still}>{t('Start', 'Starten')}</Btn>}>
                  {t('Start it to see its screen. You can watch it boot here.', 'Starten Sie ihn, um seinen Bildschirm zu sehen. Hier können Sie auch beim Hochfahren zusehen.')}
                </None>
              ) : cloud ? (
                <Console id={s.id} name={name} live={state === 'running' && !working} />
              ) : (
                <None title={t('The console is not available right now', 'Die Konsole ist gerade nicht verfügbar')} act={<Btn soft href={support}>{t('Contact support', 'Support kontaktieren')}</Btn>}>
                  {t('The data centre isn’t responding. Your server is not affected.', 'Das Rechenzentrum antwortet nicht. Ihr Server ist davon nicht betroffen.')}
                </None>
              )
            ) : tab === 'network' ? (
              <Network service={s} name={name} server={server} />
            ) : tab === 'backups' ? (
              <div className="d-panels">
                {can.has('snapshots') && <Snapshots id={s.id} name={name} running={state === 'running'} />}
                {/windows/i.test(systemOf(s, server)) ? !can.has('snapshots') && <None title={t('Backups are not managed here', 'Backups werden hier nicht verwaltet')}>{t('Set them up in Windows itself.', 'Richten Sie sie direkt in Windows ein.')}</None> : <ServerBackup id={s.id} name={name} />}
              </div>
            ) : tab === 'settings' ? (
              <Machine service={s} name={name} server={server} plan={planText} busy={still} onCancelled={() => navigate(localePath(back[0]))} />
            ) : (
              <>
                <ServerSteps id={s.id} address={address} windows={/windows/i.test(systemOf(s, server))} snapshots={can.has('snapshots')} onSnapshots={() => go('backups')} />
                {vps && (cloud || !server) && <ServerUsage id={s.id} server={server} range={range} table={table} />}
                <div className={vps ? 'd-two mt-2.5' : 'd-two'}>
                  <div className="d-panels">
                    {sheet ? <Hardware service={s} loading={loading} /> : connect}
                  </div>
                  <div className="d-panels">
                    {sheet && connect}
                    {can.has('remote_access') && <Remote id={s.id} />}
                    <Panel title="Details">
                      <Defs>
                        <Def label={t('Plan', 'Tarif')}>{planText}</Def>
                        {server?.system && <Def label={t('Operating system', 'Betriebssystem')}>{server.system}</Def>}
                        {place && <Def label={t('Location', 'Standort')}>{place}</Def>}
                        <Def label={s.cancel_at_period_end ? t('Ends', 'Endet') : t('Next payment', 'Nächste Zahlung')}>{day(s.next_due)}</Def>
                        <IdDef id={s.id} />
                      </Defs>
                      {cloud && <p className="s-note mt-2">{t('Only the server itself knows how much RAM is in use: ', 'Wie viel RAM belegt ist, weiß nur der Server selbst: ')}<span className="d-code whitespace-nowrap">free -h</span></p>}
                    </Panel>
                  </div>
                </div>
              </>
            )}
          </Suspense>
        </Views>
      )}

      {asking === 'stop' && (
        <ConfirmModal open onClose={() => setAsking(null)} onConfirm={() => void run('stop')} title={t(`Stop ${name}?`, `${name} stoppen?`)} confirmLabel={t('Stop', 'Stoppen')} busyLabel={t('Stopping…', 'Wird gestoppt …')} busy={busy}>
          {stopText(vps ? 'vps' : 'dedicated')}
        </ConfirmModal>
      )}
      {asking === 'restart' && (
        <ConfirmModal open danger={!can.has('kill')} onClose={() => setAsking(null)} onConfirm={() => void run('restart')} title={t(`Restart ${name}?`, `${name} neu starten?`)} confirmLabel={t('Restart', 'Neu starten')} busyLabel={t('Restarting…', 'Startet neu …')} busy={busy}>
          {can.has('kill')
            ? t('The server gets the key combination Ctrl+Alt+Del, on which most systems shut down properly and start again. If nothing happens, choose “Force restart” in the menu.', 'Der Server erhält die Tastenkombination Strg+Alt+Entf. Die meisten Systeme fahren damit ordentlich herunter und starten neu. Falls nichts passiert, wählen Sie im Menü „Neustart erzwingen“.')
            : t('This presses the server’s reset button, so its system is not shut down first. If you can still sign in, restart it from there instead.', 'Das wirkt wie ein Druck auf die Reset-Taste, das System wird also vorher nicht heruntergefahren. Wenn Sie sich noch anmelden können, starten Sie ihn besser von dort neu.')}
        </ConfirmModal>
      )}
      {asking === 'kill' && (
        <ConfirmModal open danger onClose={() => setAsking(null)} onConfirm={() => void run('kill')} title={t(`Force restart ${name}?`, `Neustart von ${name} erzwingen?`)} confirmLabel={t('Force restart', 'Neustart erzwingen')} busyLabel={t('Restarting…', 'Startet neu …')} busy={busy}>
          {t('Power is cut and restored immediately. Any unsaved data will be lost. Only do this if a normal restart doesn’t work.', 'Der Strom wird kurz unterbrochen. Was noch nicht gespeichert war, geht verloren. Nutzen Sie das nur, wenn ein normaler Neustart nicht klappt.')}
        </ConfirmModal>
      )}
    </Page>
  );
}

/** What to know before anything else on the page. */
function Notes({ service: s, name, server, vps, working }: { service: Service; name: string; server?: Server; vps: boolean; working: boolean }) {
  const { success, error: failed } = useToast();
  const [busy, setBusy] = useState(false);
  const failure = server?.task?.state === 'failed' ? server.task.what : null;
  const act = async (work: () => Promise<unknown>, said: string) => {
    setBusy(true);
    try {
      await work();
      await load(serverPath(s.id)).catch(() => {});
      success(said);
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy(false);
    }
  };
  const support = `/dashboard/support/new?service=${encodeURIComponent(s.id)}`;
  return (
    <Bands
      items={[
        ...lifeOf(s, name),
        s.order_state === 'action_required' && !isOver(s) && !waitsForDetails(s) && {
          id: 'answer',
          warn: true,
          title: t('Waiting for your reply', 'Wir warten auf Ihre Antwort'),
          text: s.order_state_note || t('Please contact support so we can proceed with your server.', 'Bitte schreiben Sie dem Support, damit wir mit Ihrem Server weitermachen können.'),
          act: <Btn small href={support}>{t('Contact support', 'Support kontaktieren')}</Btn>,
        },
        server?.unavailable === 'unreachable' && {
          id: 'unreachable',
          title: t('The data centre isn’t responding right now', 'Das Rechenzentrum antwortet gerade nicht'),
          text: t('Your server is not affected. As soon as it responds, you can manage everything here again.', 'Ihr Server ist davon nicht betroffen. Sobald es antwortet, können Sie hier wieder alles verwalten.'),
        },
        vps && server?.unavailable === 'not_connected' && {
          id: 'apart',
          title: t('This server is not connected to the dashboard yet', 'Dieser Server ist noch nicht mit dem Dashboard verbunden'),
          text: t('It works normally. If you want to restart or reinstall it, contact support.', 'Er funktioniert normal. Wenn Sie ihn neu starten oder neu installieren möchten, schreiben Sie dem Support.'),
          act: <Btn small soft href={support}>{t('Contact support', 'Support kontaktieren')}</Btn>,
        },
        !!failure && !working && {
          id: 'failed',
          warn: true,
          title: failure === 'reinstall' ? t('The installation failed', 'Die Installation ist fehlgeschlagen') : failure === 'stop' ? t('The server could not be stopped', 'Der Server konnte nicht gestoppt werden') : failure === 'start' ? t('The server could not be started', 'Der Server konnte nicht gestartet werden') : t('The server could not be restarted', 'Der Server konnte nicht neu gestartet werden'),
          text: t('Try again. If that doesn’t work either, contact support.', 'Bitte versuchen Sie es noch einmal. Klappt es wieder nicht, schreiben Sie dem Support.'),
          act: <Btn small soft href={support}>{t('Contact support', 'Support kontaktieren')}</Btn>,
        },
        server?.task?.what === 'stop' && server.task.state === 'done' && server.state === 'running' && !working && {
          id: 'still-on',
          title: t('The server is still running', 'Der Server läuft noch'),
          text: t('The system did not respond to the shutdown request. Sign in and shut it down from there, on Linux with “poweroff”.', 'Das System hat auf die Aufforderung zum Herunterfahren nicht reagiert. Melden Sie sich an und fahren Sie es von dort herunter, unter Linux mit „poweroff“.'),
        },
        !!server?.rescue && {
          id: 'rescue',
          title: t('The rescue system is running', 'Das Rescue-System läuft'),
          text: t('Your own system is stopped. Its files are on the drive, which you can mount.', 'Ihr eigenes System ist gestoppt. Seine Dateien liegen auf dem Laufwerk, das Sie einbinden können.'),
          act: (
            <Btn small soft disabled={busy || working} onClick={() => void act(() => api.delete(`${serverPath(s.id)}/rescue`), t(`${name} is booting into its own system.`, `${name} startet in das eigene System.`))}>
              {t('Start my own system', 'Eigenes System starten')}
            </Btn>
          ),
        },
        !!server?.iso && {
          id: 'iso',
          title: t('An ISO image is mounted', 'Im Laufwerk liegt ein ISO-Image'),
          text: t(`On the next restart, the server will boot from “${server.iso}”.`, `Beim nächsten Neustart startet der Server von „${server.iso}“.`),
          act: (
            <Btn small soft disabled={busy || working} onClick={() => void act(() => api.put(`${serverPath(s.id)}/iso`, { iso: null }), t('The drive is empty again.', 'Das Laufwerk ist wieder leer.'))}>
              {t('Unmount', 'Auswerfen')}
            </Btn>
          ),
        },
      ]}
    />
  );
}

/** What the server says it runs, or else what was ordered. */
function systemOf(s: Service, server?: Server): string {
  const chosen = Array.isArray(s.config?.quote_line_items) ? s.config.quote_line_items.find((one: { group_name?: string; label?: string }) => isSystem(one?.group_name, one?.label))?.label : undefined;
  return String(server?.system ?? chosen ?? s.config?.os_template ?? '');
}

/** What someone needs to sign in to the server. */
function Connect({ service: s, server, vps }: { service: Service; server?: Server; vps: boolean }) {
  const all = server?.addresses.map((a) => a.address) ?? [];
  const main = mainAddress(server) ?? s.ip ?? '';
  const v4 = all.length ? all.filter((a) => a.includes('.')) : [main].filter((a) => a.includes('.'));
  const v6 = all.filter((a) => a.includes(':'));
  const windows = /windows/i.test(systemOf(s, server));
  const user = windows ? 'Administrator' : 'root';
  const command = `ssh ${user}@${main}`;
  const { success, error: failed } = useToast();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);
  const forget = async () => {
    setBusy(true);
    try {
      await api.delete(`/storefront/services/${s.id}/credentials`);
      setGone(true);
      setAsking(false);
      success(t('The stored password has been deleted.', 'Das gespeicherte Passwort ist gelöscht.'));
    } catch (e) {
      failed(problem(e, t('The password could not be deleted.', 'Das Passwort konnte nicht gelöscht werden.')));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title={t('Connect', 'Verbinden')}>
      <Defs>
        {main && !windows && <Def label="SSH" acts={<CopyIcon text={command} what={t('the command', 'Befehl')} />}><span className="d-code">{command}</span></Def>}
        {v4.map((a) => <Def key={a} label={windows ? t('Remote desktop', 'Remotedesktop') : 'IPv4'} acts={<CopyIcon text={a} what={t('the address', 'Adresse')} />}>{a}</Def>)}
        {v6.map((a) => <Def key={a} label={a.includes('/') ? t('IPv6 network', 'IPv6-Netz') : 'IPv6'} acts={<CopyIcon text={a} what={t('the address', 'Adresse')} />}>{a}</Def>)}
        {!main && !v6.length && <Def label={t('Address', 'Adresse')}>{server ? t('We’ll send it to you by email.', 'Sie erhalten sie per E-Mail.') : '…'}</Def>}
        <Def label={t('User', 'Benutzer')} acts={<CopyIcon text={user} what={t('the user', 'Benutzer')} />}>{user}</Def>
        {gone ? <Def label={t('Password', 'Passwort')}>{t('Not stored', 'Nicht gespeichert')}</Def> : <SecretDef
          label={vps ? t('Password', 'Passwort') : t('Initial password', 'Erstes Passwort')}
          what={t('the password', 'Passwort')}
          acts={<button type="button" className="s-icon" onClick={() => setAsking(true)} aria-label={t('Delete the stored password', 'Gespeichertes Passwort löschen')} title={t('Delete the stored password', 'Gespeichertes Passwort löschen')}><Trash2 aria-hidden="true" /></button>}
          load={async () => {
            const login = await api.get<{ password?: string | null }>(`/storefront/services/${s.id}/credentials`);
            if (login?.password) return login.password;
            throw new Told(
              vps
                ? t('No password is stored for this server. Sign in with your SSH key, or set a root password in settings.', 'Für diesen Server ist kein Passwort gespeichert. Sie melden sich mit Ihrem SSH-Schlüssel an oder setzen in den Einstellungen ein Root-Passwort.')
                : t('No password is stored for this server. It is in the email with your login details; if you can’t find it, contact support.', 'Für diesen Server ist kein Passwort gespeichert. Es steht in der E-Mail mit Ihren Zugangsdaten. Falls Sie sie nicht finden, schreiben Sie dem Support.'),
            );
          }}
        />}
      </Defs>
      {!vps && !gone && <p className="s-note mt-2">{t('It was set during installation. If you change it on the server, we won’t know the new one.', 'Es wurde bei der Installation gesetzt. Ändern Sie es auf dem Server, erfahren wir das neue nicht.')}</p>}
      <ConfirmModal
        open={asking}
        danger
        busy={busy}
        onClose={() => setAsking(false)}
        onConfirm={() => void forget()}
        title={t('Delete the stored password?', 'Gespeichertes Passwort löschen?')}
        confirmLabel={t('Delete', 'Löschen')}
        busyLabel={t('Deleting…', 'Wird gelöscht …')}
      >
        {t('It keeps working on the server, but nobody can look it up here any more, not even our team. First check that you can sign in with your SSH key or a password of your own.', 'Auf dem Server gilt es weiter, aber hier kann es niemand mehr nachsehen, auch unser Team nicht. Prüfen Sie vorher, ob Sie sich mit Ihrem SSH-Schlüssel oder einem eigenen Passwort anmelden können.')}
      </ConfirmModal>
      {v6.length > 0 && v6[0].includes('/') && <p className="s-note mt-2">{t('Every address in the IPv6 network belongs to your server.', 'Alle Adressen im IPv6-Netz gehören zu Ihrem Server.')}</p>}
    </Panel>
  );
}

/** How far the setup of a new server is. A dedicated one is prepared by hand, which takes days. */
function SettingUp({ service: s, loading, vps, plan }: { service: Service; loading: boolean; vps: boolean; plan: ReactNode }) {
  const number = `#${s.id.slice(-8).toUpperCase()}`;
  const place = placeOf(undefined, s.product_specs?.location as string | undefined);
  const steps = [t('Payment received', 'Zahlung eingegangen'), t('Server is being prepared', 'Server wird vorbereitet'), t('System is being installed', 'System wird installiert'), t('Ready', 'Bereit')];
  const at = Math.max(1, ['payment_received', 'provisioning', 'hardware_setup', 'active'].indexOf(String(s.order_state)));
  return (
    <div className="d-two">
      <div className="d-panels">
        {waitsForDetails(s) ? <Details service={s} /> : <Panel
          title={t('Being set up', 'Wird eingerichtet')}
          text={vps ? t('This usually takes a few minutes. It will appear here as soon as it’s ready.', 'Das dauert meist nur wenige Minuten. Sobald alles bereit ist, erscheint es hier von selbst.') : t('Dedicated servers are usually ready within 7 business days after payment. You’ll receive an email then.', 'Dedizierte Server sind in der Regel innerhalb von 7 Werktagen nach der Zahlung bereit. Sie erhalten dann eine E-Mail.')}
        >
          {!vps && (
            <ol className="d-steps" aria-label={t(`Step ${at + 1} of ${steps.length}`, `Schritt ${at + 1} von ${steps.length}`)}>
              {steps.map((step, i) => <li key={step} data-at={i < at ? 'done' : i === at ? 'now' : undefined} aria-current={i === at ? 'step' : undefined}>{step}</li>)}
            </ol>
          )}
          {s.order_state_note && s.order_state !== 'action_required' && <p className="mt-3">{s.order_state_note}</p>}
        </Panel>}
        {!vps && <Hardware service={s} loading={loading} />}
      </div>
      <Panel title={t('Order', 'Bestellung')}>
        <Defs>
          <Def label={t('Plan', 'Tarif')}>{plan}</Def>
          {place && <Def label={t('Location', 'Standort')}>{place}</Def>}
          <Def label={t('Ordered', 'Bestellt')}>{day(s.created_at)}</Def>
          <Def label={t('Order number', 'Bestellnummer')} acts={<CopyIcon text={number} what={t('the order number', 'Bestellnummer')} />}>{number}</Def>
        </Defs>
      </Panel>
    </div>
  );
}
