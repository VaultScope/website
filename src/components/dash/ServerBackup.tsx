import { useEffect, useState } from 'react';
import { LocaleLink } from '../../i18n/LocaleLink';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { time } from '../../lib/format';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { serverPath } from '../../lib/server';
import { classifyService } from '../../lib/serviceKind';
import type { Service } from '../../lib/services';
import { LoadError } from '../LoadError';
import { ConfirmModal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { CopyIcon, Def, Defs, Menu, Panel, SecretDef, Status, Wait } from './index';

interface Backup {
  storage_id: string;
  folder: string;
  connected_at: string | null;
  last_ok_at: string | null;
  last_failed_at: string | null;
}

/** A night may be missed when the server is off. After two, something is wrong. */
const LATE = 50 * 3_600_000;

/** Nightly backups the server makes itself, into an SFTP storage. One command sets them up. */
export function ServerBackup({ id, name }: { id: string; name: string }) {
  const { success, error: failed } = useToast();
  const path = `${serverPath(id).replace(/\/server$/, '')}/server-backup`;
  const [command, setCommand] = useState<{ command: string; expires_at: string; since: string | null } | null>(null);
  const { data, error, reload } = useData<{ backup: Backup | null }>(path, { every: command ? 4000 : 60_000 });
  const { data: services } = useData<Service[]>('/storefront/services');
  const boxes = (Array.isArray(services) ? services : []).filter((s) => classifyService(s) === 'storage' && s.status === 'running');
  const [picked, setPicked] = useState('');
  const [asking, setAsking] = useState<'setup' | 'end' | null>(null);
  const [busy, setBusy] = useState(false);
  const backup = data?.backup;
  const box = boxes.find((b) => b.id === (picked || backup?.storage_id))?.id ?? boxes[0]?.id ?? '';

  const arrived = !!command && !!backup?.connected_at && backup.connected_at !== command.since;
  useEffect(() => {
    if (!arrived) return;
    setCommand(null);
    success(t(`${name} is connected. A backup is running now.`, `${name} ist verbunden. Jetzt läuft ein Backup.`));
  }, [arrived, name, success]);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
      await load(path).catch(() => {});
      setAsking(null);
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy(false);
    }
  };
  const setUp = () =>
    run(async () => {
      const made = await api.post<{ command: string; expires_at: string }>(path, { storage_id: box });
      setCommand({ ...made, since: backup?.connected_at ?? null });
    });
  const end = () =>
    run(async () => {
      await api.delete(path);
      setCommand(null);
      success(t('The server can no longer open the storage.', 'Der Server hat keinen Zugriff mehr auf den Speicher.'));
    });

  const title = t('Nightly backup to your SFTP storage', 'Nächtliches Backup in Ihren SFTP-Speicher');
  const about = t(
    'The server backs up its files every night, encrypted, and sends only what has changed. The backups stay even if this server is deleted.',
    'Der Server sichert seine Dateien jede Nacht verschlüsselt und überträgt nur, was sich geändert hat. Die Backups bleiben auch, wenn dieser Server gelöscht wird.',
  );
  if (!data || !services) return error ? <LoadError what={t('the nightly backup', 'das nächtliche Backup')} onRetry={reload} /> : <Wait rows={2} />;

  const connected = !!backup?.connected_at;
  const storage = boxes.find((b) => b.id === backup?.storage_id);
  // What was reported since it was connected, the time before is over.
  const since = (at?: string | null) => (connected && at && at > backup.connected_at! ? at : '');
  const done = since(backup?.last_ok_at);
  const wrong = since(backup?.last_failed_at) > done;
  const late = connected && !wrong && Date.now() - Date.parse(done || backup.connected_at!) > LATE;

  return (
    <Panel
      title={title}
      text={connected ? undefined : about}
      side={
        connected ? (
          <Menu
            label={t('More for the nightly backup', 'Aktionen für das nächtliche Backup')}
            items={[
              boxes.length > 0 && { label: t('Set up again', 'Neu einrichten'), onClick: () => setAsking('setup') },
              { label: t('Disconnect', 'Trennen'), danger: true, onClick: () => setAsking('end') },
            ]}
          />
        ) : boxes.length ? (
          !command && <Btn small onClick={() => setAsking('setup')}>{t('Set up', 'Einrichten')}</Btn>
        ) : (
          <Btn small soft href="/dashboard/sftp">{t('View storage', 'Speicher ansehen')}</Btn>
        )
      }
    >
      {command && (
        <div className="d-setup">
          <p>{t(`Run this on ${name} as root. It installs restic and works once, until ${time(command.expires_at)}.`, `Führen Sie diesen Befehl auf ${name} als root aus. Er installiert restic und funktioniert einmal, bis ${time(command.expires_at)}.`)}</p>
          <div className="d-file">
            <pre tabIndex={0}>{command.command}</pre>
            <CopyIcon text={command.command} what={t('the command', 'Befehl')} />
          </div>
          <p className="s-dim" role="status">{t('Waiting for the server…', 'Warten auf den Server …')}</p>
        </div>
      )}
      {(connected || backup?.last_ok_at) && (
        <Defs>
          <Def label="Status">
            {!connected ? (
              <Status tone="off">{t(`Disconnected. Last backup: ${time(backup.last_ok_at!)}`, `Getrennt. Letztes Backup: ${time(backup.last_ok_at!)}`)}</Status>
            ) : wrong ? (
              <Status tone="warn">{t(`Failed: ${time(backup.last_failed_at!)}`, `Fehlgeschlagen: ${time(backup.last_failed_at!)}`)}</Status>
            ) : late ? (
              <Status tone="warn">{t('Nothing for two days', 'Seit zwei Tagen nichts')}</Status>
            ) : done ? (
              <Status tone="ok">{t(`Backed up ${time(done)}`, `Gesichert: ${time(done)}`)}</Status>
            ) : (
              <Status tone="busy">{t('A backup is running', 'Ein Backup läuft')}</Status>
            )}
          </Def>
          <Def label={t('Folder', 'Ordner')}>
            <LocaleLink className="vs-link" to={`/dashboard/sftp/${backup.storage_id}?tab=files&dir=${encodeURIComponent(backup.folder)}`}>{storage?.name ?? t('SFTP storage', 'SFTP-Speicher')}</LocaleLink>
          </Def>
          <SecretDef label={t('Password', 'Passwort')} what={t('the backup password', 'Backup-Passwort')} load={async () => (await api.post<{ password: string }>(`${path}/password`, {})).password} />
        </Defs>
      )}
      {(wrong || late) && <p className="s-note mt-2">{t('See why on the server: ', 'Den Grund zeigt auf dem Server: ')}<span className="d-code">journalctl -u vaultscope-backup</span></p>}
      {connected && !wrong && !late && <p className="s-note mt-2">{t('List and restore on the server: ', 'Auf dem Server auflisten und wiederherstellen: ')}<span className="d-code">/etc/vaultscope-backup/restic snapshots</span></p>}

      {asking === 'setup' && (
        <ConfirmModal open onClose={() => setAsking(null)} onConfirm={() => void setUp()} title={t(`Back up ${name} every night?`, `${name} jede Nacht sichern?`)} confirmLabel={t('Show command', 'Befehl anzeigen')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
          <p>{t('You get a command to run on the server once. The server then has its own SSH key for the storage and can read and change everything in it.', 'Sie erhalten einen Befehl, den Sie einmal auf dem Server ausführen. Der Server hat danach einen eigenen SSH-Schlüssel für den Speicher und kann darin alles lesen und ändern.')}</p>
          <p className="mt-2">{t('It keeps 7 daily, 4 weekly and 3 monthly backups. This works on Linux only.', 'Behalten werden 7 tägliche, 4 wöchentliche und 3 monatliche Backups. Das geht nur unter Linux.')}</p>
          {boxes.length > 1 && (
            <label className="s-field mt-3">
              <span>{t('Storage', 'Speicher')}</span>
              <select className="vs-input w-full" value={box} onChange={(e) => setPicked(e.target.value)}>
                {boxes.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
          )}
        </ConfirmModal>
      )}
      {asking === 'end' && (
        <ConfirmModal open danger onClose={() => setAsking(null)} onConfirm={() => void end()} title={t('Disconnect the backup?', 'Backup trennen?')} confirmLabel={t('Disconnect', 'Trennen')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
          {t(`${name} can then no longer open the storage, so no new backups are made. Those in the storage stay, and you still find their password here.`, `${name} hat danach keinen Zugriff mehr auf den Speicher, es entstehen also keine neuen Backups. Die vorhandenen bleiben, und ihr Passwort finden Sie weiterhin hier.`)}
        </ConfirmModal>
      )}
    </Panel>
  );
}
