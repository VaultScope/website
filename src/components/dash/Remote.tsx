import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { sanitizeSafeUrl } from '../../lib/auth';
import { problem } from '../../lib/problem';
import { serverPath } from '../../lib/server';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { CopyIcon, Def, Defs, Panel, SecretDef } from './index';

interface Access {
  address: string;
  username: string;
  password: string | null;
  note: string | null;
}

/**
 * The login to a dedicated server's own screen and keyboard, as our team stored it. It is only
 * asked for once someone wants to see it, because the API notes down every look at it.
 */
export function Remote({ id }: { id: string }) {
  const { error: failed } = useToast();
  const [access, setAccess] = useState<Access | null>(null);
  const [busy, setBusy] = useState(false);
  const show = async () => {
    setBusy(true);
    try {
      setAccess(await api.get<Access>(`${serverPath(id)}/access`));
    } catch (e) {
      failed(problem(e, t('The login details could not be loaded.', 'Die Zugangsdaten konnten nicht geladen werden.')));
    } finally {
      setBusy(false);
    }
  };
  const link = access && sanitizeSafeUrl(access.address, false, ['https:', 'http:']);
  return (
    <Panel
      title={t('Remote access', 'Fernzugriff')}
      text={t('Server screen and keyboard in the browser (KVM). Works even if the system doesn’t start.', 'Bildschirm und Tastatur des Servers im Browser (KVM). Funktioniert auch, wenn das System nicht startet.')}
      side={!access && <Btn small soft onClick={() => void show()} disabled={busy}>{busy ? t('One moment…', 'Einen Moment …') : t('View KVM credentials', 'KVM-Zugangsdaten anzeigen')}</Btn>}
    >
      {access && (
        <>
          <Defs>
            <Def
              label={t('Address', 'Adresse')}
              acts={<>{link && <a href={link} target="_blank" rel="noopener noreferrer" className="s-icon" aria-label={t('Open', 'Öffnen')} title={t('Open', 'Öffnen')}><ExternalLink aria-hidden="true" /></a>}<CopyIcon text={access.address} what={t('the address', 'Adresse')} /></>}
            >
              <span className="d-cut" title={access.address}>{access.address.replace(/^https?:\/\//, '')}</span>
            </Def>
            <Def label={t('User', 'Benutzer')} acts={<CopyIcon text={access.username} what={t('the user', 'Benutzer')} />}>{access.username}</Def>
            {access.password && <SecretDef label={t('Password', 'Passwort')} what={t('the password', 'Passwort')} value={access.password} />}
          </Defs>
          {access.note && <p className="s-note mt-2 whitespace-pre-line">{access.note}</p>}
        </>
      )}
    </Panel>
  );
}
