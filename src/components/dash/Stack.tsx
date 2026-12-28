import { useState, type FormEvent } from 'react';
import { Pencil, Play, RotateCw, Square, Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { count } from '../../lib/format';
import { changed, load, useData } from '../../lib/live';
import { problem, Told } from '../../lib/problem';
import { describe, kindOf, type Service } from '../../lib/services';
import { LoadError } from '../LoadError';
import { Modal } from '../Modal';
import { Btn, Field } from '../site';
import { useToast } from '../Toast';
import { Files, type Bundle } from './Files';
import { Many, Menu, None, Switch, Wait } from './index';

interface Group {
  id: string;
  name: string;
  service_ids?: string[];
}

/** Dialogs of the list of apps: groups, and taking apps along as Docker Compose files. */
export default function Stack({ view, services, onClose }: { view: 'groups' | 'export'; services: Service[]; onClose: () => void }) {
  const apps = services.filter((s) => kindOf(s) === 'ocd');
  return view === 'groups' ? <Groups apps={apps} onClose={onClose} /> : <Export apps={apps} onClose={onClose} />;
}

const choices = (apps: Service[]) => apps.map((a) => [a.id, describe(a).name] as const);

const POWER = {
  start: (apps: string) => t(`Starting ${apps}.`, `${apps} werden gestartet.`),
  stop: (apps: string) => t(`Stopping ${apps}.`, `${apps} werden gestoppt.`),
  restart: (apps: string) => t(`Restarting ${apps}.`, `${apps} werden neu gestartet.`),
};

function Groups({ apps, onClose }: { apps: Service[]; onClose: () => void }) {
  const { success, error: failed } = useToast();
  const { data, error, loading, reload } = useData<Group[]>('/storefront/ocd/groups');
  const [form, setForm] = useState<{ id?: string; name: string; apps: string[] } | null>(null);
  const [ending, setEnding] = useState<Group | null>(null);
  const [busy, setBusy] = useState(false);
  const groups = Array.isArray(data) ? data : [];
  const members = (g: Group) => apps.filter((a) => a.ocd_group_id === g.id);

  /** Runs a request, then shows what is new in the lists. */
  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      const done = await work();
      await Promise.all([load('/storefront/ocd/groups'), load('/storefront/services')]).catch(() => {});
      changed('/storefront/ocd/glances');
      success(done);
      setForm(null);
      setEnding(null);
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy(false);
    }
  };

  const power = (g: Group, action: keyof typeof POWER) =>
    run(async () => {
      const res = await api.post<{ affected_instances?: number; total_instances?: number }>(`/storefront/ocd/groups/${g.id}/action`, { action });
      const [done, all] = [Number(res?.affected_instances ?? 0), Number(res?.total_instances ?? 0)];
      if (done < all) throw new Told(t(`That worked for ${done} of ${count(all, 'app')}. The others are paused or did not respond.`, `Das hat bei ${done} von ${all} Apps geklappt. Die anderen sind pausiert oder haben nicht geantwortet.`));
      return all === 1 ? t('One moment, the app is processing that.', 'Einen Moment, die App verarbeitet das gerade.') : POWER[action](count(all, 'app', t('apps', 'Apps')));
    });

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!form?.name.trim()) return;
    void run(async () => {
      const name = form.name.trim();
      if (!form.id) {
        await api.post('/storefront/ocd/groups', { name, service_ids: form.apps });
        return t(`Group “${name}” created.`, `Gruppe „${name}“ erstellt.`);
      }
      const before = groups.find((g) => g.id === form.id)!;
      if (name !== before.name) await api.put(`/storefront/ocd/groups/${form.id}`, { name });
      const inside = members(before).map((a) => a.id);
      for (const id of form.apps.filter((a) => !inside.includes(a))) await api.post(`/storefront/ocd/instances/${id}/assign-group`, { group_id: form.id });
      for (const id of inside.filter((a) => !form.apps.includes(a))) await api.post(`/storefront/ocd/instances/${id}/assign-group`, { group_id: null });
      return t(`Group “${name}” saved.`, `Gruppe „${name}“ gespeichert.`);
    });
  };

  if (ending) {
    return (
      <Modal
        open
        size="sm"
        onClose={() => setEnding(null)}
        busy={busy}
        title={t(`Delete the group “${ending.name}”?`, `Gruppe „${ending.name}“ löschen?`)}
        footer={
          <>
            <button type="button" className="vs-btn-secondary s-btn" data-autofocus onClick={() => setEnding(null)} disabled={busy}>{t('Cancel', 'Abbrechen')}</button>
            <button type="button" className="vs-btn-secondary s-btn" data-danger disabled={busy} onClick={() => run(async () => { await api.delete(`/storefront/ocd/groups/${ending.id}`); return t(`Group “${ending.name}” deleted.`, `Gruppe „${ending.name}“ gelöscht.`); })}>{t('Delete group', 'Gruppe löschen')}</button>
          </>
        }
      >
        <p>{t('The apps will keep running. They are just no longer grouped together.', 'Die Apps laufen weiter. Sie sind nur nicht mehr gruppiert.')}</p>
      </Modal>
    );
  }
  if (form) {
    return (
      <Modal open onClose={() => setForm(null)} busy={busy} title={form.id ? t('Edit group', 'Gruppe bearbeiten') : t('New group', 'Neue Gruppe')}>
        <form onSubmit={save} className="grid gap-5">
          <Field label="Name">
            <input className="vs-input w-full" value={form.name} maxLength={80} required onChange={(e) => setForm({ ...form, name: e.target.value })} data-autofocus />
          </Field>
          <Many label={t('Apps in this group', 'Apps in dieser Gruppe')} value={form.apps} onChange={(ids) => setForm({ ...form, apps: ids })} items={choices(apps)} />
          <div className="flex justify-end gap-2">
            <Btn soft onClick={() => setForm(null)} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
            <Btn type="submit" disabled={busy || !form.name.trim()}>{busy ? t('Saving…', 'Wird gespeichert …') : form.id ? t('Save', 'Speichern') : t('Create group', 'Gruppe erstellen')}</Btn>
          </div>
        </form>
      </Modal>
    );
  }
  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      title={t('Groups', 'Gruppen')}
      description={t('Start, stop or restart related apps with one click. When exported, they share a network.', 'Apps, die zusammengehören, mit einem Klick starten, stoppen oder neu starten. Im Export teilen sie sich ein Netzwerk.')}
      footer={groups.length ? <Btn onClick={() => setForm({ name: '', apps: [] })}>{t('New group', 'Neue Gruppe')}</Btn> : undefined}
    >
      {error && !data ? (
        <LoadError what={t('your groups', 'Ihre Gruppen')} onRetry={reload} />
      ) : loading ? (
        <Wait rows={2} what={t('Loading your groups', 'Ihre Gruppen werden geladen')} />
      ) : !groups.length ? (
        <None title={t('No groups yet', 'Noch keine Gruppen')} act={<Btn onClick={() => setForm({ name: '', apps: [] })}>{t('New group', 'Neue Gruppe')}</Btn>} />
      ) : (
        <ul className="d-lines">
          {groups.map((g) => {
            const inside = members(g);
            return (
              <li key={g.id}>
                <div>
                  <h3 className="s-h3">{g.name}</h3>
                  <small>{inside.length ? inside.map((a) => describe(a).name).join(', ') : t('No apps in this group yet', 'Noch keine Apps in dieser Gruppe')}</small>
                </div>
                <Menu
                  label={t(`Actions for ${g.name}`, `Aktionen für ${g.name}`)}
                  items={[
                    !!inside.length && { label: t('Start all', 'Alle starten'), icon: Play, onClick: () => power(g, 'start') },
                    !!inside.length && { label: t('Restart all', 'Alle neu starten'), icon: RotateCw, onClick: () => power(g, 'restart') },
                    !!inside.length && { label: t('Stop all', 'Alle stoppen'), icon: Square, onClick: () => power(g, 'stop') },
                    !!inside.length && 'line',
                    { label: t('Edit group', 'Gruppe bearbeiten'), icon: Pencil, onClick: () => setForm({ id: g.id, name: g.name, apps: inside.map((a) => a.id) }) },
                    { label: t('Delete group', 'Gruppe löschen'), icon: Trash2, danger: true, onClick: () => setEnding(g) },
                  ]}
                />
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

function Export({ apps, onClose }: { apps: Service[]; onClose: () => void }) {
  const { error: failed } = useToast();
  const [chosen, setChosen] = useState(() => apps.map((a) => a.id));
  const [volumes, setVolumes] = useState(true);
  const [busy, setBusy] = useState(false);
  const [bundle, setBundle] = useState<Bundle | null>(null);

  const create = async () => {
    setBusy(true);
    try {
      const all = chosen.length === apps.length;
      const res = await api.post<{ portable_bundle: Bundle }>('/storefront/ocd/migrate', {
        scope: all && apps.length > 1 ? 'stack' : 'app',
        service_ids: chosen,
        group_ids: [],
        destination_type: 'export_bundle',
        include_volumes: volumes,
      });
      setBundle(res.portable_bundle);
    } catch (e) {
      failed(problem(e, t('The files could not be created. Try again.', 'Die Dateien konnten nicht erstellt werden. Bitte versuchen Sie es noch einmal.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      size={bundle ? 'lg' : 'md'}
      title={t('Export as Docker Compose', 'Als Docker Compose exportieren')}
      description={
        bundle
          ? t('Copy the files to your server and run restore.sh there.', 'Kopieren Sie die Dateien auf Ihren Server und führen Sie dort restore.sh aus.')
          : t('Files to run your apps on your own server. They will keep running here until you cancel them.', 'Dateien, mit denen Ihre Apps auf einem eigenen Server laufen. Hier laufen sie weiter, bis Sie sie kündigen.')
      }
      footer={
        bundle ? (
          <Btn soft onClick={() => setBundle(null)}>{t('Choose other apps', 'Andere Apps wählen')}</Btn>
        ) : (
          apps.length > 0 && <Btn onClick={create} disabled={busy || !chosen.length}>{busy ? t('Creating files…', 'Dateien werden erstellt …') : t('Create files', 'Dateien erstellen')}</Btn>
        )
      }
    >
      {bundle ? (
        <Files bundle={bundle} />
      ) : !apps.length ? (
        <None title={t('No apps to export', 'Keine Apps zum Exportieren')} act={<Btn href="/dashboard/new?category=odp">{t('Order an app', 'App bestellen')}</Btn>}>{t('Once you have an OCD app, you can take it with you as Docker Compose files at any time.', 'Sobald Sie eine OCD-App haben, können Sie sie jederzeit als Docker-Compose-Dateien mitnehmen.')}</None>
      ) : (
        <div className="grid gap-5">
          <Many label="Apps" value={chosen} onChange={setChosen} items={choices(apps)} />
          <Switch
            checked={volumes}
            onChange={setVolumes}
            label={t('Data restore steps', 'Schritte zur Datenwiederherstellung')}
            text={t('The files don’t contain your data. When enabled, restore.sh unpacks archives (.tar.zst) that you place in ./volumes.', 'Ihre Daten sind in den Dateien nicht enthalten. Ist das ausgewählt, entpackt restore.sh Archive (.tar.zst), die Sie in ./volumes ablegen.')}
          />
        </div>
      )}
    </Modal>
  );
}
