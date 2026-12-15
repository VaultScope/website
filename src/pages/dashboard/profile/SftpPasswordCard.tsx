import { useState } from 'react';
import { Copy, KeyRound } from 'lucide-react';
import { api } from '../../../lib/api';

const SFTP_HOST = 'fsn1.ocd.vaultscope.de';
const SFTP_PORT = 2022;

function errorText(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return 'The SFTP password could not be changed. Please try again later.';
}

/**
 * Sets a new SFTP password for game servers and OCD apps. It is separate from the VaultScope
 * password, is shown once, and replaces the previous one.
 */
export function SftpPasswordCard() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.post<{ username: string; password: string }>('/storefront/profile/sftp-password', {
        current_password: current,
      });
      setResult({ username: res.username, password: res.password });
      setCurrent('');
      setOpen(false);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] @container p-6 sm:p-7 space-y-4">
      <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4 text-[var(--accent-bright)]" aria-hidden="true" />
          </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[var(--fg)]">SFTP password</h3>
          <p className="text-xs text-[var(--fg-muted)]">
            For uploading files to your game servers and OCD apps with FileZilla, WinSCP or <code>sftp</code>. It is
            separate from your VaultScope password. Setting a new one replaces the old one.
          </p>
          </div>
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => { setOpen(true); setResult(null); setError(null); }}
            className="vs-btn-secondary inline-flex items-center gap-1.5 self-start @xl:self-auto shrink-0 ml-11 @xl:ml-0"
          >
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            Set new SFTP password
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label htmlFor="sftp-current-pw" className="block text-xs text-[var(--fg-muted)] mb-1.5">
              Confirm with your VaultScope password
            </label>
            <input
              id="sftp-current-pw"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="w-full h-10 rounded-lg bg-[var(--bg-input)] border border-[var(--line-control)] px-3.5 text-sm text-[var(--fg)] hover:border-[var(--line-control-hover)] focus:outline-none focus:border-[var(--accent-bright)] focus:ring-1 focus:ring-[var(--accent-bright)] transition-colors"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy || !current} className="vs-btn-primary disabled:opacity-50">
              {busy ? 'Setting…' : 'Set password'}
            </button>
            <button type="button" onClick={() => { setOpen(false); setCurrent(''); setError(null); }} className="vs-btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="text-xs text-[var(--err)]">{error}</p>}

      {result && (
        <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-4 space-y-2 text-xs" role="status">
          <p className="text-[var(--fg)] font-medium">New SFTP password set. Copy it now: it is shown only once.</p>
          <div className="flex items-center gap-2">
            <code className="font-mono break-all text-[var(--fg)]" data-testid="sftp-password">{result.password}</code>
            <button type="button" onClick={copy} className="vs-btn-secondary inline-flex items-center gap-1 shrink-0">
              <Copy className="w-3 h-3" aria-hidden="true" />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-[var(--fg-muted)]">
            Host <code>{SFTP_HOST}</code>, port <code>{SFTP_PORT}</code>, username <code>{result.username}.&lt;server id&gt;</code>.
            The OCD Panel shows each server's exact username under Settings → SFTP Details.
          </p>
        </div>
      )}
    </div>
  );
}
