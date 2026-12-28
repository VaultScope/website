import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Panel, Wait } from '../../../components/dash';
import { Ask } from '../../../components/dash/Ask';
import { AddKey, KEYS, SCRIPTS, WriteScript, type Script, type SshKey } from '../../../components/dash/Keys';
import { LoadError } from '../../../components/LoadError';
import { ConfirmModal } from '../../../components/Modal';
import { Btn } from '../../../components/site';
import { useToast } from '../../../components/Toast';
import { t } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { day } from '../../../lib/format';
import { put, useData } from '../../../lib/live';
import { problem } from '../../../lib/problem';
import { Frame } from './Frame';

/** /dashboard/profile/keys: SSH keys and start scripts, saved for the next server. */
export function Keys() {
  return (
    <Frame page="keys">
      <div className="d-panels">
        <SshKeys />
        <Scripts />
      </div>
    </Frame>
  );
}

/** Asks before one of a list is deleted, and takes it off the list. */
function Remove({ path, one, title, text, done, onClose }: { path: string; one: { id: string }; title: string; text: string; done: string; onClose: () => void }) {
  const { success, error: failed } = useToast();
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`${path}/${one.id}`);
      put<{ id: string }[]>(path, (all) => all.filter((x) => x.id !== one.id));
      success(done);
      onClose();
    } catch (e) {
      failed(problem(e));
      setBusy(false);
    }
  };
  return (
    <ConfirmModal open danger onClose={onClose} onConfirm={() => void remove()} title={title} confirmLabel={t('Delete', 'Löschen')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
      {text}
    </ConfirmModal>
  );
}

function SshKeys() {
  const { data, error, reload } = useData<SshKey[]>(KEYS);
  const [asking, setAsking] = useState<{ what: 'add' } | { what: 'rename' | 'delete'; key: SshKey } | null>(null);
  const all = Array.isArray(data) ? data : [];
  const close = () => setAsking(null);
  return (
    <Panel
      title={t('SSH keys', 'SSH-Schlüssel')}
      text={t('Choose from them when you order a server, start a rescue system or open a storage without a password.', 'Zur Auswahl, wenn Sie einen Server bestellen, ein Rescue-System starten oder einen Speicher ohne Passwort öffnen möchten.')}
      side={<Btn small soft onClick={() => setAsking({ what: 'add' })}>{t('Add', 'Hinzufügen')}</Btn>}
    >
      {error && !data ? (
        <LoadError what={t('your SSH keys', 'Ihre SSH-Schlüssel')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={2} what={t('Loading your SSH keys', 'Ihre SSH-Schlüssel werden geladen')} />
      ) : all.length === 0 ? (
        <p className="s-dim">{t('None added yet.', 'Noch keine hinzugefügt.')}</p>
      ) : (
        <ul className="d-lines">
          {all.map((k) => (
            <li key={k.id}>
              <div>
                <b>{k.name}</b>
                <small className="d-cut" title={k.fingerprint}>{`${k.public_key.split(' ')[0]}, ${k.fingerprint}`}</small>
              </div>
              <span className="d-acts">
                <button type="button" className="s-icon" onClick={() => setAsking({ what: 'rename', key: k })} aria-label={t(`Rename ${k.name}`, `${k.name} umbenennen`)} title={t('Rename', 'Umbenennen')}><Pencil aria-hidden="true" /></button>
                <button type="button" className="s-icon" onClick={() => setAsking({ what: 'delete', key: k })} aria-label={t(`Delete ${k.name}`, `${k.name} löschen`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {asking?.what === 'add' && <AddKey onClose={close} />}
      {asking?.what === 'rename' && (
        <Ask
          title={t('Rename SSH key', 'SSH-Schlüssel umbenennen')}
          fields={[{ key: 'name', label: 'Name', max: 60, start: asking.key.name, empty: t('Enter a name.', 'Bitte geben Sie einen Namen ein.') }]}
          act={t('Save', 'Speichern')}
          doing={t('Saving…', 'Wird gespeichert …')}
          failed={t('The name could not be saved.', 'Der Name konnte nicht gespeichert werden.')}
          onClose={close}
          onSubmit={async (v) => {
            const name = v.name.trim();
            await api.put(`${KEYS}/${asking.key.id}`, { name });
            put<SshKey[]>(KEYS, (known) => known.map((k) => (k.id === asking.key.id ? { ...k, name } : k)));
            close();
          }}
        />
      )}
      {asking?.what === 'delete' && (
        <Remove
          path={KEYS}
          one={asking.key}
          title={t(`Delete “${asking.key.name}”?`, `„${asking.key.name}“ löschen?`)}
          text={t('This only removes it from your account. Servers and storage that already have this key can still be opened with it.', 'Er verschwindet nur aus Ihrem Konto. Server und Speicher, die ihn schon kennen, lassen sich weiter damit öffnen.')}
          done={t('The key has been deleted.', 'Der Schlüssel wurde gelöscht.')}
          onClose={close}
        />
      )}
    </Panel>
  );
}

function Scripts() {
  const { data, error, reload } = useData<Script[]>(SCRIPTS);
  const [asking, setAsking] = useState<{ what: 'write'; script?: Script } | { what: 'delete'; script: Script } | null>(null);
  const all = Array.isArray(data) ? data : [];
  const close = () => setAsking(null);
  return (
    <Panel
      title={t('Start scripts', 'Startskripte')}
      text={t('A new VPS can run one on its first boot, for example to install software or create users.', 'Ein neuer VPS kann beim ersten Start eines ausführen, zum Beispiel um Software zu installieren oder Benutzer anzulegen.')}
      side={<Btn small soft onClick={() => setAsking({ what: 'write' })}>{t('Add', 'Hinzufügen')}</Btn>}
    >
      {error && !data ? (
        <LoadError what={t('your start scripts', 'Ihre Startskripte')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={1} what={t('Loading your start scripts', 'Ihre Startskripte werden geladen')} />
      ) : all.length === 0 ? (
        <p className="s-dim">{t('None added yet.', 'Noch keine hinzugefügt.')}</p>
      ) : (
        <ul className="d-lines">
          {all.map((s) => (
            <li key={s.id}>
              <div>
                <b>{s.name}</b>
                <small>{t(`Last changed on ${day(s.updated_at)}`, `Zuletzt geändert am ${day(s.updated_at)}`)}</small>
              </div>
              <span className="d-acts">
                <button type="button" className="s-icon" onClick={() => setAsking({ what: 'write', script: s })} aria-label={t(`Edit ${s.name}`, `${s.name} bearbeiten`)} title={t('Edit', 'Bearbeiten')}><Pencil aria-hidden="true" /></button>
                <button type="button" className="s-icon" onClick={() => setAsking({ what: 'delete', script: s })} aria-label={t(`Delete ${s.name}`, `${s.name} löschen`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {asking?.what === 'write' && <WriteScript script={asking.script} onClose={close} />}
      {asking?.what === 'delete' && (
        <Remove
          path={SCRIPTS}
          one={asking.script}
          title={t(`Delete “${asking.script.name}”?`, `„${asking.script.name}“ löschen?`)}
          text={t('Servers that have already run it stay as they are.', 'Server, die es bereits ausgeführt haben, bleiben, wie sie sind.')}
          done={t('The start script has been deleted.', 'Das Startskript wurde gelöscht.')}
          onClose={close}
        />
      )}
    </Panel>
  );
}
