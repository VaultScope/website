import { useState } from 'react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { ago } from '../../lib/format';
import { changed, load, put, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { Modal } from '../Modal';
import { Btn, To } from '../site';
import { useToast } from '../Toast';
import { backupPath, useBackups } from './Backups';
import { Def } from './index';

interface InstanceVersion {
  /** `release`: the app itself has versions. `runtime`: what it runs on has, such as Java. `fixed`: it has one line of versions, such as PostgreSQL 16. */
  kind: 'release' | 'runtime' | 'fixed' | 'game';
  deployed: string | null;
  latest: string | null;
  update_available: boolean;
  /** What the update does. Missing when it can't be done from here. */
  update_by?: 'reinstall' | 'image' | 'restart' | null;
  note: string | null;
}

const write = (v: string | null) => v ?? t('unknown', 'unbekannt');

/** The API's remarks on a version. */
function noteOf(note: string | null): string {
  if (!note) return '';
  if (/installed version couldn't be read/.test(note)) return t('The installed version could not be determined. If the app doesn’t start, reinstall it.', 'Die installierte Version ließ sich nicht ermitteln. Falls die App nicht startet, installieren Sie sie neu.');
  const next = note.match(/^(?:Version )?(.+) is loaded at the next start/)?.[1];
  if (next) return t(`${write(next)} is loaded at the next start.`, `Beim nächsten Start wird ${write(next)} geladen.`);
  const chosen = note.match(/^Version (\S+) is chosen in the settings/)?.[1];
  if (chosen) return t(`Version ${chosen} is set in the settings. Choose another one there to update.`, `In den Einstellungen ist Version ${chosen} festgelegt. Zum Aktualisieren wählen Sie dort eine andere.`);
  if (/shown after the first start/.test(note)) return t('The version is shown after the first start.', 'Die Version steht hier nach dem ersten Start.');
  const newer = note.match(/^Version (\S+) is available for new apps/)?.[1];
  if (newer) {
    return t(
      `Version ${newer} is available for new apps. A database can’t be upgraded to a new major version in place: order a new one and migrate your data with a dump.`,
      `Für neue Apps gibt es Version ${newer}. Eine Datenbank lässt sich nicht direkt auf eine neue Hauptversion heben: Bestellen Sie eine neue und übertragen Sie Ihre Daten per Dump.`,
    );
  }
  return note;
}

/** Which version runs, and the way to a newer one. */
export function VersionDef({ id, name, running, onUpdated }: { id: string; name: string; running: boolean; onUpdated: () => void }) {
  const path = `/storefront/ocd/instances/${id}/version`;
  // A start can bring another version.
  const { data: v } = useData<InstanceVersion>(path, { every: 60_000 });
  const [open, setOpen] = useState(false);
  if (!v || (!v.deployed && !v.latest && !v.note)) return null;
  const note = noteOf(v.note);
  return (
    <>
      <Def
        label={v.kind === 'runtime' ? t('Runtime version', 'Laufzeitversion') : 'Version'}
        acts={v.update_available && v.update_by !== null && <Btn small soft onClick={() => setOpen(true)}>{t('Update', 'Aktualisieren')}</Btn>}
      >
        {write(v.deployed)}
        {v.update_available ? (
          <small>{t(`${write(v.latest)} is available`, `${write(v.latest)} ist verfügbar`)}</small>
        ) : (
          v.latest && v.latest === v.deployed && !note && <small>{t('Latest version', 'Neueste Version')}</small>
        )}
        {note && <small>{note}</small>}
      </Def>
      {open && <Update id={id} name={name} version={v} running={running} onClose={() => setOpen(false)} onDone={() => { put<InstanceVersion>(path, (old) => ({ ...old, update_available: false, note: null })); onUpdated(); }} />}
    </>
  );
}

function Update({ id, name, version, running, onClose, onDone }: { id: string; name: string; version: InstanceVersion; running: boolean; onClose: () => void; onDone: () => void }) {
  const { success, error: failed } = useToast();
  const { data: list, making } = useBackups(id);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const latest = (list?.backups ?? []).filter((b) => b.state === 'done').sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const full = !!list && (list.backups ?? []).filter((b) => b.state !== 'failed').length >= list.limit;

  const backUp = async () => {
    try {
      await api.post(backupPath(id), { name: t(`Before ${write(version.latest)}`, `Vor ${write(version.latest)}`) });
      await load(backupPath(id));
    } catch (e) {
      failed(problem(e));
    }
  };
  const update = async () => {
    setBusy(true);
    try {
      await api.post(`/storefront/ocd/instances/${id}/update`, { accept_risks: true });
      success(running ? t(`${name} is being updated and will restart automatically.`, `${name} wird aktualisiert und startet danach von selbst.`) : t(`${name} is being updated.`, `${name} wird aktualisiert.`));
      changed(`/storefront/ocd/instances/${id}/`);
      onDone();
      onClose();
    } catch (e) {
      failed(problem(e, t('The update could not be started.', 'Die Aktualisierung konnte nicht gestartet werden.')));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      title={t(`Update ${name}`, `${name} aktualisieren`)}
      description={t(`From ${write(version.deployed)} to ${write(version.latest)}`, `Von ${write(version.deployed)} auf ${write(version.latest)}`)}
      footer={
        <>
          <Btn soft onClick={onClose} disabled={busy}>{t('Not now', 'Nicht jetzt')}</Btn>
          <Btn onClick={() => void update()} disabled={!sure || busy || making}>{busy ? t('Starting…', 'Wird gestartet …') : t('Update now', 'Jetzt aktualisieren')}</Btn>
        </>
      }
    >
      <div className="grid gap-4">
        {version.update_by === 'restart' && <p className="s-dim">{t('The latest version is loaded at every start. This update restarts the app.', 'Bei jedem Start wird die neueste Version geladen. Diese Aktualisierung startet die App neu.')}</p>}
        {running && <p className="s-dim">{t('Downtime: the app is stopped during the update and is unavailable until it has restarted.', 'Ausfallzeit: Während der Aktualisierung ist die App gestoppt und bis zum Neustart nicht erreichbar.')}</p>}
        <div>
          <h3 className="s-h3">{t('Potential risks', 'Mögliche Risiken')}</h3>
          <ul className="d-points">
            <li>{t('The update may cause unexpected application behaviour.', 'Die App kann sich nach der Aktualisierung unerwartet verhalten.')}</li>
            <li>{t('Existing data may become corrupted, inaccessible, or lost.', 'Vorhandene Daten können beschädigt werden, nicht mehr zugänglich sein oder verloren gehen.')}</li>
            <li>{t('Database schemas or persistent storage formats may change.', 'Datenbankschemata oder Speicherformate können sich ändern.')}</li>
            <li>{t('The container may fail to start after the update.', 'Der Container startet nach der Aktualisierung möglicherweise nicht mehr.')}</li>
          </ul>
        </div>
        <div className="d-inset-box">
          <div>
            <b>{making ? t('The backup is being created…', 'Das Backup wird erstellt …') : latest ? t(`Last backup: ${ago(latest.created_at)}`, `Letztes Backup: ${ago(latest.created_at)}`) : t('No backups yet', 'Es gibt noch kein Backup')}</b>
            <small>{t('We strongly recommend creating a full backup before updating.', 'Wir empfehlen dringend, vorher ein vollständiges Backup zu erstellen.')}</small>
          </div>
          {!!list?.limit && !making && !full && <Btn small soft onClick={() => void backUp()}>{t('Back up now', 'Jetzt sichern')}</Btn>}
          {full && <small>{t('All backup slots are used.', 'Alle Backup-Plätze sind belegt.')}</small>}
        </div>
        <label className="s-check">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} disabled={busy} />
          <span>{t('I understand the risks and confirm that I have considered the need for a backup before proceeding.', 'Ich kenne die Risiken und habe geprüft, ob ich vorher ein Backup brauche.')}</span>
        </label>
        <p className="s-note">
          {t('More in the Hosting Terms: ', 'Mehr dazu in den Hosting-Geschäftsbedingungen: ')}
          <To href="/legal/hosting-terms#container-updates" className="s-link">{t('Container Updates and Data Integrity', 'Container-Updates und Datenintegrität')}</To>
        </p>
      </div>
    </Modal>
  );
}
