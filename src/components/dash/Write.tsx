import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { FileArchive, FileText, Paperclip, X } from 'lucide-react';
import { t } from '../../i18n/pair';
import { Told } from '../../lib/problem';
import { upload, type Picture } from '../../lib/tickets';

const PICTURES = ['image/png', 'image/jpeg', 'image/webp'];
const FILES = /\.(log|txt|conf|cfg|ini|json|ya?ml|toml|properties|zip)$/i;
const MOST_BYTES = 10 * 1024 * 1024;
/** So many go with one message. */
const MOST = 10;

interface Shot {
  file: File;
  /** For the small picture. A file has none. */
  url?: string;
  sent?: Picture;
}

/** Pictures and files that go with a message. They stay in the browser until it is sent. */
export function usePictures() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [wrong, setWrong] = useState('');
  const all = useRef<Shot[]>([]);
  const keep = (next: Shot[]) => setShots((all.current = next));
  const free = (shot: Shot) => shot.url && URL.revokeObjectURL(shot.url);
  useEffect(() => () => all.current.forEach(free), []);

  return {
    shots,
    wrong,
    add(files: Iterable<File>) {
      const said: string[] = [];
      const next = [...all.current];
      for (const file of files) {
        const picture = PICTURES.includes(file.type);
        if (!picture && !FILES.test(file.name)) said.push(t(`“${file.name}” can’t be attached. Images (PNG, JPEG, WebP), text files and ZIP archives can be attached.`, `„${file.name}“ lässt sich nicht anhängen. Möglich sind Bilder (PNG, JPEG, WebP), Textdateien und ZIP-Archive.`));
        else if (file.size > MOST_BYTES) said.push(t(`“${file.name}” is larger than 10 MB.`, `„${file.name}“ ist größer als 10 MB.`));
        else if (next.length >= MOST) said.push(t(`You can attach up to ${MOST} files per message.`, `Eine Nachricht kann höchstens ${MOST} Dateien enthalten.`));
        else next.push({ file, url: picture ? URL.createObjectURL(file) : undefined });
      }
      setWrong([...new Set(said)].join(' '));
      keep(next);
    },
    remove(shot: Shot) {
      free(shot);
      setWrong('');
      keep(all.current.filter((s) => s !== shot));
    },
    clear() {
      all.current.forEach(free);
      setWrong('');
      keep([]);
    },
    /** Uploads them. What is already up there after a failed try isn't sent twice. */
    async send(ticket: string): Promise<Picture[]> {
      for (const shot of all.current) {
        if (shot.sent) continue;
        try {
          shot.sent = await upload(ticket, shot.file);
        } catch (e) {
          throw new Told(t(`“${shot.file.name}” could not be uploaded. Try again, or send your message without it.`, `„${shot.file.name}“ konnte nicht hochgeladen werden. Versuchen Sie es noch einmal, oder senden Sie die Nachricht ohne diese Datei.`), { cause: e });
        }
      }
      return all.current.map((s) => s.sent!);
    },
  };
}

/** A file by its name. With `onClick` it can be saved. */
export function Attached({ name, size, onClick }: { name: string; size?: string; onClick?: () => void }) {
  const Icon = /\.zip$/i.test(name) ? FileArchive : FileText;
  const inside = <><Icon aria-hidden="true" /><span>{name}</span>{size && <small>{size}</small>}</>;
  return onClick ? <button type="button" className="d-chip" onClick={onClick} title={t(`Save ${name}`, `${name} speichern`)}>{inside}</button> : <span className="d-chip" title={name}>{inside}</span>;
}

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  pictures: ReturnType<typeof usePictures>;
  rows?: number;
  busy?: boolean;
  invalid?: boolean;
  describedBy?: string;
  /** Ctrl and Enter. */
  onSend?: () => void;
  /** Beside the button for pictures. */
  children?: ReactNode;
}

/** A field for a message with pictures and files. They can also be pasted or dropped into it. */
export function Write({ id, label, value, onChange, pictures, rows = 3, busy, invalid, describedBy, onSend, children }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const paste = (e: ClipboardEvent) => {
    if (!e.clipboardData.files.length) return;
    e.preventDefault();
    pictures.add(e.clipboardData.files);
  };
  const drop = (e: DragEvent) => {
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    setOver(false);
    pictures.add(e.dataTransfer.files);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || !onSend) return;
    e.preventDefault();
    onSend();
  };
  return (
    <div className="d-write" data-over={over || undefined} onDrop={drop} onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)}>
      <textarea id={id} aria-label={label} placeholder={label} rows={rows} style={{ minHeight: rows * 24 + 17 }} value={value} onChange={(e) => onChange(e.target.value)} onPaste={paste} onKeyDown={key} aria-invalid={invalid || undefined} aria-describedby={describedBy} />
      {pictures.shots.length > 0 && (
        <ul className="d-shots" aria-label={t('Attached', 'Angehängt')}>
          {pictures.shots.map((shot) => (
            <li key={shot.url ?? shot.file.name}>
              {shot.url ? <img src={shot.url} alt={shot.file.name} /> : <Attached name={shot.file.name} />}
              <button type="button" onClick={() => pictures.remove(shot)} disabled={busy} aria-label={t(`Remove ${shot.file.name}`, `${shot.file.name} entfernen`)} title={t('Remove', 'Entfernen')}><X aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <button type="button" className="d-add" onClick={() => file.current?.click()} disabled={busy}><Paperclip aria-hidden="true" />{t('Attach', 'Anhängen')}</button>
        <input
          ref={file}
          type="file"
          accept={`${PICTURES.join()},.log,.txt,.conf,.cfg,.ini,.json,.yml,.yaml,.toml,.properties,.zip`}
          multiple
          hidden
          onChange={(e) => {
            pictures.add(e.target.files ?? []);
            e.target.value = '';
          }}
        />
        {children}
      </div>
    </div>
  );
}
