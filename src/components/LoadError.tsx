import { AlertTriangle, RefreshCw } from 'lucide-react';

/** Inline error card for a failed load, so an outage never looks like an empty list. */
export function LoadError({
  what,
  onRetry,
  className = '',
}: {
  /** e.g. "your services" → "Could not load your services." */
  what: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`rounded-xl border border-red-500/30 bg-red-500/[0.06] p-6 flex flex-col sm:flex-row sm:items-center gap-3 justify-between ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-[var(--fg)]">Could not load {what}.</p>
          <p className="text-xs text-[var(--fg-muted)]">
            This is a connection or server problem, not your data. Try again in a moment.
          </p>
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="vs-btn-secondary px-3.5 py-1.5 text-xs font-medium self-start sm:self-auto">
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}
