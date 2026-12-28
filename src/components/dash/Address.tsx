import { useState } from 'react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { day } from '../../lib/format';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { LoadError } from '../LoadError';
import { ConfirmModal, Modal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Ask } from './Ask';
import { Def, Defs, Panel, Status, Wait } from './index';

export interface FoundRecord {
  type: 'TXT' | 'CNAME' | 'A' | 'AAAA' | 'SRV';
  name: string;
  expected: string[];
  found: string[];
  ok: boolean;
}
export interface AddressCheck {
  /** Null while DNS can't be asked. */
  records: FoundRecord[] | null;
  certificate: { issuer: string; valid_until: string } | null;
}

export const checkPath = (domain: string) => `/storefront/ocd/domains/${encodeURIComponent(domain)}/check`;

/** Whether a record is there and right. */
export function Found({ record: r }: { record?: FoundRecord }) {
  if (!r) return <Status tone="off">{t('Unknown', 'Unbekannt')}</Status>;
  if (r.ok) return <Status tone="ok">{t('Correct', 'Richtig')}</Status>;
  return r.found.length ? <Status tone="warn">{t('Wrong value', 'Falscher Wert')}</Status> : <Status tone="wait">{t('Missing', 'Fehlt')}</Status>;
}

/** A record for IPv6 that leads elsewhere, which nobody thinks of. */
export function OldIpv6({ records }: { records?: FoundRecord[] | null }) {
  const r = records?.find((one) => one.type === 'AAAA' && !one.ok);
  return r ? <p role="status" className="mt-3">{t(`Remove the AAAA record of ${r.name} (${r.found.join(', ')}). It sends everybody with IPv6 to another server, and prevents a certificate.`, `Entfernen Sie den AAAA-Eintrag von ${r.name} (${r.found.join(', ')}). Er schickt alle mit IPv6 auf einen anderen Server und verhindert ein Zertifikat.`)}</p> : null;
}

/** The DNS records and the certificate of an address, as they are right now. */
export function Address({ id, domain, game, ours, busy, onRepair, onClose }: { id: string; domain: string; game: boolean; ours: boolean; busy: boolean; onRepair: () => Promise<unknown>; onClose: () => void }) {
  const { data, error, reload } = useData<AddressCheck>(checkPath(id));
  const wrong = data?.records?.some((r) => !r.ok);
  const until = data?.certificate && new Date(data.certificate.valid_until);
  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      busy={busy}
      title={domain}
      footer={wrong && ours ? <Btn onClick={() => void onRepair().then(() => reload())} disabled={busy}>{busy ? t('One moment…', 'Einen Moment …') : t('Set up DNS again', 'DNS neu einrichten')}</Btn> : undefined}
    >
      {error && !data ? (
        <LoadError what={t('the DNS records', 'die DNS-Einträge')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={3} what={t('Asking DNS', 'DNS wird abgefragt')} />
      ) : (
        <>
          {data.records ? (
            <ul className="d-lines">
              {data.records.map((r) => (
                <li key={r.type}>
                  <div>
                    <b>{t(`${r.type} record`, `${r.type}-Eintrag`)}</b>
                    <small className="[overflow-wrap:anywhere]">{r.found.join(', ') || t('None', 'Keiner')}</small>
                    {!r.ok && r.expected.length > 0 && <small className="[overflow-wrap:anywhere]">{t(`Should be ${r.expected.join(', ')}`, `Richtig wäre ${r.expected.join(', ')}`)}</small>}
                  </div>
                  <Found record={r} />
                </li>
              ))}
            </ul>
          ) : (
            <p>{t('DNS can’t be asked right now. Try again in a moment.', 'DNS lässt sich gerade nicht abfragen. Bitte versuchen Sie es gleich noch einmal.')}</p>
          )}
          <OldIpv6 records={data.records} />
          {!game && (
            <ul className="d-lines border-t border-(--line)">
              <li>
                <div>
                  <b>{t('Certificate', 'Zertifikat')}</b>
                  <small>{data.certificate ? t(`From ${data.certificate.issuer}, valid until ${day(data.certificate.valid_until)}. Renewed automatically.`, `Von ${data.certificate.issuer}, gültig bis ${day(data.certificate.valid_until)}. Es wird automatisch erneuert.`) : t('Is issued as soon as the DNS records are right.', 'Wird ausgestellt, sobald die DNS-Einträge stimmen.')}</small>
                </div>
                {until ? <Status tone={until < new Date() ? 'warn' : 'ok'}>{until < new Date() ? t('Expired', 'Abgelaufen') : t('Valid', 'Gültig')}</Status> : <Status tone="wait">{t('None', 'Keines')}</Status>}
              </li>
            </ul>
          )}
        </>
      )}
    </Modal>
  );
}

interface Login {
  username: string | null;
  in_force: boolean;
  available: boolean;
}

/** A name and a password that are asked for before the app opens. */
export function WebLogin({ service, name }: { service: string; name: string }) {
  const { success, error: failed } = useToast();
  const path = `/storefront/ocd/instances/${encodeURIComponent(service)}/web-login`;
  const [soon, setSoon] = useState(false);
  const { data } = useData<Login>(path, { every: soon ? 5_000 : 60_000 });
  const [asking, setAsking] = useState(false);
  const [ending, setEnding] = useState(false);
  const [busy, setBusy] = useState(false);
  const waits = !!data?.username && !data.in_force;
  if (waits !== soon) setSoon(waits);
  // Nothing is missed where it can't be set.
  if (!data || (!data.available && !data.username)) return null;

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(path);
      await load(path).catch(() => {});
      success(t(`${name} opens without a password in about a minute.`, `${name} öffnet sich in etwa einer Minute ohne Passwort.`));
      setEnding(false);
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title={t('Password protection', 'Passwortschutz')}
      text={t('Asks for a name and a password before the app opens, at all of its addresses.', 'Fragt nach Name und Passwort, bevor sich die App öffnet, unter allen ihren Adressen.')}
      side={
        data.username ? (
          <span className="d-acts">
            <Btn small soft onClick={() => setAsking(true)}>{t('Change', 'Ändern')}</Btn>
            <Btn small soft onClick={() => setEnding(true)}>{t('Turn off', 'Ausschalten')}</Btn>
          </span>
        ) : (
          <Btn small soft onClick={() => setAsking(true)}>{t('Set up', 'Einrichten')}</Btn>
        )
      }
    >
      {data.username && (
        <Defs>
          <Def label="Name">{data.username}</Def>
          <Def label="Status"><Status tone={data.in_force ? 'ok' : 'busy'}>{data.in_force ? t('On', 'Eingeschaltet') : t('On within a minute', 'In einer Minute aktiv')}</Status></Def>
        </Defs>
      )}
      {asking && (
        <Ask
          title={data.username ? t('Change name and password', 'Name und Passwort ändern') : t(`Protect ${name} with a password`, `${name} mit einem Passwort schützen`)}
          fields={[
            { key: 'username', label: 'Name', start: data.username ?? '', max: 32, check: (v) => (/^[a-z0-9][a-z0-9._-]*$/i.test(v.trim()) ? undefined : t('Use letters, digits, dots, hyphens and underscores.', 'Erlaubt sind Buchstaben ohne Umlaute, Ziffern, Punkte, Binde- und Unterstriche.')), empty: t('Enter a name.', 'Bitte geben Sie einen Namen ein.') },
            { key: 'password', label: t('Password', 'Passwort'), type: 'password', fill: 'new-password', max: 72, check: (v) => (v.length >= 8 ? undefined : t('Use at least 8 characters.', 'Bitte verwenden Sie mindestens 8 Zeichen.')), empty: t('Enter a password.', 'Bitte geben Sie ein Passwort ein.') },
          ]}
          act={t('Save', 'Speichern')}
          doing={t('Saving…', 'Wird gespeichert …')}
          failed={t('The password could not be set.', 'Das Passwort konnte nicht gesetzt werden.')}
          onClose={() => setAsking(false)}
          onSubmit={async (v) => {
            await api.put(path, { username: v.username.trim(), password: v.password });
            await load(path).catch(() => {});
            success(t('Saved. It applies in about a minute.', 'Gespeichert. Es gilt in etwa einer Minute.'));
            setAsking(false);
          }}
        >
          <p className="s-note">{t('Programs that connect to the app, such as those on your phone, usually can’t get through any more. Under its IP address and port, the app stays open without this password.', 'Programme, die sich mit der App verbinden, zum Beispiel auf dem Handy, kommen meist nicht mehr durch. Unter der IP-Adresse mit Port bleibt die App ohne dieses Passwort erreichbar.')}</p>
        </Ask>
      )}
      {ending && (
        <ConfirmModal open danger onClose={() => setEnding(false)} onConfirm={() => void remove()} title={t('Turn off the password?', 'Passwortschutz ausschalten?')} confirmLabel={t('Turn off', 'Ausschalten')} busyLabel={t('One moment…', 'Einen Moment …')} busy={busy}>
          {t(`Everybody who knows an address of ${name} can then open it.`, `Dann kann jeder ${name} öffnen, der eine Adresse davon kennt.`)}
        </ConfirmModal>
      )}
    </Panel>
  );
}
