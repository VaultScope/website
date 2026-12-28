import { Suspense, lazy, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CopyIcon, Def, Defs, Many, None, Page, Panel, Status, Switch, Wait } from '../../components/dash';
import type { Bundle } from '../../components/dash/Files';
import { LoadError } from '../../components/LoadError';
import { ConfirmModal, Modal } from '../../components/Modal';
import { Btn } from '../../components/site';
import { useToast } from '../../components/Toast';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { count, time } from '../../lib/format';
import { changed, load, useData } from '../../lib/live';
import { orderAddress } from '../../lib/order';
import { problem } from '../../lib/problem';
import { describe, isNew, isOver, kindOf, type Service, type Tone } from '../../lib/services';

const Files = lazy(() => import('../../components/dash/Files').then((m) => ({ default: m.Files })));

const MOVES = '/storefront/ocd/moves';

type State = 'waiting' | 'expired' | 'running' | 'done' | 'failed' | 'cancelled';
interface Move {
  id: string;
  service_ids: string[];
  keep_running: boolean;
  state: State;
  step: string | null;
  step_service: string | null;
  server_name: string | null;
  problem: string | null;
  folder: string;
  created_at: string;
  finished_at: string | null;
}
interface Command {
  id: string;
  command: string;
  expires_at: string;
  apps: { service_id: string; ports: number[]; databases: string[] }[];
}

const STATE: Record<State, [Tone, string, string]> = {
  waiting: ['wait', 'Not started', 'Nicht begonnen'],
  expired: ['off', 'Not started', 'Nicht begonnen'],
  running: ['busy', 'Moving', 'Läuft'],
  done: ['ok', 'Moved', 'Umgezogen'],
  failed: ['warn', 'Failed', 'Fehlgeschlagen'],
  cancelled: ['off', 'Cancelled', 'Abgebrochen'],
};
const AT: Record<string, number> = { prepare: 0, images: 0, copy: 1, load: 1, unpack: 1, start: 2 };

/** Takes apps and game servers along to a server of one's own: a command there does it, and this page shows how far it is. */
export default function MovePage() {
  const { success, error: failed } = useToast();
  const [query] = useSearchParams();
  const { data: services, error, loading, reload } = useData<Service[]>('/storefront/services');
  const [command, setCommand] = useState<Command | null>(null);
  const [every, setEvery] = useState(30_000);
  const { data: moves } = useData<Move[]>(MOVES, { every });
  const all = Array.isArray(moves) ? moves : [];
  const under = all.find((m) => m.state === 'running');
  const pace = under || command ? 2000 : 30_000;
  if (pace !== every) setEvery(pace);

  const apps = (Array.isArray(services) ? services : []).filter((s) => !isOver(s) && !isNew(s) && s.status === 'running' && ['ocd', 'game'].includes(kindOf(s)) && !s.ocd_target_node_id);
  const nameOf = (id: string) => {
    const s = (Array.isArray(services) ? services : []).find((x) => x.id === id);
    return s ? describe(s).name : t('An app that has ended', 'Eine beendete App');
  };
  const [picked, setPicked] = useState<string[] | null>(null);
  const group = query.get('group');
  const start = apps.filter((a) => (group ? a.ocd_group_id === group : a.id === query.get('app'))).map((a) => a.id);
  const chosen = (picked ?? start).filter((id) => apps.some((a) => a.id === id));
  const [keep, setKeep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ending, setEnding] = useState(false);
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [again, setAgain] = useState(false);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
      await load(MOVES).catch(() => {});
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy(false);
      setEnding(false);
    }
  };
  const make = () => run(async () => { setCommand(await api.post<Command>(MOVES, { service_ids: chosen, keep_running: keep })); setAgain(false); });
  const files = () =>
    run(async () => {
      const made = await api.post<{ portable_bundle: Bundle }>('/storefront/ocd/migrate', { scope: chosen.length > 1 ? 'stack' : 'app', service_ids: chosen, group_ids: [], destination_type: 'export_bundle' });
      setBundle(made.portable_bundle);
    });
  const cancel = (id: string) =>
    run(async () => {
      await api.delete(`${MOVES}/${id}`);
      setCommand(null);
      changed('/storefront/ocd/glances');
      success(t('Cancelled. Stopped apps start again here.', 'Abgebrochen. Gestoppte Apps starten hier wieder.'));
    });

  const mine = command && all.find((m) => m.id === command.id);
  // The one this page is about: under way, or the one that was just made here.
  const now = under ?? (mine && !again ? mine : undefined);
  const waiting = command && !again && (!mine || mine.state === 'waiting');
  const past = all.filter((m) => m !== now && ['done', 'failed', 'cancelled'].includes(m.state));
  const databases = command?.apps.flatMap((a) => a.databases.map((d) => `${d} (${nameOf(a.service_id)})`)) ?? [];

  const page = { title: t('Move to your own server', 'Auf eigenen Server umziehen'), back: ['/dashboard/odp', t('Back to OCD apps', 'Zurück zu OCD-Apps')] as [string, string] };
  if (error && !services) return <Page {...page}><LoadError what={t('your apps', 'Ihre Apps')} onRetry={reload} /></Page>;
  if (loading || !moves) return <Page {...page}><Wait rows={4} /></Page>;

  return (
    <Page {...page} text={t('Your apps run there in the same containers, with the same settings and data.', 'Ihre Apps laufen dort in denselben Containern, mit denselben Einstellungen und Daten.')}>
      <div className="d-panels">
        {waiting ? (
          <Panel
            title={t('Run this on your server', 'Diesen Befehl auf Ihrem Server ausführen')}
            text={t(`It moves ${chosenNames(command.apps.map((a) => nameOf(a.service_id)))}, works once, and is valid until ${time(command.expires_at)}.`, `Er zieht ${chosenNames(command.apps.map((a) => nameOf(a.service_id)))} um, funktioniert einmal und gilt bis ${time(command.expires_at)}.`)}
            side={<Btn small soft onClick={() => void cancel(command.id)} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>}
          >
            <div className="d-setup">
              <div className="d-file">
                <pre tabIndex={0}>{command.command}</pre>
                <CopyIcon text={command.command} what={t('the command', 'Befehl')} />
              </div>
              {databases.length > 0 && <p className="s-wrong !mx-0">{t(`Not included: the databases ${databases.join(', ')}. Export them yourself first.`, `Nicht dabei: die Datenbanken ${databases.join(', ')}. Exportieren Sie diese vorher selbst.`)}</p>}
              <p className="s-dim" role="status">{t('Waiting for your server…', 'Warten auf Ihren Server …')}</p>
            </div>
          </Panel>
        ) : now?.state === 'running' ? (
          <Running move={now} nameOf={nameOf} onCancel={() => setEnding(true)} />
        ) : now && now.state !== 'cancelled' ? (
          <Over move={now} ports={command?.apps} nameOf={nameOf} onAgain={() => { setAgain(true); setCommand(null); }} />
        ) : !apps.length ? (
          <None title={t('Nothing to move', 'Nichts zum Umziehen')} act={<Btn href={orderAddress({ category: 'odp' })}>{t('Order an app', 'App bestellen')}</Btn>}>{t('Active OCD apps and game servers can be moved to a server of your own at any time.', 'Aktive OCD-Apps und Gameserver können Sie jederzeit auf einen eigenen Server umziehen.')}</None>
        ) : (
          <Panel title={t('What should move?', 'Was soll umziehen?')}>
            <div className="grid gap-5">
              <Many label={t('Apps and game servers', 'Apps und Gameserver')} value={chosen} onChange={setPicked} items={apps.map((a) => [a.id, describe(a).name] as const)} />
              <Switch checked={keep} onChange={setKeep} label={t('Keep them running here as well', 'Hier ebenfalls weiterlaufen lassen')} text={t('Otherwise they stay stopped here afterwards, so that nothing runs twice.', 'Sonst bleiben sie hier danach gestoppt, damit nichts doppelt läuft.')} />
              <ul className="d-points">
                <li>{t('Any Linux server with root access works: a VPS or dedicated server from us, or one from elsewhere. Docker is installed if it is missing.', 'Es geht mit jedem Linux-Server mit Root-Zugriff: einem VPS oder dedizierten Server von uns oder von woanders. Docker wird installiert, falls es fehlt.')}</li>
                <li>{t('Each app is stopped here while its data is copied. If something goes wrong, it starts again here.', 'Jede App wird hier gestoppt, während ihre Daten kopiert werden. Geht etwas schief, startet sie hier wieder.')}</li>
                <li>{t('Addresses ending in vaultscope.dev stay here. On your server, apps are reached under its IP address and the same ports.', 'Adressen mit vaultscope.dev bleiben hier. Auf Ihrem Server erreichen Sie die Apps unter dessen IP-Adresse und denselben Ports.')}</li>
                <li>{t('You pay for the apps here until you cancel them.', 'Sie zahlen die Apps hier, bis Sie sie kündigen.')}</li>
              </ul>
              <div className="s-btns">
                <Btn onClick={() => void make()} disabled={busy || !chosen.length}>{busy ? t('One moment…', 'Einen Moment …') : t('Show command', 'Befehl anzeigen')}</Btn>
                <Btn soft onClick={() => void files()} disabled={busy || !chosen.length}>{t('Only the files', 'Nur die Dateien')}</Btn>
              </div>
            </div>
          </Panel>
        )}
        {past.length > 0 && (
          <Panel title={t('Earlier moves', 'Frühere Umzüge')}>
            <ul className="d-lines">
              {past.map((m) => (
                <li key={m.id}>
                  <div>
                    <h3 className="s-h3">{chosenNames(m.service_ids.map(nameOf))}</h3>
                    <small>{[m.server_name && t(`to ${m.server_name}`, `nach ${m.server_name}`), time(m.finished_at ?? m.created_at)].filter(Boolean).join(', ')}</small>
                  </div>
                  <Status tone={STATE[m.state][0]}>{t(STATE[m.state][1], STATE[m.state][2])}</Status>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      {ending && under && (
        <ConfirmModal open danger onClose={() => setEnding(false)} onConfirm={() => void cancel(under.id)} title={t('Cancel the move?', 'Umzug abbrechen?')} confirmLabel={t('Cancel move', 'Umzug abbrechen')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
          {t('What was copied to your server so far is deleted there. Your apps start again here.', 'Was schon auf Ihren Server kopiert wurde, wird dort gelöscht. Ihre Apps starten hier wieder.')}
        </ConfirmModal>
      )}
      {bundle && (
        <Modal open size="lg" onClose={() => setBundle(null)} title={t('Files for Docker Compose', 'Dateien für Docker Compose')} description={t('To set it up yourself. Your data is not in there: download a backup of each app, too. The files contain passwords.', 'Zum Selbsteinrichten. Ihre Daten sind nicht dabei: Laden Sie auch von jeder App ein Backup herunter. Die Dateien enthalten Passwörter.')}>
          <Suspense fallback={<Wait rows={4} />}><Files bundle={bundle} /></Suspense>
        </Modal>
      )}
    </Page>
  );
}

/** Up to three by name. */
const chosenNames = (names: string[]) => (names.length > 3 ? `${names.slice(0, 2).join(', ')} ${t(`and ${names.length - 2} more`, `und ${names.length - 2} weitere`)}` : names.length > 1 ? `${names.slice(0, -1).join(', ')} ${t('and', 'und')} ${names.at(-1)}` : (names[0] ?? ''));

function Running({ move: m, nameOf, onCancel }: { move: Move; nameOf: (id: string) => string; onCancel: () => void }) {
  const steps = [t('Prepare the server', 'Server vorbereiten'), t('Copy the data', 'Daten kopieren'), t('Start', 'Starten')];
  const at = AT[m.step ?? ''] ?? 0;
  const app = m.step_service ? nameOf(m.step_service) : '';
  const which = m.service_ids.length > 1 && m.step_service ? ` (${t(`${m.service_ids.indexOf(m.step_service) + 1} of ${m.service_ids.length}`, `${m.service_ids.indexOf(m.step_service) + 1} von ${m.service_ids.length}`)})` : '';
  const doing: Record<string, string> = {
    prepare: t('Docker is being set up.', 'Docker wird eingerichtet.'),
    images: t('The containers are being downloaded.', 'Die Container werden heruntergeladen.'),
    copy: t(`${app} is stopped here and its data is being copied${which}.`, `${app} ist hier gestoppt, die Daten werden kopiert${which}.`),
    load: t(`The data of ${app} is on its way to your server${which}.`, `Die Daten von ${app} sind unterwegs zu Ihrem Server${which}.`),
    unpack: t(`The data of ${app} is being unpacked${which}.`, `Die Daten von ${app} werden entpackt${which}.`),
    start: t('Everything is there. It is being started and watched for a moment.', 'Alles ist da. Es wird gestartet und kurz beobachtet.'),
  };
  return (
    <Panel title={m.server_name ? t(`Moving to ${m.server_name}`, `Umzug nach ${m.server_name}`) : t('Moving', 'Umzug läuft')} text={chosenNames(m.service_ids.map(nameOf))} side={<Btn small soft onClick={onCancel}>{t('Cancel', 'Abbrechen')}</Btn>}>
      <ol className="d-steps" aria-label={t(`Step ${at + 1} of ${steps.length}`, `Schritt ${at + 1} von ${steps.length}`)}>
        {steps.map((step, i) => <li key={step} data-at={i < at ? 'done' : i === at ? 'now' : undefined} aria-current={i === at ? 'step' : undefined}>{step}</li>)}
      </ol>
      <p className="mt-3" role="status">{doing[m.step ?? ''] ?? doing.prepare}</p>
    </Panel>
  );
}

function Over({ move: m, ports, nameOf, onAgain }: { move: Move; ports?: Command['apps']; nameOf: (id: string) => string; onAgain: () => void }) {
  if (m.state === 'done') {
    return (
      <Panel
        title={t(`Moved to ${m.server_name ?? 'your server'}`, `Umgezogen nach ${m.server_name ?? 'Ihrem Server'}`)}
        text={m.keep_running ? t('They run there and here now.', 'Sie laufen jetzt dort und hier.') : t('They run there now and are stopped here. Check them, then cancel what you no longer need here.', 'Sie laufen jetzt dort und sind hier gestoppt. Prüfen Sie alles und kündigen Sie dann, was Sie hier nicht mehr brauchen.')}
        side={<Btn small soft onClick={onAgain}>{t('Move more', 'Weitere umziehen')}</Btn>}
      >
        <Defs>
          {m.service_ids.map((id) => {
            const its = ports?.find((p) => p.service_id === id)?.ports ?? [];
            return <Def key={id} label={nameOf(id)}>{its.length ? t(`${count(its.length, 'Port', 'Ports')} ${its.join(', ')}`, `${count(its.length, 'Port', 'Ports')} ${its.join(', ')}`).replace(/^\d+ /, '') : '–'}</Def>;
          })}
          <Def label={t('Folder there', 'Ordner dort')} acts={<CopyIcon text={m.folder} what={t('the folder', 'Ordner')} />}><span className="d-code">{m.folder}</span></Def>
        </Defs>
      </Panel>
    );
  }
  return (
    <Panel
      title={m.state === 'expired' ? t('The command has expired', 'Der Befehl ist abgelaufen') : t('The move failed', 'Der Umzug ist fehlgeschlagen')}
      text={m.state === 'expired' ? t('It was not run in time. Nothing has changed.', 'Er wurde nicht rechtzeitig ausgeführt. Es hat sich nichts geändert.') : t('Apps that ran before start again here, and nothing was left on your server.', 'Apps, die vorher liefen, starten hier wieder. Auf Ihrem Server ist nichts zurückgeblieben.')}
      side={<Btn small onClick={onAgain}>{t('Try again', 'Noch einmal versuchen')}</Btn>}
    >
      {m.problem === 'silent' ? (
        <p>{t('Your server stopped answering. Check that it is on and connected. The folder of the move may still be there and has to be deleted first: ', 'Ihr Server hat sich nicht mehr gemeldet. Prüfen Sie, ob er läuft und verbunden ist. Der Ordner des Umzugs kann dort noch liegen: ')}<span className="d-code">{m.folder}</span></p>
      ) : (
        m.problem && (
          <div className="d-file">
            <pre tabIndex={0} aria-label={t('What your server reported', 'Meldung Ihres Servers')}>{m.problem}</pre>
            <CopyIcon text={m.problem} what={t('the message', 'Meldung')} />
          </div>
        )
      )}
    </Panel>
  );
}
