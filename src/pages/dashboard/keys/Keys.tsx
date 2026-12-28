import { useState, type ReactNode } from 'react';
import { Bot, KeyRound, SquareTerminal, Trash2, type LucideIcon } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import marks from '../../../assets/clients.svg';
import { Page, Panel, Status, Table, Wait } from '../../../components/dash';
import { LoadError } from '../../../components/LoadError';
import { ConfirmModal } from '../../../components/Modal';
import { Btn, To } from '../../../components/site';
import { useToast } from '../../../components/Toast';
import { t } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { channelsOf, clientMark, clientName, inWords, KEYS, MOST_KEYS, namesOf, type ApiKey } from '../../../lib/apiKeys';
import { DOCS_URL } from '../../../lib/docsSite';
import { ago, count, day, daysUntil } from '../../../lib/format';
import { put, useData } from '../../../lib/live';
import { problem } from '../../../lib/problem';
import { Connect } from './Connect';
import { NewKey } from './NewKey';

/** /dashboard/api: what may use the account, or the form for a new key. An app that asks for access is answered in `Approve`. */
export function Keys() {
  const [query] = useSearchParams();
  return query.get('action') === 'new_key' ? <NewKey query={query} /> : <Everything />;
}

function Everything() {
  const { success, error: failed } = useToast();
  // An app that was just allowed fetches its access a few seconds later.
  const { data, error, loading, reload } = useData<ApiKey[]>(KEYS, { every: 15_000 });
  const [connecting, setConnecting] = useState(false);
  const [ending, setEnding] = useState<ApiKey | null>(null);
  const [busy, setBusy] = useState(false);
  const all = Array.isArray(data) ? data : [];
  const apps = all.filter((k) => k.app);
  const keys = all.filter((k) => !k.app);
  const full = keys.length >= MOST_KEYS;

  const end = async (key: ApiKey) => {
    setBusy(true);
    try {
      await api.delete(`${KEYS}/${encodeURIComponent(key.id)}`);
      put<ApiKey[]>(KEYS, (list) => list.filter((k) => k.id !== key.id));
      setEnding(null);
      success(key.app ? t(`${key.name} no longer has access.`, `${key.name} hat keinen Zugriff mehr.`) : t('The key has been deleted.', 'Der Schlüssel ist gelöscht.'));
    } catch (e) {
      failed(problem(e, key.app ? t('Access could not be revoked.', 'Der Zugriff konnte nicht entzogen werden.') : t('The key could not be deleted.', 'Der Schlüssel konnte nicht gelöscht werden.')));
    } finally {
      setBusy(false);
    }
  };

  const may = { name: t('Permissions', 'Berechtigungen'), width: 'minmax(150px, 1.7fr)', cell: (k: ApiKey) => <><May scopes={k.scopes} />{k.only && <Only of={k.only} />}{k.ask_first && <small className="block text-[14px]">{t('Asks you first', 'Fragt erst nach')}</small>}</> };
  const used = {
    name: t('Last used', 'Zuletzt genutzt'),
    width: 'minmax(max-content, 0.8fr)',
    cell: (k: ApiKey) => (k.last_used_at ? <><Small>{t('Used', 'Genutzt')}</Small>{ago(k.last_used_at)}</> : t('Never used', 'Noch nie')),
  };
  const until = { name: t('Expires', 'Läuft ab'), width: 'minmax(max-content, 0.8fr)', cell: (k: ApiKey) => <Until at={k.expires_at} /> };
  const remove = {
    name: t('Remove', 'Entfernen'),
    quiet: true,
    end: true,
    width: '42px',
    cell: (k: ApiKey) => {
      const what = k.app ? t(`Revoke access for ${k.name}`, `${k.name} den Zugriff entziehen`) : t(`Delete key ${k.name}`, `Schlüssel ${k.name} löschen`);
      return <button type="button" className="s-icon" onClick={() => setEnding(k)} aria-label={what} title={what}><Trash2 aria-hidden="true" /></button>;
    },
  };

  return (
    <Page
      title={t('API keys', 'API-Schlüssel')}
      text={t('Apps and keys with access to your account. None of them can access your account, server or storage passwords.', 'Apps und Schlüssel mit Zugriff auf Ihr Konto. An die Passwörter von Konto, Servern und Speicher kommt nichts davon heran.')}
      side={<Btn href={full ? undefined : '/dashboard/api?action=new_key'} disabled={full}>{t('New key', 'Neuer Schlüssel')}</Btn>}
    >
      {loading ? (
        <Wait rows={2} height={150} what={t('Loading your keys', 'Ihre Schlüssel werden geladen')} />
      ) : error && !data ? (
        <LoadError what={t('your keys', 'Ihre Schlüssel')} onRetry={reload} />
      ) : (
        <div className="d-panels">
          <Panel
            title={t('Connected apps', 'Verbundene Apps')}
            text={t('AI assistants such as Claude Code or Codex, and Vi in Discord. You choose what each of them can do.', 'KI-Assistenten wie Claude Code oder Codex und Vi in Discord. Sie bestimmen, was jede App darf.')}
            side={<Btn small soft onClick={() => setConnecting(true)}>{t('Connect an app', 'App verbinden')}</Btn>}
          >
            {!apps.length && <p className="s-dim">{t('No app is connected.', 'Keine App ist verbunden.')}</p>}
            {apps.length > 0 && (
              <Table
                label={t('Connected apps', 'Verbundene Apps')}
                rows={apps}
                id={(k) => k.id}
                columns={[
                  { name: 'App', width: 'minmax(190px, 1.4fr)', cell: (k) => <Named icon={k.app!.kind === 'bot' ? Bot : SquareTerminal} mark={k.app!.kind === 'bot' ? 'discord' : clientMark(k.name)} name={k.name} text={whose(k)} /> },
                  may,
                  used,
                  { name: t('Connected', 'Verbunden'), width: 'minmax(max-content, 0.8fr)', from: 'm', cell: (k) => day(k.created_at) },
                  until,
                  remove,
                ]}
              />
            )}
          </Panel>
          <Panel
            title={t('Your keys', 'Ihre Schlüssel')}
            text={<>{t('For your own scripts, and for apps that can’t sign in. How to use them is in the ', 'Für Ihre eigenen Skripte und für Apps, die sich nicht anmelden können. Wie man sie benutzt, steht in der ')}<To href={`${DOCS_URL}/api/keys`} className="s-link">{t('documentation', 'Dokumentation')}</To>{t('.', ' (auf Englisch).')}</>}
          >
            {full && <p className="s-dim">{t(`You can have at most ${MOST_KEYS} keys. Delete one before creating a new one.`, `Sie können höchstens ${MOST_KEYS} Schlüssel haben. Löschen Sie erst einen, bevor Sie einen neuen erstellen.`)}</p>}
            {!keys.length && <p className="s-dim">{t('No keys yet.', 'Noch keine Schlüssel.')}</p>}
            {keys.length > 0 && (
              <Table
                label={t('Your keys', 'Ihre Schlüssel')}
                rows={keys}
                id={(k) => k.id}
                columns={[
                  { name: t('Key', 'Schlüssel'), width: 'minmax(190px, 1.4fr)', cell: (k) => <Named icon={KeyRound} name={k.name} text={<span className="d-code">{k.key_prefix}…</span>} /> },
                  may,
                  used,
                  { name: t('Works with', 'Gilt für'), width: 'minmax(max-content, 0.8fr)', from: 'm', cell: (k) => <Where of={k} /> },
                  until,
                  remove,
                ]}
              />
            )}
          </Panel>
        </div>
      )}
      <Connect open={connecting} onClose={() => setConnecting(false)} />
      <ConfirmModal
        open={!!ending}
        onClose={() => setEnding(null)}
        onConfirm={() => ending && void end(ending)}
        busy={busy}
        danger
        title={ending?.app ? t(`Revoke access for ${ending.name}?`, `${ending.name} den Zugriff entziehen?`) : t(`Delete key “${ending?.name}”?`, `Schlüssel „${ending?.name}“ löschen?`)}
        confirmLabel={ending?.app ? t('Revoke access', 'Zugriff entziehen') : t('Delete', 'Löschen')}
        busyLabel={ending?.app ? t('Revoking…', 'Wird entzogen …') : t('Deleting…', 'Wird gelöscht …')}
      >
        {ending?.app
          ? t('This takes effect immediately. To use the app with your account again, reconnect it.', 'Das gilt sofort. Wenn Sie die App wieder mit Ihrem Konto nutzen möchten, verbinden Sie sie neu.')
          : t('Anything using this key will stop working immediately. This can’t be undone.', 'Alles, was diesen Schlüssel nutzt, funktioniert ab sofort nicht mehr. Das lässt sich nicht rückgängig machen.')}
      </ConfirmModal>
    </Page>
  );
}

/** Says on a phone, where the columns have no names, what a value is. */
const Small = ({ children }: { children: string }) => <span className="hidden max-[760px]:inline">{children} </span>;

function Named({ icon: Icon, mark, name, text }: { icon: LucideIcon; mark?: string; name: string; text?: ReactNode }) {
  return (
    <div className="d-name">
      <span className="d-kind" aria-hidden="true">{mark ? <svg fill="currentColor"><use href={`${marks}#${mark}`} /></svg> : <Icon />}</span>
      <div>
        <b className="d-cut" title={name}>{name}</b>
        {text && <small>{text}</small>}
      </div>
    </div>
  );
}

/** Tells two of the same app apart. */
function whose({ app, clients }: ApiKey) {
  if (app?.user_name) return t(`Discord account ${app.user_name}`, `Discord-Konto ${app.user_name}`);
  const version = clients?.[0]?.version;
  return [version && `Version ${version}`, app?.device].filter(Boolean).join(', ') || undefined;
}

function May({ scopes }: { scopes: string[] }) {
  const all = namesOf(scopes);
  if (all.length < 4) return <span>{all.join(', ')}</span>;
  return <span title={inWords(scopes)}>{t(`${all[0]}, ${all[1]} and ${all.length - 2} more`, `${all[0]}, ${all[1]} und ${all.length - 2} weitere`)}</span>;
}

/** The services and groups that it counts for. */
function Only({ of }: { of: NonNullable<ApiKey['only']> }) {
  const names = of.map((one) => one.name);
  const some = names.slice(0, 2).join(', ');
  return (
    <small className="block text-[14px]" title={names.join(', ')}>
      {!names.length ? t('No longer for any service', 'Für keinen Dienst mehr') : names.length < 3 ? t(`Only ${some}`, `Nur ${some}`) : t(`Only ${some} and ${names.length - 2} more`, `Nur ${some} und ${names.length - 2} weitere`)}
    </small>
  );
}

function Until({ at }: { at: string | null }) {
  const days = daysUntil(at);
  // On a phone, only an end is worth a line.
  if (at === null || days === null) return <span className="max-[760px]:hidden">{t('Never', 'Nie')}</span>;
  if (Date.parse(at) <= Date.now()) return <Status tone="off">{t('Expired', 'Abgelaufen')}</Status>;
  if (days <= 7) return <Status tone="warn">{days < 1 ? t('Today', 'Heute') : t(`In ${count(days, 'day')}`, `In ${count(days, 'Tag', 'Tagen')}`)}</Status>;
  return <><Small>{t('Until', 'Bis')}</Small>{day(at)}</>;
}

/** Where a key counts, and which programs came with it. */
function Where({ of }: { of: ApiKey }) {
  const channels = channelsOf(of);
  const names = [...new Set((of.clients ?? []).map((c) => clientName(c.name)))];
  return (
    <>
      {channels.length === 2 ? t('API and MCP', 'API und MCP') : channels[0] === 'mcp' ? t('MCP only', 'Nur MCP') : t('API only', 'Nur API')}
      {names.length > 0 && <small className="block text-[14px]">{names.join(', ')}</small>}
    </>
  );
}
