import { useState } from 'react';
import { ExternalLink, File as FileIcon, Folder, Link2, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { bytes, time } from '../../lib/format';
import { errorStatus } from '../../lib/httpError';
import { put, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { LoadError } from '../LoadError';
import { ConfirmModal } from '../Modal';
import { useToast } from '../Toast';
import { Ask } from './Ask';
import { Choice, CopyIcon, Panel, Table, Wait } from './index';

/** One entry of `GET …/storage/files` */
interface Entry {
  name: string;
  folder: boolean;
  size: number;
  modified_at: string | null;
}

/** One entry of `GET …/storage/shares` */
interface Link {
  id: string;
  url: string;
  path: string;
  folder: boolean;
  expires_at: string | null;
  expired: boolean;
  opened: number;
}

const join = (dir: string, name: string) => `${dir === '/' ? '' : dir}/${name}`;
const DAYS: [string, () => string][] = [
  ['1', () => t('1 day', '1 Tag')],
  ['7', () => t('7 days', '7 Tage')],
  ['30', () => t('30 days', '30 Tage')],
  ['', () => t('Never', 'Nie')],
];

/** What is in the storage, and the public links to it. `path`: of the storage in the API. */
export function StorageFiles({ path }: { path: string }) {
  const { success, error: failed } = useToast();
  const [query, setQuery] = useSearchParams();
  const dir = query.get('dir') || '/';
  const enter = (to: string) => setQuery((q) => { if (to === '/') q.delete('dir'); else q.set('dir', to); return q; });
  const { data: files, error, reload } = useData<Entry[]>(`${path}/files?path=${encodeURIComponent(dir)}`);
  const [sharing, setSharing] = useState<Entry | null>(null);
  const [days, setDays] = useState('7');
  const steps = dir === '/' ? [] : dir.slice(1).split('/');

  const share = async () => {
    const until = days ? new Date(Date.now() + Number(days) * 86_400_000).toISOString() : null;
    const link = await api.post<Link>(`${path}/shares`, { path: join(dir, sharing!.name), expires_at: until });
    put<Link[]>(`${path}/shares`, (all) => [link, ...(Array.isArray(all) ? all : [])]);
    setSharing(null);
    await navigator.clipboard.writeText(link.url).then(
      () => success(t('Link created and copied.', 'Link erstellt und kopiert.')),
      () => success(t('Link created.', 'Link erstellt.')),
    );
  };

  return (
    <div className="d-two">
      <Panel
        title={
          <nav className="d-path" aria-label={t('Folder', 'Ordner')}>
            {steps.length ? <button type="button" onClick={() => enter('/')}>{t('Files', 'Dateien')}</button> : <span aria-current="page">{t('Files', 'Dateien')}</span>}
            {steps.map((step, i) =>
              i === steps.length - 1 ? <span key={i} aria-current="page">{step}</span> : <button key={i} type="button" onClick={() => enter(`/${steps.slice(0, i + 1).join('/')}`)}>{step}</button>,
            )}
          </nav>
        }
      >
        {error && !files ? (
          errorStatus(error) === 404 ? (
            <p className="s-dim d-nofiles">{t('This folder no longer exists.', 'Diesen Ordner gibt es nicht mehr.')}</p>
          ) : (
            <LoadError one what={t('the folder', 'der Ordner')} onRetry={reload} />
          )
        ) : !files ? (
          <Wait rows={5} what={t('Loading the folder', 'Der Ordner wird geladen')} />
        ) : files.length ? (
          <Table
            label={t('Files', 'Dateien')}
            rows={files}
            id={(f) => f.name}
            columns={[
              {
                name: 'Name',
                width: 'minmax(140px, 3fr)',
                cell: (f) => {
                  const Icon = f.folder ? Folder : FileIcon;
                  const inside = <><Icon aria-hidden="true" /><span>{f.name}</span></>;
                  return f.folder ? <button type="button" className="d-entry" title={f.name} onClick={() => enter(join(dir, f.name))}>{inside}</button> : <span className="d-entry" title={f.name}>{inside}</span>;
                },
              },
              { name: t('Size', 'Größe'), width: 'minmax(80px, 0.6fr)', from: 's', end: true, cell: (f) => (f.folder ? '–' : bytes(f.size)) },
              { name: t('Modified', 'Geändert'), width: 'minmax(max-content, 1fr)', from: 'm', cell: (f) => (f.modified_at ? <time dateTime={f.modified_at}>{time(f.modified_at)}</time> : '–') },
              {
                name: t('Actions', 'Aktionen'),
                width: '40px',
                quiet: true,
                end: true,
                cell: (f) => <button type="button" className="s-icon" onClick={() => { setDays('7'); setSharing(f); }} aria-label={t(`Share ${f.name}`, `${f.name} teilen`)} title={t('Share', 'Teilen')}><Link2 aria-hidden="true" /></button>,
              },
            ]}
          />
        ) : (
          <p className="s-dim d-nofiles">{t('This folder is empty.', 'Dieser Ordner ist leer.')}</p>
        )}
      </Panel>
      <Links path={path} onFailed={failed} />
      {sharing && (
        <Ask
          title={t(`Share “${sharing.name}”`, `„${sharing.name}“ teilen`)}
          text={
            sharing.folder
              ? t('Anyone with the link can download the folder as a ZIP file, including what is added later.', 'Jeder mit dem Link kann den Ordner als ZIP-Datei herunterladen, auch was später dazukommt.')
              : t('Anyone with the link can open the file. Videos and images play right in chats such as Discord.', 'Jeder mit dem Link kann die Datei öffnen. Videos und Bilder erscheinen in Chats wie Discord direkt.')
          }
          fields={[]}
          act={t('Create link', 'Link erstellen')}
          doing={t('Creating…', 'Wird erstellt …')}
          failed={t('The link could not be created.', 'Der Link konnte nicht erstellt werden.')}
          onClose={() => setSharing(null)}
          onSubmit={share}
        >
          <div className="s-field">
            <span>{t('Expires after', 'Läuft ab nach')}</span>
            <Choice label={t('Expires after', 'Läuft ab nach')} value={days} onChange={setDays} items={DAYS.map(([id, name]) => [id, name()] as const)} />
          </div>
        </Ask>
      )}
    </div>
  );
}

function Links({ path, onFailed }: { path: string; onFailed: (text: string) => void }) {
  const { success } = useToast();
  const { data, error, reload } = useData<Link[]>(`${path}/shares`, { every: 60_000 });
  const [removing, setRemoving] = useState<Link | null>(null);
  const [busy, setBusy] = useState(false);
  const links = Array.isArray(data) ? data : [];
  const nameOf = (link: Link) => link.path.split('/').pop() ?? link.path;
  const about = (link: Link) =>
    [
      link.expired ? t('Expired', 'Abgelaufen') : link.expires_at ? t(`Expires ${time(link.expires_at)}`, `Läuft ab: ${time(link.expires_at)}`) : t('Never expires', 'Läuft nie ab'),
      !link.opened ? t('not opened yet', 'noch nicht geöffnet') : link.opened === 1 ? t('opened once', 'einmal geöffnet') : t(`opened ${link.opened} times`, `${link.opened}-mal geöffnet`),
    ].join(', ');
  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`${path}/shares/${removing!.id}`);
      put<Link[]>(`${path}/shares`, (all) => all.filter((l) => l.id !== removing!.id));
      success(t('The link no longer works.', 'Der Link funktioniert nicht mehr.'));
      setRemoving(null);
    } catch (e) {
      onFailed(problem(e, t('The link could not be deleted.', 'Der Link konnte nicht gelöscht werden.')));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title={t('Public links', 'Öffentliche Links')}>
      {error && !data ? (
        <LoadError what={t('the links', 'die Links')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={2} />
      ) : links.length ? (
        <ul className="d-lines">
          {links.map((link) => (
            <li key={link.id}>
              <div>
                <b className="d-cut" title={link.path}>{nameOf(link)}</b>
                <small>{about(link)}</small>
              </div>
              <span className="d-acts">
                {!link.expired && <CopyIcon text={link.url} what={t(`the link to ${nameOf(link)}`, `Link zu ${nameOf(link)}`)} />}
                {!link.expired && <a className="s-icon" href={link.url} target="_blank" rel="noreferrer" aria-label={t(`Open ${nameOf(link)}`, `${nameOf(link)} öffnen`)} title={t('Open', 'Öffnen')}><ExternalLink aria-hidden="true" /></a>}
                <button type="button" className="s-icon" onClick={() => setRemoving(link)} aria-label={t(`Delete the link to ${nameOf(link)}`, `Link zu ${nameOf(link)} löschen`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="s-dim">{t('None yet. Click the link icon next to a file to share it.', 'Noch keine. Klicken Sie auf das Link-Symbol neben einer Datei, um sie zu teilen.')}</p>
      )}
      {removing && (
        <ConfirmModal open danger onClose={() => setRemoving(null)} onConfirm={() => void remove()} title={t('Delete this link?', 'Diesen Link löschen?')} confirmLabel={t('Delete', 'Löschen')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
          {t(`“${nameOf(removing)}” can then no longer be opened with it. The file stays in your storage.`, `„${nameOf(removing)}“ lässt sich damit dann nicht mehr öffnen. Die Datei bleibt in Ihrem Speicher.`)}
        </ConfirmModal>
      )}
    </Panel>
  );
}
