import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Archive, Download, File as FileIcon, FileText, Folder, FolderOpen, PackageOpen, Pencil, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { bytes, count, time } from '../../lib/format';
import { errorStatus } from '../../lib/httpError';
import { load, put, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { LoadError } from '../LoadError';
import { ConfirmModal, Modal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Menu, None, Panel, Table, Wait } from './index';

export interface Entry {
  name: string;
  folder: boolean;
  link: boolean;
  size_bytes: number;
  editable: boolean;
  archive: boolean;
  changed_at: string | null;
}
interface Listing {
  directory: string;
  files: Entry[];
  unavailable: 'own_server' | 'not_set_up' | 'unreachable' | null;
}

/** The most the API takes for one file. */
const MOST = 20 * 1024 * 1024;
const join = (dir: string, name: string) => (dir === '/' ? `/${name}` : `${dir}/${name}`);
const parent = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/';
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

/** What was typed and not saved, by service and file. It is still there after a look at another tab. */
const drafts = new Map<string, string>();

/** The files of an app or game server. The open folder and file stand in the address. */
export function FileManager({ id, game }: { id: string; game: boolean }) {
  const [query, setQuery] = useSearchParams();
  const base = `/storefront/ocd/instances/${id}/files`;
  const at = (key: 'dir' | 'file', value: string) =>
    setQuery((q) => {
      q.delete('dir');
      q.delete('file');
      if (value && value !== '/') q.set(key, value);
      return q;
    });
  const file = query.get('file');
  return file ? (
    <Editor key={file} base={base} path={file} game={game} back={() => at('dir', parent(file))} />
  ) : (
    <Browse key={query.get('dir') ?? '/'} base={base} dir={query.get('dir') ?? '/'} game={game} enter={(dir) => at('dir', dir)} open={(path) => at('file', path)} />
  );
}

type Ask = { what: 'delete'; names: string[] } | { what: 'extract'; entry: Entry } | { what: 'rename'; entry: Entry } | { what: 'folder' } | { what: 'file' } | { what: 'replace'; files: File[]; names: string[] };

function Browse({ base, dir, game, enter, open }: { base: string; dir: string; game: boolean; enter: (dir: string) => void; open: (path: string) => void }) {
  const { success, error: failed } = useToast();
  const path = `${base}?directory=${encodeURIComponent(dir)}`;
  const { data, error, loading, reload } = useData<Listing>(path);
  const [chosen, setChosen] = useState<string[]>([]);
  const [asking, setAsking] = useState<Ask | null>(null);
  const [busy, setBusy] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const run = async (what: string, work: () => Promise<string | void>) => {
    setBusy(what);
    try {
      const done = await work();
      if (done) success(done);
      setAsking(null);
      setChosen([]);
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      await load(path).catch(() => {});
      setBusy('');
    }
  };

  if (loading) return <Wait rows={6} what={t('Loading files', 'Die Dateien werden geladen')} />;
  if (!data) {
    const gone = errorStatus(error) === 404;
    return gone ? (
      <None title={t('This folder does not exist any more', 'Diesen Ordner gibt es nicht mehr')} act={<Btn soft onClick={() => enter('/')}>{t('All files', 'Alle Dateien')}</Btn>} />
    ) : (
      <LoadError what={t('the files', 'die Dateien')} onRetry={reload} />
    );
  }
  if (data.unavailable === 'unreachable') {
    return (
      <None title={t('Files can’t be loaded right now', 'Die Dateien lassen sich gerade nicht laden')} act={<Btn soft onClick={reload}>{t('Try again', 'Erneut versuchen')}</Btn>}>
        {t('The platform did not respond. Your files are not affected.', 'Die Plattform hat nicht geantwortet. Ihre Dateien sind davon nicht betroffen.')}
      </None>
    );
  }
  if (data.unavailable) {
    return data.unavailable === 'own_server' ? (
      <None title={t('Files aren’t managed here', 'Dateien werden hier nicht verwaltet')}>{t('This app runs on your own server. You’ll find its files there.', 'Diese App läuft auf Ihrem eigenen Server. Dort finden Sie auch die Dateien.')}</None>
    ) : (
      <None title={t('Files are not available for this service yet', 'Dateien sind für diesen Dienst noch nicht verfügbar')} act={<Btn soft href="/dashboard/support/new">{t('Contact support', 'Support kontaktieren')}</Btn>} />
    );
  }

  const files = data.files;
  const taken = (name: string) => files.some((f) => f.name === name);
  const upload = async (list: File[]) => {
    const large = list.find((f) => f.size > MOST);
    if (large) return failed(t(`“${large.name}” is larger than 20 MB. Upload it via SFTP using the credentials in the panel.`, `„${large.name}“ ist größer als 20 MB. Laden Sie die Datei per SFTP hoch, die Zugangsdaten stehen im Panel.`));
    await run('upload', async () => {
      for (const f of list) await api.put(`${base}/content?path=${encodeURIComponent(join(dir, f.name))}`, f);
      return list.length === 1 ? t(`“${list[0].name}” has been uploaded.`, `„${list[0].name}“ ist hochgeladen.`) : t(`${list.length} files have been uploaded.`, `${list.length} Dateien sind hochgeladen.`);
    });
  };
  const bring = (list: File[]) => {
    if (!list.length || busy) return;
    const names = list.map((f) => f.name).filter(taken);
    if (names.length) setAsking({ what: 'replace', files: list, names });
    else void upload(list);
  };
  const fetchFile = (f: Entry) =>
    run('download', async () => {
      const { url } = await api.post<{ url: string }>(`${base}/download-link`, { path: join(dir, f.name) });
      if (!/^https?:\/\//.test(url)) throw new Error();
      window.location.assign(url);
    });
  const pack = (names: string[]) =>
    run('compress', async () => {
      await api.post(`${base}/compress`, { directory: dir, names });
      return t('The archive is in this folder.', 'Das Archiv liegt in diesem Ordner.');
    });
  const toggle = (name: string) => setChosen((all) => (all.includes(name) ? all.filter((n) => n !== name) : [...all, name]));
  const steps = dir === '/' ? [] : dir.slice(1).split('/');

  return (
    <>
      <Panel
        className={over ? 'd-drop over' : 'd-drop'}
        title={
          <nav className="d-path" aria-label={t('Folder', 'Ordner')}>
            {steps.length ? <button type="button" onClick={() => enter('/')}>{t('Files', 'Dateien')}</button> : <span aria-current="page">{t('Files', 'Dateien')}</span>}
            {steps.map((step, i) =>
              i === steps.length - 1 ? <span key={i} aria-current="page">{step}</span> : <button key={i} type="button" onClick={() => enter(`/${steps.slice(0, i + 1).join('/')}`)}>{step}</button>,
            )}
          </nav>
        }
        side={
          chosen.length > 0 ? (
            <>
              <span className="s-dim" role="status">{t(`${chosen.length} selected`, `${chosen.length} ausgewählt`)}</span>
              <Btn small soft onClick={() => void pack(chosen)} disabled={!!busy}><Archive aria-hidden="true" />{busy === 'compress' ? t('Compressing…', 'Wird gepackt …') : t('Compress', 'Packen')}</Btn>
              <Btn small soft onClick={() => setAsking({ what: 'delete', names: chosen })} disabled={!!busy}><Trash2 aria-hidden="true" />{t('Delete', 'Löschen')}</Btn>
              <Btn small soft onClick={() => setChosen([])}>{t('Clear selection', 'Auswahl aufheben')}</Btn>
            </>
          ) : (
            <>
              <Btn small soft onClick={() => setAsking({ what: 'folder' })} disabled={!!busy}>{t('New folder', 'Neuer Ordner')}</Btn>
              <Btn small soft onClick={() => setAsking({ what: 'file' })} disabled={!!busy}>{t('New file', 'Neue Datei')}</Btn>
              <Btn small onClick={() => picker.current?.click()} disabled={!!busy}>{busy === 'upload' ? t('Uploading…', 'Wird hochgeladen …') : t('Upload', 'Hochladen')}</Btn>
            </>
          )
        }
      >
        <input ref={picker} type="file" multiple hidden aria-label={t('Upload files', 'Dateien hochladen')} onChange={(e) => { bring([...(e.target.files ?? [])]); e.target.value = ''; }} />
        <div
          onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
          onDrop={(e) => { if (!e.dataTransfer.types.includes('Files')) return; e.preventDefault(); setOver(false); bring([...e.dataTransfer.files]); }}
        >
          {files.length ? (
            <Table
              label={t('Files', 'Dateien')}
              rows={files}
              id={(f) => f.name}
              columns={[
                {
                  name: 'Name',
                  width: 'minmax(140px, 3fr)',
                  cell: (f) => {
                    const Icon = f.folder ? Folder : f.archive ? Archive : f.editable ? FileText : FileIcon;
                    const inside = <><Icon aria-hidden="true" /><span>{f.name}</span></>;
                    return (
                      <div className="d-tick">
                        <input type="checkbox" className="d-check" checked={chosen.includes(f.name)} onChange={() => toggle(f.name)} aria-label={t(`Select ${f.name}`, `${f.name} auswählen`)} />
                        {f.folder || f.editable ? <button type="button" className="d-entry" title={f.name} onClick={() => (f.folder ? enter : open)(join(dir, f.name))}>{inside}</button> : <span className="d-entry" title={f.name}>{inside}</span>}
                      </div>
                    );
                  },
                },
                { name: t('Size', 'Größe'), width: 'minmax(80px, 0.6fr)', from: 's', end: true, cell: (f) => (f.folder ? '–' : bytes(f.size_bytes)) },
                { name: t('Modified', 'Geändert'), width: 'minmax(max-content, 1fr)', from: 'm', cell: (f) => (f.changed_at ? <time dateTime={f.changed_at}>{time(f.changed_at)}</time> : '–') },
                {
                  name: t('Actions', 'Aktionen'),
                  width: '40px',
                  quiet: true,
                  end: true,
                  cell: (f) => (
                    <Menu
                      label={t(`More for ${f.name}`, `Mehr zu ${f.name}`)}
                      items={[
                        f.folder && { label: t('Open', 'Öffnen'), icon: FolderOpen, onClick: () => enter(join(dir, f.name)) },
                        f.editable && { label: t('Edit', 'Bearbeiten'), icon: Pencil, onClick: () => open(join(dir, f.name)) },
                        !f.folder && { label: t('Download', 'Herunterladen'), icon: Download, onClick: () => void fetchFile(f) },
                        f.archive ? { label: t('Extract here', 'Hier entpacken'), icon: PackageOpen, onClick: () => setAsking({ what: 'extract', entry: f }) } : { label: t('Compress', 'Packen'), icon: Archive, onClick: () => void pack([f.name]) },
                        { label: t('Rename', 'Umbenennen'), icon: FileText, onClick: () => setAsking({ what: 'rename', entry: f }) },
                        'line',
                        { label: t('Delete', 'Löschen'), icon: Trash2, danger: true, onClick: () => setAsking({ what: 'delete', names: [f.name] }) },
                      ]}
                    />
                  ),
                },
              ]}
            />
          ) : (
            <p className="s-dim d-nofiles">{t('This folder is empty. Drop files here to upload them.', 'Dieser Ordner ist leer. Ziehen Sie Dateien hierher, um sie hochzuladen.')}</p>
          )}
        </div>
        <p className="s-note d-under">
          {game
            ? t('Most changes take effect on the next server start. Stop the server before editing a world.', 'Die meisten Änderungen gelten ab dem nächsten Start. Stoppen Sie den Server, bevor Sie eine Welt ändern.')
            : t('Most changes take effect on the next app start.', 'Die meisten Änderungen gelten ab dem nächsten Start der App.')}
        </p>
      </Panel>

      {asking?.what === 'delete' && (
        <ConfirmModal
          open
          danger
          onClose={() => setAsking(null)}
          onConfirm={() => void run('delete', async () => {
            await api.post(`${base}/delete`, { directory: dir, names: asking.names });
            return asking.names.length === 1 ? t(`“${asking.names[0]}” has been deleted.`, `„${asking.names[0]}“ ist gelöscht.`) : t(`${asking.names.length} items have been deleted.`, `${asking.names.length} Einträge sind gelöscht.`);
          })}
          title={asking.names.length === 1 ? t(`Delete “${asking.names[0]}”?`, `„${asking.names[0]}“ löschen?`) : t(`Delete ${asking.names.length} items?`, `${asking.names.length} Einträge löschen?`)}
          confirmLabel={t('Delete', 'Löschen')}
          busyLabel={t('Deleting…', 'Wird gelöscht …')}
          busy={busy === 'delete'}
        >
          {t('This cannot be undone. Folders and everything inside them will be deleted. Only a backup can restore them.', 'Das lässt sich nicht rückgängig machen. Ordner werden mit ihrem gesamten Inhalt gelöscht. Nur ein Backup bringt die Daten zurück.')}
        </ConfirmModal>
      )}
      {asking?.what === 'extract' && (
        <ConfirmModal
          open
          onClose={() => setAsking(null)}
          onConfirm={() => void run('extract', async () => {
            await api.post(`${base}/extract`, { directory: dir, name: asking.entry.name });
            return t(`“${asking.entry.name}” has been extracted.`, `„${asking.entry.name}“ ist entpackt.`);
          })}
          title={t(`Extract “${asking.entry.name}”?`, `„${asking.entry.name}“ entpacken?`)}
          confirmLabel={t('Extract', 'Entpacken')}
          busyLabel={t('Extracting…', 'Wird entpackt …')}
          busy={busy === 'extract'}
        >
          {t('The files will be extracted into this folder. Existing files with the same name will be replaced.', 'Die Dateien werden in diesen Ordner entpackt. Dateien mit gleichem Namen werden ersetzt.')}
        </ConfirmModal>
      )}
      {asking?.what === 'replace' && (
        <ConfirmModal
          open
          danger
          onClose={() => setAsking(null)}
          onConfirm={() => void upload(asking.files)}
          title={asking.names.length === 1 ? t(`Replace “${asking.names[0]}”?`, `„${asking.names[0]}“ ersetzen?`) : t(`Replace ${asking.names.length} files?`, `${asking.names.length} Dateien ersetzen?`)}
          confirmLabel={t('Replace', 'Ersetzen')}
          busyLabel={t('Uploading…', 'Wird hochgeladen …')}
          busy={busy === 'upload'}
        >
          {t(`This folder already has ${count(asking.names.length, 'file')} of that name. What is in there now is lost.`, asking.names.length === 1 ? 'In diesem Ordner gibt es bereits eine Datei mit diesem Namen. Ihr bisheriger Inhalt geht verloren.' : `In diesem Ordner gibt es bereits ${asking.names.length} Dateien mit diesen Namen. Ihr bisheriger Inhalt geht verloren.`)}
        </ConfirmModal>
      )}
      {(asking?.what === 'folder' || asking?.what === 'file' || asking?.what === 'rename') && (
        <NameModal
          title={asking.what === 'folder' ? t('New folder', 'Neuer Ordner') : asking.what === 'file' ? t('New file', 'Neue Datei') : t(`Rename “${asking.entry.name}”`, `„${asking.entry.name}“ umbenennen`)}
          start={asking.what === 'rename' ? asking.entry.name : ''}
          act={asking.what === 'rename' ? t('Rename', 'Umbenennen') : t('Create', 'Erstellen')}
          taken={taken}
          busy={busy === 'name'}
          close={() => setAsking(null)}
          save={(name) =>
            void run('name', async () => {
              if (asking.what === 'folder') await api.post(`${base}/folder`, { directory: dir, name });
              else if (asking.what === 'rename') await api.post(`${base}/rename`, { directory: dir, from: asking.entry.name, to: name });
              else {
                await api.put(`${base}/content?path=${encodeURIComponent(join(dir, name))}`, new Blob([]));
                open(join(dir, name));
              }
            })
          }
        />
      )}
    </>
  );
}

function NameModal({ title, start, act, taken, busy, close, save }: { title: string; start: string; act: string; taken: (name: string) => boolean; busy: boolean; close: () => void; save: (name: string) => void }) {
  const [name, setName] = useState(start);
  const form = useId();
  const wanted = name.trim();
  const wrong = wanted.includes('/') ? t('A name can’t have a slash in it.', 'Ein Name darf keinen Schrägstrich enthalten.') : wanted !== start && taken(wanted) ? t('This name is taken in this folder.', 'Diesen Namen gibt es in diesem Ordner schon.') : '';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (wanted && wanted !== start && !wrong && !busy) save(wanted);
  };
  return (
    <Modal
      open
      size="sm"
      busy={busy}
      onClose={close}
      title={title}
      footer={
        <>
          <Btn soft onClick={close} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn type="submit" form={form} disabled={busy || !wanted || wanted === start || !!wrong}>{act}</Btn>
        </>
      }
    >
      <form id={form} onSubmit={submit} className="s-field">
        <label htmlFor={`${form}-name`}>Name</label>
        <input id={`${form}-name`} className="vs-input" value={name} maxLength={255} onChange={(e) => setName(e.target.value)} autoComplete="off" spellCheck={false} aria-invalid={!!wrong || undefined} aria-describedby={wrong ? `${form}-wrong` : undefined} />
        {wrong && <p id={`${form}-wrong`} className="s-wrong" role="alert">{wrong}</p>}
      </form>
    </Modal>
  );
}

function Editor({ base, path, game, back }: { base: string; path: string; game: boolean; back: () => void }) {
  const { success, error: failed } = useToast();
  const from = `${base}/content?path=${encodeURIComponent(path)}`;
  const { data, error, loading, reload } = useData<{ text: string }>(from);
  const [draft, setDraft] = useState<string | undefined>(() => drafts.get(from));
  const [busy, setBusy] = useState(false);
  const name = nameOf(path);
  const text = draft ?? data?.text ?? '';
  const dirty = draft !== undefined && !!data && draft !== data.text;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (next?: string) => {
    if (next === undefined) drafts.delete(from);
    else drafts.set(from, next);
    setDraft(next);
  };
  const save = async () => {
    if (!dirty || busy) return;
    setBusy(true);
    try {
      await api.put(from, new Blob([text]));
      put<{ text: string }>(from, (old) => ({ ...old, text }));
      // Whatever was typed while it was being saved stays a draft.
      if (drafts.get(from) === text) change();
      success(game ? t(`“${name}” has been saved. Restart the server to apply the change.`, `„${name}“ ist gespeichert. Starten Sie den Server neu, damit die Änderung gilt.`) : t(`“${name}” has been saved. Restart the app to apply the change.`, `„${name}“ ist gespeichert. Starten Sie die App neu, damit die Änderung gilt.`));
    } catch (e) {
      failed(problem(e, t('The file could not be saved.', 'Die Datei konnte nicht gespeichert werden.')));
    } finally {
      setBusy(false);
    }
  };

  let body: ReactNode;
  if (loading) body = <Wait rows={6} what={t('Loading the file', 'Die Datei wird geladen')} />;
  else if (!data) {
    const why = errorStatus(error);
    body = why === 400 || why === 404 ? <p className="s-dim">{problem(error, t('This file can’t be opened here.', 'Diese Datei lässt sich hier nicht öffnen.'))}</p> : <LoadError one what={t('the file', 'die Datei')} onRetry={reload} />;
  } else {
    body = (
      <textarea
        className="vs-input d-editor"
        value={text}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key.toLowerCase() !== 's' || !(e.ctrlKey || e.metaKey)) return;
          e.preventDefault();
          void save();
        }}
        aria-label={t(`Contents of ${name}`, `Inhalt von ${name}`)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
      />
    );
  }
  return (
    <Panel
      title={name}
      text={dirty ? t('Not saved yet', 'Noch nicht gespeichert') : parent(path) === '/' ? undefined : parent(path)}
      side={
        <>
          <Btn small soft onClick={back}>{t('Back to the folder', 'Zurück zum Ordner')}</Btn>
          {dirty && <Btn small soft onClick={() => change()} disabled={busy}>{t('Discard', 'Verwerfen')}</Btn>}
          {data && <Btn small onClick={() => void save()} disabled={!dirty || busy}>{busy ? t('Saving…', 'Wird gespeichert …') : t('Save', 'Speichern')}</Btn>}
        </>
      }
    >
      {body}
    </Panel>
  );
}
