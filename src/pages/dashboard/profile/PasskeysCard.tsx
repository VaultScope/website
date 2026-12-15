import { useEffect, useState } from 'react';
import { Fingerprint, Trash2 } from 'lucide-react';
import {
  addPasskey,
  isPasskeyCancel,
  listPasskeys,
  passkeysSupported,
  removePasskey,
  suggestPasskeyName,
  type PasskeyInfo,
} from '../../../lib/passkeys';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });

function errorText(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return fallback;
}

/**
 * Passkeys: sign in with fingerprint, face or device PIN instead of password and 2FA code.
 * Adding one needs the current password; it then works on vaultscope.de and in the OCD Panel.
 */
export function PasskeysCard() {
  const [keys, setKeys] = useState<PasskeyInfo[] | null>(null);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [name, setName] = useState(suggestPasskeyName());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const supported = passkeysSupported();

  useEffect(() => {
    let alive = true;
    listPasskeys()
      .then((k) => alive && setKeys(k))
      .catch(() => alive && setKeys([]));
    return () => {
      alive = false;
    };
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const added = await addPasskey(current, name.trim() || 'Passkey');
      setKeys((k) => [...(k ?? []), added]);
      setCurrent('');
      setOpen(false);
      setNotice(`Passkey "${added.name}" added. You can now sign in with it.`);
    } catch (err) {
      setError(
        isPasskeyCancel(err)
          ? 'The passkey was not created. Please try again.'
          : errorText(err, 'The passkey could not be added. Please try again.'),
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async (k: PasskeyInfo) => {
    if (!window.confirm(`Remove the passkey "${k.name}"? You can no longer sign in with it.`)) return;
    setError(null);
    setNotice(null);
    try {
      await removePasskey(k.id);
      setKeys((list) => (list ?? []).filter((x) => x.id !== k.id));
      setNotice(`Passkey "${k.name}" removed. Also delete it from your device or password manager.`);
    } catch (err) {
      setError(errorText(err, 'The passkey could not be removed.'));
    }
  };

  const inputCls =
    'w-full h-10 rounded-lg bg-[var(--bg-input)] border border-[var(--line-control)] px-3.5 text-sm text-[var(--fg)] hover:border-[var(--line-control-hover)] focus:outline-none focus:border-[var(--accent-bright)] focus:ring-1 focus:ring-[var(--accent-bright)] transition-colors';

  return (
    <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] @container p-6 sm:p-7 space-y-4">
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center shrink-0">
            <Fingerprint className="w-4 h-4 text-[var(--accent-bright)]" aria-hidden="true" />
          </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[var(--fg)]">Passkeys</h3>
          <p className="text-xs text-[var(--fg-muted)]">
            Sign in with your fingerprint, face or device PIN instead of your password and 2FA code. Works on
            vaultscope.de and in the OCD Panel. Your password stays as a fallback.
          </p>
          </div>
        </div>
        {!open && supported && (
          <button
            type="button"
            onClick={() => { setOpen(true); setError(null); setNotice(null); }}
            className="vs-btn-secondary inline-flex items-center gap-1.5 self-start @xl:self-auto shrink-0 ml-11 @xl:ml-0"
          >
            <Fingerprint className="w-3.5 h-3.5" aria-hidden="true" />
            Add passkey
          </button>
        )}
      </div>

      {!supported && (
        <p className="text-xs text-[var(--fg-muted)]">This browser does not support passkeys.</p>
      )}

      {open && (
        <form onSubmit={add} className="space-y-3">
          <div>
            <label htmlFor="pk-name" className="block text-xs text-[var(--fg-muted)] mb-1.5">Name</label>
            <input id="pk-name" value={name} maxLength={64} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="pk-current-pw" className="block text-xs text-[var(--fg-muted)] mb-1.5">
              Confirm with your VaultScope password
            </label>
            <input
              id="pk-current-pw"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy || !current} className="vs-btn-primary disabled:opacity-50">
              {busy ? 'Waiting for your device…' : 'Create passkey'}
            </button>
            <button type="button" onClick={() => { setOpen(false); setCurrent(''); setError(null); }} className="vs-btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="text-xs text-[var(--err)]">{error}</p>}
      {notice && <p role="status" className="text-xs text-[var(--fg)]">{notice}</p>}

      {keys && keys.length > 0 && (
        <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
          {keys.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-3 py-3 text-xs">
              <div>
                <div className="text-[var(--fg)] font-medium">{k.name}</div>
                <div className="text-[var(--fg-muted)]">
                  Added {fmtDate(k.created_at)}
                  {k.last_used_at ? ` · last used ${fmtDate(k.last_used_at)}` : ' · not used yet'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => remove(k)}
                aria-label={`Remove passkey ${k.name}`}
                className="vs-btn-secondary inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
