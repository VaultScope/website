import { useId, useState, type FormEvent } from 'react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { time } from '../../lib/format';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { dayName } from '../../lib/schedules';
import { ConfirmModal, Modal } from '../Modal';
import { Btn, To } from '../site';
import { useToast } from '../Toast';
import { Def, Defs, Many, Panel, Status, Switch } from './index';

export interface AutoUpdateState {
  on: boolean;
  unavailable: 'at_start' | 'chosen' | 'database' | 'no_backups' | 'own_server' | 'unreachable' | null;
  /** 1 is Monday. */
  days: number[];
  from_hour: number;
  hours: number;
  time_zone: string;
  major: boolean;
  next_at: string | null;
  step: 'backup' | 'install' | 'check' | 'undo' | null;
  last: { result: 'updated' | 'undone' | 'failed'; problem: string | null; from: string | null; to: string | null; at: string } | null;
}

const DAYS = [1, 2, 3, 4, 5, 6, 7];
const LENGTHS = [1, 2, 3, 4, 6, 8, 12];
const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin';
const clock = (hour: number) => `${String(hour % 24).padStart(2, '0')}:00`;

const STEPS = () => ({
  backup: t('Creating the backup', 'Das Backup wird erstellt'),
  install: t('Installing the new version', 'Die neue Version wird installiert'),
  check: t('Checking whether it runs', 'Es wird geprüft, ob alles läuft'),
  undo: t('Restoring the old version', 'Die alte Version wird wiederhergestellt'),
});

function windowText({ days, from_hour, hours, time_zone }: AutoUpdateState) {
  const when = days.length === 7 ? t('Daily', 'Täglich') : days.map((d) => dayName(String(d), days.length === 1)).join(', ');
  const zone = time_zone === here() ? '' : ` (${time_zone.replace(/_/g, ' ')})`;
  return t(`${when} between ${clock(from_hour)} and ${clock(from_hour + hours)}${zone}`, `${when} zwischen ${clock(from_hour)} und ${clock(from_hour + hours)} Uhr${zone}`);
}

function endText(last: NonNullable<AutoUpdateState['last']>) {
  const to = last.to ?? '';
  if (last.result === 'updated') return t(`Updated from ${last.from} to ${to}.`, `Von ${last.from} auf ${to} aktualisiert.`);
  if (last.result === 'undone') return t(`${to} didn’t come up. ${last.from} is running again with the data from just before the update. ${to} won’t be tried again.`, `${to} ist nicht hochgekommen. Es läuft wieder ${last.from} mit den Daten von kurz vor dem Update. ${to} wird nicht noch einmal versucht.`);
  switch (last.problem) {
    case 'no_room':
      return t(`There was no free slot for the backup before ${to}. Delete a backup or unlock one.`, `Für das Backup vor ${to} war kein Platz frei. Löschen Sie ein Backup oder heben Sie eine Sperre auf.`);
    case 'late':
      return t(`The backup before ${to} took longer than the time allowed. Allow more hours.`, `Das Backup vor ${to} hat länger gedauert als die erlaubte Zeit. Geben Sie mehr Stunden frei.`);
    case 'install':
      return t(`${to} could not be installed. ${last.from} is still running.`, `${to} ließ sich nicht installieren. ${last.from} läuft weiter.`);
    case 'undo':
      return t(`${to} didn’t come up, and the backup from before could not be restored. Restore it by hand or contact support.`, `${to} ist nicht hochgekommen, und das Backup von vorher ließ sich nicht wiederherstellen. Stellen Sie es von Hand wieder her oder wenden Sie sich an den Support.`);
    default:
      return t(`The backup before ${to} failed, so nothing was changed.`, `Das Backup vor ${to} ist fehlgeschlagen. Darum wurde nichts geändert.`);
  }
}

/** Updates that an app or game server makes of itself, at a time the customer has chosen. */
export function AutoUpdate({ id, name, game }: { id: string; name: string; game: boolean }) {
  const { success, error: failed } = useToast();
  const path = `/storefront/ocd/instances/${encodeURIComponent(id)}/auto-update`;
  const [soon, setSoon] = useState(false);
  const { data } = useData<AutoUpdateState>(path, { every: soon ? 10_000 : 60_000 });
  const [open, setOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!!data?.step !== soon) setSoon(!!data?.step);
  if (!data) return null;

  const title = t('Automatic updates', 'Automatische Updates');
  if (data.unavailable && !data.on) {
    const why = {
      at_start: game ? t('This server loads the newest version at every start. A schedule that restarts it keeps it up to date.', 'Dieser Server lädt bei jedem Start die neueste Version. Ein Zeitplan mit Neustart hält ihn aktuell.') : t('This app loads the newest version at every start. A schedule that restarts it keeps it up to date.', 'Diese App lädt bei jedem Start die neueste Version. Ein Zeitplan mit Neustart hält sie aktuell.'),
      chosen: t('A fixed version is set in the settings of this server. Automatic updates need “latest” there.', 'In den Einstellungen dieses Servers ist eine feste Version gewählt. Für automatische Updates muss dort „latest“ stehen.'),
      database: t('This app has a database that is not part of its backups, so a failed update could not be undone. Update it by hand.', 'Diese App hat eine Datenbank, die nicht in den Backups steckt. Ein misslungenes Update ließe sich nicht zurücknehmen. Aktualisieren Sie sie von Hand.'),
      no_backups: null,
      own_server: null,
      unreachable: null,
    }[data.unavailable];
    return why ? <Panel title={title} text={why} /> : null;
  }

  const stop = async () => {
    setBusy(true);
    try {
      await api.delete(path);
      await load(path).catch(() => {});
      success(t('Automatic updates are off.', 'Automatische Updates sind ausgeschaltet.'));
      setEnding(false);
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy(false);
    }
  };
  const editor = open && <Editor now={data} name={name} path={path} onClose={() => setOpen(false)} />;

  if (!data.on && !data.last && !data.step) {
    return (
      <Panel title={title} text={t('Updates itself at the time you choose. A backup is made before, and if the new version doesn’t come up, the old one is restored.', 'Aktualisiert sich zu der Zeit, die Sie wählen. Vorher wird ein Backup erstellt. Kommt die neue Version nicht hoch, wird die alte wiederhergestellt.')} side={<Btn small soft onClick={() => setOpen(true)}>{t('Set up', 'Einrichten')}</Btn>}>
        {editor}
      </Panel>
    );
  }
  return (
    <Panel
      title={title}
      side={
        data.on ? (
          <span className="d-acts">
            <Btn small soft onClick={() => setOpen(true)}>{t('Change', 'Ändern')}</Btn>
            <Btn small soft onClick={() => setEnding(true)}>{t('Turn off', 'Ausschalten')}</Btn>
          </span>
        ) : (
          <Btn small soft onClick={() => setOpen(true)}>{t('Turn on', 'Einschalten')}</Btn>
        )
      }
    >
      <Defs>
        <Def label="Status">
          {data.step ? <Status tone="busy">{STEPS()[data.step]}</Status> : data.on ? <Status tone="ok">{t('On', 'Eingeschaltet')}</Status> : <Status tone="off">{t('Off', 'Ausgeschaltet')}</Status>}
          {data.on && data.unavailable === 'chosen' && <small>{t('Paused while a fixed version is set in the settings.', 'Pausiert, solange in den Einstellungen eine feste Version steht.')}</small>}
          {data.on && data.unavailable === 'database' && <small>{t('Paused while the app has a database that isn’t in its backups.', 'Pausiert, solange die App eine Datenbank hat, die nicht in den Backups steckt.')}</small>}
        </Def>
        {data.on && (
          <Def label={t('Time', 'Zeit')}>
            {windowText(data)}
            {!data.step && data.next_at && <small>{t(`Next time: ${time(data.next_at)}`, `Nächstes Mal: ${time(data.next_at)}`)}</small>}
          </Def>
        )}
        {data.on && <Def label={t('Versions', 'Versionen')}>{data.major ? t('All, including new major versions', 'Alle, auch neue Hauptversionen') : t('Without new major versions', 'Ohne neue Hauptversionen')}</Def>}
        {data.last && (
          <Def label={t('Last update', 'Letztes Update')}>
            <Status tone={data.last.result === 'updated' ? 'ok' : 'warn'}>{time(data.last.at)}</Status>
            <small>{endText(data.last)}</small>
          </Def>
        )}
      </Defs>
      {editor}
      {ending && (
        <ConfirmModal open onClose={() => setEnding(false)} onConfirm={() => void stop()} title={t('Turn off automatic updates?', 'Automatische Updates ausschalten?')} confirmLabel={t('Turn off', 'Ausschalten')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
          {data.step ? t('The update in progress is still completed.', 'Das laufende Update wird noch zu Ende geführt.') : t(`You then update ${name} yourself on the overview page.`, `Sie aktualisieren ${name} dann selbst auf der Übersichtsseite.`)}
        </ConfirmModal>
      )}
    </Panel>
  );
}

function Editor({ now, name, path, onClose }: { now: AutoUpdateState; name: string; path: string; onClose: () => void }) {
  const id = useId();
  const { success } = useToast();
  const [days, setDays] = useState(now.days.map(String));
  const [from, setFrom] = useState(now.from_hour);
  const [hours, setHours] = useState(now.hours);
  const [major, setMajor] = useState(now.major);
  const [sure, setSure] = useState(now.on);
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const zone = now.on ? now.time_zone : here();

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!days.length) return setWrong(t('Select at least one day.', 'Bitte wählen Sie mindestens einen Tag.'));
    setBusy(true);
    setWrong('');
    try {
      await api.put(path, { days: days.map(Number).sort(), from_hour: from, hours, time_zone: zone, major, accept_risks: sure });
      await load(path).catch(() => {});
      success(t(`${name} now updates itself.`, `${name} aktualisiert sich jetzt selbst.`));
      onClose();
    } catch (err) {
      setWrong(problem(err, t('That could not be saved.', 'Das ließ sich nicht speichern.')));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      busy={busy}
      onClose={onClose}
      title={t('Automatic updates', 'Automatische Updates')}
      footer={
        <>
          <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn type="submit" form={id} disabled={busy || !sure}>{busy ? t('Saving…', 'Wird gespeichert …') : now.on ? t('Save', 'Speichern') : t('Turn on', 'Einschalten')}</Btn>
        </>
      }
    >
      <form id={id} className="d-form" onSubmit={(e) => void save(e)} noValidate>
        <div className="wide"><Many label={t('Days', 'Tage')} value={days} onChange={setDays} items={DAYS.map((d) => [String(d), dayName(String(d))] as const)} /></div>
        <div className="s-field">
          <label htmlFor={`${id}-from`}>{t('From', 'Ab')}</label>
          <select id={`${id}-from`} className="vs-input w-full" value={from} onChange={(e) => setFrom(Number(e.target.value))} aria-describedby={`${id}-zone`}>
            {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{clock(h)}</option>)}
          </select>
          <p id={`${id}-zone`} className="d-help">{t('Time zone', 'Zeitzone')}: {zone.replace(/_/g, ' ')}</p>
        </div>
        <div className="s-field">
          <label htmlFor={`${id}-hours`}>{t('Allowed for', 'Erlaubt für')}</label>
          <select id={`${id}-hours`} className="vs-input w-full" value={hours} onChange={(e) => setHours(Number(e.target.value))} aria-describedby={`${id}-late`}>
            {[...new Set([...LENGTHS, now.hours])].sort((a, b) => a - b).map((h) => <option key={h} value={h}>{h === 1 ? t('1 hour', '1 Stunde') : t(`${h} hours`, `${h} Stunden`)}</option>)}
          </select>
          <p id={`${id}-late`} className="d-help">{t('No update starts after that.', 'Danach beginnt kein Update mehr.')}</p>
        </div>
        <div className="wide"><Switch checked={major} onChange={setMajor} label={t('Also new major versions', 'Auch neue Hauptversionen')} text={t('Such as from 1.9 to 2.0. They often need changes by hand.', 'Zum Beispiel von 1.9 auf 2.0. Dabei ist oft Handarbeit nötig.')} /></div>
        <ul className="d-points wide">
          <li>{t('The backup before each update replaces the oldest one if all slots are used. Locked backups stay.', 'Das Backup vor jedem Update ersetzt das älteste, wenn alle Plätze belegt sind. Gesperrte Backups bleiben.')}</li>
          <li>{t('If the app isn’t running steadily 20 minutes after the update, the old version is restored. Data added in between is lost.', 'Läuft die App 20 Minuten nach dem Update nicht stabil, wird die alte Version wiederhergestellt. Daten, die dazwischen entstanden sind, gehen verloren.')}</li>
          <li>{t('While the app is stopped, it isn’t updated.', 'Solange die App gestoppt ist, wird sie nicht aktualisiert.')}</li>
        </ul>
        <label className="s-check wide">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} disabled={busy} />
          <span>{t('I understand that an update can change or damage data and that the app is unavailable while it runs.', 'Mir ist bewusst, dass ein Update Daten verändern oder beschädigen kann und die App währenddessen nicht erreichbar ist.')}</span>
        </label>
        <p className="s-note wide">
          {t('More in the Hosting Terms: ', 'Mehr dazu in den Hosting-Geschäftsbedingungen: ')}
          <To href="/legal/hosting-terms#container-updates" className="s-link">{t('Container Updates and Data Integrity', 'Container-Updates und Datenintegrität')}</To>
        </p>
        {wrong && <p role="alert" className="s-wrong wide">{wrong}</p>}
      </form>
    </Modal>
  );
}
