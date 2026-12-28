import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { load } from '../../lib/live';
import { prefixOf, serverPath, type Server } from '../../lib/server';
import type { Service } from '../../lib/services';
import { useToast } from '../Toast';
import { Ask } from './Ask';
import { Firewall } from './Firewall';
import { Panel, Wait } from './index';
import { Traffic } from './Traffic';
import { useDoing } from './useDoing';

/** The addresses of a server, what gets through to it, and what a dedicated one sends and receives. */
export function Network({ service, name, server }: { service: Service; name: string; server?: Server }) {
  if (!server) return <Panel title={t('IP addresses', 'IP-Adressen')}><Wait rows={2} what={t('Loading the addresses', 'Die Adressen werden geladen')} /></Panel>;
  const can = new Set(server.can);
  return (
    <div className="d-panels">
      {can.has('traffic') && <Traffic id={service.id} />}
      <div className="d-two">
        <div className="d-panels">{can.has('reverse_dns') && server.addresses.length > 0 && <Names id={service.id} server={server} />}</div>
        <div className="d-panels">{can.has('firewall') && <Firewall service={service} name={name} console={can.has('usage')} />}</div>
      </div>
    </div>
  );
}

/* ── The names its addresses lead back to ──────────────────────────────────── */

const HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i;

function Names({ id, server }: { id: string; server: Server }) {
  const { success } = useToast();
  const { busy, run } = useDoing(id);
  const [asking, setAsking] = useState<{ address: string; name: string; network?: string } | null>(null);
  const path = `${serverPath(id)}/reverse-dns`;
  const nameField = {
    key: 'name',
    label: t('Name', 'Name'),
    max: 253,
    check: (v: string) => (HOST.test(v.trim().replace(/\.$/, '')) ? undefined : t('Enter a full hostname, such as mail.example.com.', 'Bitte geben Sie einen vollständigen Hostnamen ein, zum Beispiel mail.example.com.')),
    empty: t('Enter the name.', 'Bitte geben Sie den Namen ein.'),
  };
  const rows = server.addresses.flatMap((a) => {
    const network = a.address.includes('/');
    if (!network) return [{ address: a.address, name: a.names[0]?.name ?? '', network: undefined as string | undefined, free: false }];
    return [...a.names.map((n) => ({ ...n, network: undefined as string | undefined, free: false })), { address: a.address, name: '', network: a.address, free: true }];
  });
  return (
    <Panel title={t('IP addresses', 'IP-Adressen')} text={t('Below each address is its reverse DNS name. Mail servers need one, or others will reject their mail.', 'Unter jeder Adresse steht ihr Reverse-DNS-Name. Mailserver brauchen ihn, sonst weisen andere ihre Mails ab.')}>
      <ul className="d-lines">
        {rows.map((row) => (
          <li key={row.address}>
            <div>
              <b className="d-code">{row.address}</b>
              <small className={row.free ? undefined : 'd-cut'}>{row.free ? t('Every address in this network can have a name', 'Jede Adresse in diesem Netz kann einen Namen haben') : row.name || t('No name', 'Kein Name')}</small>
            </div>
            <button type="button" className="s-icon" disabled={!!busy} onClick={() => setAsking({ address: row.address, name: row.name, network: row.network })} aria-label={row.free ? t('Add a name', 'Namen hinzufügen') : t(`Change the name of ${row.address}`, `Namen von ${row.address} ändern`)} title={row.free ? t('Add a name', 'Namen hinzufügen') : t('Change', 'Ändern')}>
              {row.free ? <Plus aria-hidden="true" /> : <Pencil aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
      {asking && (
        <Ask
          title={asking.network ? t('Name for an IPv6 address', 'Name für eine IPv6-Adresse') : t(`Name of ${asking.address}`, `Name von ${asking.address}`)}
          text={t('Also create a DNS record with this name that points to the address. It can take a few hours for the change to propagate.', 'Legen Sie zu diesem Namen auch einen DNS-Eintrag an, der auf die Adresse zeigt. Bis die Änderung überall ankommt, können einige Stunden vergehen.')}
          fields={
            asking.network
              ? [
                  { key: 'address', label: t('Address', 'Adresse'), start: `${prefixOf(asking.network)}1`, max: 45, check: (v) => (/^[0-9a-f:]+$/i.test(v.trim()) && v.includes(':') ? undefined : t(`Enter a single address from ${asking.network}.`, `Bitte geben Sie eine einzelne Adresse aus ${asking.network} ein.`)), empty: t('Enter the address.', 'Bitte geben Sie die Adresse ein.') },
                  nameField,
                ]
              : [{ ...nameField, start: asking.name }]
          }
          act={t('Save', 'Speichern')}
          doing={t('Saving…', 'Wird gespeichert …')}
          failed={t('The name could not be saved.', 'Der Name konnte nicht gespeichert werden.')}
          onClose={() => setAsking(null)}
          onSubmit={async (v) => {
            const name = v.name.trim().replace(/\.$/, '').toLowerCase();
            await api.put(path, { address: (v.address ?? asking.address).trim(), name });
            await load(serverPath(id)).catch(() => {});
            success(t('The name has been saved.', 'Der Name ist gespeichert.'));
            setAsking(null);
          }}
        >
          {!asking.network && asking.name && (
            <p className="s-dim">
              {t('Without a custom name, the data centre’s default applies. ', 'Ohne eigenen Namen gilt der des Rechenzentrums. ')}
              <button type="button" className="s-link" disabled={!!busy} onClick={() => void run('remove', () => api.put(path, { address: asking.address, name: null }), t('The name has been removed.', 'Der Name ist entfernt.')).then(() => setAsking(null))}>{t('Remove custom name', 'Eigenen Namen entfernen')}</button>
            </p>
          )}
        </Ask>
      )}
    </Panel>
  );
}
