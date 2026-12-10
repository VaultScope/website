import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowUpCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { Modal } from './Modal';
import { useToast } from './Toast';

export interface InstanceVersion {
  kind: 'release' | 'runtime' | 'fixed';
  deployed: string | null;
  latest: string | null;
  update_available: boolean;
  note: string | null;
}

/**
 * Shows the app version an OCD instance runs and, when a newer one exists, an update button.
 * The update asks for an explicit risk confirmation first (downtime, possible data loss).
 */
export function AppVersionCard({ serviceId, running }: { serviceId: string; running: boolean }) {
  const { toast } = useToast();
  const [version, setVersion] = useState<InstanceVersion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const encodedId = encodeURIComponent(serviceId);

  const load = useCallback(async () => {
    setError(null);
    try {
      setVersion(await api.get<InstanceVersion>(`/storefront/ocd/instances/${encodedId}/version`));
    } catch (e: any) {
      setError(e?.message || 'Could not load the version');
    }
  }, [encodedId]);

  useEffect(() => {
    void load();
  }, [load]);

  const closeModal = () => {
    if (busy) return;
    setOpen(false);
    setAccepted(false);
  };

  const runUpdate = async () => {
    if (!accepted) return;
    setBusy(true);
    try {
      const res = await api.post<{ message?: string }>(`/storefront/ocd/instances/${encodedId}/update`, {
        accept_risks: true,
      });
      toast(res?.message || 'Update started.', 'success');
      setOpen(false);
      setAccepted(false);
      setVersion((v) => (v ? { ...v, update_available: false } : v));
    } catch (e: any) {
      toast(e?.message || 'The update could not be started', 'error');
    } finally {
      setBusy(false);
    }
  };

  const label = (v: string | null) => (v ? (/^\d/.test(v) ? `v${v}` : v) : 'unknown');

  return (
    <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-6 space-y-4" data-testid="app-version-card">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">App version</h2>
        <button
          type="button"
          onClick={() => void load()}
          aria-label="Check for updates"
          className="p-1.5 rounded-md text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {error && <p className="text-xs text-[var(--err)]">{error}</p>}
      {!error && !version && <p className="text-xs text-[var(--fg-muted)]">Checking version…</p>}

      {version && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-[var(--fg-muted)]">Deployed</div>
              <div className="font-mono text-sm text-[var(--fg)]" data-testid="deployed-version">
                {label(version.deployed)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--fg-muted)]">Latest</div>
              <div className="font-mono text-sm text-[var(--fg)]" data-testid="latest-version">
                {label(version.latest)}
              </div>
            </div>
          </div>

          {version.update_available ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[var(--warn-border,var(--line))] bg-[var(--warn-bg,transparent)] p-3">
              <p className="text-xs text-[var(--fg-secondary)]">
                Version {label(version.latest)} is available. Updating restarts the app, so it is offline for a few
                minutes.
              </p>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="vs-btn-primary h-9 px-3.5 text-xs rounded-md inline-flex items-center gap-1.5 shrink-0"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                Update available
              </button>
            </div>
          ) : (
            <p className="text-xs text-[var(--fg-muted)] flex items-start gap-1.5">
              {version.note ? (
                <span>{version.note}</span>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--ok)] mt-px shrink-0" />
                  <span>{version.kind === 'fixed' ? 'This app has one version on managed hosting.' : 'Up to date.'}</span>
                </>
              )}
            </p>
          )}
        </>
      )}

      <Modal
        open={open}
        onClose={closeModal}
        busy={busy}
        size="md"
        icon={<AlertTriangle className="w-4 h-4 text-[var(--warn,currentColor)]" />}
        title="Update container"
        description={`You are about to update this container to a newer image version${
          version?.latest ? ` (${label(version.deployed)} → ${label(version.latest)})` : ''
        }.`}
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              disabled={busy}
              className="h-9 px-3.5 rounded-md border border-[var(--line)] text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void runUpdate()}
              disabled={!accepted || busy}
              className="vs-btn-primary h-9 px-3.5 text-xs rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busy ? 'Starting update…' : 'Update now'}
            </button>
          </>
        }
      >
        <div className="space-y-5 text-[13px] text-[var(--fg-secondary)] leading-relaxed">
          {running && (
            <p className="rounded-md border border-[var(--line)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
              Downtime: the app is stopped during the update and is unavailable until it has restarted.
            </p>
          )}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg)]">Potential risks</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>The update may cause unexpected application behavior.</li>
              <li>Existing data may become corrupted, inaccessible, or lost.</li>
              <li>Database schemas or persistent storage formats may change.</li>
              <li>The container may fail to start after the update.</li>
            </ul>
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg)]">Before proceeding</h3>
            <p>
              We strongly recommend creating a full backup of your container and its persistent volumes before
              updating.
            </p>
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg)]">Confirmation</h3>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                disabled={busy}
                className="mt-0.5"
              />
              <span>I understand the risks and confirm that I have considered the need for a backup before proceeding.</span>
            </label>
            <p className="text-xs text-[var(--fg-muted)]">
              See{' '}
              <Link to="/legal/hosting-terms#container-updates" className="underline hover:text-[var(--fg)]">
                Container Updates and Data Integrity
              </Link>{' '}
              in the Hosting Terms.
            </p>
          </section>
        </div>
      </Modal>
    </div>
  );
}
