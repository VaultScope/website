import { lazy, Suspense, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { KeyRound, Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { changed, load, put, useData } from '../../lib/live';
import { orderAddress } from '../../lib/order';
import { problem } from '../../lib/problem';
import type { Service } from '../../lib/services';
import { LoadError } from '../LoadError';
import { ConfirmModal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { ImportEnv, saveEnv } from './Env';
import { Def, Defs, Panel, SecretDef, Wait } from './index';
import { Guests } from './Guests';
import { Plan } from './Plan';
import { Variables } from './Variables';
import { problemsOf, Settings, startValues, toSend, type SettingField, type Values } from './Settings';

const Groups = lazy(() => import('./Groups'));

/** An app or game type, as `GET /storefront/ocd/apps/{slug}` describes it. */
export interface Template {
  slug: string;
  name: string;
  env_schema?: SettingField[] | null;
  spdx_license?: string | null;
  image_repo?: string | null;
  default_tag?: string | null;
  source_code_url?: string | null;
  compose_template?: Record<string, any> | null;
  [more: string]: unknown;
}

/** What the panel knows of the server, from `GET /storefront/ocd/instances/{id}/pelican`. */
export interface PanelInfo {
  pelican_url?: string | null;
  panel_url?: string | null;
  pelican_server_id?: number | null;
  wings_state?: string | null;
  live_server?: { status?: string | null; limits?: { cpu?: number; memory?: number; disk?: number }; feature_limits?: { databases?: number; backups?: number } } | null;
  egg_variables?: { env_variable: string; editable?: boolean; secret?: boolean; value?: string | null; value_set?: boolean }[] | null;
}

interface Props {
  service: Service;
  name: string;
  game: boolean;
  template?: Template;
  info?: PanelInfo;
  /** Its name, and what it has. */
  plan: ReactNode;
  running: boolean;
  onRestart: () => void;
  onReinstall: () => void;
  onCancelled: () => void;
}

/** Node.js, Python and the like, which take variables of the customer's own. */
const runsOwnCode = (template?: Template) => template?.category === 'Developer Runtimes';

/** Settings that only the installer reads, such as the version of Minecraft or the modpack: a restart alone changes nothing. */
const INSTALLED = /^(?:(?:MC|MINECRAFT|VANILLA|LOADER)_VERSION|BUILD_TYPE|PROJECT_ID|VERSION_ID|FTB_\w+|GO_PACKAGE)$/;

/** Everything about an app or a game server that is set once: its settings, database, group and plan. */
export function Configure(props: Props) {
  const { game, info } = props;
  return (
    <div className="d-two">
      <div className="d-panels">
        <Form {...props} />
        {runsOwnCode(props.template) && <Variables id={props.service.id} running={props.running} onRestart={props.onRestart} />}
        <Start id={props.service.id} running={props.running} />
        {!game && <Databases id={props.service.id} limit={info?.live_server?.feature_limits?.databases ?? 2} />}
        <Guests id={props.service.id} name={props.name} game={game} />
      </div>
      <div className="d-panels">
        <Plan {...props} />
        {!game && <Group service={props.service} />}
        <Panel
          title={t('Reinstall', 'Neu installieren')}
          text={game ? t('Sets up the game again, for example when it no longer starts.', 'Richtet das Spiel neu ein, zum Beispiel wenn es nicht mehr startet.') : t('Sets up the app again, for example when it no longer starts.', 'Richtet die App neu ein, zum Beispiel wenn sie nicht mehr startet.')}
          side={<Btn small soft onClick={props.onReinstall}>{t('Reinstall', 'Neu installieren')}</Btn>}
        />
      </div>
    </div>
  );
}

/* ── The app's own settings ────────────────────────────────────────────────── */

function Form({ service, template, info, game, running, onRestart, onReinstall }: Props) {
  if (!template) return <Panel title={t('Settings', 'Einstellungen')}><Wait rows={3} what={t('Loading settings', 'Die Einstellungen werden geladen')} /></Panel>;
  const fields = (template.env_schema ?? []).filter((f) => f?.key);
  if (!fields.length) {
    return (
      <Panel title={t('Settings', 'Einstellungen')}>
        <p className="s-dim">{game ? t(`${template.name} is configured inside the game or in its files.`, `${template.name} konfigurieren Sie im Spiel oder in den Dateien.`) : t(`${template.name} has no settings here. You configure it in the app itself.`, `${template.name} hat hier keine Einstellungen. Alles Weitere stellen Sie direkt in der App ein.`)}</p>
      </Panel>
    );
  }
  // What the server says counts, so the form waits for it. Without an answer, what was saved stands there.
  if (!info) return <Panel title={t('Settings', 'Einstellungen')}><Wait rows={fields.length} height={64} what={t('Loading settings', 'Die Einstellungen werden geladen')} /></Panel>;
  return <Fields key={service.id} service={service} fields={fields} info={info} running={running} own={runsOwnCode(template)} onRestart={onRestart} onReinstall={onReinstall} />;
}

function Fields({ service, fields, info, running, own, onRestart, onReinstall }: { service: Service; fields: SettingField[]; info: PanelInfo; running: boolean; own: boolean; onRestart: () => void; onReinstall: () => void }) {
  const { error: failed } = useToast();
  const saved = (service.config?.env ?? {}) as Values;
  const vars = useMemo(() => new Map((info.egg_variables ?? []).map((v) => [v.env_variable, v])), [info]);
  const start = useMemo(() => {
    const values = startValues(fields);
    for (const f of fields) {
      if (f.secret) values[f.key] = '';
      else values[f.key] = vars.get(f.key)?.value ?? saved[f.key] ?? values[f.key];
    }
    return values;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, vars]);
  const known = new Set(fields.filter((f) => f.secret && (vars.get(f.key)?.value_set || saved[f.key])).map((f) => f.key));
  const [values, setValues] = useState(start);
  const [wrong, setWrong] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<false | 'restart' | 'reinstall'>(false);
  const [importing, setImporting] = useState(false);
  const [before, setBefore] = useState(start);
  const dirty = fields.some((f) => (values[f.key] ?? '') !== (before[f.key] ?? ''));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const found = problemsOf(fields, values, known);
    setWrong(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      // The API keeps exactly what it gets. What was saved before and has no field here goes along,
      // as far as it takes it.
      const allowed = (key: string) => fields.some((f) => f.key === key) || vars.get(key)?.editable;
      const env = { ...Object.fromEntries(Object.entries(saved).filter(([key]) => allowed(key))), ...toSend(fields, values) };
      await api.put(`/storefront/ocd/instances/${service.id}/env`, { env });
      put<Service>(`/storefront/services/${service.id}`, (s) => ({ ...s, config: { ...s.config, env } }));
      changed(`/storefront/ocd/instances/${service.id}/pelican`);
      const next = { ...values };
      for (const f of fields) if (f.secret) next[f.key] = '';
      setValues(next);
      setBefore(next);
      // Saved twice in a row, the first change still waits for the installer.
      setReady(ready === 'reinstall' || fields.some((f) => INSTALLED.test(f.key) && (values[f.key] ?? '') !== (before[f.key] ?? '')) ? 'reinstall' : 'restart');
    } catch (err) {
      failed(problem(err, t('The settings could not be saved.', 'Die Einstellungen konnten nicht gespeichert werden.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title={t('Settings', 'Einstellungen')}
      side={
        <>
          <Btn small soft onClick={() => setImporting(true)}>{t('Import .env', '.env importieren')}</Btn>
          <Btn small soft onClick={() => saveEnv(service.name || 'app', fields, values, known)}>{t('Export .env', '.env exportieren')}</Btn>
        </>
      }
    >
      {importing && (
        <ImportEnv
          fields={fields}
          own={own}
          onClose={() => setImporting(false)}
          onTake={(taken) => {
            setValues((old) => ({ ...old, ...taken }));
            setWrong({});
            if (ready === 'restart') setReady(false);
            setImporting(false);
          }}
        />
      )}
      <form onSubmit={save} noValidate>
        <Settings
          fields={fields}
          values={values}
          known={known}
          wrong={wrong}
          onChange={(key, value) => {
            setValues((old) => ({ ...old, [key]: value }));
            setWrong(({ [key]: _, ...rest }) => rest);
            if (ready === 'restart') setReady(false);
          }}
        />
        <div className="s-btns items-center">
          <Btn type="submit" disabled={!dirty || busy}>{busy ? t('Saving…', 'Wird gespeichert …') : t('Save', 'Speichern')}</Btn>
          {dirty && !busy && <Btn soft onClick={() => { setValues(before); setWrong({}); }}>{t('Discard changes', 'Änderungen verwerfen')}</Btn>}
          {ready === 'reinstall' && !dirty && (
            <span role="status" className="flex flex-wrap items-center gap-3">
              {t('Saved. This change needs a reinstall. Make a backup first.', 'Gespeichert. Diese Änderung wird erst mit einer Neuinstallation wirksam. Machen Sie vorher ein Backup.')}
              <Btn small soft onClick={onReinstall}>{t('Reinstall', 'Neu installieren')}</Btn>
            </span>
          )}
          {ready === 'restart' && !dirty && (
            <span role="status" className="flex flex-wrap items-center gap-3">
              {running ? t('Saved. Changes take effect after a restart.', 'Gespeichert. Wirksam nach einem Neustart.') : t('Saved. Changes take effect on the next start.', 'Gespeichert. Wirksam ab dem nächsten Start.')}
              {running && <Btn small soft onClick={() => { setReady(false); onRestart(); }}>{t('Restart now', 'Jetzt neu starten')}</Btn>}
            </span>
          )}
        </div>
      </form>
    </Panel>
  );
}

/* ── How it starts ─────────────────────────────────────────────────────────── */

interface Startup {
  command?: string | null;
  image?: string | null;
  /** What it can be switched to, newest first. */
  choices: { name: string; image: string }[];
}

/** The version of Java or Node.js, for example, and the command. Shown only where there is something to see. */
function Start({ id, running }: { id: string; running: boolean }) {
  const { success, error: failed } = useToast();
  const path = `/storefront/ocd/instances/${id}/startup`;
  const { data } = useData<Startup>(path);
  const [asking, setAsking] = useState<Startup['choices'][number] | null>(null);
  const [busy, setBusy] = useState(false);
  if (!data || (!data.command && !data.choices?.length)) return null;

  const change = async (to: Startup['choices'][number]) => {
    setBusy(true);
    try {
      const { restarting } = await api.put<{ restarting?: boolean }>(path, { image: to.image });
      put<Startup>(path, (s) => ({ ...s, image: to.image }));
      changed(`/storefront/ocd/instances/${id}/`);
      success(restarting ? t(`Restarting with ${to.name}.`, `Startet mit ${to.name} neu.`) : t(`${to.name} is used from the next start.`, `${to.name} wird ab dem nächsten Start verwendet.`));
    } catch (e) {
      failed(problem(e, t('The version could not be changed.', 'Die Version konnte nicht geändert werden.')));
    } finally {
      setBusy(false);
      setAsking(null);
    }
  };
  return (
    <Panel title="Start">
      <Defs>
        {data.choices.length > 0 && (
          <Def label="Version">
            <select className="vs-input" value={data.image ?? ''} onChange={(e) => setAsking(data.choices.find((c) => c.image === e.target.value) ?? null)} disabled={busy} aria-label="Version">
              {data.choices.map((c) => <option key={c.image} value={c.image}>{c.name}</option>)}
            </select>
          </Def>
        )}
        {data.command && <Def label={t('Command', 'Befehl')}><span className="d-code break-all">{data.command}</span></Def>}
      </Defs>
      {asking && (
        <ConfirmModal open onClose={() => setAsking(null)} onConfirm={() => void change(asking)} title={t(`Switch to ${asking.name}?`, `Zu ${asking.name} wechseln?`)} confirmLabel={running ? t('Switch and restart', 'Wechseln und neu starten') : t('Switch', 'Wechseln')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
          {t('Not everything runs with every version. If it doesn’t start afterwards, switch back here.', 'Nicht alles läuft mit jeder Version. Falls es danach nicht startet, wechseln Sie hier zurück.')}
        </ConfirmModal>
      )}
    </Panel>
  );
}

/* ── Databases on a shared server ──────────────────────────────────────────── */

interface Db {
  id: number;
  host: number;
  database: string;
  username: string;
}

function Databases({ id, limit }: { id: string; limit: number }) {
  const { success, error: failed } = useToast();
  const path = `/storefront/ocd/instances/${id}/databases`;
  const { data, error, reload } = useData<{ databases?: Db[]; hosts?: { id: number; host: string; port: number }[] }>(path);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<{ what: 'delete' | 'reset'; db: Db } | null>(null);
  /** Counts up with every new password, so that an old one is never shown. */
  const [round, setRound] = useState(0);
  const list = data?.databases ?? [];
  const hosts = data?.hosts ?? [];
  const title = t('Databases', 'Datenbanken');

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      const done = await work();
      await load(path).catch(() => {});
      success(done);
      setAsking(null);
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy(false);
    }
  };

  if (!data) return error ? <LoadError what={t('the databases', 'die Datenbanken')} onRetry={reload} /> : <Panel title={title}><Wait rows={1} what={t('Loading databases', 'Die Datenbanken werden geladen')} /></Panel>;
  if (!hosts.length && !list.length) {
    return (
      <Panel title={title} side={<Btn small soft href={orderAddress({ category: 'odp', app: 'postgres' })}>{t('Order a database', 'Datenbank bestellen')}</Btn>}>
        <p className="s-dim">{t('If this app needs one, order PostgreSQL or MariaDB as a separate app and put both in the same group.', 'Braucht diese App eine Datenbank, bestellen Sie PostgreSQL oder MariaDB als eigene App und legen Sie beide in eine Gruppe.')}</p>
      </Panel>
    );
  }
  const full = list.length >= limit;
  return (
    <Panel title={title} text={t(`${list.length} of ${limit} used`, `${list.length} von ${limit} belegt`)}>
      {list.map((db) => {
        const host = hosts.find((h) => h.id === db.host) ?? hosts[0];
        return (
          <div key={`${db.id}-${round}`} className="d-block">
            <header>
              <h3 className="s-h3">{db.database}</h3>
              <span className="d-acts">
                <button type="button" className="s-icon" onClick={() => setAsking({ what: 'reset', db })} aria-label={t(`Reset password for ${db.database}`, `Passwort für ${db.database} zurücksetzen`)} title={t('Reset password', 'Passwort zurücksetzen')}><KeyRound aria-hidden="true" /></button>
                <button type="button" className="s-icon" onClick={() => setAsking({ what: 'delete', db })} aria-label={t(`Delete ${db.database}`, `${db.database} löschen`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
              </span>
            </header>
            <Defs>
              {host && <Def label={t('Server', 'Server')}><span className="d-code">{host.host}:{host.port}</span></Def>}
              <Def label={t('User', 'Benutzer')}><span className="d-code">{db.username}</span></Def>
              <SecretDef label={t('Password', 'Passwort')} what={t('the password', 'Passwort')} load={async () => (await api.get<{ password?: string }>(`${path}/${db.id}/password`))?.password} />
            </Defs>
          </div>
        );
      })}
      {full ? (
        <p className="s-note mt-2">{t('All slots are used.', 'Alle Plätze sind belegt.')}</p>
      ) : (
        <form
          className="d-acts mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            const wanted = name.trim();
            if (!wanted || busy) return;
            void run(async () => {
              await api.post(path, { database: wanted, remote: '%', host: hosts[0]?.id });
              setName('');
              return t('The database is ready.', 'Die Datenbank ist bereit.');
            });
          }}
        >
          <input className="vs-input d-short" value={name} maxLength={48} pattern="[A-Za-z0-9_]+" onChange={(e) => setName(e.target.value)} aria-label={t('Name of the database', 'Name der Datenbank')} placeholder={t('Name, such as app_prod', 'Name, zum Beispiel app_prod')} title={t('Letters, digits and underscores', 'Buchstaben, Ziffern und Unterstriche')} />
          <Btn soft type="submit" disabled={busy || !name.trim()}>{t('Create', 'Erstellen')}</Btn>
        </form>
      )}
      {asking && (
        <ConfirmModal
          open
          danger={asking.what === 'delete'}
          onClose={() => setAsking(null)}
          onConfirm={() =>
            void run(async () => {
              if (asking.what === 'delete') {
                await api.delete(`${path}/${asking.db.id}`);
                return t('The database has been deleted.', 'Die Datenbank ist gelöscht.');
              }
              await api.post(`${path}/${asking.db.id}/reset-password`);
              setRound((n) => n + 1);
              return t('The new password has been set. Show it and enter it in your app.', 'Das neue Passwort ist gesetzt. Lassen Sie es sich anzeigen und tragen Sie es in Ihrer App ein.');
            })
          }
          title={asking.what === 'delete' ? t(`Delete ${asking.db.database}?`, `${asking.db.database} löschen?`) : t(`Reset password for ${asking.db.database}?`, `Passwort für ${asking.db.database} zurücksetzen?`)}
          confirmLabel={asking.what === 'delete' ? t('Delete', 'Löschen') : t('Reset password', 'Passwort zurücksetzen')}
          busyLabel={t('One moment…', 'Einen Moment …')}
          busy={busy}
        >
          {asking.what === 'delete'
            ? t('The database and all data in it will be permanently lost.', 'Die Datenbank und alle Daten darin sind endgültig verloren.')
            : t('The old password will stop working immediately. Enter the new one in your app and restart it.', 'Das alte Passwort gilt ab sofort nicht mehr. Tragen Sie das neue in Ihrer App ein und starten Sie sie neu.')}
        </ConfirmModal>
      )}
    </Panel>
  );
}

/* ── The group it belongs to ───────────────────────────────────────────────── */

function Group({ service: s }: { service: Service }) {
  const { success, error: failed } = useToast();
  const { data } = useData<{ id: string; name: string }[]>('/storefront/ocd/groups');
  const { data: all } = useData<Service[]>('/storefront/services');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const groups = Array.isArray(data) ? data : [];

  const move = async (group: string) => {
    setBusy(true);
    try {
      await api.post(`/storefront/ocd/instances/${s.id}/assign-group`, { group_id: group || null });
      await load(`/storefront/services/${s.id}`).catch(() => {});
      changed('/storefront/services');
      changed('/storefront/ocd/groups');
      const to = groups.find((g) => g.id === group);
      success(to ? t(`This app is now in “${to.name}”.`, `Die App gehört jetzt zu „${to.name}“.`) : t('This app is no longer in a group.', 'Die App gehört keiner Gruppe mehr an.'));
    } catch (e) {
      failed(problem(e, t('The group could not be changed.', 'Die Gruppe konnte nicht geändert werden.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title={t('Group', 'Gruppe')}
      text={t('Apps in a group can be started, stopped and exported together.', 'Die Apps einer Gruppe lassen sich zusammen starten, stoppen und exportieren.')}
      side={<Btn small soft onClick={() => setOpen(true)}>{groups.length ? t('Manage groups', 'Gruppen verwalten') : t('Create a group', 'Gruppe erstellen')}</Btn>}
    >
      {groups.length > 0 && (
        <select className="vs-input w-full" value={s.ocd_group_id ?? ''} onChange={(e) => void move(e.target.value)} disabled={busy} aria-label={t('Group', 'Gruppe')}>
          <option value="">{t('No group', 'Keine Gruppe')}</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      )}
      {open && <Suspense fallback={null}><Groups services={(Array.isArray(all) ? all : []).filter((one) => one.status !== 'terminated')} onClose={() => { setOpen(false); void load(`/storefront/services/${s.id}`).catch(() => {}); }} /></Suspense>}
    </Panel>
  );
}
