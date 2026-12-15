import { useEffect, useState } from 'react';
import { GameIcon } from './GameIcon';
import { api } from '../lib/api';
import {
  MINECRAFT_EULA_URL,
  checkGameOnPlan,
  editableFields,
  groupGameTypes,
  type GameType,
  joinAddress,
} from '../lib/gameServers';

function variantLabel(t: GameType): string {
  const i = t.name.indexOf(': ');
  return i >= 0 ? t.name.slice(i + 2) : t.name;
}

/** Game and type picker for the order page (step 1). */
export function GamePicker({
  types,
  value,
  onChange,
  plan,
}: {
  types: GameType[];
  value: string;
  onChange: (slug: string) => void;
  plan?: { specs?: Record<string, unknown> | null } | null;
}) {
  const groups = groupGameTypes(types);
  if (!types.length) {
    return <p className="text-xs text-[var(--fg-muted)]">Loading games…</p>;
  }
  return (
    <div className="space-y-4" role="radiogroup" aria-label="Game">
      {groups.map((g) => (
        <fieldset key={g.id} className="space-y-2">
          <legend className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)]">
            <GameIcon game={g.id} size="xs" />
            {g.name}
          </legend>
          <div className="flex flex-wrap gap-2">
            {g.types.map((t) => {
              const active = value === t.slug;
              const fits = plan ? checkGameOnPlan(t, plan).ok : true;
              return (
                <button
                  key={t.slug}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!t.deployable}
                  title={t.unavailable_reason ?? (fits ? undefined : 'Needs a bigger plan')}
                  onClick={() => onChange(t.slug)}
                  className={`px-3 py-1.5 rounded-[5px] text-xs border transition-colors ${
                    active
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : t.deployable
                        ? 'bg-[var(--bg-subtle)] border-[var(--line)] text-[var(--fg)] hover:border-[var(--line-strong)] cursor-pointer'
                        : 'border-dashed border-[var(--line)] text-[var(--fg-faint)] cursor-not-allowed'
                  }`}
                >
                  {g.types.length > 1 ? variantLabel(t) : t.name}
                  <span className={`ml-1.5 font-mono text-[10px] ${active ? 'text-white/80' : 'text-[var(--fg-faint)]'}`}>
                    {t.deployable ? `${Math.round(t.min_ram_mb / 1024)} GB+` : 'soon'}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** Settings and the Minecraft EULA for the chosen type (step 2). */
export function GameOrderFields({
  type,
  env,
  onEnv,
  eulaAccepted,
  onEula,
}: {
  type: GameType;
  env: Record<string, string>;
  onEnv: (key: string, value: string) => void;
  eulaAccepted: boolean;
  onEula: (v: boolean) => void;
}) {
  const fields = editableFields(type);
  return (
    <div className="space-y-5">
      <div className="border-b border-[var(--line)] pb-4">
        <h2 className="text-base font-semibold text-[var(--fg)]">{type.name}</h2>
        <p className="text-xs text-[var(--fg-muted)] mt-1">{type.description}</p>
      </div>
      {fields.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => {
            const id = `game-env-${f.key}`;
            return (
              <label key={f.key} htmlFor={id} className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--fg)]">
                  {f.label || f.key}
                  {f.required ? <span className="text-[var(--accent-bright)]"> *</span> : null}
                </span>
                {Array.isArray(f.options) && f.options.length ? (
                  <select
                    id={id}
                    value={env[f.key] ?? f.default ?? f.options[0]}
                    onChange={(e) => onEnv(f.key, e.target.value)}
                    className="w-full px-3 py-2 rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--fg)]"
                  >
                    {f.options.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={id}
                    type={f.secret ? 'password' : 'text'}
                    autoComplete="off"
                    required={f.required}
                    maxLength={200}
                    value={env[f.key] ?? ''}
                    placeholder={f.default || ''}
                    onChange={(e) => onEnv(f.key, e.target.value)}
                    className="w-full px-3 py-2 rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--fg)] font-mono"
                  />
                )}
                {f.help ? <span className="block text-[11px] text-[var(--fg-muted)]">{f.help}</span> : null}
              </label>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-[var(--fg-muted)]">No settings needed. You can change the server's settings after it's set up.</p>
      )}
      {type.game?.eula === 'minecraft' ? (
        <label className="flex items-start gap-2.5 text-xs text-[var(--fg)]">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
            checked={eulaAccepted}
            onChange={(e) => onEula(e.target.checked)}
          />
          <span>
            I accept the{' '}
            <a href={MINECRAFT_EULA_URL} target="_blank" rel="noopener noreferrer" className="underline">
              Minecraft End User License Agreement
            </a>
            . The server can't start without it.
          </span>
        </label>
      ) : null}
    </div>
  );
}


interface ServicePort {
  ip: string;
  port: number;
  role: string;
  is_primary: boolean;
}

const ROLE_LABEL: Record<string, string> = {
  game: 'Game',
  query: 'Query',
  rcon: 'RCON',
  tv: 'SourceTV',
  app: 'Rust+ app',
  reliable: 'Reliable messaging',
  txadmin: 'txAdmin',
  voice: 'Voice',
  web: 'Web',
  extra: 'Extra',
};

/** Where players connect, and the server's other ports (dashboard, game servers only). */
export function GameConnectCard({
  serviceId,
  hostname,
  srv,
}: {
  serviceId: string;
  hostname?: string | null;
  /** SRV service of the game (Minecraft): its name works without the port. */
  srv?: string | null;
}) {
  const [ports, setPorts] = useState<ServicePort[] | null>(null);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .get<ServicePort[]>(`/storefront/services/${encodeURIComponent(serviceId)}/ports`)
      .then((list) => alive && setPorts(Array.isArray(list) ? list : []))
      .catch(() => alive && setPorts([]));
    return () => {
      alive = false;
    };
  }, [serviceId]);

  const main = ports?.find((p) => p.is_primary) ?? null;
  const addresses = main
    ? [...new Set([hostname ? joinAddress(hostname, main.port, srv) : '', `${main.ip}:${main.port}`].filter(Boolean))]
    : [];

  function copy(v: string) {
    navigator.clipboard?.writeText(v).then(() => {
      setCopied(v);
      setTimeout(() => setCopied(''), 1500);
    });
  }

  return (
    <section
      aria-labelledby="game-connect"
      className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-6 space-y-4"
    >
      <h2 id="game-connect" className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">
        Connect
      </h2>
      {ports === null ? (
        <p className="text-xs text-[var(--fg-muted)]">Loading address…</p>
      ) : !main ? (
        <p className="text-xs text-[var(--fg-muted)]">The address appears here once the server is set up.</p>
      ) : (
        <>
          <ul className="space-y-2">
            {addresses.map((a) => (
              <li key={a} className="flex items-center gap-3">
                <code className="font-mono text-sm text-[var(--fg)]">{a}</code>
                <button type="button" onClick={() => copy(a)} className="text-xs vs-link cursor-pointer">
                  {copied === a ? 'Copied' : 'Copy'}
                </button>
              </li>
            ))}
          </ul>
          {ports.length > 1 ? (
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-xs">
              {ports
                .filter((p) => !p.is_primary)
                .map((p) => (
                  <div key={p.port}>
                    <dt className="text-[var(--fg-muted)]">{ROLE_LABEL[p.role] ?? p.role}</dt>
                    <dd className="font-mono text-[var(--fg)]">{p.port}</dd>
                  </div>
                ))}
            </dl>
          ) : null}
          <p className="text-[11px] text-[var(--fg-muted)]">These ports are reserved for your server. Need another one? Open a support ticket.</p>
        </>
      )}
    </section>
  );
}
