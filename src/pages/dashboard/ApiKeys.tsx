import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Plus, Trash2, Copy, Check, Terminal, BookOpen, ShieldAlert, Clock } from 'lucide-react';
import { api } from '../../lib/api';
import {
  API_KEY_PRESETS,
  PERMISSION_GROUPS,
  describeScopes,
  expandScopes,
  toScopes,
  type ApiKeyChannel,
} from './apiKeyPermissions';

interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  channels?: ApiKeyChannel[];
  last_used_at: string | null;
  expires_at: string | null;
  created_at: string;
}

interface CreatedApiKey extends ApiKeyItem {
  token: string;
}

const EXPIRY_OPTIONS = [
  { label: 'Never expires', value: '' },
  { label: '30 days', value: '30' },
  { label: '90 days', value: '90' },
  { label: '1 year', value: '365' },
];

const CHANNEL_OPTIONS: Array<{ id: ApiKeyChannel; label: string; detail: string }> = [
  { id: 'api', label: 'REST API', detail: 'Scripts, CI and curl call api.vaultscope.de directly.' },
  { id: 'mcp', label: 'MCP', detail: 'AI assistants through the hosted VaultScope MCP server.' },
];

const MCP_URL = 'https://mcp.vaultscope.dev/mcp';

function formatDate(value: string | null): string {
  if (!value) return 'Never';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function channelLabel(channels: ApiKeyChannel[] | undefined): string {
  const c = channels && channels.length > 0 ? channels : ['api', 'mcp'];
  if (c.includes('api') && c.includes('mcp')) return 'API + MCP';
  return c.includes('mcp') ? 'MCP only' : 'API only';
}

const chip =
  'px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--line)] text-[11px] text-[var(--fg-muted)]';

export function ApiKeys() {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('90');
  const [presetId, setPresetId] = useState<string>('read-only');
  const [selected, setSelected] = useState<Set<string>>(() => expandScopes(API_KEY_PRESETS[0].scopes));
  const [channels, setChannels] = useState<ApiKeyChannel[]>(['api', 'mcp']);
  const [creating, setCreating] = useState(false);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [createdKey, setCreatedKey] = useState<CreatedApiKey | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState<'curl' | 'mcp' | null>(null);
  const [error, setError] = useState('');
  const loadSeqRef = useRef(0);

  const loadKeys = async () => {
    const seq = ++loadSeqRef.current;
    setLoading(true);
    try {
      const data = await api.get<ApiKeyItem[]>('/storefront/api-keys');
      if (seq !== loadSeqRef.current) return;
      setKeys(Array.isArray(data) ? data : []);
      setError('');
    } catch (e: unknown) {
      if (seq !== loadSeqRef.current) return;
      setError(e instanceof Error ? e.message : 'Failed to load API keys.');
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    void loadKeys();
  }, []);

  const applyPreset = (id: string) => {
    setPresetId(id);
    const preset = API_KEY_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setSelected(expandScopes(preset.scopes));
    setChannels(preset.channels);
  };

  const togglePermission = (perm: string) => {
    setPresetId('custom');
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(perm)) next.delete(perm);
      else next.add(perm);
      return next;
    });
  };

  const toggleChannel = (ch: ApiKeyChannel) => {
    setPresetId('custom');
    setChannels((prev) => (prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]));
  };

  const scopes = useMemo(() => toScopes(selected), [selected]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a descriptive name for your API key.');
      return;
    }
    if (scopes.length === 0) {
      setError('Select at least one permission.');
      return;
    }
    if (channels.length === 0) {
      setError('Allow at least one channel: REST API or MCP.');
      return;
    }

    setCreating(true);
    setError('');
    try {
      const payload: { name: string; expires_in_days?: number; scopes: string[]; channels: ApiKeyChannel[] } = {
        name: trimmed,
        scopes,
        channels: [...channels].sort(),
      };
      if (expiresInDays) payload.expires_in_days = Number(expiresInDays);
      const created = await api.post<CreatedApiKey>('/storefront/api-keys', payload);
      setCreatedKey(created);
      setCopiedToken(false);
      setName('');
      setConfirmRevokeId(null);
      await loadKeys();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create API key.');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (item: ApiKeyItem) => {
    setRevokingId(item.id);
    setError('');
    try {
      await api.delete(`/storefront/api-keys/${item.id}`);
      setCreatedKey((prev) => (prev?.id === item.id ? null : prev));
      setConfirmRevokeId(null);
      setKeys((prev) => prev.filter((k) => k.id !== item.id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to revoke API key.');
    } finally {
      setRevokingId(null);
    }
  };

  const copyText = async (text: string, onDone: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onDone();
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const tokenPlaceholder = createdKey?.token || 'vs_live_your_api_key_here';
  const curlSnippet = `curl -s https://api.vaultscope.de/api/storefront/api-keys/self \\
  -H "Authorization: Bearer ${tokenPlaceholder}"`;

  const mcpSnippet = `{
  "mcpServers": {
    "vaultscope": {
      "url": "${MCP_URL}",
      "headers": {
        "Authorization": "Bearer ${tokenPlaceholder}"
      }
    }
  }
}`;

  const activePreset = API_KEY_PRESETS.find((p) => p.id === presetId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[var(--fg-muted)]" />
            <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)]">API Keys</h1>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Keys for scripts, CI and AI assistants. Give each key only the permissions and channels it needs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/docs/api/permissions"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--line)] bg-[var(--bg-surface)] hover:border-[var(--line-strong)] text-xs font-medium text-[var(--fg)] transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
            <span>Permissions guide</span>
          </Link>
          <Link
            to="/docs/mcp/connect"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--line)] bg-[var(--bg-surface)] hover:border-[var(--line-strong)] text-xs font-medium text-[var(--fg)] transition-colors"
          >
            <Terminal className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
            <span>MCP Setup</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-[var(--err-border)] bg-[var(--err-bg)] px-4 py-3 text-xs text-[var(--err)]"
        >
          {error}
        </div>
      )}

      {createdKey && (
        <div className="vs-card p-5 border border-[var(--ok-border)] bg-[var(--ok-bg)] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--fg)]">API key &ldquo;{createdKey.name}&rdquo; created</p>
              <p className="text-[11.5px] text-[var(--fg-muted)] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--warn)] shrink-0" />
                Copy this secret token now. Only its prefix is stored and you cannot view it again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatedKey(null)}
              className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              Dismiss
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <code className="flex-1 px-3 py-2 rounded-md bg-[var(--bg)] border border-[var(--line-strong)] font-mono text-xs text-[var(--fg)] break-all select-all">
              {createdKey.token}
            </code>
            <button
              type="button"
              onClick={() =>
                void copyText(createdKey.token, () => {
                  setCopiedToken(true);
                  window.setTimeout(() => setCopiedToken(false), 2000);
                })
              }
              className="vs-btn-primary h-9 px-3.5 text-xs rounded-md inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedToken ? 'Copied' : 'Copy Token'}</span>
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleCreate} className="vs-card p-5 space-y-5">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-[var(--fg)]">Create API Key</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Passwords, 2FA, profile changes, service credentials, IPMI/console access and key management always
            need a browser login and are never available to keys.
          </p>
        </div>

        <fieldset className="space-y-2">
          <legend className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">Start from a preset</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
            {API_KEY_PRESETS.map((p) => {
              const active = presetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(p.id)}
                  className={`text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <div className="text-xs font-medium text-[var(--fg)]">{p.label}</div>
                  <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">{p.detail}</div>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
            Permissions{' '}
            <span className="font-normal">
              ({presetId === 'custom' ? 'custom' : activePreset?.label})
            </span>
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {PERMISSION_GROUPS.map((group) => (
              <div key={group.id} className="rounded-md border border-[var(--line)] p-3 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  {group.label}
                </div>
                {group.permissions.map((perm) => (
                  <label key={perm.id} className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                      checked={selected.has(perm.id)}
                      onChange={() => togglePermission(perm.id)}
                    />
                    <span>
                      <span className="block text-xs font-medium text-[var(--fg)]">
                        {perm.label} <code className="font-mono text-[10.5px] text-[var(--fg-muted)]">{perm.id}</code>
                      </span>
                      <span className="block text-[11px] text-[var(--fg-muted)]">{perm.detail}</span>
                    </span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">Where can this key be used?</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CHANNEL_OPTIONS.map((ch) => (
              <label
                key={ch.id}
                className="flex items-start gap-2 rounded-md border border-[var(--line)] p-3 cursor-pointer"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                  checked={channels.includes(ch.id)}
                  onChange={() => toggleChannel(ch.id)}
                />
                <span>
                  <span className="block text-xs font-medium text-[var(--fg)]">{ch.label}</span>
                  <span className="block text-[11px] text-[var(--fg-muted)]">{ch.detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6 space-y-1.5">
            <label htmlFor="api-key-name" className="block text-xs font-medium text-[var(--fg-muted)]">
              Key Name
            </label>
            <input
              id="api-key-name"
              type="text"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Claude MCP, GitHub Actions, CLI"
              className="w-full h-9 px-3 rounded-md bg-[var(--bg)] border border-[var(--line)] focus:border-[var(--line-strong)] focus:outline-none text-xs text-[var(--fg)]"
            />
          </div>

          <div className="sm:col-span-3 space-y-1.5">
            <label htmlFor="api-key-expiry" className="block text-xs font-medium text-[var(--fg-muted)]">
              Expiration
            </label>
            <select
              id="api-key-expiry"
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              className="w-full h-9 px-3 rounded-md bg-[var(--bg)] border border-[var(--line)] focus:border-[var(--line-strong)] focus:outline-none text-xs text-[var(--fg)]"
            >
              {EXPIRY_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={creating}
              className="vs-btn-primary w-full h-9 px-4 text-xs rounded-md inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{creating ? 'Creating...' : 'Create API Key'}</span>
            </button>
          </div>
        </div>
      </form>

      <div className="vs-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--fg)]">Active Keys</h2>
          <span className="text-[11px] font-mono text-[var(--fg-muted)]">{keys.length} / 25</span>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-[var(--fg-muted)]">Loading API keys...</div>
        ) : keys.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-xs font-medium text-[var(--fg)]">No API keys created yet</p>
            <p className="text-xs text-[var(--fg-muted)]">
              Create your first key above to authenticate scripts, CI workflows, or MCP clients.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {keys.map((item) => (
              <div key={item.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[var(--fg)]">{item.name}</span>
                    <code className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--line)] font-mono text-[11px] text-[var(--fg-muted)]">
                      {item.key_prefix}...
                    </code>
                    <span className={`${chip} font-medium text-[var(--fg)]`}>{channelLabel(item.channels)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap" aria-label="Permissions">
                    {describeScopes(item.scopes).map((label) => (
                      <span key={label} className={chip}>
                        {label}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-[11px] text-[var(--fg-muted)] flex-wrap">
                    <span>Created {formatDate(item.created_at)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Last used: {formatDate(item.last_used_at)}
                    </span>
                    <span>Expires: {item.expires_at ? formatDate(item.expires_at) : 'Never'}</span>
                  </div>
                </div>

                {confirmRevokeId === item.id ? (
                  <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                    <button
                      type="button"
                      disabled={revokingId === item.id}
                      onClick={() => void handleRevoke(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--err-border)] bg-[var(--err-bg)] text-[var(--err)] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{revokingId === item.id ? 'Revoking...' : 'Confirm Revoke'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={revokingId === item.id}
                      onClick={() => setConfirmRevokeId(null)}
                      className="px-2.5 py-1.5 rounded-md border border-[var(--line)] text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={revokingId === item.id}
                    onClick={() => setConfirmRevokeId(item.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--err-border)] text-[var(--err)] hover:bg-[var(--err-bg)] text-xs font-medium transition-colors cursor-pointer self-start sm:self-auto shrink-0 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Revoke</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {(
          [
            ['curl', 'Check a key (REST)', curlSnippet],
            ['mcp', 'MCP client config', mcpSnippet],
          ] as const
        ).map(([id, title, snippet]) => (
          <div key={id} className="vs-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">{title}</h3>
              <button
                type="button"
                onClick={() =>
                  void copyText(snippet, () => {
                    setCopiedSnippet(id);
                    window.setTimeout(() => setCopiedSnippet(null), 2000);
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {copiedSnippet === id ? <Check className="w-3 h-3 text-[var(--ok)]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSnippet === id ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-3 rounded-md bg-[var(--bg)] border border-[var(--line)] text-[11px] font-mono text-[var(--fg)] overflow-x-auto">
              {snippet}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
