import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Link2, RefreshCw, Unlink } from 'lucide-react';
import { api } from '../../lib/api';
import { useLanguage } from '../../i18n/context';
import { isDiscordAuthorizeUrl } from '../../lib/discord';

export interface DiscordRoleState {
  ocd: number;
  vps: number;
  dedicated: number;
  sftp: number;
  game_servers: number;
  verified_customer: boolean;
  partner: boolean;
}

export interface DiscordStatus {
  available: boolean;
  link: {
    discord_username: string;
    linked_at: string;
    last_synced_at: string | null;
    last_error: string | null;
    synced: DiscordRoleState | null;
  } | null;
}

const STRINGS = {
  en: {
    title: 'Discord',
    intro: 'Link your Discord account to get the Verified Customer role and roles for the services you run on the VaultScope Discord server.',
    connect: 'Link Discord',
    connecting: 'Opening Discord…',
    disconnect: 'Unlink',
    linkedAs: 'Linked as',
    synced: 'Last updated',
    pending: 'Your roles are being updated.',
    error: 'Discord could not be updated:',
    unavailable: 'Discord linking is not available right now.',
    verified: 'Verified Customer',
    partner: 'Partner',
    counts: { ocd: 'OCD', vps: 'VPS', dedicated: 'Dedicated', sftp: 'SFTP', game_servers: 'Game servers' },
    callbackWorking: 'Linking your Discord account…',
    callbackDone: 'Discord linked. Your roles update within a few minutes.',
    callbackDenied: 'Discord linking was cancelled.',
    callbackFailed: 'Discord linking failed.',
    back: 'Back to account',
    retry: 'Try again',
  },
  de: {
    title: 'Discord',
    intro: 'Verknüpfe deinen Discord-Account, um auf dem VaultScope-Discord die Rolle „Verifizierter Kunde“ und Rollen für deine laufenden Dienste zu erhalten.',
    connect: 'Discord verknüpfen',
    connecting: 'Discord wird geöffnet…',
    disconnect: 'Trennen',
    linkedAs: 'Verknüpft als',
    synced: 'Zuletzt aktualisiert',
    pending: 'Deine Rollen werden aktualisiert.',
    error: 'Discord konnte nicht aktualisiert werden:',
    unavailable: 'Die Discord-Verknüpfung ist gerade nicht verfügbar.',
    verified: 'Verifizierter Kunde',
    partner: 'Partner',
    counts: { ocd: 'OCD', vps: 'VPS', dedicated: 'Dedicated', sftp: 'SFTP', game_servers: 'Gameserver' },
    callbackWorking: 'Discord-Account wird verknüpft…',
    callbackDone: 'Discord verknüpft. Deine Rollen werden in wenigen Minuten aktualisiert.',
    callbackDenied: 'Die Discord-Verknüpfung wurde abgebrochen.',
    callbackFailed: 'Die Discord-Verknüpfung ist fehlgeschlagen.',
    back: 'Zurück zum Konto',
    retry: 'Erneut versuchen',
  },
} as const;

function useStrings() {
  const { locale } = useLanguage();
  return locale === 'de' ? STRINGS.de : STRINGS.en;
}

async function startDiscordLink(): Promise<void> {
  const res = await api.post<{ url: string }>('/storefront/discord/link', {});
  if (!isDiscordAuthorizeUrl(res?.url)) throw new Error('Unexpected link');
  window.location.assign(res.url);
}

function errorText(err: unknown): string {
  return err instanceof Error && err.message ? err.message : '';
}

/** Profile card: link, status, roles, unlink. */
export function DiscordCard() {
  const s = useStrings();
  const [status, setStatus] = useState<DiscordStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .get<DiscordStatus>('/storefront/discord')
      .then((d) => alive && setStatus(d && typeof d.available === 'boolean' ? d : null))
      .catch(() => alive && setStatus(null));
    return () => {
      alive = false;
    };
  }, []);

  if (!status || (!status.available && !status.link)) return null;

  const connect = async () => {
    setBusy(true);
    setMessage('');
    try {
      await startDiscordLink();
    } catch (err) {
      setMessage(errorText(err) || s.callbackFailed);
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    setMessage('');
    try {
      setStatus(await api.delete<DiscordStatus>('/storefront/discord'));
    } catch (err) {
      setMessage(errorText(err) || s.callbackFailed);
    } finally {
      setBusy(false);
    }
  };

  const link = status.link;
  const roles = link?.synced;
  return (
    <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] @container p-6 sm:p-7 space-y-4" aria-labelledby="discord-card-title">
      <div className="flex flex-col @xl:flex-row @xl:items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 id="discord-card-title" className="text-sm font-semibold text-[var(--fg)]">{s.title}</h3>
          {link ? (
            <p className="text-xs text-[var(--fg-muted)]">
              {s.linkedAs} <span className="font-mono text-[var(--fg)]">{link.discord_username}</span>
              {link.last_synced_at && <> · {s.synced} {new Date(link.last_synced_at).toLocaleString()}</>}
            </p>
          ) : (
            <p className="text-xs text-[var(--fg-muted)] max-w-xl">{status.available ? s.intro : s.unavailable}</p>
          )}
        </div>
        {link ? (
          <button type="button" onClick={disconnect} disabled={busy} className="vs-btn-secondary self-start shrink-0">
            <Unlink className="w-3.5 h-3.5" />
            {s.disconnect}
          </button>
        ) : (
          status.available && (
            <button type="button" onClick={connect} disabled={busy} className="vs-btn-primary self-start shrink-0">
              <Link2 className="w-3.5 h-3.5" />
              {busy ? s.connecting : s.connect}
            </button>
          )
        )}
      </div>

      {link && roles && (
        <ul className="flex flex-wrap gap-1.5 text-[11px]" aria-label="Discord roles">
          {roles.verified_customer && (
            <li className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/30 text-emerald-500">
              <CheckCircle2 className="w-3 h-3" /> {s.verified}
            </li>
          )}
          {roles.partner && <li className="px-2 py-0.5 rounded-full border border-[var(--line)] text-[var(--fg)]">{s.partner}</li>}
          {(Object.keys(s.counts) as (keyof typeof s.counts)[])
            .filter((k) => roles[k] > 0)
            .map((k) => (
              <li key={k} className="px-2 py-0.5 rounded-full border border-[var(--line)] text-[var(--fg-muted)]">
                {s.counts[k]}: {roles[k]}
              </li>
            ))}
        </ul>
      )}
      {link && !roles && !link.last_error && (
        <p className="text-xs text-[var(--fg-muted)] inline-flex items-center gap-1.5">
          <RefreshCw className="w-3 h-3" /> {s.pending}
        </p>
      )}
      {link?.last_error && (
        <p className="text-xs text-amber-500">
          {s.error} {link.last_error}
        </p>
      )}
      {message && <p className="text-xs text-[var(--err)]" role="alert">{message}</p>}
    </div>
  );
}

/** /dashboard/discord/callback: Discord sends the customer back here. */
export function DiscordCallback() {
  const s = useStrings();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [state, setState] = useState<'working' | 'done' | 'failed'>('working');
  const [detail, setDetail] = useState('');
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // the code and state work only once
    ran.current = true;
    const code = params.get('code');
    const st = params.get('state');
    if (params.get('error') || !code || !st) {
      setState('failed');
      setDetail(params.get('error') === 'access_denied' ? s.callbackDenied : s.callbackFailed);
      return;
    }
    // Drop code and state from the address bar and history.
    window.history.replaceState(null, '', window.location.pathname);
    api
      .post<DiscordStatus>('/storefront/discord/link/complete', { code, state: st })
      .then(() => {
        setState('done');
        window.setTimeout(() => navigate('/dashboard/profile', { replace: true }), 1500);
      })
      .catch((err) => {
        setState('failed');
        setDetail(errorText(err) || s.callbackFailed);
      });
  }, [params, navigate, s]);

  return (
    <div className="max-w-lg mx-auto rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-8 text-center space-y-4" role="status">
      <h2 className="text-base font-semibold text-[var(--fg)]">{s.title}</h2>
      <p className={`text-sm ${state === 'failed' ? 'text-[var(--err)]' : 'text-[var(--fg-muted)]'}`}>
        {state === 'working' ? s.callbackWorking : state === 'done' ? s.callbackDone : detail}
      </p>
      {state === 'failed' && (
        <div className="flex justify-center gap-2">
          <button type="button" className="vs-btn-secondary" onClick={() => navigate('/dashboard/profile')}>
            {s.back}
          </button>
          <button
            type="button"
            className="vs-btn-primary"
            onClick={() => {
              startDiscordLink().catch((err) => setDetail(errorText(err) || s.callbackFailed));
            }}
          >
            {s.retry}
          </button>
        </div>
      )}
    </div>
  );
}

/** /dashboard/discord/link: started from Discord ("Linked Roles"); goes straight to Discord. */
export function DiscordLinkStart() {
  const s = useStrings();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    startDiscordLink().catch((err) => setError(errorText(err) || s.unavailable));
  }, [s]);

  return (
    <div className="max-w-lg mx-auto rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-8 text-center space-y-4" role="status">
      <h2 className="text-base font-semibold text-[var(--fg)]">{s.title}</h2>
      <p className={`text-sm ${error ? 'text-[var(--err)]' : 'text-[var(--fg-muted)]'}`}>{error || s.connecting}</p>
      {error && (
        <button type="button" className="vs-btn-secondary" onClick={() => navigate('/dashboard/profile')}>
          {s.back}
        </button>
      )}
    </div>
  );
}

/** /discord/link (the Linked Roles Verification URL in Discord's portal). */
export function DiscordLinkRedirect() {
  return <Navigate to="/dashboard/discord/link" replace />;
}
