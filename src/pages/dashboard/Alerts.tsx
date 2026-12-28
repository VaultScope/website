import { useState, type FormEvent } from 'react';
import { Pencil, Send, Trash2 } from 'lucide-react';
import { None, Defs, Many, Panel, SecretDef, Status, Switch, Wait } from '../../components/dash';
import { LoadError } from '../../components/LoadError';
import { ConfirmModal, Modal } from '../../components/Modal';
import { Btn, Field, To } from '../../components/site';
import { useToast } from '../../components/Toast';
import { language, t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { getStoredClaims } from '../../lib/auth';
import { ago } from '../../lib/format';
import { put, useData } from '../../lib/live';
import { problem } from '../../lib/problem';

export const ALERTS = '/storefront/alerts';

type Kind = 'email' | 'discord_dm' | 'discord' | 'ntfy' | 'webhook';

export interface AlertChannel {
  id: string;
  kind: Kind;
  hint: string;
  events: string[];
  storage_percent: number;
  enabled: boolean;
  last_sent_at?: string | null;
  last_problem?: string | null;
}

export interface AlertList {
  channels: AlertChannel[];
  discord?: string | null;
  discord_available: boolean;
}

const EVENTS = (): [string, string, string][] => [
  ['storage', t('Storage almost full', 'Speicher fast voll'), t('full storage', 'voller Speicher')],
  ['crash', t('Crash or outage', 'Absturz oder Ausfall'), t('crashes', 'Abstürze')],
  ['backup', t('Backup failed', 'Backup fehlgeschlagen'), t('failed backups', 'fehlgeschlagene Backups')],
  ['update', t('Automatic update', 'Automatisches Update'), t('automatic updates', 'automatische Updates')],
  ['invoice', t('Invoice due', 'Rechnung fällig'), t('due invoices', 'fällige Rechnungen')],
];

const names = (): Record<Kind, string> => ({
  email: t('Email', 'E-Mail'),
  discord_dm: t('Direct message on Discord', 'Direktnachricht auf Discord'),
  discord: t('Discord channel', 'Discord-Kanal'),
  ntfy: 'ntfy',
  webhook: 'Webhook',
});

const about = (c: AlertChannel) => {
  const all = EVENTS().filter(([id]) => c.events.includes(id)).map(([, , short]) => short);
  const text = all.length > 1 ? `${all.slice(0, -1).join(', ')} ${t('and', 'und')} ${all.at(-1)}` : all[0];
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Why nothing arrives, and what helps. */
function why(c: Pick<AlertChannel, 'kind'>, reason: string) {
  switch (reason) {
    case 'gone':
      return t('This address no longer exists. Delete this alert and add it again.', 'Diese Adresse gibt es nicht mehr. Löschen Sie diese Warnung und richten Sie sie neu ein.');
    case 'refused':
      return c.kind === 'ntfy' ? t('ntfy refused the message. The topic probably needs a valid access token.', 'ntfy hat die Nachricht abgelehnt. Vermutlich braucht das Topic ein gültiges Zugriffstoken.') : t('The receiver refused the message.', 'Der Empfänger hat die Nachricht abgelehnt.');
    case 'closed':
      return t('Discord did not let us write to you. Join our Discord server and allow direct messages from its members.', 'Discord hat unsere Nachricht nicht zugestellt. Treten Sie unserem Discord-Server bei und erlauben Sie Direktnachrichten von dessen Mitgliedern.');
    case 'not_linked':
      return t('Your Discord account is no longer linked. You can link it under Account.', 'Ihr Discord-Konto ist nicht mehr verknüpft. Verknüpfen können Sie es unter „Konto“.');
    case 'too_many':
      return t('The receiver got too many messages and took no more for now.', 'Der Empfänger hat zu viele Nachrichten bekommen und nimmt vorerst keine mehr an.');
    default:
      return t('The last message could not be delivered.', 'Die letzte Nachricht konnte nicht zugestellt werden.');
  }
}

/** Messages the customer gets when something is wrong with a service. */
export function Alerts() {
  const { success, error: failed } = useToast();
  const { data, error, reload } = useData<AlertList>(ALERTS);
  const [form, setForm] = useState<'new' | AlertChannel | null>(null);
  const [ending, setEnding] = useState<AlertChannel | null>(null);
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState('');
  const support = localStorage.getItem('vs_impersonating') === 'true';
  const all = data?.channels ?? [];
  const change = (id: string, next: Partial<AlertChannel>) => put<AlertList>(ALERTS, (d) => ({ ...d, channels: d.channels.map((c) => (c.id === id ? { ...c, ...next } : c)) }));

  const test = async (c: AlertChannel) => {
    setBusy(c.id);
    try {
      const done = await api.post<{ sent: boolean; problem?: string | null }>(`${ALERTS}/${c.id}/test`);
      change(c.id, done.sent ? { last_sent_at: new Date().toISOString(), last_problem: null } : { last_problem: done.problem });
      if (done.sent) success(t('Test message sent.', 'Testnachricht gesendet.'));
      else failed(why(c, done.problem ?? ''));
    } catch (e) {
      failed(problem(e, t('The test message could not be sent.', 'Die Testnachricht konnte nicht gesendet werden.')));
    } finally {
      setBusy('');
    }
  };
  const end = async (c: AlertChannel) => {
    setBusy(c.id);
    try {
      await api.delete(`${ALERTS}/${c.id}`);
      put<AlertList>(ALERTS, (d) => ({ ...d, channels: d.channels.filter((x) => x.id !== c.id) }));
      setEnding(null);
    } catch (e) {
      failed(problem(e));
    } finally {
      setBusy('');
    }
  };

  if (error && !data) return <LoadError what={t('your alerts', 'Ihre Warnungen')} onRetry={reload} />;
  if (!data) return <Wait rows={2} what={t('Loading your alerts', 'Ihre Warnungen werden geladen')} />;
  const add = !support && all.length < 10 && <Btn small={all.length > 0} soft={all.length > 0} onClick={() => setForm('new')}>{t('Add alert', 'Warnung einrichten')}</Btn>;

  return (
    <>
      {all.length === 0 ? (
        <None title={t('Know when something is wrong', 'Erfahren, wenn etwas nicht stimmt')} act={add}>
          {t('Get a message when storage fills up, a server crashes, a backup fails or an invoice is due. By email, on Discord, on your phone with ntfy, or as a webhook.', 'Sie bekommen eine Nachricht, wenn ein Speicher voll wird, ein Server abstürzt, ein Backup fehlschlägt oder eine Rechnung fällig ist. Per E-Mail, auf Discord, mit ntfy aufs Handy oder als Webhook.')}
        </None>
      ) : (
        <Panel title={t('Where we send alerts', 'Wohin wir Warnungen senden')} side={add}>
          <ul className="d-lines">
            {all.map((c) => {
              const name = names()[c.kind];
              const where = c.kind === 'email' ? getStoredClaims()?.email : c.kind === 'discord_dm' ? data.discord : c.hint;
              return (
                <li key={c.id}>
                  <div>
                    <b>{name} {where && <span className="[overflow-wrap:anywhere]">{where}</span>}</b>
                    <small>
                      {about(c)}
                      {c.last_sent_at && !c.last_problem && t(`. Last message ${ago(c.last_sent_at)}`, `. Letzte Nachricht ${ago(c.last_sent_at)}`)}
                    </small>
                    {!c.enabled ? <Status tone="off">{t('Paused', 'Pausiert')}</Status> : c.last_problem && <Status tone="warn">{why(c, c.last_problem)}</Status>}
                  </div>
                  {!support && (
                    <span className="d-acts">
                      <button type="button" className="s-icon" onClick={() => void test(c)} disabled={!!busy} aria-label={t(`Send a test message: ${name}`, `Testnachricht senden: ${name}`)} title={t('Send a test message', 'Testnachricht senden')}><Send aria-hidden="true" /></button>
                      <button type="button" className="s-icon" onClick={() => setForm(c)} aria-label={t(`Edit: ${name}`, `Bearbeiten: ${name}`)} title={t('Edit', 'Bearbeiten')}><Pencil aria-hidden="true" /></button>
                      <button type="button" className="s-icon" onClick={() => setEnding(c)} aria-label={t(`Delete: ${name}`, `Löschen: ${name}`)} title={t('Delete', 'Löschen')}><Trash2 aria-hidden="true" /></button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      {form && (
        <Edit
          channel={form === 'new' ? undefined : form}
          list={data}
          onClose={() => setForm(null)}
          onDone={(c, made) => {
            put<AlertList>(ALERTS, (d) => ({ ...d, channels: d.channels.some((x) => x.id === c.id) ? d.channels.map((x) => (x.id === c.id ? c : x)) : [...d.channels, c] }));
            setForm(null);
            if (made?.secret) setSecret(made.secret);
            // Whoever just set it up wants to see that it works. A webhook needs its secret first.
            else if (made) void test(c);
          }}
        />
      )}
      {secret && (
        <Modal open onClose={() => setSecret('')} title={t('Webhook added', 'Webhook eingerichtet')} description={t('Your receiver can check with this secret that a message comes from us. It is shown only once.', 'Mit diesem Schlüssel kann Ihr Empfänger prüfen, dass eine Nachricht von uns kommt. Er wird nur einmal angezeigt.')} footer={<Btn onClick={() => setSecret('')}>{t('Done', 'Fertig')}</Btn>}>
          <Defs><SecretDef label={t('Secret', 'Schlüssel')} what={t('the secret', 'den Schlüssel')} value={secret} /></Defs>
          <p className="s-note">{t('X-VaultScope-Signature is “sha256=” and the HMAC-SHA256 of the X-VaultScope-Timestamp header, a dot and the body.', 'X-VaultScope-Signature ist „sha256=“ und der HMAC-SHA256 aus dem Header X-VaultScope-Timestamp, einem Punkt und dem Inhalt.')}</p>
        </Modal>
      )}
      {ending && (
        <ConfirmModal open danger onClose={() => setEnding(null)} onConfirm={() => void end(ending)} title={t('Delete this alert?', 'Diese Warnung löschen?')} confirmLabel={t('Delete', 'Löschen')} busyLabel={t('One moment…', 'Einen Moment …')} busy={!!busy}>
          {t('You will get no more messages this way. To stop them for a while, pause the alert instead.', 'Auf diesem Weg kommen dann keine Nachrichten mehr. Für eine Weile können Sie die Warnung auch pausieren.')}
        </ConfirmModal>
      )}
    </>
  );
}

const HOOK = /^https:\/\/((canary|ptb)\.)?discord(app)?\.com\/api\/(v10\/)?webhooks\/\d+\/\S+$/;

function Edit({ channel, list, onClose, onDone }: { channel?: AlertChannel; list: AlertList; onClose: () => void; onDone: (c: AlertChannel, made?: { secret?: string | null }) => void }) {
  const has = (kind: Kind) => list.channels.some((c) => c.kind === kind);
  const kinds = (['email', 'discord_dm', 'discord', 'ntfy', 'webhook'] as Kind[]).filter((k) => (k !== 'email' && k !== 'discord_dm') || (!has(k) && (k === 'email' || list.discord_available)));
  const [kind, setKind] = useState<Kind>(channel?.kind ?? kinds[0]);
  const [events, setEvents] = useState(channel?.events ?? ['storage', 'crash', 'backup', 'update']);
  const [percent, setPercent] = useState(channel?.storage_percent ?? 90);
  const [enabled, setEnabled] = useState(channel?.enabled ?? true);
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const needs = !channel && (kind === 'discord' || kind === 'ntfy' || kind === 'webhook');
  const unlinked = !channel && kind === 'discord_dm' && !list.discord;
  // Invoices come by email anyway.
  const offered = EVENTS().filter(([id]) => kind !== 'email' || id !== 'invoice');
  const wanted = events.filter((e) => offered.some(([id]) => id === e));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (kind === 'discord' && needs && !HOOK.test(url.trim())) return setWrong(t('That isn’t the address of a Discord webhook. It begins with https://discord.com/api/webhooks/.', 'Das ist nicht die Adresse eines Discord-Webhooks. Sie beginnt mit https://discord.com/api/webhooks/.'));
    setBusy(true);
    setWrong('');
    const body = { events: wanted, storage_percent: percent, language: language() };
    try {
      if (channel) onDone(await api.patch<AlertChannel>(`${ALERTS}/${channel.id}`, { ...body, enabled }));
      else {
        const made = await api.post<{ channel: AlertChannel; secret?: string | null }>(ALERTS, { ...body, kind, ...(needs && { url: url.trim() }), ...(kind === 'ntfy' && token.trim() && { token: token.trim() }) });
        onDone(made.channel, made);
      }
    } catch (err) {
      setWrong(problem(err, t('The alert could not be saved.', 'Die Warnung konnte nicht gespeichert werden.')));
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} busy={busy} title={channel ? t('Edit alert', 'Warnung bearbeiten') : t('Add alert', 'Warnung einrichten')} description={channel && [names()[channel.kind], channel.hint].filter(Boolean).join(', ')}>
      <form onSubmit={save} noValidate className="grid gap-5">
        {!channel && (
          <Field label={t('Send to', 'Senden an')}>
            <select className="vs-input w-full" value={kind} onChange={(e) => { setKind(e.target.value as Kind); setWrong(''); setUrl(''); }} data-autofocus>
              {kinds.map((k) => <option key={k} value={k}>{names()[k]}</option>)}
            </select>
            {kind === 'email' && <small className="s-note mt-1.5 block">{t(`To ${getStoredClaims()?.email ?? 'your address'}. Invoices reach you by email anyway.`, `An ${getStoredClaims()?.email ?? 'Ihre Adresse'}. Rechnungen kommen ohnehin per E-Mail.`)}</small>}
            {kind === 'discord_dm' && !unlinked && <small className="s-note mt-1.5 block">{t(`Our bot writes to ${list.discord}. You have to be on our Discord server for that.`, `Unser Bot schreibt an ${list.discord}. Dafür müssen Sie auf unserem Discord-Server sein.`)}</small>}
            {unlinked && <small className="s-note mt-1.5 block">{t('For this, first ', 'Dafür müssen Sie zuerst ')}<To href="/dashboard/profile" className="s-link">{t('link your Discord account', 'Ihr Discord-Konto verknüpfen')}</To>.</small>}
          </Field>
        )}
        {needs && (
          <Field label={kind === 'discord' ? t('Webhook address', 'Adresse des Webhooks') : kind === 'ntfy' ? t('Address of the topic', 'Adresse des Topics') : t('Address', 'Adresse')}>
            <input className="vs-input w-full" type="url" maxLength={1000} value={url} onChange={(e) => { setUrl(e.target.value); setWrong(''); }} placeholder={{ discord: 'https://discord.com/api/webhooks/…', ntfy: 'https://ntfy.sh/…', webhook: 'https://' }[kind as 'ntfy']} autoComplete="off" spellCheck={false} />
            <small className="s-note mt-1.5 block">
              {kind === 'discord' ? t('In Discord: channel settings, Integrations, Webhooks, New Webhook, Copy Webhook URL.', 'In Discord: Kanaleinstellungen, Integrationen, Webhooks, Neuer Webhook, Webhook-URL kopieren.')
              : kind === 'ntfy' ? t('Subscribe to the topic in the ntfy app. On ntfy.sh, anyone who knows its name can read along, so choose one nobody can guess.', 'Abonnieren Sie das Topic in der ntfy-App. Auf ntfy.sh kann jeder mitlesen, der den Namen kennt. Wählen Sie also einen, den niemand errät.')
              : t('We send each message there as JSON with a signature.', 'Dorthin senden wir jede Nachricht als JSON mit Signatur.')}
            </small>
          </Field>
        )}
        {!channel && kind === 'ntfy' && (
          <Field label={t('Access token (optional)', 'Zugriffstoken (optional)')}>
            <input className="vs-input w-full" type="password" maxLength={200} value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
          </Field>
        )}
        <Many label={t('Tell me about', 'Benachrichtigen bei')} value={wanted} onChange={setEvents} items={offered.map(([id, name]) => [id, name] as const)} />
        {wanted.includes('storage') && (
          <Field label={t('Storage counts as almost full from', 'Speicher gilt als fast voll ab')}>
            <select className="vs-input w-full" value={percent} onChange={(e) => setPercent(Number(e.target.value))}>
              {[...new Set([70, 80, 90, 95, percent])].sort((a, b) => a - b).map((p) => <option key={p} value={p}>{p} %</option>)}
            </select>
          </Field>
        )}
        {channel && <Switch checked={enabled} onChange={setEnabled} label={t('Send messages', 'Nachrichten senden')} />}
        {wrong && <p role="alert" className="s-wrong !mt-0">{wrong}</p>}
        <div className="flex justify-end gap-2">
          <Btn soft onClick={onClose} disabled={busy}>{t('Cancel', 'Abbrechen')}</Btn>
          <Btn type="submit" disabled={busy || !wanted.length || unlinked || (needs && !url.trim())}>{busy ? t('One moment…', 'Einen Moment …') : channel ? t('Save', 'Speichern') : t('Add', 'Hinzufügen')}</Btn>
        </div>
      </form>
    </Modal>
  );
}
