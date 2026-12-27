import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { t } from '../../i18n/pair';
import { Told } from '../../lib/problem';
import { upload, type Picture } from '../../lib/tickets';

const KINDS = ['image/png', 'image/jpeg', 'image/webp'];
const MOST_BYTES = 10 * 1024 * 1024;
/** So many go with one message. */
const MOST = 10;

interface Shot {
  file: File;
  /** For the small picture. */
  url: string;
  sent?: Picture;
}

/** Pictures that go with a message. They stay in the browser until it is sent. */
export function usePictures() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [wrong, setWrong] = useState('');
  const all = useRef<Shot[]>([]);
  const keep = (next: Shot[]) => setShots((all.current = next));
  useEffect(() => () => all.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  return {
    shots,
    wrong,
    add(files: Iterable<File>) {
      const said: string[] = [];
      const next = [...all.current];
      for (const file of files) {
        if (!KINDS.includes(file.type)) said.push(t(`“${file.name}” is not a PNG, JPEG or WebP image.`, `„${file.name}“ ist kein Bild im Format PNG, JPEG oder WebP.`));
        else if (file.size > MOST_BYTES) said.push(t(`“${file.name}” is larger than 10 MB.`, `„${file.name}“ ist größer als 10 MB.`));
        else if (next.length >= MOST) said.push(t(`You can attach up to ${MOST} images per message.`, `Eine Nachricht kann höchstens ${MOST} Bilder enthalten.`));
        else next.push({ file, url: URL.createObjectURL(file) });
      }
      setWrong([...new Set(said)].join(' '));
      keep(next);
    },
    remove(shot: Shot) {
      URL.revokeObjectURL(shot.url);
      setWrong('');
      keep(all.current.filter((s) => s !== shot));
    },
    clear() {
      all.current.forEach((s) => URL.revokeObjectURL(s.url));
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
          throw new Told(t(`“${shot.file.name}” could not be uploaded. Try again, or send your message without this image.`, `„${shot.file.name}“ konnte nicht hochgeladen werden. Versuchen Sie es noch einmal, oder senden Sie die Nachricht ohne dieses Bild.`), { cause: e });
        }
      }
      return all.current.map((s) => s.sent!);
    },
  };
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

/** A field for a message with pictures. They can also be pasted or dropped into it. */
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
        <ul className="d-shots" aria-label={t('Images', 'Bilder')}>
          {pictures.shots.map((shot) => (
            <li key={shot.url}>
              <img src={shot.url} alt={shot.file.name} />
              <button type="button" onClick={() => pictures.remove(shot)} disabled={busy} aria-label={t(`Remove ${shot.file.name}`, `${shot.file.name} entfernen`)} title={t('Remove', 'Entfernen')}><X aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <button type="button" className="d-add" onClick={() => file.current?.click()} disabled={busy}><ImagePlus aria-hidden="true" />{t('Add images', 'Bilder hinzufügen')}</button>
        <input
          ref={file}
          type="file"
          accept={KINDS.join()}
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
