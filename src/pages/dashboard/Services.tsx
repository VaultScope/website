import { lazy, Suspense, useState, type CSSProperties } from 'react';
import { Copy, Download, ExternalLink, Layers, LayoutGrid, List as Rows, Play, RotateCw, Square, SquareTerminal } from 'lucide-react';
import { waitsForDetails } from '../../components/dash/Details';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { CopyIcon, Kind, Menu, None, Page, Panel, Spark, Status, Table, Tabs, Wait } from '../../components/dash';
import { AccountSteps } from '../../components/dash/FirstSteps';
import { Invitations, Shared } from '../../components/dash/Shared';
import { StartChoices } from '../../components/dash/Start';
import { LoadError } from '../../components/LoadError';
import { ConfirmModal } from '../../components/Modal';
import { Btn, Search, To } from '../../components/site';
import { useToast } from '../../components/Toast';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { bytes, count, day, daysUntil, euro, euroOf, percent } from '../../lib/format';
import { joinAddress } from '../../lib/gameServers';
import { GROUPS, powerGroup, type Group, type GroupPower } from '../../lib/groups';
import { useData } from '../../lib/live';
import { KINDS, orderAddress } from '../../lib/order';
import { power, useGlances, type Power } from '../../lib/power';
import { problem } from '../../lib/problem';
import { managePath, SERVICE_KIND_LABEL, type ServiceKind } from '../../lib/serviceKind';
import { isNew, isOver, kindOf, parts, period, serviceState, type Glance, type Service, type Tone } from '../../lib/services';
import { grossOf, parseTaxPolicy } from '../../lib/taxPolicy';
import { ticketState } from '../../lib/tickets';

const Stack = lazy(() => import('../../components/dash/Stack'));

export interface Bill {
  amount_due?: string;
  balance?: string;
  has_unpaid_invoices?: boolean;
  has_overdue_invoices?: boolean;
  open_invoices_count?: number;
  overdue_invoices_count?: number;
  next_charge?: string | null;
}
interface Ticket {
  id: string;
  ticket_number?: string | number;
  subject: string;
  status: string;
  updated_at?: string;
}
/** Everything the customer has. `type` narrows it down to one kind; each has its own address. */
export function Services({ type }: { type?: ServiceKind }) {
  const [query] = useSearchParams();
  const { localePath } = useLanguage();
  const app = query.get('deploy')?.trim();
  if (app && query.get('mode') !== 'vps') return <Navigate to={localePath(orderAddress({ category: 'odp', app }))} replace />;
  return <List key={type} type={type} exporting={!!app} />;
}

/** A service with everything its line in the table says. */
interface Line {
  s: Service;
  kind: ServiceKind;
  name: string;
  type: string;
  plan: string;
  state: { tone: Tone; text: string };
  /** While it is being set up: how long that takes. */
  wait: string;
  /** What happens with it next: a payment, the end of the trial or of the service. */
  next: string;
  /** Where it is reached. Empty while it is being set up. */
  address: string;
  web: boolean;
  glance?: Glance;
}

function line(s: Service, glance?: Glance): Line {
  const kind = kindOf(s);
  const { name, app, plan } = parts(s);
  const host = s.hostname || s.ip || '';
  const trial = s.is_trial ? daysUntil(s.trial_ends_at) : null;
  return {
    s,
    kind,
    name,
    type: app ?? SERVICE_KIND_LABEL[kind],
    plan: [plan, s.quota_gb && `${s.quota_gb} GB`].filter(Boolean).join(', '),
    // Whether one of these runs is only known where the data centre says so.
    state: serviceState(s.status === 'running' && !glance && kind !== 'ocd' && kind !== 'game' ? { ...s, status: 'active' } : s, glance),
    wait: waitsForDetails(s) ? t('Details needed', 'Angaben fehlen') : isNew(s) ? s.order_state_note || (kind === 'dedicated' ? t('Ready within 7 business days', 'Bereit innerhalb von 7 Werktagen') : t('Ready in a few minutes', 'In wenigen Minuten bereit')) : '',
    next: s.cancel_at_period_end ? t(`Ends ${day(s.next_due)}`, `Endet am ${day(s.next_due)}`) : trial !== null && trial >= 0 ? t(`Free until ${day(s.trial_ends_at)}`, `Kostenlos bis ${day(s.trial_ends_at)}`) : day(s.next_due),
    address: isNew(s) ? '' : kind === 'game' ? joinAddress(host, glance?.port, glance?.srv) : host,
    web: kind === 'ocd' && !s.ocd_target_node_id,
    glance,
  };
}

type View = 'list' | 'grid';
const VIEW = 'vs_services_view';

function List({ type, exporting }: { type?: ServiceKind; exporting: boolean }) {
  const { data, error, loading, reload } = useData<Service[]>('/storefront/services', { every: 30_000 });
  const mine = (Array.isArray(data) ? data : []).filter((s) => !isOver(s));
  const glances = useGlances(mine.some((s) => s.ocd_template_slug || kindOf(s) === 'vps'));
  const [words, setWords] = useState('');
  const [dialog, setDialog] = useState<'groups' | 'export' | null>(exporting ? 'export' : null);
  const [view, setView] = useState<View>(() => (localStorage.getItem(VIEW) === 'grid' ? 'grid' : 'list'));
  const look = (as: View) => {
    setView(as);
    localStorage.setItem(VIEW, as);
  };
  const navigate = useNavigate();
  const { localePath } = useLanguage();

  const now = KINDS.find((k) => k.kind === type);
  const [query, setQuery] = useSearchParams();
  const { data: made } = useData<Group[]>(type === 'ocd' && mine.some((s) => s.ocd_group_id) ? GROUPS : null);
  const groups = (Array.isArray(made) ? made : []).filter((g) => mine.some((s) => s.ocd_group_id === g.id));
  const group = groups.find((g) => g.id === query.get('group'));
  const order = [...KINDS.map((k) => k.kind), 'unknown'];
  const all = mine
    .map((s) => line(s, glances.get(s.id)))
    .filter((l) => (!now || l.kind === now.kind) && (!group || l.s.ocd_group_id === group.id))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name));
  const wanted = words.trim().toLowerCase();
  const shown = all.filter((l) => !wanted || [l.name, l.type, l.plan, l.s.hostname, l.s.ip].join(' ').toLowerCase().includes(wanted));
  const starting = all.filter((l) => isNew(l.s)).length;
  const dialogs = dialog && <Suspense fallback={null}><Stack view={dialog} onClose={() => setDialog(null)} services={mine} /></Suspense>;
  const title = now?.name ?? t('Services', 'Dienste');
  const services = count(all.length, t('service', 'Dienst'), t('services', 'Dienste'));

  if (error && !data) {
    return (
      <Page title={title}>
        <LoadError what={t('your services', 'Ihre Dienste')} onRetry={reload} />
      </Page>
    );
  }
  if (!loading && !mine.length && !now) {
    return (
      <Page title={t('No services yet', 'Noch keine Dienste')} text={t('What do you want to run? Everything can be cancelled at the end of each period.', 'Was möchten Sie betreiben? Alles ist zum Ende jedes Zeitraums kündbar.')}>
        <Invitations />
        <StartChoices />
        <Shared />
        <AccountSteps className="mt-2.5" />
        {dialogs}
      </Page>
    );
  }

  return (
    <Page
      title={title}
      text={loading ? ' ' : !all.length ? t('No services yet', 'Noch keine Dienste') : !starting ? services : starting === all.length ? t(`${services}, being set up`, `${services} in Einrichtung`) : t(`${services}, ${starting} being set up`, `${services}, ${starting} in Einrichtung`)}
      side={
        <>
          {all.length > 5 && <Search label={t('Name or address', 'Name oder Adresse')} value={words} onChange={setWords} clear={t('Clear search', 'Suche zurücksetzen')} />}
          {all.length > 1 && (
            <div className="d-views" role="group" aria-label={t('View', 'Ansicht')}>
              <button type="button" className="s-icon" aria-pressed={view === 'list'} onClick={() => look('list')} aria-label={t('List', 'Liste')} title={t('List', 'Liste')}><Rows aria-hidden="true" /></button>
              <button type="button" className="s-icon" aria-pressed={view === 'grid'} onClick={() => look('grid')} aria-label={t('Grid', 'Kacheln')} title={t('Grid', 'Kacheln')}><LayoutGrid aria-hidden="true" /></button>
            </div>
          )}
          {type === 'ocd' && all.length > 0 && (
            <>
              <Btn soft onClick={() => setDialog('groups')}><Layers aria-hidden="true" />{t('Groups', 'Gruppen')}</Btn>
              <Btn soft onClick={() => setDialog('export')}><Download aria-hidden="true" />Export</Btn>
            </>
          )}
          <Btn href={now ? orderAddress({ category: now.id }) : '/dashboard/new'}>{now ? now.add : t('New service', 'Neuer Dienst')}</Btn>
        </>
      }
    >
      {!now && <Invitations />}
      {!now && <Notices />}
      {!now && <AccountSteps className="mb-2.5" />}
      {!loading && (
        <div className="d-tools">
          {/* On a wide screen the navigation has these. */}
          <Tabs
            className="d-types"
            label={t('Service type', 'Art des Dienstes')}
            value={type ?? 'all'}
            onChange={(kind) => navigate(localePath(KINDS.find((k) => k.kind === kind)?.path ?? '/dashboard'), { replace: true })}
            items={[
              { id: 'all' as ServiceKind | 'all', name: t('All', 'Alle'), count: mine.length },
              ...KINDS.map((k) => ({ id: k.kind, name: k.short, count: mine.filter((s) => kindOf(s) === k.kind).length })).filter((k) => k.count || k.id === type),
            ]}
          />
        </div>
      )}
      {groups.length > 0 && (
        <Tabs
          label={t('Group', 'Gruppe')}
          value={group?.id ?? 'all'}
          onChange={(id) => setQuery((q) => (id === 'all' ? q.delete('group') : q.set('group', id), q), { replace: true })}
          items={[
            { id: 'all', name: t('All apps', 'Alle Apps') },
            ...groups.map((g) => ({ id: g.id, name: g.name, count: mine.filter((s) => s.ocd_group_id === g.id).length })),
          ]}
        />
      )}
      {group && <Together key={group.id} group={group} lines={all} />}
      {loading ? (
        <Wait rows={6} what={t('Loading your services', 'Ihre Dienste werden geladen')} />
      ) : !all.length && now ? (
        <None title={now.none} act={<Btn href={orderAddress({ category: now.id })}>{t('Order now', 'Jetzt bestellen')}</Btn>}>{now.text}</None>
      ) : !shown.length ? (
        <None title={t('Nothing found', 'Nichts gefunden')} act={<Btn soft onClick={() => setWords('')}>{t('Clear search', 'Suche zurücksetzen')}</Btn>}>{t(`No service has “${words.trim()}” in its name or address.`, `Kein Dienst hat „${words.trim()}“ im Namen oder in der Adresse.`)}</None>
      ) : view === 'grid' ? (
        <Cards lines={shown} label={title} />
      ) : (
        <Lines lines={shown} label={title} />
      )}
      {!now && !loading && <Shared />}
      {!now && !loading && <Next services={mine} />}
      {dialogs}
    </Page>
  );
}

/** A group as a whole: what it costs, what it uses, and the switches for all of it. */
function Together({ group, lines }: { group: Group; lines: Line[] }) {
  const { success, error: failed } = useToast();
  const { data: config } = useData('/storefront/config');
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const tax = parseTaxPolicy(config);
  const known = lines.map((l) => l.glance).filter((g) => !!g?.cpu_percent.length) as Glance[];
  const monthly = lines.reduce((sum, { s }) => sum + (s.is_trial ? 0 : grossOf(Number(s.price) || 0, tax) / (period(s).months || 1)), 0);
  const sum = (of: (g: Glance) => number | null | undefined) => known.reduce((all, g) => all + (of(g) ?? 0), 0);
  // The same hour of every app, counted from the newest. The plans together are 100.
  const hours = Math.max(0, ...known.map((g) => g.cpu_percent.length));
  const limit = sum((g) => g.cpu_limit_percent ?? 100) || 100;
  const values = Array.from({ length: hours }, (_, i) => {
    const hour = known.map((g) => g.cpu_percent.at(i - hours)).filter((v): v is number => typeof v === 'number');
    return hour.length ? (hour.reduce((a, b) => a + b, 0) / limit) * 100 : null;
  });
  const last = values.findLast((v) => v !== null);
  const run = async (action: GroupPower) => {
    setBusy(true);
    try {
      success(await powerGroup(group.id, action));
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy(false);
      setAsking(false);
    }
  };
  return (
    <section className="d-panel d-together" aria-label={group.name}>
      <dl>
        <div><dt>{t('Per month', 'Pro Monat')}</dt><dd>{euro(monthly)}</dd></div>
        {last !== undefined && <div><dt>CPU</dt><dd>{percent(last)}</dd></div>}
        {known.length > 0 && <div><dt>RAM</dt><dd>{bytes(sum((g) => g.memory_bytes))}</dd></div>}
        {known.length > 0 && <div><dt>{t('Traffic, 24 h', 'Traffic, 24 Std.')}</dt><dd>{bytes(sum((g) => g.traffic_bytes))}</dd></div>}
      </dl>
      {last !== undefined && <Spark values={values} max={25} wide />}
      <div className="d-acts">
        <Btn small soft disabled={busy} onClick={() => void run('restart')}><RotateCw aria-hidden="true" />{t('Restart all', 'Alle neu starten')}</Btn>
        <Menu
          label={t(`Actions for ${group.name}`, `Aktionen für ${group.name}`)}
          items={[
            { label: t('Start all', 'Alle starten'), icon: Play, onClick: () => void run('start') },
            { label: t('Stop all', 'Alle stoppen'), icon: Square, onClick: () => setAsking(true) },
          ]}
        />
      </div>
      {asking && (
        <ConfirmModal open onClose={() => setAsking(false)} onConfirm={() => void run('stop')} title={t(`Stop all apps in “${group.name}”?`, `Alle Apps in „${group.name}“ stoppen?`)} confirmLabel={t('Stop all', 'Alle stoppen')} busyLabel={t('Stopping…', 'Wird gestoppt …')} busy={busy}>
          {t('They won’t be reachable until you start them again. Billing continues, and all data will be kept.', 'Die Apps sind erst wieder erreichbar, wenn Sie sie starten. Die Abrechnung läuft weiter, und alle Daten bleiben erhalten.')}
        </ConfirmModal>
      )}
    </section>
  );
}

function Lines({ lines, label }: { lines: Line[]; label: string }) {
  const { data } = useData<Group[]>(lines.some((l) => l.s.ocd_group_id) ? GROUPS : null);
  const group = new Map((Array.isArray(data) ? data : []).map((g) => [g.id, g.name]));
  return (
    <section className="d-panel" aria-label={label}>
      <Table
        label={label}
        rows={lines}
        id={(l) => l.s.id}
        columns={[
          {
            name: 'Name',
            width: 'minmax(180px, 1.5fr)',
            cell: (l) => (
              <span className="d-name">
                <Kind kind={l.kind} slug={l.s.ocd_template_slug} />
                <To href={managePath(l.kind, l.s.id)} className="d-over d-cut">{l.name}</To>
              </span>
            ),
          },
          { name: t('Type', 'Typ'), width: 'minmax(100px, 1fr)', from: 's', cell: (l) => <span className="d-cut">{l.type}</span> },
          { name: 'Status', width: 'minmax(max-content, 0.8fr)', cell: (l) => <Status tone={l.state.tone}>{l.state.text}</Status> },
          { name: t('Address', 'Adresse'), width: 'minmax(150px, 1.7fr)', cell: (l) => <Address line={l} /> },
          { name: t('Plan', 'Tarif'), width: 'minmax(90px, 1fr)', from: 'l', cell: (l) => <span className="d-cut" title={l.plan}>{l.plan || '–'}</span> },
          group.size > 0 && { name: t('Group', 'Gruppe'), width: 'minmax(70px, 0.7fr)', from: 'l', cell: (l: Line) => <span className="d-cut">{group.get(l.s.ocd_group_id ?? '') ?? '–'}</span> },
          lines.some((l) => l.glance?.cpu_percent.length) && { name: t('CPU, 24 hours', 'CPU, 24 Stunden'), width: '156px', from: 'm', cell: (l: Line) => <Cpu glance={l.glance} /> },
          { name: t('Next payment', 'Nächste Zahlung'), width: 'minmax(max-content, 0.5fr)', from: 'm', cell: (l) => <span className="whitespace-nowrap">{l.next}</span> },
          { name: t('Actions', 'Aktionen'), width: '36px', quiet: true, end: true, cell: (l) => <Actions line={l} /> },
        ]}
      />
    </section>
  );
}

/** The same as cards: room for what an app or a game server uses. */
function Cards({ lines, label }: { lines: Line[]; label: string }) {
  return (
    <ul className="d-cards" aria-label={label}>
      {lines.map((l) => {
        const g = l.glance;
        const cpu = load(g);
        return (
          <li key={l.s.id} className="d-card">
            <div className="d-name">
              <Kind kind={l.kind} slug={l.s.ocd_template_slug} />
              <div>
                <h2><To href={managePath(l.kind, l.s.id)} className="d-over">{l.name}</To></h2>
                <small>{l.type}</small>
              </div>
              <Actions line={l} />
            </div>
            <div className="d-card-at">
              <Status tone={l.state.tone}>{l.state.text}</Status>
              <Address line={l} />
            </div>
            {cpu && (
              <div className="d-card-use">
                <Spark values={cpu.values} max={25} wide />
                <dl>
                  <div><dt>CPU</dt><dd>{percent(cpu.last)}</dd></div>
                  <div><dt>RAM</dt><dd>{bytes(g?.memory_bytes)}</dd></div>
                  <div><dt>{t('Traffic, 24 h', 'Traffic, 24 Std.')}</dt><dd>{bytes(g?.traffic_bytes)}</dd></div>
                </dl>
              </div>
            )}
            <p className="d-card-foot"><span className="d-cut">{l.plan || l.type}</span><span>{l.next}</span></p>
          </li>
        );
      })}
    </ul>
  );
}

function Address({ line: l }: { line: Line }) {
  if (!l.address) return <span className="d-cut" title={l.wait}>{l.wait || '–'}</span>;
  return (
    <span className="d-where">
      {l.web ? (
        <a href={`https://${l.address}`} target="_blank" rel="noopener noreferrer" className="d-link"><span>{l.address}</span></a>
      ) : (
        <span className="d-link"><span>{l.address}</span></span>
      )}
      <CopyIcon text={l.address} what={t(`the address of ${l.name}`, `Adresse von ${l.name}`)} />
    </span>
  );
}

/** How much of the CPU that its plan has a service used: the last 24 hours, and the last of them. */
function load(glance?: Glance): { values: (number | null)[]; last: number } | null {
  const values = (glance?.cpu_percent ?? []).map((v) => (v === null ? null : (v / (glance?.cpu_limit_percent || 100)) * 100));
  const last = values.findLast((v) => v !== null);
  return last === undefined || last === null ? null : { values, last };
}

function Cpu({ glance }: { glance?: Glance }) {
  const cpu = load(glance);
  if (!cpu) return <>–</>;
  return (
    <span className="flex items-center gap-3" title={t(`${percent(cpu.last, 1)} of the plan’s CPU in the last hour`, `${percent(cpu.last, 1)} der CPU des Tarifs in der letzten Stunde`)}>
      <Spark values={cpu.values} max={25} />
      <span className="tabular-nums whitespace-nowrap">{percent(cpu.last)}</span>
    </span>
  );
}

export const POWER_SAID: Record<Power, (name: string) => string> = {
  start: (name) => t(`${name} is starting.`, `${name} startet.`),
  stop: (name) => t(`${name} is stopping.`, `${name} wird gestoppt.`),
  restart: (name) => t(`${name} is restarting.`, `${name} startet neu.`),
  kill: (name) => t(`${name} was stopped immediately.`, `${name} wurde sofort gestoppt.`),
};

/** What stopping means, before it happens. */
export const stopText = (kind: ServiceKind) =>
  kind === 'game'
    ? t('Connected players will be disconnected. Billing continues, and all data will be kept.', 'Wer gerade spielt, wird getrennt. Die Abrechnung läuft weiter, und alle Daten bleiben erhalten.')
    : kind === 'vps' || kind === 'dedicated'
      ? t('The system will shut down, and nothing on it will be reachable until you start it again. Billing continues, and all data will be kept.', 'Das System fährt herunter, und bis zum nächsten Start ist nichts darauf erreichbar. Die Abrechnung läuft weiter, und alle Daten bleiben erhalten.')
      : t('It won’t be reachable until you start it again. Billing continues, and all data will be kept.', 'Die App ist erst wieder erreichbar, wenn Sie sie starten. Die Abrechnung läuft weiter, und alle Daten bleiben erhalten.');

function Actions({ line: l }: { line: Line }) {
  const { success, error: failed } = useToast();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (action: Power) => {
    setBusy(true);
    try {
      await power(l.s.id, action);
      success(POWER_SAID[action](l.name));
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy(false);
      setAsking(false);
    }
  };
  const powered = l.s.status === 'running' && !l.s.ocd_target_node_id && (l.kind === 'ocd' || l.kind === 'game' || (l.kind === 'vps' && !!l.glance));
  const off = l.glance?.running === false;
  const items = [
    l.web && !!l.address && { label: t('Open in browser', 'Im Browser öffnen'), icon: ExternalLink, href: `https://${l.address}` },
    !!l.address && { label: t('Copy address', 'Adresse kopieren'), icon: Copy, onClick: () => void navigator.clipboard?.writeText(l.address).then(() => success(t('Address copied.', 'Adresse kopiert.')), () => failed(t('The address could not be copied.', 'Die Adresse konnte nicht kopiert werden.'))) },
    powered && 'line' as const,
    powered && off && { label: t('Start', 'Starten'), icon: Play, onClick: () => void run('start') },
    powered && !off && { label: t('Restart', 'Neu starten'), icon: RotateCw, onClick: () => void run('restart') },
    powered && !off && { label: t('Stop', 'Stoppen'), icon: Square, onClick: () => setAsking(true) },
    (l.kind === 'ocd' || l.kind === 'game') && l.s.status === 'running' && { label: l.kind === 'game' ? t('Console', 'Konsole') : 'Logs', icon: SquareTerminal, href: `${managePath(l.kind, l.s.id)}?tab=logs` },
  ];
  if (!items.some(Boolean)) return null;
  return (
    <>
      <Menu label={t(`Actions for ${l.name}`, `Aktionen für ${l.name}`)} items={items} />
      {asking && (
        <ConfirmModal open onClose={() => setAsking(false)} onConfirm={() => void run('stop')} title={t(`Stop ${l.name}?`, `${l.name} stoppen?`)} confirmLabel={t('Stop', 'Stoppen')} busyLabel={t('Stopping…', 'Wird gestoppt …')} busy={busy}>
          {stopText(l.kind)}
        </ConfirmModal>
      )}
    </>
  );
}

/** What waits for the customer: an unpaid invoice, an answer from support. */
function Notices() {
  const { data: bill } = useData<Bill>('/storefront/billing');
  const { data: tickets } = useData<Ticket[]>('/storefront/tickets');
  const waiting = (Array.isArray(tickets) ? tickets : []).filter((ticket) => ticket.status === 'waiting_customer');
  const late = !!bill?.has_overdue_invoices;
  if (!bill?.has_unpaid_invoices && !waiting.length) return null;
  const amount = euroOf(bill?.amount_due ?? bill?.balance);
  const invoices = [t('invoice', 'Rechnung'), t('invoices', 'Rechnungen')] as const;
  return (
    <div className="d-grid mb-2.5" style={{ gap: 8 }}>
      {bill?.has_unpaid_invoices && (
        <div className="s-band" data-tone={late ? 'warn' : undefined} role={late ? 'alert' : undefined}>
          <div>
            <h2>{late ? `${count(bill.overdue_invoices_count || 1, ...invoices)} ${t('overdue', 'überfällig')}` : count(bill.open_invoices_count || 1, t('unpaid invoice', 'offene Rechnung'), t('unpaid invoices', 'offene Rechnungen'))}</h2>
            <p>
              {t(`${amount} to pay.`, `${amount} zu zahlen.`)}{late && t(' Please pay soon, so that your services are not paused.', ' Bitte zahlen Sie bald, damit Ihre Dienste nicht pausiert werden.')}
            </p>
          </div>
          <div className="s-btns"><Btn small soft={!late} href="/dashboard/billing">{late ? t('Pay now', 'Jetzt bezahlen') : t('View and pay', 'Ansehen und bezahlen')}</Btn></div>
        </div>
      )}
      {waiting.slice(0, 2).map((ticket) => (
        <div key={ticket.id} className="s-band">
          <div>
            <h2>{t('Support has replied', 'Der Support hat geantwortet')}</h2>
            <p>{ticket.subject}</p>
          </div>
          <div className="s-btns"><Btn small soft href={`/dashboard/support/${ticket.id}`}>{t('Read', 'Lesen')}</Btn></div>
        </div>
      ))}
    </div>
  );
}

/** What comes next, below the services: the payments, and what support is working on. */
function Next({ services }: { services: Service[] }) {
  const { data: tickets } = useData<Ticket[]>('/storefront/tickets');
  const { data: config } = useData('/storefront/config');
  const tax = parseTaxPolicy(config);
  const due = services
    .filter((s) => s.next_due && !s.cancel_at_period_end && Number(s.price) > 0)
    .sort((a, b) => String(a.next_due).localeCompare(String(b.next_due)));
  const open = (Array.isArray(tickets) ? tickets : []).filter((ticket) => ticket.status !== 'closed');
  return (
    <div className="d-grid even mt-2.5" style={{ '--col': '360px' } as CSSProperties}>
      <Panel title={t('Next payments', 'Nächste Zahlungen')} side={<Btn small soft href="/dashboard/billing">{t('Billing', 'Abrechnung')}</Btn>}>
        {due.length ? (
          <ul className="d-lines">
            {due.slice(0, 4).map((s) => (
              <li key={s.id}>
                <div>
                  <b>{parts(s).name}</b>
                  <small>{day(s.next_due)}</small>
                </div>
                <span className="s-price">{euro(grossOf(Number(s.price), tax))}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="s-dim">{t('Nothing is due.', 'Es steht nichts an.')}</p>
        )}
      </Panel>
      <Panel title="Support" side={<Btn small soft href="/dashboard/support">{open.length ? t('All tickets', 'Alle Tickets') : t('Ask a question', 'Frage stellen')}</Btn>}>
        {open.length ? (
          <ul className="d-lines">
            {open.slice(0, 4).map((ticket) => (
              <li key={ticket.id}>
                <div>
                  <b><To href={`/dashboard/support/${ticket.id}`} className="s-quiet">{ticket.subject}</To></b>
                  <small>{ticketState(ticket).text}</small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="s-dim">{t('You have no open tickets.', 'Sie haben keine offenen Tickets.')}</p>
        )}
      </Panel>
    </div>
  );
}
