import { useState } from 'react';
import { Download } from 'lucide-react';
import { t } from '../../i18n/pair';
import { buildUncompressedZip } from '../../lib/zipBundle';
import { Btn } from '../site';
import { CopyIcon, Tabs } from './index';

/** Docker Compose files of one or more apps, as the API makes them for an export. */
export interface Bundle {
  stack_name?: string;
  docker_compose_yml?: string;
  dotenv_content?: string;
  restore_sh?: string;
  readme_md?: string;
  apps_count?: number;
}

function save(name: string, content: Blob) {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** The files to read, to copy, and to download one by one or all together. */
export function Files({ bundle }: { bundle: Bundle }) {
  const files = (
    [
      ['docker-compose.yml', bundle.docker_compose_yml],
      ['.env', bundle.dotenv_content],
      ['restore.sh', bundle.restore_sh],
      ['README.md', bundle.readme_md],
    ] as [string, string | undefined][]
  ).filter((file): file is [string, string] => !!file[1]);
  const [open, setOpen] = useState(files[0]?.[0] ?? '');
  const text = files.find(([name]) => name === open)?.[1] ?? '';
  const zip = () =>
    save(`${bundle.stack_name || 'apps'}.zip`, buildUncompressedZip(files.map(([name, content]) => ({ name, data: new TextEncoder().encode(content) }))));
  if (!files.length) return <p className="s-dim">{t('There are no files for this app.', 'Für diese App gibt es keine Dateien.')}</p>;
  return (
    <>
      <Tabs label={t('File', 'Datei')} value={open} onChange={setOpen} items={files.map(([name]) => ({ id: name, name }))} />
      <div className="d-file">
        <CopyIcon text={text} what={open} />
        <pre tabIndex={0} aria-label={open}>{text}</pre>
      </div>
      <div className="s-btns">
        <Btn onClick={zip}>{t('Download all as ZIP', 'Alle als ZIP herunterladen')}</Btn>
        <Btn soft onClick={() => save(open, new Blob([text], { type: 'text/plain;charset=utf-8' }))}><Download aria-hidden="true" />{t(`Only ${open}`, `Nur ${open}`)}</Btn>
      </div>
    </>
  );
}
