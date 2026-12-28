import { useState, type FormEvent } from 'react';
import { Download, FolderInput, History, Lock, Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { bytes, day, time } from '../../lib/format';
import { classifyService } from '../../lib/serviceKind';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { LoadError } from '../LoadError';
import { LocaleLink } from '../../i18n/LocaleLink';
import type { Service } from '../../lib/services';
import { ConfirmModal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { None, Panel, Status, Switch, Table, Wait } from './index';

export interface Backup {
  id: string;
  name: string;
  state: 'running' | 'done' | 'failed';
  size_bytes?: number | null;
  /** Kept until someone unlocks it in the panel. */
  locked?: boolean;
  /** Made by the nightly backup. */
  automatic?: boolean;
  created_at: string;
  completed_at?: string | null;
  /** Its copy in an SFTP storage. */
  copy?: { storage_id: string; path: string; state: 'running' | 'done' | 'failed'; problem: 'full' | 'failed' | null } | null;
}

export interface BackupList {
  backups: Backup[];
  limit: number;
  /** Older versions of the API don't know the nightly backup. */
  daily?: { on: boolean; next_at: string | null };
  /** Where every new backup is copied to. Older versions of the API leave it out. */
  storage?: { storage_id: string; keep: number } | null;
  unavailable?: 'own_server' | 'not_set_up' | 'unreachable' | null;
}

export const backupPath = (id: string) => `/storefront/ocd/instances/${id}/backups`;

/** The backups of an app or a game server. While one is being made, it looks every few seconds. */
export function useBackups(id: string) {
  const [quick, setQuick] = useState(false);
  const found = useData<BackupList>(backupPath(id), { every: quick ? 4000 : 60_000 });
  const making = !!found.data?.backups?.some((b) => b.state === 'running');
  const moving = making || !!found.data?.backups?.some((b) => b.copy?.state === 'running');
  if (moving !== quick) setQuick(moving);
  return { ...found, making };
}

const nameOf = (b: Backup) => (b.automatic ? t('Nightly backup', 'Nächtliches Backup') : b.name || t('Backup', 'Backup'));

export function Backups({ id, name, game }: { id: string; name: string; game: boolean }) {
  const { success, error: failed } = useToast();
  const { data, error, loading, reload, making } = useBackups(id);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState('');
  const [asking, setAsking] = useState<{ what: 'delete' | 'restore' | 'copy'; backup: Backup } | null>(null);
  const [clean, setClean] = useState(false);
  const path = backupPath(id);
  const { data: services } = useData<Service[]>('/storefront/services');
  const boxes = (Array.isArray(services) ? services : []).filter((s) => classifyService(s) === 'storage' && s.status === 'running');
  const boxName = (box?: string) => boxes.find((b) => b.id === box)?.name || t('SFTP storage', 'SFTP-Speicher');
  const [box, setBox] = useState('');
  const into = boxes.find((b) => b.id === box)?.id ?? boxes[0]?.id ?? '';

  /** Runs a request. `what` is what is being done, so that only its button waits. */
  const run = async (what: string, work: () => Promise<string | void>) => {
    setBusy(what);
    try {
      const done = await work();
      await load(path).catch(() => {});
      if (done) success(done);
      setAsking(null);
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy('');
    }
  };

  if (loading) return <Wait rows={4} what={t('Loading backups', 'Die Backups werden geladen')} />;
  if (!data || data.unavailable === 'unreachable') {
    return error && !data ? (
      <LoadError what={t('the backups', 'die Backups')} onRetry={reload} />
    ) : (
      <None title={t('Backups can’t be loaded right now', 'Die Backups lassen sich gerade nicht laden')} act={<Btn soft onClick={reload}>{t('Try again', 'Erneut versuchen')}</Btn>}>
        {t('The platform did not respond. Your backups are not affected.', 'Die Plattform hat nicht geantwortet. Ihre Backups sind davon nicht betroffen.')}
      </None>
    );
  }
  if (data.unavailable === 'own_server') {
    return <None title={t('Backups aren’t managed here', 'Backups werden hier nicht verwaltet')}>{t('This app runs on your own server. Back it up together with that server.', 'Diese App läuft auf Ihrem eigenen Server. Sichern Sie sie zusammen mit diesem Server.')}</None>;
  }
  if (data.unavailable || !data.limit) {
    return (
      <None title={t('Backups are not available for this service yet', 'Backups sind für diesen Dienst noch nicht verfügbar')} act={<Btn soft href="/dashboard/support/new">{t('Contact support', 'Support kontaktieren')}</Btn>}>
        {t('Write to us, and we’ll enable them for you.', 'Schreiben Sie uns, dann schalten wir sie für Sie frei.')}
      </None>
    );
  }

  const list = data.backups ?? [];
  // Failed ones take no place.
  const used = list.filter((b) => b.state !== 'failed').length;
  const full = used >= data.limit;
  const daily = data.daily;

  const make = (e: FormEvent) => {
    e.preventDefault();
    if (full || making) return;
    void run('make', async () => {
      await api.post(path, label.trim() ? { name: label.trim() } : {});
      setLabel('');
      return t('The backup is being created. You can leave this page.', 'Das Backup wird erstellt. Sie können diese Seite verlassen.');
    });
  };
  const keepIn = async (storage: string | null, keep: number) => {
    await api.put(`${path}/storage`, { storage_id: storage, keep });
    return storage ? t('New backups are copied from now on.', 'Neue Backups werden ab jetzt kopiert.') : t('New backups are no longer copied. The copies stay.', 'Neue Backups werden nicht mehr kopiert. Die Kopien bleiben.');
  };
  const fetchFile = (b: Backup) =>
    run(b.id, async () => {
      const { url } = await api.post<{ url: string }>(`${path}/${b.id}/download-link`, {});
      if (!/^https?:\/\//.test(url)) throw new Error();
      window.location.assign(url);
    });

  return (
    <div className="d-panels">
      <Panel
        title="Backups"
        text={t(`${used} of ${data.limit} slots used. A backup contains all files of ${game ? 'the server' : 'the app'}.`, `${used} von ${data.limit} Plätzen belegt. Ein Backup enthält alle Dateien ${game ? 'des Servers' : 'der App'}.`)}
        side={
          <form className="d-acts" onSubmit={make}>
            <input className="vs-input d-short" value={label} maxLength={100} onChange={(e) => setLabel(e.target.value)} aria-label={t('Name of the backup (optional)', 'Name des Backups (optional)')} placeholder={t('Name (optional)', 'Name (optional)')} disabled={full} />
            <Btn type="submit" disabled={full || making || !!busy}>{making || busy === 'make' ? t('Creating…', 'Wird erstellt …') : t('Back up now', 'Jetzt sichern')}</Btn>
          </form>
        }
      >
        {list.length > 0 ? (
          <Table
            label="Backups"
            rows={list}
            id={(b) => b.id}
            columns={[
              { name: 'Name', width: 'minmax(140px, 2fr)', cell: (b) => (
                <span className="d-cut" title={nameOf(b)}>
                  {nameOf(b)}
                  {b.copy && (
                    <small className="d-copied">
                      {b.copy.state === 'running' ? (
                        t('Being copied to your storage…', 'Wird in Ihren Speicher kopiert …')
                      ) : b.copy.state === 'failed' ? (
                        b.copy.problem === 'full' ? t('Not copied: the storage is full', 'Nicht kopiert: Der Speicher ist voll') : t('Copying failed', 'Kopieren fehlgeschlagen')
                      ) : (
                        <LocaleLink to={`/dashboard/sftp/${b.copy.storage_id}?tab=files&dir=${encodeURIComponent(b.copy.path.slice(0, b.copy.path.lastIndexOf('/')))}`}>{t(`Copy in ${boxName(b.copy.storage_id)}`, `Kopie in ${boxName(b.copy.storage_id)}`)}</LocaleLink>
                      )}
                    </small>
                  )}
                </span>
              ) },
              {
                name: 'Status',
                width: 'minmax(max-content, 1fr)',
                cell: (b) => <Status tone={b.state === 'done' ? 'ok' : b.state === 'failed' ? 'warn' : 'busy'}>{b.state === 'done' ? t('Done', 'Fertig') : b.state === 'failed' ? t('Failed', 'Fehlgeschlagen') : t('Creating', 'Wird erstellt')}</Status>,
              },
              { name: t('Size', 'Größe'), width: 'minmax(80px, 0.6fr)', from: 's', end: true, cell: (b) => (b.state === 'done' ? bytes(b.size_bytes) : '–') },
              { name: t('Created', 'Erstellt'), width: 'minmax(max-content, 1fr)', cell: (b) => <time dateTime={b.created_at} title={day(b.created_at)}>{time(b.created_at)}</time> },
              {
                name: t('Actions', 'Aktionen'),
                width: boxes.length ? '152px' : '116px',
                quiet: true,
                end: true,
                cell: (b) => (
                  <span className="d-acts">
                    {b.state === 'done' && (
                      <>
                        <button type="button" className="s-icon" onClick={() => void fetchFile(b)} disabled={!!busy} aria-label={t(`Download ${nameOf(b)}`, `${nameOf(b)} herunterladen`)} title={t('Download', 'Herunterladen')}><Download aria-hidden="true" /></button>
                        <button type="button" className="s-icon" onClick={() => { setClean(false); setAsking({ what: 'restore', backup: b }); }} disabled={!!busy} aria-label={t(`Restore ${nameOf(b)}`, `${nameOf(b)} wiederherstellen`)} title={t('Restore', 'Wiederherstellen')}><History aria-hidden="true" /></button>
                        {boxes.length > 0 && <button type="button" className="s-icon" onClick={() => setAsking({ what: 'copy', backup: b })} disabled={!!busy || b.copy?.state === 'running'} aria-label={t(`Copy ${nameOf(b)} to a storage`, `${nameOf(b)} in einen Speicher kopieren`)} title={t('Copy to SFTP storage', 'In SFTP-Speicher kopieren')}><FolderInput aria-hidden="true" /></button>}
                      </>
                    )}
                    {b.locked ? (
                      <span className="s-icon" role="img" aria-label={t('Locked in the panel, so it can’t be deleted', 'Im Panel gesperrt und daher nicht löschbar')} title={t('Locked in the panel, so it can’t be deleted', 'Im Panel gesperrt und daher nicht löschbar')}><Lock aria-hidden="true" /></span>
                    ) : (
                      b.state !== 'running' && <button type="button" className="s-icon" onClick={() => setAsking({ what: 'delete', backup: b })} disabled={!!busy} aria-label={t(`Delete ${nameOf(b)}`, `${nameOf(b)} löschen`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
                    )}
                  </span>
                ),
              },
            ]}
          />
        ) : (
          <p className="s-dim">{t('No backups yet.', 'Es gibt noch kein Backup.')}</p>
        )}
        {full && <p className="s-note d-under">{t(`All ${data.limit} slots are used. Delete a backup to create another one.`, `Alle ${data.limit} Plätze sind belegt. Löschen Sie ein Backup, um ein weiteres zu erstellen.`)}</p>}
      </Panel>

      {daily && (
        <Panel>
          <Switch
            checked={daily.on}
            disabled={!!busy}
            onChange={(on) =>
              void run('daily', async () => {
                await api.put(`${path}/daily`, { on });
                return on ? t('The nightly backup is on.', 'Das nächtliche Backup ist eingeschaltet.') : t('The nightly backup is off.', 'Das nächtliche Backup ist ausgeschaltet.');
              })
            }
            label={t('Back up every night', 'Jede Nacht sichern')}
            text={
              <>
                {t('Between 02:00 and 05:00, German time. Once all slots are used, it replaces the oldest unlocked backup.', 'Zwischen 2 und 5 Uhr. Sind alle Plätze belegt, wird das älteste nicht gesperrte Backup ersetzt.')}
                {daily.on && daily.next_at && t(` Next one: ${time(daily.next_at)}.`, ` Nächstes: ${time(daily.next_at)}.`)}
              </>
            }
          />
        </Panel>
      )}

      {data.storage === null && services && !boxes.length && (
        <Panel
          title={t('Keep a second copy elsewhere', 'Eine zweite Kopie woanders aufbewahren')}
          text={t('With an SFTP storage, every new backup can be copied there. It stays even if this service is deleted.', 'Mit einem SFTP-Speicher lässt sich jedes neue Backup dorthin kopieren. Es bleibt auch, wenn dieser Dienst gelöscht wird.')}
          side={<Btn small soft href="/dashboard/sftp">{t('View storage', 'Speicher ansehen')}</Btn>}
        />
      )}
      {(data.storage || (data.storage === null && boxes.length > 0)) && (
        <Panel>
          <Switch
            checked={!!data.storage}
            disabled={!!busy}
            onChange={(on) => void run('storage', () => keepIn(on ? into : null, 14))}
            label={t('Copy new backups to your SFTP storage', 'Neue Backups in Ihren SFTP-Speicher kopieren')}
            text={t('They stay there even if this service is deleted. Only the newest automatic copies are kept.', 'Dort bleiben sie auch, wenn dieser Dienst gelöscht wird. Nur die neuesten automatischen Kopien werden behalten.')}
          />
          {data.storage && (
            <div className="d-copyto">
              {boxes.length > 1 && (
                <label>
                  {t('Storage', 'Speicher')}
                  <select className="vs-input" value={data.storage.storage_id} disabled={!!busy} onChange={(e) => void run('storage', () => keepIn(e.target.value, data.storage!.keep))}>
                    {boxes.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
              )}
              <label>
                {t('Copies to keep', 'Kopien behalten')}
                <select className="vs-input" value={data.storage.keep} disabled={!!busy} onChange={(e) => void run('storage', () => keepIn(data.storage!.storage_id, Number(e.target.value)))}>
                  {[...new Set([3, 7, 14, 30, 90, data.storage.keep])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
          )}
        </Panel>
      )}

      {asking?.what === 'copy' && (
        <ConfirmModal
          open
          onClose={() => setAsking(null)}
          onConfirm={() => void run('copy', async () => {
            await api.post(`${path}/${asking.backup.id}/copy`, { storage_id: into });
            return t('The backup is being copied. You can leave this page.', 'Das Backup wird kopiert. Sie können diese Seite verlassen.');
          })}
          title={t(`Copy “${nameOf(asking.backup)}”?`, `„${nameOf(asking.backup)}“ kopieren?`)}
          confirmLabel={t('Copy', 'Kopieren')}
          busyLabel={t('One moment…', 'Einen Moment …')}
          busy={busy === 'copy'}
        >
          <p>{t(`It takes ${bytes(asking.backup.size_bytes)} in ${boxes.length > 1 ? 'the storage' : boxName(into)} and stays there until you delete it.`, `Es belegt ${bytes(asking.backup.size_bytes)} in ${boxes.length > 1 ? 'dem Speicher' : boxName(into)} und bleibt dort, bis Sie es löschen.`)}</p>
          {boxes.length > 1 && (
            <label className="s-field mt-3">
              <span>{t('Storage', 'Speicher')}</span>
              <select className="vs-input w-full" value={into} onChange={(e) => setBox(e.target.value)}>
                {boxes.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
          )}
        </ConfirmModal>
      )}
      {asking?.what === 'delete' && (
        <ConfirmModal
          open
          danger
          onClose={() => setAsking(null)}
          onConfirm={() => void run('delete', async () => {
            await api.delete(`${path}/${asking.backup.id}`);
            return t('The backup has been deleted.', 'Das Backup ist gelöscht.');
          })}
          title={t(`Delete “${nameOf(asking.backup)}”?`, `„${nameOf(asking.backup)}“ löschen?`)}
          confirmLabel={t('Delete', 'Löschen')}
          busyLabel={t('Deleting…', 'Wird gelöscht …')}
          busy={busy === 'delete'}
        >
          {t(`The backup from ${time(asking.backup.created_at)} can’t be recovered. ${name} itself will not change.`, `Das Backup vom ${time(asking.backup.created_at)} ist danach endgültig weg. An ${name} selbst ändert sich nichts.`)}
        </ConfirmModal>
      )}
      {asking?.what === 'restore' && (
        <ConfirmModal
          open
          danger
          onClose={() => setAsking(null)}
          onConfirm={() => void run('restore', async () => {
            const res = await api.post<{ starts_again?: boolean }>(`${path}/${asking.backup.id}/restore`, { replace_all: clean });
            return res?.starts_again
              ? t(`${name} is being restored and will start automatically.`, `${name} wird wiederhergestellt und startet danach von selbst.`)
              : t(`${name} is being restored. Start it when that is done.`, `${name} wird wiederhergestellt. Starten Sie den Dienst danach selbst.`);
          })}
          title={t(`Restore “${nameOf(asking.backup)}”?`, `„${nameOf(asking.backup)}“ wiederherstellen?`)}
          confirmLabel={t('Restore', 'Wiederherstellen')}
          busyLabel={t('One moment…', 'Einen Moment …')}
          busy={busy === 'restore'}
        >
          <p>{t(`${name} will be stopped, and its files will be restored to their state from ${time(asking.backup.created_at)}. Any changes made to these files since then will be lost.`, `${name} wird gestoppt, und die Dateien werden auf den Stand vom ${time(asking.backup.created_at)} zurückgesetzt. Spätere Änderungen an diesen Dateien gehen verloren.`)}</p>
          <div className="mt-3 text-[var(--fg)]">
            <Switch checked={clean} onChange={setClean} label={t('Delete all current files first', 'Vorher alle aktuellen Dateien löschen')} text={t('Otherwise, files that are not in the backup will remain.', 'Sonst bleiben Dateien erhalten, die nicht im Backup sind.')} />
          </div>
        </ConfirmModal>
      )}
    </div>
  );
}
