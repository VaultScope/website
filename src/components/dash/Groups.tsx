import { useState, type FormEvent } from 'react';
import { Pencil, Play, RotateCw, Server, Square, Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { GROUPS, powerGroup, type Group, type GroupPower } from '../../lib/groups';
import { changed, load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { describe, kindOf, type Service } from '../../lib/services';
import { LoadError } from '../LoadError';
import { Modal } from '../Modal';
import { Btn, Field } from '../site';
import { useToast } from '../Toast';
import { Many, Menu, None, Wait } from './index';

const choices = (apps: Service[]) => apps.map((a) => [a.id, describe(a).name] as const);

/** Apps that belong together. */
export default function Groups({ services, onClose }: { services: Service[]; onClose: () => void }) {
  const apps = services.filter((s) => kindOf(s) === 'ocd');
  const { success, error: failed } = useToast();
  const { data, error, loading, reload } = useData<Group[]>(GROUPS);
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
      await Promise.all([load(GROUPS), load('/storefront/services')]).catch(() => {});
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

  const power = (g: Group, action: GroupPower) => run(() => powerGroup(g.id, action));

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!form?.name.trim()) return;
    void run(async () => {
      const name = form.name.trim();
      if (!form.id) {
        await api.post(GROUPS, { name, service_ids: form.apps });
        return t(`Group “${name}” created.`, `Gruppe „${name}“ erstellt.`);
      }
      const before = groups.find((g) => g.id === form.id)!;
      if (name !== before.name) await api.put(`${GROUPS}/${form.id}`, { name });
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
            <button type="button" className="vs-btn-secondary s-btn" data-danger disabled={busy} onClick={() => run(async () => { await api.delete(`${GROUPS}/${ending.id}`); return t(`Group “${ending.name}” deleted.`, `Gruppe „${ending.name}“ gelöscht.`); })}>{t('Delete group', 'Gruppe löschen')}</button>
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
      description={t('Start, stop or restart related apps with one click. On a server of your own, they share a network.', 'Apps, die zusammengehören, mit einem Klick starten, stoppen oder neu starten. Auf einem eigenen Server teilen sie sich ein Netzwerk.')}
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
                    !!inside.length && { label: t('Move to your own server', 'Auf eigenen Server umziehen'), icon: Server, href: `/dashboard/move?group=${g.id}` },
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
