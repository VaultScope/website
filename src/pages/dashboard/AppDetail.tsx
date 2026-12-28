import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Copy, Download, ExternalLink, OctagonX, RotateCw, Square, SquareTerminal } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CopyIcon, Def, Defs, IdDef, Kind, Menu, None, Page, Panel, SecretDef, Status, Wait } from '../../components/dash';
import { Bands, lifeOf } from '../../components/dash/Bands';
import { Affected } from '../../components/dash/Notices';
import { Details as MissingDetails, waitsForDetails } from '../../components/dash/Details';
import type { PanelInfo, Template } from '../../components/dash/Configure';
import type { Bundle } from '../../components/dash/Files';
import { AppSteps } from '../../components/dash/FirstSteps';
import { Logs } from '../../components/dash/Logs';
import { VersionDef } from '../../components/dash/Update';
import { Usage, type Range, type Stats } from '../../components/dash/Usage';
import { Period, useTab, Views } from '../../components/dash/Views';
import { LoadError } from '../../components/LoadError';
import { ConfirmModal, Modal } from '../../components/Modal';
import { ServiceName } from '../../components/ServiceName';
import { Btn, useCopy } from '../../components/site';
import { useToast } from '../../components/Toast';
import { useLanguage } from '../../i18n';
import { language, t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { sanitizeSafeUrl } from '../../lib/auth';
import { bytes, day, num, span } from '../../lib/format';
import { joinAddress } from '../../lib/gameServers';
import { errorStatus } from '../../lib/httpError';
import { changed, known, load, put, useData } from '../../lib/live';
import { ocdPanelLoginUrl } from '../../lib/ocdPanel';
import { checkAppOnPlan } from '../../lib/ocdTiers';
import { power, tellRunning, useGlances, type Power } from '../../lib/power';
import { problem } from '../../lib/problem';
import { managePath } from '../../lib/serviceKind';
import { isNew, isOver, kindOf, parts, serviceState, type Service, type Tone } from '../../lib/services';
import { POWER_SAID, stopText } from './Services';

const Schedules = lazy(() => import('../../components/dash/Schedules').then((m) => ({ default: m.Schedules })));
const Backups = lazy(() => import('../../components/dash/Backups').then((m) => ({ default: m.Backups })));
const Configure = lazy(() => import('../../components/dash/Configure').then((m) => ({ default: m.Configure })));
const AutoUpdate = lazy(() => import('../../components/dash/AutoUpdate').then((m) => ({ default: m.AutoUpdate })));
const Domains = lazy(() => import('../../components/dash/Domains').then((m) => ({ default: m.Domains })));
const FileManager = lazy(() => import('../../components/dash/FileManager').then((m) => ({ default: m.FileManager })));
const Files = lazy(() => import('../../components/dash/Files').then((m) => ({ default: m.Files })));

type Tab = 'overview' | 'logs' | 'files' | 'backups' | 'schedules' | 'settings' | 'domains';
const TABS: Tab[] = ['overview', 'logs', 'files', 'backups', 'schedules', 'settings', 'domains'];

/** These answer on a port of their own instead of in the browser, and people need their login. */
const DATABASES = ['mariadb', 'postgres', 'redis'];

/** An OCD app or a game server. Both run on the same platform, and are looked after in the same way. */
export function AppDetail() {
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
  const kind = s ? kindOf(s) : pathname.includes('/games/') ? 'game' : 'ocd';
  const right = s && kind !== 'unknown' ? localePath(managePath(kind, id)) : '';

  // Every kind of service has its own address, whichever one was opened.
  useEffect(() => {
    if (right && right.replace(/^\/de/, '') !== pathname.replace(/^\/de/, '')) navigate(`${right}${search}`, { replace: true });
  }, [right, pathname, search, navigate]);

  const back: [string, string] = kind === 'game' ? ['/dashboard/games', t('Game servers', 'Gameserver')] : ['/dashboard/odp', t('OCD apps', 'OCD-Apps')];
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
  return <App service={s} game={kind === 'game'} back={back} />;
}

const DOING: Record<Power, string> = { start: 'starting', stop: 'stopping', restart: 'restarting', kill: 'stopping' };

function App({ service: s, game, back }: { service: Service; game: boolean; back: [string, string] }) {
  const { success, error: failed } = useToast();
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const [tab, go] = useTab(TABS);
  const [range, setRange] = useState<Range>('day');
  const [table, setTable] = useState(false);

  const { name, app, plan } = parts(s);
  const own = !!s.ocd_target_node_id;
  // Everything else about it can only be asked for while it is paid for and set up.
  const active = s.status === 'running';
  const base = active && !own ? `/storefront/ocd/instances/${s.id}` : null;
  const glance = useGlances(active).get(s.id);
  /** What was asked of it just now, and how it was doing then. */
  const [doing, setDoing] = useState<{ action: Power; measured?: string; uptime: number } | null>(null);
  const { data: stats } = useData<Stats>(base && `${base}/stats`, { every: doing ? 2000 : 10_000 });
  const live = stats?.live;
  const [installing, setInstalling] = useState(false);
  const { data: info } = useData<PanelInfo>(base && `${base}/pelican`, { every: installing ? 4000 : undefined });
  const setup = info?.live_server?.status ?? null;
  if (installing !== (setup === 'installing' || setup === 'restoring_backup')) setInstalling(!installing);
  const { data: template } = useData<Template>(s.ocd_template_slug ? `/storefront/ocd/apps/${encodeURIComponent(s.ocd_template_slug)}` : null);

  useEffect(() => {
    if (!doing) return;
    const timer = window.setTimeout(() => setDoing(null), 60_000);
    return () => window.clearTimeout(timer);
  }, [doing]);
  useEffect(() => {
    if (!live) return;
    if (!doing) return tellRunning(s.id, live.state !== 'offline');
    if (live.measured_at === doing.measured) return;
    const off = doing.action === 'stop' || doing.action === 'kill';
    // After a restart it runs again once it was seen on the way, or once its running time is shorter than before.
    const done = off ? live.state === 'offline' : live.state === 'running' && (doing.action === 'start' || (live.uptime_seconds ?? 0) < doing.uptime);
    if (done) setDoing(null);
    else if (doing.action === 'restart' && live.state !== 'running' && doing.uptime !== Infinity) setDoing({ ...doing, uptime: Infinity });
  }, [live, doing, s.id]);

  const [asking, setAsking] = useState<'stop' | 'kill' | 'reinstall' | null>(null);
  const [busy, setBusy] = useState(false);
  const [bundle, setBundle] = useState<Bundle | null>(null);

  const run = async (action: Power) => {
    setBusy(true);
    try {
      await power(s.id, action);
      setDoing({ action, measured: live?.measured_at, uptime: live?.uptime_seconds ?? Infinity });
      success(POWER_SAID[action](name));
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy(false);
      setAsking(null);
    }
  };
  const reinstall = async () => {
    setBusy(true);
    try {
      await api.post(`/storefront/ocd/instances/${s.id}/reinstall`, {});
      success(t(`${name} is being reinstalled.`, `${name} wird neu installiert.`));
      changed(`/storefront/ocd/instances/${s.id}/`);
    } catch (e) {
      failed(problem(e, t('The installation could not be started.', 'Die Installation konnte nicht gestartet werden.')));
    } finally {
      setBusy(false);
      setAsking(null);
    }
  };
  const take = async () => {
    try {
      setBundle(await api.get<Bundle>(`/storefront/ocd/export?scope=app&service_id=${encodeURIComponent(s.id)}`));
    } catch (e) {
      failed(problem(e, t('The files could not be created.', 'Die Dateien konnten nicht erstellt werden.')));
    }
  };

  const on = doing ? doing.action === 'start' || doing.action === 'restart' : live ? live.state !== 'offline' : glance?.running !== false;
  const state: { tone: Tone; text: string } = !active
    ? serviceState(s)
    : setup === 'installing'
      ? serviceState({ status: 'installing' })
      : setup === 'restoring_backup'
        ? { tone: 'busy', text: t('Backup is being restored', 'Backup wird eingespielt') }
        : setup && /failed/.test(setup)
          ? serviceState({ status: 'install_failed' })
          : doing && !(live && live.measured_at !== doing.measured && (live.state === 'starting' || live.state === 'stopping'))
            ? serviceState({ status: DOING[doing.action] })
            : live
              ? serviceState({ status: live.state })
              : serviceState(s, glance);

  const database = DATABASES.includes(s.ocd_template_slug ?? '');
  const host = s.hostname || s.ip || '';
  const address = isNew(s) ? '' : game ? joinAddress(host, glance?.port, glance?.srv) : database ? s.ip || host : host;
  const web = !game && !database && !own;
  const { done: copied, copy } = useCopy(address);
  const cores = (live?.cpu_limit_percent ?? 0) / 100;
  const size = live && cores ? [`${num(cores, 1)} vCPU`, live.memory_limit_bytes && `${bytes(live.memory_limit_bytes)} RAM`, live.disk_limit_bytes && t(`${bytes(live.disk_limit_bytes)} storage`, `${bytes(live.disk_limit_bytes)} Speicher`)].filter(Boolean).join(', ') : '';
  const planText = <>{plan || s.product_name || '–'}{size && <small>{size}</small>}</>;
  const paused = s.status === 'suspended';
  const powered = !!base && !installing;

  return (
    <Page
      title={name}
      back={back}
      icon={<Kind kind={game ? 'game' : 'ocd'} slug={s.ocd_template_slug} big />}
      heading={<ServiceName serviceId={s.id} name={s.name} fallback={name} canRename={!isOver(s)} onRenamed={(next) => { put<Service>(`/storefront/services/${s.id}`, (old) => ({ ...old, name: next })); changed('/storefront/services'); }} />}
      text={
        <span className="d-at">
          <Status tone={state.tone}>{state.text}</Status>
          {address && (web ? <a href={`https://${address}`} target="_blank" rel="noopener noreferrer" className="s-quiet">{address}</a> : <span>{address}</span>)}
        </span>
      }
      side={
        active && (
          <>
            {web && address && on && <Btn href={`https://${address}`}>{t('Open', 'Öffnen')}</Btn>}
            {game && address && on && <Btn onClick={copy}>{copied ? t('Copied', 'Kopiert') : t('Copy address', 'Adresse kopieren')}</Btn>}
            {powered && !on && <Btn onClick={() => void run('start')} disabled={busy || !!doing}>{t('Start', 'Starten')}</Btn>}
            {powered && on && (
              <>
                <Btn soft onClick={() => void run('restart')} disabled={busy || !!doing}><RotateCw aria-hidden="true" />{t('Restart', 'Neu starten')}</Btn>
                <Btn soft onClick={() => setAsking('stop')} disabled={busy || !!doing}><Square aria-hidden="true" />{t('Stop', 'Stoppen')}</Btn>
              </>
            )}
            <Menu
              label={t('More', 'Mehr')}
              items={[
                !!address && !game && { label: t('Copy address', 'Adresse kopieren'), icon: Copy, onClick: copy },
                !!base && { label: t('Open in OCD panel', 'Im OCD-Panel öffnen'), icon: SquareTerminal, href: ocdPanelLoginUrl(info?.pelican_url || info?.panel_url) },
                !game && { label: t('Export as Docker Compose', 'Als Docker Compose exportieren'), icon: Download, onClick: () => void take() },
                powered && on && 'line',
                powered && on && { label: t('Force stop', 'Sofort beenden'), icon: OctagonX, danger: true, onClick: () => setAsking('kill') },
              ]}
            />
          </>
        )
      }
    >
      <Affected service={s.id} />
      <Notes service={s} name={name} template={template} plan={s.product_name} live={live} game={game} setup={setup} />

      {waitsForDetails(s) ? (
        <MissingDetails service={s} />
      ) : isNew(s) ? (
        <Panel title={t('Being set up', 'Wird eingerichtet')} text={t('This usually takes a few minutes. It will appear here as soon as it’s ready.', 'Das dauert meist nur wenige Minuten. Diese Seite aktualisiert sich von selbst, sobald alles bereit ist.')}>
          {s.order_state_note && <p className="mb-2">{s.order_state_note}</p>}
          <Defs>
            <Def label={game ? t('Game', 'Spiel') : 'App'}>{app ?? name}</Def>
            <Def label={t('Plan', 'Tarif')}>{plan || s.product_name || '–'}</Def>
            <Def label={t('Ordered', 'Bestellt')}>{day(s.created_at)}</Def>
            <Def label={t('Order number', 'Bestellnummer')} acts={<CopyIcon text={`#${s.id.slice(-8).toUpperCase()}`} what={t('the order number', 'Bestellnummer')} />}>{`#${s.id.slice(-8).toUpperCase()}`}</Def>
          </Defs>
        </Panel>
      ) : !active || own ? (
        !isOver(s) && (
          <Panel title="Details">
            <Defs>
              {address && <Def label={t('Address', 'Adresse')} acts={<CopyIcon text={address} what={t('the address', 'Adresse')} />}>{address}</Def>}
              <Def label={t('Plan', 'Tarif')}>{planText}</Def>
              <Def label={new Date(s.next_due ?? 0) < new Date() ? t('Paid until', 'Bezahlt bis') : t('Next payment', 'Nächste Zahlung')}>{day(s.next_due)}</Def>
              <IdDef id={s.id} />
            </Defs>
          </Panel>
        )
      ) : (
        <Views<Tab>
          tab={tab}
          go={go}
          items={[
            { id: 'overview', name: t('Overview', 'Übersicht') },
            { id: 'logs', name: game ? t('Console', 'Konsole') : 'Logs' },
            { id: 'files', name: t('Files', 'Dateien') },
            { id: 'backups', name: 'Backups' },
            { id: 'schedules', name: t('Schedules', 'Zeitpläne') },
            { id: 'settings', name: t('Settings', 'Einstellungen') },
            { id: 'domains', name: 'Domains' },
          ]}
          side={tab === 'overview' && <Period<Range> value={range} onChange={setRange} items={[['day', t('24 hours', '24 Stunden')], ['week', t('7 days', '7 Tage')]]} table={table} onTable={setTable} />}
        >
          {
            tab === 'overview' ? (
              <>
                {!installing && <AppSteps id={s.id} slug={s.ocd_template_slug} game={game} database={database} address={address} panel={ocdPanelLoginUrl(info?.pelican_url || info?.panel_url)} go={go} />}
                <Usage id={s.id} stats={stats} range={range} table={table} />
                <div className="d-two mt-2.5">
                  <Logs short id={s.id} name={name} side={<Btn small soft onClick={() => go('logs')}>{t('Full log', 'Vollständiges Log')}</Btn>} />
                  <Details service={s} name={name} game={game} address={address} web={web} database={database} plan={planText} uptime={live?.state === 'running' ? live.uptime_seconds : null} running={on} template={template} />
                </div>
              </>
            ) : tab === 'logs' ? (
              <Logs id={s.id} name={name} console={game ? (on && powered ? 'on' : 'off') : undefined} />
            ) : (
              <Suspense fallback={<Wait rows={4} />}>
                {tab === 'backups' ? (
                  <Backups id={s.id} name={name} game={game} />
                ) : tab === 'schedules' ? (
                  <div className="grid gap-2.5">
                    <Schedules id={s.id} name={name} game={game} />
                    <AutoUpdate id={s.id} name={name} game={game} />
                  </div>
                ) : tab === 'files' ? (
                  <FileManager id={s.id} game={game} />
                ) : tab === 'domains' ? (
                  <Domains service={s} game={game} port={glance?.port} srv={glance?.srv} off={!on} />
                ) : (
                  <Configure service={s} name={name} game={game} template={template} info={info} plan={planText} running={on} onRestart={() => void run('restart')} onReinstall={() => setAsking('reinstall')} onCancelled={() => navigate(localePath(back[0]))} />
                )}
              </Suspense>
            )
          }
        </Views>
      )}

      {asking === 'stop' && (
        <ConfirmModal open onClose={() => setAsking(null)} onConfirm={() => void run('stop')} title={t(`Stop ${name}?`, `${name} stoppen?`)} confirmLabel={t('Stop', 'Stoppen')} busyLabel={t('Stopping…', 'Wird gestoppt …')} busy={busy}>
          {stopText(game ? 'game' : 'ocd')}
        </ConfirmModal>
      )}
      {asking === 'kill' && (
        <ConfirmModal open danger onClose={() => setAsking(null)} onConfirm={() => void run('kill')} title={t(`Force stop ${name}?`, `${name} sofort beenden?`)} confirmLabel={t('Force stop', 'Sofort beenden')} busyLabel={t('Stopping…', 'Wird beendet …')} busy={busy}>
          {t('The process stops immediately, without a clean shutdown (SIGKILL). Unsaved data and open database transactions may be lost. Only do this if a normal stop doesn’t work.', 'Der Prozess endet sofort, ohne sauberes Herunterfahren (SIGKILL). Nicht gespeicherte Daten und offene Datenbanktransaktionen können verloren gehen. Nutzen Sie das nur, wenn normales Stoppen nicht klappt.')}
        </ConfirmModal>
      )}
      {asking === 'reinstall' && (
        <ConfirmModal open danger onClose={() => setAsking(null)} onConfirm={() => void reinstall()} retype={name} title={t(`Reinstall ${name}?`, `${name} neu installieren?`)} confirmLabel={t('Reinstall', 'Neu installieren')} busyLabel={t('Starting…', 'Wird gestartet …')} busy={busy}>
          {t('The installation will run again. Files belonging to the installation may be overwritten, so create a backup first.', 'Die Installation läuft noch einmal durch. Dateien, die zur Installation gehören, können dabei überschrieben werden. Erstellen Sie vorher ein Backup.')}
          {on && ` ${t('It will be unreachable in the meantime and will start again automatically.', 'Währenddessen ist der Dienst nicht erreichbar, danach startet er von selbst.')}`}
        </ConfirmModal>
      )}
      {bundle && (
        <Modal open size="lg" onClose={() => setBundle(null)} title={t(`Export ${name}`, `${name} exportieren`)} description={t('Files to run it on your own server with Docker Compose. Nothing changes here, and your data is not included: transfer that using a backup.', 'Dateien, um die App mit Docker Compose auf einem eigenen Server zu betreiben. Hier ändert sich nichts. Ihre Daten sind nicht enthalten: Die nehmen Sie per Backup mit.')}>
          <Suspense fallback={<Wait rows={4} />}><Files bundle={bundle} /></Suspense>
        </Modal>
      )}
      {paused && <span className="sr-only" role="status">{state.text}</span>}
    </Page>
  );
}

/** What to know before anything else on the page. */
function Notes({ service: s, name, template, plan, live, game, setup }: { service: Service; name: string; template?: Template; plan?: string | null; live?: Stats['live']; game: boolean; setup: string | null }) {
  const fit =
    template && !game && live && live.memory_limit_bytes
      ? checkAppOnPlan(template, { name: plan, specs: { cpu_cores: live.cpu_limit_percent / 100 || undefined, ram_mb: live.memory_limit_bytes / 1048576, disk_gb: live.disk_limit_bytes / 1073741824 || undefined } }, language() === 'de')
      : null;
  return (
    <Bands
      items={[
        ...lifeOf(s, name),
        !!setup && /failed/.test(setup) && { id: 'setup', warn: true, title: t('The installation failed', 'Die Installation ist fehlgeschlagen'), text: t('Reinstall it in settings. If that doesn’t help, contact support.', 'Installieren Sie den Dienst in den Einstellungen neu. Falls das nicht hilft, schreiben Sie dem Support.') },
        !!s.ocd_target_node_id && { id: 'own', title: t('Runs on your own server', 'Läuft auf Ihrem eigenen Server'), text: t('Metrics, logs and backups are not available here.', 'Messwerte, Logs und Backups gibt es dafür hier nicht.') },
        !!fit && !fit.compatible && !!fit.warning && { id: 'plan', warn: true, title: t('This plan doesn’t meet the app’s requirements', 'Dieser Tarif reicht für diese App nicht aus'), text: fit.warning },
      ]}
    />
  );
}

const ROLE: Record<string, () => string> = {
  query: () => 'Query',
  rcon: () => 'RCON',
  tv: () => 'SourceTV',
  app: () => 'Rust+',
  reliable: () => t('Reliable messaging', 'Reliable Messaging'),
  txadmin: () => 'txAdmin',
  voice: () => t('Voice', 'Sprachchat'),
  web: () => 'Web',
  extra: () => t('Extra', 'Zusätzlich'),
};

interface Port {
  ip: string;
  port: number;
  role: string;
  is_primary: boolean;
}

interface DetailsProps {
  service: Service;
  name: string;
  game: boolean;
  address: string;
  web: boolean;
  database: boolean;
  plan: ReactNode;
  uptime?: number | null;
  running: boolean;
  template?: Template;
}

function Details({ service: s, name, game, address, web, database, plan, uptime, running, template }: DetailsProps) {
  const { data: ports } = useData<Port[]>(game ? `/storefront/services/${s.id}/ports` : null);
  const { data: groups } = useData<{ id: string; name: string }[]>(s.ocd_group_id ? '/storefront/ocd/groups' : null);
  const all = Array.isArray(ports) ? ports : [];
  const main = all.find((p) => p.is_primary);
  const direct = main ? `${main.ip}:${main.port}` : '';
  const group = (Array.isArray(groups) ? groups : []).find((g) => g.id === s.ocd_group_id)?.name;
  const source = sanitizeSafeUrl(template?.source_code_url, false, ['https:', 'http:']);
  const image = template?.image_repo ?? '';
  const copyAddress = t('the address', 'Adresse');
  return (
    <Panel title="Details">
      <Defs>
        {address && (
          <Def label={t('Address', 'Adresse')} acts={<>{web && <a href={`https://${address}`} target="_blank" rel="noopener noreferrer" className="s-icon" aria-label={t('Open in browser', 'Im Browser öffnen')} title={t('Open in browser', 'Im Browser öffnen')}><ExternalLink aria-hidden="true" /></a>}<CopyIcon text={address} what={copyAddress} /></>}>
            {address}
          </Def>
        )}
        {game && !address && <Def label={t('Address', 'Adresse')}>{t('It appears here once the server is set up.', 'Sie erscheint hier, sobald der Server eingerichtet ist.')}</Def>}
        {direct && direct !== address && <Def label={t('IP address', 'IP-Adresse')} acts={<CopyIcon text={direct} what={t('the IP address', 'IP-Adresse')} />}>{direct}</Def>}
        {all.length > 1 && (
          <Def label={t('Other ports', 'Weitere Ports')}>
            {all.filter((p) => !p.is_primary).map((p) => `${ROLE[p.role]?.() ?? p.role} ${p.port}`).join(', ')}
            <small>{t('Reserved for your server. Need another one? Contact support.', 'Für Ihren Server reserviert. Sie brauchen noch einen? Fragen Sie den Support.')}</small>
          </Def>
        )}
        {database && <Access service={s} />}
        <Def label={t('Plan', 'Tarif')}>{plan}</Def>
        <VersionDef id={s.id} name={name} running={running} onUpdated={() => void load(`/storefront/ocd/instances/${s.id}/pelican`).catch(() => {})} />
        {!!uptime && <Def label={t('Uptime', 'Betriebszeit')}>{span(uptime)}</Def>}
        {group && <Def label={t('Group', 'Gruppe')}>{group}</Def>}
        <IdDef id={s.id} />
        {!game && template?.spdx_license && (
          <Def label={t('Licence', 'Lizenz')} acts={source && <a href={source} target="_blank" rel="noopener noreferrer" className="s-icon" aria-label={t('Source code', 'Quellcode')} title={t('Source code', 'Quellcode')}><ExternalLink aria-hidden="true" /></a>}>
            {template.slug === 'nodvard-deck' ? t('PolyForm Noncommercial 1.0.0, hosted with permission from Nodvard', 'PolyForm Noncommercial 1.0.0, gehostet mit Erlaubnis von Nodvard') : template.spdx_license}
            {image && <small className="d-cut" title={image}>{image}</small>}
          </Def>
        )}
      </Defs>
      {!game && template?.spdx_license && (
        <p className="s-note mt-2">
          {template.slug === 'nodvard-deck'
            ? t('Based on Nodvard Deck, developed by Nico Benks; VaultScope alone operates it and provides support.', 'Basiert auf Nodvard Deck, entwickelt von Nico Benks; Betrieb und Support liegen allein bei VaultScope.')
            : t('Unmodified upstream container image & source repository disclosed in accordance with open-source and AGPLv3 Section 13 requirements.', 'Unverändertes Container-Image des Projekts; das Quellcode-Repository ist gemäß den Open-Source-Bedingungen und § 13 der AGPLv3 angegeben.')}
        </p>
      )}
    </Panel>
  );
}

/** What other programs need to reach a database app. */
function Access({ service: s }: { service: Service }) {
  const env = (s.config?.env ?? {}) as Record<string, string>;
  const [database, user, password] = {
    mariadb: [env.MARIADB_DATABASE, env.MARIADB_USER, env.MARIADB_PASSWORD],
    postgres: [env.POSTGRES_DB, env.POSTGRES_USER, env.POSTGRES_PASSWORD],
    redis: [undefined, undefined, env.SERVER_PASSWORD],
  }[s.ocd_template_slug as 'mariadb' | 'postgres' | 'redis'] ?? [];
  return (
    <>
      {database && <Def label={t('Database', 'Datenbank')} acts={<CopyIcon text={database} what={t('the name of the database', 'Name der Datenbank')} />}>{database}</Def>}
      {user && <Def label={t('User', 'Benutzer')} acts={<CopyIcon text={user} what={t('the user', 'Benutzer')} />}>{user}</Def>}
      <SecretDef label={t('Password', 'Passwort')} what={t('the password', 'Passwort')} value={password} load={async () => (await api.get<{ password?: string }>(`/storefront/services/${s.id}/credentials`))?.password} />
    </>
  );
}
