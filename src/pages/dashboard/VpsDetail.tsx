import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Square,
  RotateCw,
  Terminal,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api } from '../../lib/api';
import { ServiceBillingPanel } from '../../components/ServiceBillingPanel';
import { ServiceName } from '../../components/ServiceName';
import { errorStatus } from '../../lib/httpError';
import { classifyService, managePath as managePathFor } from '../../lib/serviceKind';
import { LoadError } from '../../components/LoadError';
import { sanitizeSafeUrl } from '../../lib/auth';
import { useToast } from '../../components/Toast';
import { OcdGlassPanel } from '../../components/OcdLiquidGlass';

function maskIp(ip?: string) {
  if (!ip || ip === 'Unassigned') return ip || 'Unassigned';
  const parts = ip.split('.');
  if (parts.length === 4) return `${parts[0]}.•••.•••.•••`;
  return ip.slice(0, 4) + '••••';
}

export function VpsDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState<any>(null);
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showReinstallModal, setShowReinstallModal] = useState(false);
  const [showIp, setShowIp] = useState(false);
  const { toast } = useToast();

  const encodedId = id ? encodeURIComponent(id) : '';

  const [loadError, setLoadError] = useState<'not_found' | 'failed' | null>(null);

  const loadData = useCallback(() => {
    if (!encodedId) return;
    Promise.all([
      api.get(`/storefront/services/${encodedId}`),
      api.get('/storefront/catalog').catch(() => []),
    ])
      .then(([srv, cat]) => {
        if (!srv) {
          setLoadError('not_found');
          setLoading(false);
          return;
        }
        const matchedProd =
          srv && Array.isArray(cat) ? cat.find((p: any) => p.id === (srv as any).product_id) || null : null;
        const kind = classifyService(srv as any, matchedProd);
        // Opened from an old link or the wrong list: send it to the page for its type.
        if (kind !== 'vps' && kind !== 'unknown') {
          navigate(managePathFor(kind, (srv as any).id), { replace: true });
          return;
        }
        setService(srv);
        setProduct(matchedProd);
        setLoadError(null);
        setLoading(false);
      })
      .catch((err) => {
        setLoadError(errorStatus(err) === 404 ? 'not_found' : 'failed');
        setLoading(false);
      });
  }, [encodedId, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (action: string) => {
    if (!encodedId) return;
    setActionLoading(action);
    try {
      const res: any = await api.post(`/storefront/services/${encodedId}/${action}`);
      const rawConsoleUrl = res?.url || res?.wss_url;
      if (action === 'console' && rawConsoleUrl) {
        const consoleUrl = sanitizeSafeUrl(rawConsoleUrl, true, ['https:', 'wss:']);
        if (consoleUrl) {
          window.open(consoleUrl, '_blank', 'noopener,noreferrer');
        } else {
          toast('Invalid console URL returned by server.', 'error');
        }
      }
      loadData();
    } catch (e: any) {
      toast(e.message || `Failed to ${action} service`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async () => {
    if (!encodedId) return;
    setActionLoading('cancel');
    try {
      await api.post(`/storefront/services/${encodedId}/cancel`, { mode: 'period_end' });
      setShowCancelModal(false);
      toast('Service scheduled for cancellation at period end.', 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to cancel service', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUncancel = async () => {
    if (!encodedId) return;
    setActionLoading('uncancel');
    try {
      await api.post(`/storefront/services/${encodedId}/uncancel`);
      toast('Cancellation revoked.', 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to revoke cancellation', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReinstall = async () => {
    if (!encodedId) return;
    setActionLoading('reinstall');
    try {
      const targetOs = service?.config?.os_template || service?.os || 'debian-12';
      await api.post(`/storefront/services/${encodedId}/reinstall`, { os: targetOs });
      setShowReinstallModal(false);
      toast('OS reinstallation initiated.', 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to reinstall OS', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteNow = async () => {
    if (!encodedId) return;
    setActionLoading('delete');
    try {
      await api.delete(`/storefront/services/${encodedId}`);
      toast('Service permanently deleted.', 'success');
      navigate('/dashboard/vps');
    } catch (e: any) {
      toast(e.message || 'Failed to delete service', 'error');
      setActionLoading(null);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <Link
          to="/dashboard/vps"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Virtual Private Servers
        </Link>
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)] font-mono">
          Loading...
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="space-y-6">
        <Link to="/dashboard/vps" className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]">
          ← Back to list
        </Link>
        {loadError === 'failed' ? (
          <LoadError
            what="this service"
            onRetry={() => {
              setLoading(true);
              loadData();
            }}
          />
        ) : (
          <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center space-y-1">
            <p className="text-sm text-[var(--fg)]">Service not found</p>
            <p className="text-xs text-[var(--fg-muted)]">It may have been terminated, or it belongs to another account.</p>
          </div>
        )}
      </div>
    );
  }

  const specs = product?.specs || {};
  const isRunning = service.status === 'running' || service.status === 'active';

  return (
    <div className="space-y-8">
      {/* Minimal Back Navigation */}
      <Link
        to="/dashboard/vps"
        className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Virtual Private Servers
      </Link>

      {/* Instance Header & Power Control Dock */}
      <OcdGlassPanel
        material="clear"
        radius={20}
        refraction={44}
        filaments="subtle"
        className="p-6 sm:p-8"
        contentClassName="flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isRunning
                  ? 'bg-[var(--ok)] shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                  : 'bg-[var(--warn)]'
              }`}
            />
            <ServiceName
              serviceId={service.id}
              name={service.name}
              fallback={service.hostname || `srv-${service.id.slice(0, 8)}`}
              canRename={service.status !== 'terminated'}
              onRenamed={(name) => setService((prev: any) => ({ ...prev, name }))}
            />
            <span className="text-[11px] font-mono uppercase px-2.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
              {service.status}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            <span>{product?.name || service.name || 'Virtual Private Server'}</span> ·{' '}
            {service.name && service.hostname && (
              <>
                <span className="font-mono">{service.hostname}</span> ·{' '}
              </>
            )}
            <span className="font-mono text-[var(--fg-faint)]">{service.id}</span>
          </p>
        </div>

        {/* Minimal Action Pill Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {service.status === 'stopped' ? (
            <button
              type="button"
              onClick={() => handleAction('start')}
              disabled={!!actionLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--ok-bg)] text-[var(--ok)] border border-[var(--ok)]/25 hover:bg-[var(--ok)]/20 transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              Start
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleAction('restart')}
                disabled={!!actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--line-bright)] text-[var(--fg)] transition-colors disabled:opacity-50"
              >
                <RotateCw
                  className={`w-3.5 h-3.5 ${actionLoading === 'restart' ? 'animate-spin' : ''}`}
                />
                Restart
              </button>
              <button
                type="button"
                onClick={() => handleAction('stop')}
                disabled={!!actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--err-bg)] text-[var(--err)] border border-[var(--err)]/25 hover:bg-[var(--err)]/20 transition-colors disabled:opacity-50"
              >
                <Square className="w-3.5 h-3.5" />
                Stop
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => handleAction('console')}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/30 hover:bg-[var(--accent)] hover:text-white transition-colors disabled:opacity-50"
          >
            <Terminal className="w-3.5 h-3.5" />
            Console
          </button>

          <button
            type="button"
            onClick={() => setShowReinstallModal(true)}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--line-bright)] text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${actionLoading === 'reinstall' ? 'animate-spin' : ''}`}
            />
            Reinstall
          </button>

          {service.cancel_at_period_end ? (
            <button
              type="button"
              onClick={handleUncancel}
              disabled={!!actionLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--warn-bg)] text-[var(--warn)] border border-[var(--warn)]/25 hover:bg-[var(--warn)]/20 transition-colors disabled:opacity-50"
            >
              Revoke Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              disabled={!!actionLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg)] border border-[var(--line)] hover:bg-[var(--warn-bg)] text-[var(--fg-muted)] hover:text-[var(--warn)] hover:border-[var(--warn)]/30 transition-colors disabled:opacity-50"
            >
              Cancel at Period End
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg)] border border-[var(--line)] hover:bg-[var(--err-bg)] text-[var(--fg-muted)] hover:text-[var(--err)] hover:border-[var(--err)]/30 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </OcdGlassPanel>

      {service.cancel_at_period_end && (
        <div className="rounded-xl bg-[var(--warn-bg)] border border-[var(--warn)]/25 px-5 py-4 flex items-center gap-3 text-xs text-[var(--warn)]">
          <AlertTriangle className="w-4 h-4 text-[var(--warn)] shrink-0" />
          <span>
            Scheduled for cancellation at the end of the current billing period
            {service.next_due ? ` (${new Date(service.next_due).toLocaleDateString()})` : ''}.
          </span>
        </div>
      )}

      {/* Telemetry & Hardware Specs Grid */}
      <div className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md ring-1 ring-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] overflow-hidden">
        <div className="p-6 space-y-5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">Network & Identifiers</h2>
          <div className="divide-y divide-[var(--line)]">
            <div className="flex items-center justify-between gap-4 pb-3">
              <span className="text-xs text-[var(--fg-muted)]">IPv4 Address</span>
              <div className="flex items-center gap-1.5 font-mono text-sm text-[var(--fg)]">
                <span>
                  {showIp ? service.ip || 'Unassigned' : maskIp(service.ip || 'Unassigned')}
                </span>
                {service.ip && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowIp((v) => !v)}
                      aria-label={showIp ? 'Hide IP address' : 'Reveal IP address'}
                      className="p-1 rounded-md text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors"
                      title={showIp ? 'Hide IP' : 'Reveal IP'}
                    >
                      {showIp ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(service.ip, 'ip')}
                      aria-label="Copy IP address"
                      className="p-1 rounded-md text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors"
                      title="Copy IP"
                    >
                      {copied === 'ip' ? (
                        <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-[var(--fg-muted)]">Resource ID</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {service.provider_resource_id || '—'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-[var(--fg-muted)]">Datacenter</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.location || 'Frankfurt (DE-FRA1)'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3">
              <span className="text-xs text-[var(--fg-muted)]">Next Renewal</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {service.next_due ? new Date(service.next_due).toLocaleDateString() : '—'}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">Compute Allocation</h2>
          <div className="divide-y divide-[var(--line)]">
            <div className="flex items-center justify-between gap-4 pb-3">
              <span className="text-xs text-[var(--fg-muted)]">vCPU</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.cpu || specs.server_type || (specs.cores ? `${specs.cores} vCPU` : 'Standard')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-[var(--fg-muted)]">Memory</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.ram || (specs.memory_gb ? `${specs.memory_gb} GB ECC` : 'Standard')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-[var(--fg-muted)]">Disk Storage</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.disk || (specs.storage_gb ? `${specs.storage_gb} GB Storage` : 'Standard')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 pt-3">
              <span className="text-xs text-[var(--fg-muted)]">Operating System</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {service.config?.os_template || specs.os || 'Linux x86_64'}
              </span>
            </div>
          </div>
        </div>
        <ServiceBillingPanel service={service} planName={product?.name} />
      </div>

      {/* Modals */}
      {showCancelModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cancel at Period End"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-[var(--fg)]">Cancel at Period End</h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Your VPS will remain online until{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.next_due ? new Date(service.next_due).toLocaleDateString() : 'period end'}
              </span>{' '}
              and will then be decommissioned automatically.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                Keep Service
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={actionLoading === 'cancel'}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-amber-500 text-black hover:bg-amber-400 transition-colors"
              >
                {actionLoading === 'cancel' ? 'Processing...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showReinstallModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reinstall Operating System"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-[var(--fg)]">Reinstall Operating System</h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Reinstalling will format the primary disk volume on{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.hostname || service.id.slice(0, 8)}
              </span>{' '}
              and deploy a clean OS image.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReinstallModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReinstall}
                disabled={actionLoading === 'reinstall'}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-amber-500 text-black hover:bg-amber-400 transition-colors"
              >
                {actionLoading === 'reinstall' ? 'Reinstalling...' : 'Confirm Reinstall'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Instance Immediately"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-[var(--err)]">Delete Instance Immediately</h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This will immediately destroy{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.hostname || service.id.slice(0, 8)}
              </span>{' '}
              and purge all attached block storage.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteNow}
                disabled={actionLoading === 'delete'}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-rose-500 text-white hover:bg-rose-400 transition-colors"
              >
                {actionLoading === 'delete' ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
