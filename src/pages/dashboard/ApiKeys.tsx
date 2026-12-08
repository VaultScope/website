import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  KeyRound,
  Plus,
  Trash2,
  Copy,
  Check,
  Terminal,
  BookOpen,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import { api } from '../../lib/api';

interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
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

const SCOPE_OPTIONS = [
  { id: 'read', label: 'Read Only', detail: 'GET services, billing, tickets, profile' },
  { id: 'services', label: 'Services & OCD', detail: 'Manage VPS, dedicated, SFTP & OCD apps' },
  { id: 'support', label: 'Support', detail: 'Create and reply to support tickets' },
  { id: 'full', label: 'Full Access', detail: 'Includes orders, billing & deployments' },
] as const;

function formatDate(value: string | null): string {
  if (!value) return 'Never';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function ApiKeys() {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('90');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(['read', 'services']);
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
      if (seq === loadSeqRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void loadKeys();
  }, []);

  const toggleScope = (scopeId: string) => {
    if (scopeId === 'full') {
      setSelectedScopes(['full']);
      return;
    }
    setSelectedScopes((prev) => {
      const withoutFull = prev.filter((s) => s !== 'full');
      if (withoutFull.includes(scopeId)) {
        const next = withoutFull.filter((s) => s !== scopeId);
        return next.length > 0 ? next : withoutFull;
      }
      return [...withoutFull, scopeId];
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a descriptive name for your API key.');
      return;
    }

    setCreating(true);
    setError('');
    try {
      const payload: { name: string; expires_in_days?: number; scopes: string[] } = {
        name: trimmed,
        scopes: selectedScopes,
      };
      if (expiresInDays) {
        payload.expires_in_days = Number(expiresInDays);
      }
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
  const curlSnippet = `curl -s https://api.vaultscope.de/api/storefront/services \\
  -H "Authorization: Bearer ${tokenPlaceholder}" \\
  -H "Accept: application/json"`;

  const mcpSnippet = `{
  "mcpServers": {
    "vaultscope": {
      "url": "https://mcp.vaultscope.de/mcp",
      "headers": {
        "Authorization": "Bearer ${tokenPlaceholder}"
      }
    }
  }
}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[var(--fg-muted)]" />
            <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)]">
              API Keys
            </h1>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Create long-lived personal Bearer tokens for VAMOS REST automation and VaultScope MCP clients.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/docs/api"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--line)] bg-[var(--bg-surface)] hover:border-[var(--line-strong)] text-xs font-medium text-[var(--fg)] transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
            <span>REST Reference</span>
          </Link>
          <Link
            to="/docs/customer/mcp"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--line)] bg-[var(--bg-surface)] hover:border-[var(--line-strong)] text-xs font-medium text-[var(--fg)] transition-colors"
          >
            <Terminal className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
            <span>MCP Setup</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[var(--err-border)] bg-[var(--err-bg)] px-4 py-3 text-xs text-[var(--err)]">
          {error}
        </div>
      )}

      {createdKey && (
        <div className="vs-card p-5 border border-[var(--ok-border)] bg-[var(--ok-bg)] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--fg)]">
                API key &ldquo;{createdKey.name}&rdquo; created
              </p>
              <p className="text-[11.5px] text-[var(--fg-muted)] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--warn)] shrink-0" />
                Copy this secret token now. For security, only its prefix is stored and you cannot view it again.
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

      {/* Create Key Form */}
      <form onSubmit={handleCreate} className="vs-card p-5 space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-[var(--fg)]">Create API Key</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Keys inherit selected customer scopes on <code className="font-mono">/api/storefront/*</code>. Password, 2FA, profile deletion, and key management always require an interactive browser session.
          </p>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--fg-muted)]">Permissions</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {SCOPE_OPTIONS.map((scope) => {
              const active = selectedScopes.includes(scope.id);
              return (
                <button
                  key={scope.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleScope(scope.id)}
                  className={`text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--fg)]'
                      : 'border-[var(--line)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <div className="text-xs font-medium text-[var(--fg)]">{scope.label}</div>
                  <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">{scope.detail}</div>
                </button>
              );
            })}
          </div>
        </div>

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

      {/* Active Keys Table */}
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
              Create your first token above to authenticate scripts, CI workflows, or MCP clients.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {keys.map((item) => (
              <div
                key={item.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[var(--fg)]">{item.name}</span>
                    <code className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--line)] font-mono text-[11px] text-[var(--fg-muted)]">
                      {item.key_prefix}...
                    </code>
                    {item.scopes.map((scope) => (
                      <span
                        key={scope}
                        className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--line)] text-[10px] font-mono uppercase text-[var(--fg-muted)]"
                      >
                        {scope}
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

      {/* Quick Usage Examples */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="vs-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              REST API (curl)
            </h3>
            <button
              type="button"
              onClick={() =>
                void copyText(curlSnippet, () => {
                  setCopiedSnippet('curl');
                  window.setTimeout(() => setCopiedSnippet(null), 2000);
                })
              }
              className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              {copiedSnippet === 'curl' ? (
                <Check className="w-3 h-3 text-[var(--ok)]" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              <span>{copiedSnippet === 'curl' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-3 rounded-md bg-[var(--bg)] border border-[var(--line)] text-[11px] font-mono text-[var(--fg)] overflow-x-auto">
            {curlSnippet}
          </pre>
        </div>

        <div className="vs-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              VaultScope MCP Client Config
            </h3>
            <button
              type="button"
              onClick={() =>
                void copyText(mcpSnippet, () => {
                  setCopiedSnippet('mcp');
                  window.setTimeout(() => setCopiedSnippet(null), 2000);
                })
              }
              className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              {copiedSnippet === 'mcp' ? (
                <Check className="w-3 h-3 text-[var(--ok)]" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              <span>{copiedSnippet === 'mcp' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-3 rounded-md bg-[var(--bg)] border border-[var(--line)] text-[11px] font-mono text-[var(--fg)] overflow-x-auto">
            {mcpSnippet}
          </pre>
        </div>
      </div>
    </div>
  );
}
