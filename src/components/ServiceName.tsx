import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { t } from '../i18n/pair';
import { api } from '../lib/api';
import { problem } from '../lib/problem';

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
}: {
  serviceId: string;
  name: string | null | undefined;
  fallback: string;
  canRename?: boolean;
  onRenamed: (name: string) => void;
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
      setError(t('Enter a name.', 'Bitte geben Sie einen Namen ein.'));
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
    } catch (e) {
      setError(problem(e, t('The name could not be saved.', 'Der Name konnte nicht gespeichert werden.')));
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <span className="d-title">
        <h1 className="s-h1">{shown}</h1>
        {canRename && (
          <button type="button" className="s-icon" onClick={start} aria-label={t('Rename', 'Umbenennen')} title={t('Rename', 'Umbenennen')}>
            <Pencil aria-hidden="true" />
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
    >
      <span className="d-title">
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
          className="vs-input"
        />
        <button type="submit" className="s-icon" data-done disabled={saving} aria-label={t('Save name', 'Namen speichern')} title={t('Save', 'Speichern')}>
          <Check aria-hidden="true" />
        </button>
        <button type="button" className="s-icon" onClick={() => setEditing(false)} disabled={saving} aria-label={t('Cancel renaming', 'Umbenennen abbrechen')} title={t('Cancel', 'Abbrechen')}>
          <X aria-hidden="true" />
        </button>
      </span>
      {error && <span role="alert" className="s-wrong block">{error}</span>}
    </form>
  );
}
