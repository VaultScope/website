import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { api } from '../lib/api';

/** Longest name the API accepts (`SERVICE_NAME_MAX_CHARS`). */
export const SERVICE_NAME_MAX = 64;

/**
 * A service's display name as the page heading, with a pencil to rename it in place
 * (`PATCH /storefront/services/{id}`). Terminated services are shown without the pencil.
 */
export function ServiceName({
  serviceId,
  name,
  fallback,
  canRename = true,
  onRenamed,
  className = '',
}: {
  serviceId: string;
  name: string | null | undefined;
  fallback: string;
  canRename?: boolean;
  onRenamed: (name: string) => void;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = name || fallback;

  const start = () => {
    setDraft(name || '');
    setError(null);
    setEditing(true);
  };

  const save = async () => {
    const next = draft.trim();
    if (!next) {
      setError('Enter a name.');
      return;
    }
    if (next === name) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await api.patch<{ name?: string }>(`/storefront/services/${encodeURIComponent(serviceId)}`, { name: next });
      onRenamed(res?.name || next);
      setEditing(false);
    } catch (e: any) {
      setError(e?.message || 'The name could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <span className="inline-flex items-center gap-2 min-w-0">
        <h1 className={`text-xl sm:text-2xl font-semibold tracking-tight text-[var(--fg)] truncate ${className}`}>{shown}</h1>
        {canRename && (
          <button
            type="button"
            onClick={start}
            aria-label="Rename"
            title="Rename"
            className="p-1.5 rounded-md text-[var(--fg-faint)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] transition-colors cursor-pointer shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
      </span>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="inline-flex flex-col gap-1 min-w-0"
    >
      <span className="inline-flex items-center gap-1.5">
        <input
          autoFocus
          aria-label="Name"
          value={draft}
          maxLength={SERVICE_NAME_MAX}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setEditing(false);
          }}
          placeholder={fallback}
          className="h-9 w-64 max-w-full rounded-lg bg-[var(--bg-input)] border border-[var(--line-control)] px-3 text-sm text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] focus:ring-1 focus:ring-[var(--accent-bright)]"
        />
        <button
          type="submit"
          disabled={saving}
          aria-label="Save name"
          className="p-2 rounded-md text-[var(--ok)] hover:bg-emerald-500/10 disabled:opacity-50 cursor-pointer"
        >
          <Check className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={saving}
          aria-label="Cancel renaming"
          className="p-2 rounded-md text-[var(--fg-faint)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </span>
      {error && (
        <span role="alert" className="text-xs text-[var(--err)]">
          {error}
        </span>
      )}
    </form>
  );
}
