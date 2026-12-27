import { useState, type FormEvent } from 'react';
import { History, Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { bytes, day, time } from '../../lib/format';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { serverPath } from '../../lib/server';
import { LoadError } from '../LoadError';
import { ConfirmModal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Panel, Status, Table, Wait } from './index';

interface Snapshot {
  id: number;
  name: string;
  state: 'running' | 'done' | 'failed';
  size_bytes?: number | null;
  created_at?: string | null;
}

/** Copies of a VPS's whole drive. While one is being made, it looks every few seconds. */
export function Snapshots({ id, name, running }: { id: string; name: string; running: boolean }) {
  const { success, error: failed } = useToast();
  const path = `${serverPath(id)}/snapshots`;
  const [quick, setQuick] = useState(false);
  const { data, error, reload } = useData<{ snapshots: Snapshot[]; limit: number }>(path, { every: quick ? 4000 : 60_000 });
  const making = !!data?.snapshots?.some((s) => s.state === 'running');
  if (making !== quick) setQuick(making);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState('');
  const [asking, setAsking] = useState<{ what: 'delete' | 'restore'; snapshot: Snapshot } | null>(null);

  const run = async (what: string, work: () => Promise<string>) => {
    setBusy(what);
    try {
      const done = await work();
      await load(path).catch(() => {});
      success(done);
      setAsking(null);
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy('');
    }
  };

  if (!data) return error ? <LoadError what={t('the snapshots', 'die Snapshots')} onRetry={reload} /> : <Wait rows={3} what={t('Loading the snapshots', 'Die Snapshots werden geladen')} />;
  const list = data.snapshots ?? [];
  const full = list.length >= data.limit;
  const make = (e: FormEvent) => {
    e.preventDefault();
    if (full || making) return;
    void run('make', async () => {
      await api.post(path, label.trim() ? { name: label.trim() } : {});
      setLabel('');
      return t('The snapshot is being made. You can leave this page.', 'Der Snapshot wird erstellt. Sie können diese Seite verlassen.');
    });
  };
  const made = (s: Snapshot) => time(s.created_at);

  return (
    <>
      <Panel
        title="Snapshots"
        text={t(`${list.length} of ${data.limit} places used. A snapshot is a copy of the whole drive.`, `${list.length} von ${data.limit} Plätzen belegt. Ein Snapshot ist eine Kopie des gesamten Laufwerks.`)}
        side={
          <form className="d-acts" onSubmit={make}>
            <input className="vs-input d-short" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} aria-label={t('Name of the snapshot (optional)', 'Name des Snapshots (optional)')} placeholder={t('Name (optional)', 'Name (optional)')} disabled={full} />
            <Btn type="submit" disabled={full || making || !!busy}>{making || busy === 'make' ? t('Being made…', 'Wird erstellt …') : t('Make a snapshot', 'Snapshot erstellen')}</Btn>
          </form>
        }
      >
        {list.length > 0 ? (
          <Table
            label="Snapshots"
            rows={list}
            id={(s) => String(s.id)}
            columns={[
              { name: 'Name', width: 'minmax(140px, 2fr)', cell: (s) => <span className="d-cut" title={s.name}>{s.name}</span> },
              { name: 'Status', width: 'minmax(max-content, 1fr)', cell: (s) => <Status tone={s.state === 'done' ? 'ok' : s.state === 'failed' ? 'warn' : 'busy'}>{s.state === 'done' ? t('Done', 'Fertig') : s.state === 'failed' ? t('Failed', 'Fehlgeschlagen') : t('Being made', 'Wird erstellt')}</Status> },
              { name: t('Size', 'Größe'), width: 'minmax(80px, 0.6fr)', from: 's', end: true, cell: (s) => (s.state === 'done' ? bytes(s.size_bytes) : '–') },
              { name: t('Made', 'Erstellt'), width: 'minmax(max-content, 1fr)', cell: (s) => (s.created_at ? <time dateTime={s.created_at} title={day(s.created_at)}>{made(s)}</time> : '–') },
              {
                name: t('Actions', 'Aktionen'),
                width: '80px',
                quiet: true,
                end: true,
                cell: (s) =>
                  s.state !== 'running' && (
                    <span className="d-acts">
                      {s.state === 'done' && <button type="button" className="s-icon" onClick={() => setAsking({ what: 'restore', snapshot: s })} disabled={!!busy} aria-label={t(`Go back to ${s.name}`, `Auf ${s.name} zurücksetzen`)} title={t('Go back to it', 'Zurücksetzen')}><History aria-hidden="true" /></button>}
                      <button type="button" className="s-icon" onClick={() => setAsking({ what: 'delete', snapshot: s })} disabled={!!busy} aria-label={t(`Delete ${s.name}`, `${s.name} löschen`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
                    </span>
                  ),
              },
            ]}
          />
        ) : (
          <p className="s-dim">{t('There is no snapshot yet.', 'Es gibt noch keinen Snapshot.')}</p>
        )}
        <p className="s-note d-under">
          {full
            ? t(`All ${data.limit} places are used. Delete a snapshot to make another one.`, `Alle ${data.limit} Plätze sind belegt. Löschen Sie einen Snapshot, um einen weiteren zu erstellen.`)
            : running && t('For a database, stop the server first. What a running program has only in memory is not on the drive.', 'Stoppen Sie den Server vorher, wenn darauf eine Datenbank läuft. Was ein laufendes Programm nur im Arbeitsspeicher hält, steht nicht auf dem Laufwerk.')}
        </p>
      </Panel>

      {asking?.what === 'delete' && (
        <ConfirmModal
          open
          danger
          onClose={() => setAsking(null)}
          onConfirm={() => void run('delete', async () => {
            await api.delete(`${path}/${asking.snapshot.id}`);
            return t('The snapshot is deleted.', 'Der Snapshot ist gelöscht.');
          })}
          title={t(`Delete “${asking.snapshot.name}”?`, `„${asking.snapshot.name}“ löschen?`)}
          confirmLabel={t('Delete', 'Löschen')}
          busyLabel={t('Deleting…', 'Wird gelöscht …')}
          busy={busy === 'delete'}
        >
          {t(`The snapshot can’t be brought back. ${name} itself does not change.`, `Der Snapshot lässt sich nicht zurückholen. An ${name} selbst ändert sich nichts.`)}
        </ConfirmModal>
      )}
      {asking?.what === 'restore' && (
        <ConfirmModal
          open
          danger
          onClose={() => setAsking(null)}
          onConfirm={() => void run('restore', async () => {
            await api.post(`${path}/${asking.snapshot.id}/restore`, {});
            await load(serverPath(id)).catch(() => {});
            return t(`${name} goes back to the snapshot and starts again on its own.`, `${name} wird auf den Snapshot zurückgesetzt und startet danach von selbst.`);
          })}
          title={t(`Go back to “${asking.snapshot.name}”?`, `Auf „${asking.snapshot.name}“ zurücksetzen?`)}
          confirmLabel={t('Go back', 'Zurücksetzen')}
          busyLabel={t('One moment…', 'Einen Moment …')}
          busy={busy === 'restore'}
        >
          {t(`The whole drive of ${name} goes back to how it was on ${made(asking.snapshot)}. Everything that changed since then is lost, passwords included.`, `Das gesamte Laufwerk von ${name} wird auf den Stand vom ${made(asking.snapshot)} zurückgesetzt. Alle späteren Änderungen gehen verloren, auch geänderte Passwörter.`)}
        </ConfirmModal>
      )}
    </>
  );
}
