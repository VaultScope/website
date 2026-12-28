import { useState, type FormEvent } from 'react';
import { ArrowLeftRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { count } from '../../lib/format';
import { load, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { serverPath } from '../../lib/server';
import type { Service } from '../../lib/services';
import { LoadError } from '../LoadError';
import { ConfirmModal, Modal } from '../Modal';
import { Btn, Field } from '../site';
import { useToast } from '../Toast';
import { Menu, Panel, Wait } from './index';

export interface Rule {
  protocol: 'tcp' | 'udp' | 'icmp';
  ports: string | null;
  /** Empty for everybody. */
  sources: string[];
  note: string;
}

export interface FirewallSet {
  id: string;
  name: string;
  rules: Rule[];
  servers: string[];
}

export const FIREWALLS = '/storefront/firewalls';

const NAMES: Record<string, string> = { 'tcp 22': 'SSH', 'tcp 80': 'HTTP', 'tcp 443': 'HTTPS', 'udp 443': 'HTTP/3', 'tcp 3389': 'Remote Desktop', 'tcp 25565': 'Minecraft', 'udp 51820': 'WireGuard' };
const nameOf = (r: Rule) => (r.protocol === 'icmp' ? 'Ping' : r.note || NAMES[`${r.protocol} ${r.ports}`] || t('Own rule', 'Eigene Regel'));
const single = (network: string) => network.replace(/\/32$/, '').replace(/(:.*)\/128$/, '$1');
const portText = (r: Rule) => (r.protocol === 'icmp' ? 'ICMP' : `${r.protocol.toUpperCase()} ${r.ports}`);

/** Whether somebody could still sign in from a terminal. */
const letsIn = (rules: { protocol: string; ports: string | null }[], port: number) =>
  rules.some((r) => {
    if (r.protocol !== 'tcp' || !r.ports) return false;
    const [from, to = from] = r.ports.split('-').map(Number);
    return from <= port && port <= to;
  });

/** What this server lets in. The same firewall can be on several servers. */
export function Firewall({ service, name, console: hasConsole }: { service: Service; name: string; console: boolean }) {
  const { success, error: failed } = useToast();
  const { data, error, reload } = useData<FirewallSet[]>(FIREWALLS);
  const { data: services } = useData<Service[]>('/storefront/services');
  const [writing, setWriting] = useState<FirewallSet | 'new' | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [ending, setEnding] = useState(false);
  const [busy, setBusy] = useState(false);
  const all = Array.isArray(data) ? data : [];
  const now = all.find((f) => f.servers.includes(service.id));
  const others = (f: FirewallSet) => f.servers.filter((id) => id !== service.id).map((id) => (Array.isArray(services) ? services : []).find((s) => s.id === id)).map((s) => s?.hostname || s?.name).filter(Boolean).join(', ');

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      success(done);
      return true;
    } catch (e) {
      failed(problem(e));
      return false;
    } finally {
      await load(FIREWALLS).catch(() => {});
      setBusy(false);
    }
  };
  const choose = (id: string | null) => api.put(`${serverPath(service.id)}/firewall`, { firewall_id: id });

  return (
    <Panel
      title="Firewall"
      text={now ? undefined : t('None. Every port is reachable from the internet. With a firewall, only what you allow gets through.', 'Keine. Jeder Port ist aus dem Internet erreichbar. Mit einer Firewall kommt nur durch, was Sie erlauben.')}
      side={
        !data ? null : now ? (
          <span className="d-acts">
            <Btn small soft onClick={() => setWriting(now)}><Pencil aria-hidden="true" />{t('Edit', 'Bearbeiten')}</Btn>
            <Menu
              label={t('More about the firewall', 'Mehr zur Firewall')}
              items={[
                { label: t('Use another one', 'Andere verwenden'), icon: ArrowLeftRight, onClick: () => setChoosing(true) },
                { label: t('Take it off this server', 'Von diesem Server entfernen'), icon: Trash2, onClick: () => setEnding(true) },
              ]}
            />
          </span>
        ) : (
          <Btn small soft onClick={() => (all.length ? setChoosing(true) : setWriting('new'))}>{t('Set up', 'Einrichten')}</Btn>
        )
      }
    >
      {error && !data ? (
        <LoadError what={t('the firewall', 'die Firewall')} onRetry={reload} />
      ) : !data ? (
        <Wait rows={2} what={t('Loading the firewall', 'Die Firewall wird geladen')} />
      ) : now ? (
        <>
          <p className="s-dim">
            {now.name}
            {others(now) && t(`, also on ${others(now)}`, `, auch auf ${others(now)}`)}
          </p>
          {now.rules.length ? (
            <ul className="d-lines">
              {now.rules.map((r, i) => (
                <li key={i}>
                  <div>
                    <b className="d-cut block">{nameOf(r)}</b>
                    <small>{r.sources.length ? t(`From ${r.sources.map(single).join(', ')}`, `Von ${r.sources.map(single).join(', ')}`) : t('From anywhere', 'Von überall')}</small>
                  </div>
                  <span className="whitespace-nowrap">{portText(r)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t('Nothing gets in from outside.', 'Von außen kommt nichts durch.')}</p>
          )}
        </>
      ) : null}

      {writing && (
        <Write
          firewall={writing === 'new' ? null : writing}
          server={name}
          others={writing === 'new' ? '' : others(writing)}
          console={hasConsole}
          onClose={() => setWriting(null)}
          onMade={(id) => choose(id)}
        />
      )}
      {choosing && (
        <Modal
          open
          onClose={() => setChoosing(false)}
          busy={busy}
          title={t(`Firewall for ${name}`, `Firewall für ${name}`)}
          footer={<Btn soft={!!all.length} onClick={() => { setChoosing(false); setWriting('new'); }} disabled={busy}>{t('New firewall', 'Neue Firewall')}</Btn>}
        >
          <ul className="d-lines">
            {all.filter((f) => f.id !== now?.id).map((f) => (
              <li key={f.id}>
                <div>
                  <b className="d-cut block">{f.name}</b>
                  <small>{f.rules.length ? f.rules.map(nameOf).join(', ') : t('Lets nothing in', 'Lässt nichts durch')}. {f.servers.length ? t(`On ${count(f.servers.length, 'server', 'servers')}`, `Auf ${count(f.servers.length, 'Server', 'Servern')}`) : t('Not in use', 'Nicht in Verwendung')}</small>
                </div>
                <span className="d-acts">
                  {!f.servers.length && (
                    <button type="button" className="s-icon" disabled={busy} onClick={() => void run(() => api.delete(`${FIREWALLS}/${f.id}`), t(`${f.name} deleted.`, `${f.name} gelöscht.`))} aria-label={t(`Delete ${f.name}`, `${f.name} löschen`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
                  )}
                  <Btn small soft disabled={busy} onClick={() => void run(() => choose(f.id), t(`${f.name} now protects ${name}.`, `${f.name} schützt jetzt ${name}.`)).then((ok) => ok && setChoosing(false))}>{t('Use', 'Verwenden')}</Btn>
                </span>
              </li>
            ))}
          </ul>
          {!all.some((f) => f.id !== now?.id) && <p className="s-dim">{t('You have no other firewall yet.', 'Sie haben noch keine andere Firewall.')}</p>}
        </Modal>
      )}
      {ending && now && (
        <ConfirmModal
          open
          danger
          onClose={() => setEnding(false)}
          onConfirm={() => void run(() => choose(null), t(`${name} has no firewall now.`, `${name} hat jetzt keine Firewall.`)).then((ok) => ok && setEnding(false))}
          title={t('Take the firewall off?', 'Firewall entfernen?')}
          confirmLabel={t('Take off', 'Entfernen')}
          busyLabel={t('One moment…', 'Einen Moment …')}
          busy={busy}
        >
          {t(`Every port of ${name} can then be reached from the internet. The rules are kept under “${now.name}”.`, `Danach ist jeder Port von ${name} aus dem Internet erreichbar. Die Regeln bleiben unter „${now.name}“ erhalten.`)}
        </ConfirmModal>
      )}
    </Panel>
  );
}

interface Line {
  key: number;
  protocol: Rule['protocol'];
  ports: string;
  from: string;
  note: string;
}

let next = 0;
const line = (protocol: Rule['protocol'], ports = '', note = '', from = ''): Line => ({ key: (next += 1), protocol, ports, note, from });
const lineOf = (r: Rule) => line(r.protocol, r.ports ?? '', r.note, r.sources.map(single).join(', '));
const listOf = (text: string) => text.split(/[\s,;]+/).filter(Boolean);

function Write({ firewall, server, others, console: hasConsole, onClose, onMade }: { firewall: FirewallSet | null; server: string; others: string; console: boolean; onClose: () => void; onMade: (id: string) => Promise<unknown> }) {
  const { success } = useToast();
  // Kept if it was created but couldn't be put onto the server, so that the next try doesn't create a second one.
  const [made, setMade] = useState<string | null>(null);
  const [name, setName] = useState(firewall?.name ?? 'Standard');
  const [lines, putLines] = useState<Line[]>(() => (firewall ? firewall.rules.map(lineOf) : [line('tcp', '22', 'SSH'), line('icmp')]));
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState('');
  const setLines = (next: Line[]) => {
    putLines(next);
    setWrong('');
  };
  const change = (key: number, next: Partial<Line>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...next } : l)));
  const add = (...more: Line[]) => setLines([...lines, ...more.filter((m) => m.ports === '' && m.protocol !== 'icmp' ? true : !lines.some((l) => l.protocol === m.protocol && l.ports === m.ports))]);
  const rules = lines.map((l) => ({ protocol: l.protocol, ports: l.protocol === 'icmp' ? null : l.ports.trim(), sources: listOf(l.from), note: l.note }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setWrong('');
    try {
      const id = firewall?.id ?? made;
      const saved = id ? await api.put<FirewallSet>(`${FIREWALLS}/${id}`, { name, rules }) : await api.post<FirewallSet>(FIREWALLS, { name, rules });
      if (!firewall) {
        setMade(saved.id);
        await onMade(saved.id);
      }
      success(firewall ? t('Saved. The rules apply now.', 'Gespeichert. Die Regeln gelten jetzt.') : t(`${saved.name} now protects ${server}.`, `${saved.name} schützt jetzt ${server}.`));
      onClose();
    } catch (reason) {
      setWrong(problem(reason));
    } finally {
      await load(FIREWALLS).catch(() => {});
      setBusy(false);
    }
  };

  return (
    <Modal open size="lg" onClose={onClose} busy={busy} title={firewall ? t('Edit firewall', 'Firewall bearbeiten') : t(`Firewall for ${server}`, `Firewall für ${server}`)} description={others ? t(`The change also applies to ${others}.`, `Die Änderung gilt auch für ${others}.`) : t('Only these connections get through to the server. What the server itself opens is not affected.', 'Nur diese Verbindungen kommen zum Server durch. Was der Server selbst aufbaut, ist nicht betroffen.')}>
      <form onSubmit={save} className="grid gap-4">
        <Field label={t('Name', 'Name')}><input className="vs-input w-full" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div>
          {lines.length > 0 && (
            <div className="d-rule head" aria-hidden="true">
              <span>{t('Protocol', 'Protokoll')}</span><span>Port</span><span>{t('From', 'Von')}</span>
            </div>
          )}
          {lines.map((l, i) => {
            const at = t(`rule ${i + 1}`, `Regel ${i + 1}`);
            return (
              <div key={l.key} className="d-rule">
                <select className="vs-input" aria-label={t(`Protocol of ${at}`, `Protokoll von ${at}`)} value={l.protocol} onChange={(e) => change(l.key, { protocol: e.target.value as Rule['protocol'], note: '' })}>
                  <option value="tcp">TCP</option>
                  <option value="udp">UDP</option>
                  <option value="icmp">Ping</option>
                </select>
                {l.protocol === 'icmp' ? (
                  <span className="s-dim self-center">–</span>
                ) : (
                  <input className="vs-input" required aria-label={t(`Port of ${at}`, `Port von ${at}`)} placeholder="8000-8100" pattern="\s*\d{1,5}\s*(-\s*\d{1,5}\s*)?" title={t('A port such as 443, or a range such as 8000-8100', 'Ein Port wie 443 oder ein Bereich wie 8000-8100')} value={l.ports} onChange={(e) => change(l.key, { ports: e.target.value, note: '' })} />
                )}
                <input className="vs-input from" aria-label={t(`Addresses allowed by ${at}`, `Erlaubte Adressen von ${at}`)} placeholder={t('From anywhere', 'Von überall')} value={l.from} onChange={(e) => change(l.key, { from: e.target.value })} spellCheck={false} autoCapitalize="off" />
                <button type="button" className="s-icon" onClick={() => setLines(lines.filter((x) => x.key !== l.key))} aria-label={t(`Remove ${at}`, `${at} entfernen`)} title={t('Remove', 'Entfernen')}><Trash2 aria-hidden="true" /></button>
              </div>
            );
          })}
          {!lines.length && <p className="s-dim">{t('Without a rule, nothing gets in from outside.', 'Ohne Regel kommt von außen nichts durch.')}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn small soft onClick={() => add(line('tcp'))}><Plus aria-hidden="true" />{t('Rule', 'Regel')}</Btn>
          {!(letsIn(rules, 80) && letsIn(rules, 443)) && <Btn small soft onClick={() => add(line('tcp', '80', 'HTTP'), line('tcp', '443', 'HTTPS'))}><Plus aria-hidden="true" />{t('Website', 'Website')}</Btn>}
          {!letsIn(rules, 22) && <Btn small soft onClick={() => add(line('tcp', '22', 'SSH'))}><Plus aria-hidden="true" />SSH</Btn>}
          {!lines.some((l) => l.protocol === 'icmp') && <Btn small soft onClick={() => add(line('icmp'))}><Plus aria-hidden="true" />Ping</Btn>}
        </div>
        <p className="s-note">{t('Under “From”, enter addresses or networks such as 203.0.113.7 or 2001:db8::/64, separated by commas.', 'Unter „Von“ stehen Adressen oder Netze wie 203.0.113.7 oder 2001:db8::/64, durch Kommas getrennt.')}</p>
        {!letsIn(rules, 22) && !letsIn(rules, 3389) && (
          <p role="status">{hasConsole ? t('No rule lets SSH in. You can then only sign in through the console.', 'Keine Regel lässt SSH durch. Sie können sich dann nur noch über die Konsole anmelden.') : t('No rule lets SSH in. You can then no longer sign in to the server.', 'Keine Regel lässt SSH durch. Sie können sich dann nicht mehr am Server anmelden.')}</p>
        )}
        {wrong && <p role="alert" className="s-wrong !mx-0">{wrong}</p>}
        <div className="flex justify-end gap-2">
          <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn type="submit" disabled={busy || !name.trim()}>{busy ? t('One moment…', 'Einen Moment …') : firewall ? t('Save', 'Speichern') : t('Turn on', 'Einschalten')}</Btn>
        </div>
      </form>
    </Modal>
  );
}
