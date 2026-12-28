import { useId, useState, type FormEvent } from 'react';
import { Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { time } from '../../lib/format';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { actionName, dayName, HOURS, schedulePath, START, stepsText, timesOf, timesText, whenOf, type Action, type Rhythm, type Schedule, type ScheduleList, type Step, type Times, type When } from '../../lib/schedules';
import { LoadError } from '../LoadError';
import { ConfirmModal, Modal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Choice, Many, None, Panel, Status, Switch, Table, Wait } from './index';

const MOST_STEPS = 10;
const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin';

/** What is sent to the API for a schedule. */
const asked = ({ name, on, only_when_online, times, timezone, steps }: Omit<Schedule, 'id' | 'running'>) => ({ name, on, only_when_online, times, timezone, steps });

/** Restarts, backups and commands that an app or a game server carries out by itself. */
export function Schedules({ id, name, game }: { id: string; name: string; game: boolean }) {
  const { success, error: failed } = useToast();
  const path = schedulePath(id);
  const { data, error, loading, reload } = useData<ScheduleList>(path, { every: 60_000 });
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState<Schedule | 'new' | null>(null);
  const [asking, setAsking] = useState<{ what: 'delete' | 'run'; it: Schedule } | null>(null);

  const run = async (what: string, work: () => Promise<unknown>, done: string) => {
    setBusy(what);
    try {
      await work();
      await load(path).catch(() => {});
      success(done);
      setAsking(null);
      return true;
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
      return false;
    } finally {
      setBusy('');
    }
  };

  if (loading) return <Wait rows={3} what={t('Loading schedules', 'Die Zeitpläne werden geladen')} />;
  if (!data || data.unavailable === 'unreachable') {
    return error && !data ? (
      <LoadError what={t('the schedules', 'die Zeitpläne')} onRetry={reload} />
    ) : (
      <None title={t('Schedules can’t be loaded right now', 'Die Zeitpläne lassen sich gerade nicht laden')} act={<Btn soft onClick={reload}>{t('Try again', 'Erneut versuchen')}</Btn>}>
        {t('The platform did not respond. Your schedules keep running.', 'Die Plattform hat nicht geantwortet. Ihre Zeitpläne laufen weiter.')}
      </None>
    );
  }
  if (data.unavailable === 'own_server') {
    return <None title={t('Schedules aren’t managed here', 'Zeitpläne werden hier nicht verwaltet')}>{t('This app runs on your own server. Use that server’s cron for recurring tasks.', 'Diese App läuft auf Ihrem eigenen Server. Nutzen Sie für wiederkehrende Aufgaben den Cron-Dienst dieses Servers.')}</None>;
  }
  if (data.unavailable) {
    return (
      <None title={t('Schedules are not available for this service yet', 'Zeitpläne sind für diesen Dienst noch nicht verfügbar')} act={<Btn soft href="/dashboard/support/new">{t('Contact support', 'Support kontaktieren')}</Btn>}>
        {t('Write to us, and we’ll enable them for you.', 'Schreiben Sie uns, dann schalten wir sie für Sie frei.')}
      </None>
    );
  }

  const list = data.schedules;
  const full = list.length >= data.limit;
  // Parts that only the panel knows would be lost by saving here.
  const foreign = (s: Schedule) => !s.steps.length || s.steps.some((x) => x.action === 'other');

  return (
    <>
      <Panel
        title={t('Schedules', 'Zeitpläne')}
        text={game ? t('Restart the server, back it up or send console commands at set times.', 'Server zu festen Zeiten neu starten, sichern oder Konsolenbefehle senden.') : t('Restart the app, back it up or send commands at set times.', 'App zu festen Zeiten neu starten, sichern oder Befehle senden.')}
        side={list.length > 0 && <Btn onClick={() => setOpen('new')} disabled={full}>{t('New schedule', 'Neuer Zeitplan')}</Btn>}
      >
        {list.length > 0 ? (
          <Table
            label={t('Schedules', 'Zeitpläne')}
            rows={list}
            id={(s) => String(s.id)}
            columns={[
              { name: 'Name', width: 'minmax(140px, 1.6fr)', cell: (s) => <span className="d-two-lines"><span className="d-cut" title={s.name}>{s.name}</span><small className="d-cut" title={stepsText(s.steps)}>{stepsText(s.steps) || t('Nothing to do', 'Keine Aufgabe')}</small></span> },
              { name: t('When', 'Wann'), width: 'minmax(140px, 1.2fr)', cell: (s) => <span className="d-cut" title={s.timezone}>{timesText(s.times)}{s.timezone !== here() && ` (${s.timezone.replace(/_/g, ' ')})`}</span> },
              { name: t('Next run', 'Nächste Ausführung'), width: 'minmax(max-content, 0.8fr)', from: 'm', cell: (s) => (s.running ? <Status tone="busy">{t('Running', 'Läuft')}</Status> : s.on ? <time dateTime={s.next_at ?? undefined}>{time(s.next_at)}</time> : t('Off', 'Aus')) },
              {
                name: t('Actions', 'Aktionen'),
                width: '190px',
                quiet: true,
                end: true,
                cell: (s) => (
                  <span className="d-acts">
                    <Switch
                      checked={s.on}
                      disabled={!!busy || foreign(s)}
                      onChange={(on) => void run(`on${s.id}`, () => api.put(`${path}/${s.id}`, asked({ ...s, on })), on ? t(`“${s.name}” is on.`, `„${s.name}“ ist eingeschaltet.`) : t(`“${s.name}” is off.`, `„${s.name}“ ist ausgeschaltet.`))}
                      label={<span className="sr-only">{t(`Turn on ${s.name}`, `${s.name} einschalten`)}</span>}
                    />
                    <button type="button" className="s-icon" onClick={() => setAsking({ what: 'run', it: s })} disabled={!!busy || !s.steps.length} aria-label={t(`Run ${s.name} now`, `${s.name} jetzt ausführen`)} title={t('Run now', 'Jetzt ausführen')}><Play aria-hidden="true" /></button>
                    <button type="button" className="s-icon" onClick={() => setOpen(s)} disabled={!!busy || foreign(s)} aria-label={t(`Edit ${s.name}`, `${s.name} bearbeiten`)} title={foreign(s) ? t('Created in the panel and can only be edited there', 'Im Panel erstellt und nur dort bearbeitbar') : t('Edit', 'Bearbeiten')}><Pencil aria-hidden="true" /></button>
                    <button type="button" className="s-icon" onClick={() => setAsking({ what: 'delete', it: s })} disabled={!!busy} aria-label={t(`Delete ${s.name}`, `${s.name} löschen`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
                  </span>
                ),
              },
            ]}
          />
        ) : (
          <Btn onClick={() => setOpen('new')}>{t('Create the first schedule', 'Ersten Zeitplan erstellen')}</Btn>
        )}
        {full && <p className="s-note d-under">{t(`A service can have up to ${data.limit} schedules.`, `Ein Dienst kann bis zu ${data.limit} Zeitpläne haben.`)}</p>}
      </Panel>

      {open && (
        <Editor
          it={open === 'new' ? null : open}
          backups={data.backups}
          busy={busy === 'save'}
          onClose={() => setOpen(null)}
          onSave={async (made) => {
            const old = open === 'new' ? null : open;
            if (await run('save', () => (old ? api.put(`${path}/${old.id}`, made) : api.post(path, made)), t('The schedule is saved.', 'Der Zeitplan ist gespeichert.'))) setOpen(null);
          }}
        />
      )}
      {asking?.what === 'delete' && (
        <ConfirmModal open danger onClose={() => setAsking(null)} onConfirm={() => void run('delete', () => api.delete(`${path}/${asking.it.id}`), t('The schedule is deleted.', 'Der Zeitplan ist gelöscht.'))} title={t(`Delete “${asking.it.name}”?`, `„${asking.it.name}“ löschen?`)} confirmLabel={t('Delete', 'Löschen')} busyLabel={t('Deleting…', 'Wird gelöscht …')} busy={busy === 'delete'}>
          {t(`It will no longer run. ${name} itself will not change.`, `Er läuft dann nicht mehr. An ${name} selbst ändert sich nichts.`)}
        </ConfirmModal>
      )}
      {asking?.what === 'run' && (
        <ConfirmModal open onClose={() => setAsking(null)} onConfirm={() => void run('run', () => api.post(`${path}/${asking.it.id}/run`, {}), t(`“${asking.it.name}” is running.`, `„${asking.it.name}“ läuft.`))} title={t(`Run “${asking.it.name}” now?`, `„${asking.it.name}“ jetzt ausführen?`)} confirmLabel={t('Run now', 'Jetzt ausführen')} busyLabel={t('Starting…', 'Wird gestartet …')} busy={busy === 'run'}>
          {stepsText(asking.it.steps)}
        </ConfirmModal>
      )}
    </>
  );
}

const FIELDS: [keyof Times, string, string][] = [['minute', 'Minute', 'Minute'], ['hour', 'Hour', 'Stunde'], ['day_of_month', 'Day of month', 'Tag im Monat'], ['month', 'Month', 'Monat'], ['day_of_week', 'Day of week', 'Wochentag']];
const WAITS = [0, 10, 30, 60, 120, 300, 600, 900];

function Editor({ it, backups, busy, onClose, onSave }: { it: Schedule | null; backups: boolean; busy: boolean; onClose: () => void; onSave: (made: ReturnType<typeof asked>) => Promise<void> }) {
  const id = useId();
  const [name, setName] = useState(it?.name ?? '');
  const [when, setWhen] = useState<When>(() => (it ? whenOf(it.times) : START));
  const [steps, setSteps] = useState<Step[]>(it?.steps ?? [{ action: 'restart', wait_seconds: 0 }]);
  const [online, setOnline] = useState(it?.only_when_online ?? false);
  const [wrong, setWrong] = useState('');
  const zone = it?.timezone ?? here();
  const change = (part: Partial<When>) => setWhen((w) => ({ ...w, ...part }));
  const step = (i: number, part: Partial<Step>) => setSteps((all) => all.map((s, at) => (at === i ? { ...s, ...part } : s)));

  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad =
      (!name.trim() && t('Enter a name.', 'Bitte geben Sie einen Namen ein.')) ||
      (when.rhythm === 'weekly' && !when.days.length && t('Select at least one day.', 'Bitte wählen Sie mindestens einen Tag.')) ||
      (when.rhythm !== 'own' && !/^\d\d:\d\d$/.test(when.at) && t('Enter a time.', 'Bitte geben Sie eine Uhrzeit ein.')) ||
      (steps.some((s) => s.action === 'command' && !s.command?.trim()) && t('Enter a command.', 'Bitte geben Sie einen Befehl ein.'));
    setWrong(bad || '');
    if (bad) return;
    void onSave(asked({ name: name.trim(), on: it?.on ?? true, only_when_online: online, times: timesOf(when), timezone: zone, steps: steps.map((s, i) => ({ action: s.action, command: s.action === 'command' ? s.command : null, wait_seconds: i ? s.wait_seconds : 0 })) }));
  };

  const actions: Action[] = ['restart', 'start', 'stop', ...(backups || steps.some((s) => s.action === 'backup') ? (['backup'] as const) : []), 'command'];
  return (
    <Modal
      open
      busy={busy}
      onClose={onClose}
      title={it ? t('Edit schedule', 'Zeitplan bearbeiten') : t('New schedule', 'Neuer Zeitplan')}
      footer={
        <>
          <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn type="submit" form={id} disabled={busy}>{busy ? t('Saving…', 'Wird gespeichert …') : t('Save', 'Speichern')}</Btn>
        </>
      }
    >
      <form id={id} className="d-form" onSubmit={save} noValidate>
        <div className="s-field wide">
          <label htmlFor={`${id}-name`}>Name</label>
          <input id={`${id}-name`} className="vs-input w-full" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder={t('For example: Nightly restart', 'Zum Beispiel: Neustart in der Nacht')} />
        </div>
        <fieldset className="s-field wide">
          <legend>{t('Repeats', 'Wiederholung')}</legend>
          <Choice
            label={t('Repeats', 'Wiederholung')}
            value={when.rhythm}
            // The own fields begin with what was chosen before.
            onChange={(rhythm) => change({ rhythm: rhythm as Rhythm, ...(rhythm === 'own' && { own: timesOf(when) }) })}
            items={[['hours', t('Hourly', 'Stündlich')], ['daily', t('Daily', 'Täglich')], ['weekly', t('Weekly', 'Wöchentlich')], ['monthly', t('Monthly', 'Monatlich')], ['own', 'Cron']]}
          />
        </fieldset>
        {when.rhythm === 'weekly' && <div className="wide"><Many label={t('Days', 'Tage')} value={when.days} onChange={(days) => change({ days: days.sort() })} items={['1', '2', '3', '4', '5', '6', '7'].map((d) => [d, dayName(d)] as const)} /></div>}
        {when.rhythm === 'hours' && (
          <>
            <div className="s-field">
              <label htmlFor={`${id}-every`}>{t('Interval', 'Intervall')}</label>
              <select id={`${id}-every`} className="vs-input w-full" value={when.every} onChange={(e) => change({ every: Number(e.target.value) })}>
                {HOURS.map((h) => <option key={h} value={h}>{h === 1 ? t('Every hour', 'Jede Stunde') : t(`Every ${h} hours`, `Alle ${h} Stunden`)}</option>)}
              </select>
            </div>
            <div className="s-field">
              <label htmlFor={`${id}-minute`}>Minute</label>
              <input id={`${id}-minute`} type="number" min={0} max={59} className="vs-input w-full" value={Number(when.at.slice(3))} onChange={(e) => change({ at: `00:${String(Math.min(59, Math.max(0, Math.trunc(Number(e.target.value)) || 0))).padStart(2, '0')}` })} />
            </div>
          </>
        )}
        {when.rhythm === 'monthly' && (
          <div className="s-field">
            <label htmlFor={`${id}-day`}>{t('Day of the month', 'Tag im Monat')}</label>
            <select id={`${id}-day`} className="vs-input w-full" value={when.day} onChange={(e) => change({ day: Number(e.target.value) })}>
              {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
            {when.day > 28 && <p className="d-help">{t('Skipped in months without this day.', 'Entfällt in Monaten ohne diesen Tag.')}</p>}
          </div>
        )}
        {when.rhythm !== 'hours' && when.rhythm !== 'own' && (
          <div className="s-field">
            <label htmlFor={`${id}-at`}>{t('Time', 'Uhrzeit')}</label>
            <input id={`${id}-at`} type="time" className="vs-input w-full" value={when.at} onChange={(e) => change({ at: e.target.value })} aria-describedby={`${id}-zone`} />
            <p id={`${id}-zone`} className="d-help">{t('Time zone', 'Zeitzone')}: {zone.replace(/_/g, ' ')}</p>
          </div>
        )}
        {when.rhythm === 'own' && (
          <div className="wide">
            <div className="d-cron">
              {FIELDS.map(([field, en, de]) => (
                <div key={field} className="s-field">
                  <label htmlFor={`${id}-${field}`}>{t(en, de)}</label>
                  <input id={`${id}-${field}`} className="vs-input w-full d-code" value={when.own[field]} maxLength={60} spellCheck={false} autoComplete="off" onChange={(e) => change({ own: { ...when.own, [field]: e.target.value } })} />
                </div>
              ))}
            </div>
            <p className="d-help">{t('For example *, 1,15, 1-5 or */6. At most once every five minutes.', 'Zum Beispiel *, 1,15, 1-5 oder */6. Höchstens alle fünf Minuten.')} {t('Time zone', 'Zeitzone')}: {zone.replace(/_/g, ' ')}</p>
          </div>
        )}
        <fieldset className="s-field wide">
          <legend>{t('What happens', 'Was passiert')}</legend>
          <ol className="d-tasks">
            {steps.map((s, i) => (
              <li key={i}>
                <span>
                {i > 0 && (
                  <select className="vs-input" value={s.wait_seconds} onChange={(e) => step(i, { wait_seconds: Number(e.target.value) })} aria-label={t(`Wait before step ${i + 1}`, `Wartezeit vor Schritt ${i + 1}`)}>
                    {[...new Set([...WAITS, s.wait_seconds])].sort((a, b) => a - b).map((w) => <option key={w} value={w}>{w === 0 ? t('Right after', 'Direkt danach') : w % 60 ? t(`After ${w} seconds`, `Nach ${w} Sekunden`) : w === 60 ? t('After 1 minute', 'Nach 1 Minute') : t(`After ${w / 60} minutes`, `Nach ${w / 60} Minuten`)}</option>)}
                  </select>
                )}
                <select className="vs-input" value={s.action} onChange={(e) => step(i, { action: e.target.value as Action })} aria-label={t(`Step ${i + 1}`, `Schritt ${i + 1}`)}>
                  {actions.map((a) => <option key={a} value={a}>{actionName(a)}</option>)}
                </select>
                {s.action === 'command' && <input className="vs-input d-code" value={s.command ?? ''} maxLength={500} spellCheck={false} autoComplete="off" onChange={(e) => step(i, { command: e.target.value })} aria-label={t(`Command for step ${i + 1}`, `Befehl für Schritt ${i + 1}`)} placeholder="say Hello" />}
                </span>
                {steps.length > 1 && <button type="button" className="s-icon" onClick={() => setSteps((all) => all.filter((_, at) => at !== i))} aria-label={t(`Remove step ${i + 1}`, `Schritt ${i + 1} entfernen`)} title={t('Remove', 'Entfernen')}><Trash2 aria-hidden="true" /></button>}
              </li>
            ))}
          </ol>
          {steps.length < MOST_STEPS && <Btn small soft onClick={() => setSteps((all) => [...all, { action: 'restart', wait_seconds: 300 }])}><Plus aria-hidden="true" />{t('Add step', 'Schritt hinzufügen')}</Btn>}
        </fieldset>
        <div className="wide"><Switch checked={online} onChange={setOnline} label={t('Skip while stopped', 'Überspringen, wenn gestoppt')} text={t('Otherwise the schedule runs even when the service is stopped.', 'Sonst läuft der Zeitplan auch, wenn der Dienst gestoppt ist.')} /></div>
        {wrong && <p role="alert" className="s-wrong wide">{wrong}</p>}
      </form>
    </Modal>
  );
}
