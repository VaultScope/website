import { useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../../../lib/api';

function errorText(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return 'The export could not be requested. Please try again later.';
}

/** Emails the customer a ZIP with the data stored for their account. */
export function DataExportCard() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const request = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.post<{ message?: string }>('/storefront/profile/data-export');
      setMsg({ type: 'ok', text: res?.message || 'Your export is being prepared and will arrive by email.' });
    } catch (err) {
      setMsg({ type: 'err', text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-6 sm:p-8 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[var(--fg)]">Export your data</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Receive the data stored for your account (profile, services, orders, invoices, tickets, activity) as a ZIP file
            sent to your account email. Fields holding passwords and other secrets are left out. One export per hour.
          </p>
        </div>
        <button
          type="button"
          onClick={request}
          disabled={busy}
          className="vs-btn-secondary inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          {busy ? 'Requesting…' : 'Email me my data'}
        </button>
      </div>
      {msg && (
        <p role="status" className={`text-xs ${msg.type === 'ok' ? 'text-[var(--ok)]' : 'text-[var(--err)]'}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
