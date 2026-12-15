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

export function DsDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState<any>(null);
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [ipmiData, setIpmiData] = useState<any>(null);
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
        if (kind !== 'dedicated' && kind !== 'unknown') {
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
      if (action === 'ipmi') {
        setIpmiData(res);
      }
      loadData();
    } catch (e: any) {
      toast(e.message || `Failed to ${action} server`, 'error');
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
      toast('Server scheduled for cancellation at period end.', 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to cancel server', 'error');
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
      toast('Bare-metal OS reinstallation initiated.', 'success');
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
      toast('Dedicated server permanently deleted.', 'success');
      navigate('/dashboard/ds');
    } catch (e: any) {
      toast(e.message || 'Failed to delete server', 'error');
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
          to="/dashboard/ds"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Dedicated Servers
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
        <Link to="/dashboard/ds" className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]">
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
      <Link
        to="/dashboard/ds"
        className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Dedicated Servers
      </Link>

      {/* Header & Bare-Metal Control Bar */}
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
              fallback={service.hostname || `ds-${service.id.slice(0, 8)}`}
              canRename={service.status !== 'terminated'}
              onRenamed={(name) => setService((prev: any) => ({ ...prev, name }))}
            />
            <span className="text-[11px] font-mono uppercase px-2.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
              {service.status}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            <span>{product?.name || specs.server_type || 'Dedicated Server'}</span> ·{' '}
            {service.name && service.hostname && (
              <>
                <span className="font-mono">{service.hostname}</span> ·{' '}
              </>
            )}
            <span className="font-mono text-[var(--fg-faint)]">{service.id}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {service.status === 'stopped' ? (
            <button
              type="button"
              onClick={() => handleAction('start')}
              disabled={!!actionLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--ok-bg)] text-[var(--ok)] border border-[var(--ok)]/25 hover:bg-[var(--ok)]/20 transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              Boot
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
                Hardware Reboot
              </button>
              <button
                type="button"
                onClick={() => handleAction('stop')}
                disabled={!!actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--err-bg)] text-[var(--err)] border border-[var(--err)]/25 hover:bg-[var(--err)]/20 transition-colors disabled:opacity-50"
              >
                <Square className="w-3.5 h-3.5" />
                Power Off
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => handleAction('ipmi')}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/30 hover:bg-[var(--accent)] hover:text-white transition-colors disabled:opacity-50"
          >
            <Terminal className="w-3.5 h-3.5" />
            IPMI / KVM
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
            Reinstall OS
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

      {(service.status === 'pending' || service.status === 'provisioning' || (service.order_state && service.order_state !== 'active')) && (
        <div className="rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-bright)]/30 px-5 py-4 text-xs text-[var(--fg-muted)] space-y-1">
          <div>
            <strong className="text-[var(--fg)]">Order State:</strong>{' '}
            <span className="font-mono text-[var(--fg)]">{(service.order_state || service.status).replace(/_/g, ' ')}</span>
            {' — '}Dedicated server provisioning regularly takes{' '}
            <strong>up to 7 business days</strong> after payment succeeds. We will notify you by
            email as soon as your hardware and access credentials are ready.
          </div>
          {service.order_state_note && (
            <div className="font-mono text-[11px] text-[var(--fg)]">{service.order_state_note}</div>
          )}
        </div>
      )}

      {service.cancel_at_period_end && (
        <div className="rounded-xl bg-[var(--warn-bg)] border border-[var(--warn)]/25 px-5 py-4 flex items-center gap-3 text-xs text-[var(--warn)]">
          <AlertTriangle className="w-4 h-4 text-[var(--warn)] shrink-0" />
          <span>
            Scheduled for cancellation at the end of the billing period
            {service.next_due ? ` (${new Date(service.next_due).toLocaleDateString()})` : ''}.
          </span>
        </div>
      )}

      {ipmiData && (
        <div className="rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent)]/30 p-6 space-y-4">
          <div className="text-xs font-mono text-[var(--accent-bright)]">
            IPMI / KVM Out-of-Band Session Active
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
            <div>
              <span className="text-[var(--fg-faint)] block mb-1">Endpoint</span>
              {(() => {
                const safeIpmiUrl = sanitizeSafeUrl(ipmiData.url);
                return safeIpmiUrl ? (
                  <a
                    href={safeIpmiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-bright)] underline break-all"
                  >
                    {safeIpmiUrl}
                  </a>
                ) : (
                  <span className="text-[var(--fg)]">N/A</span>
                );
              })()}
            </div>
            <div>
              <span className="text-[var(--fg-faint)] block mb-1">Username</span>
              <span className="text-[var(--fg)]">{ipmiData.username || 'admin'}</span>
            </div>
            <div>
              <span className="text-[var(--fg-faint)] block mb-1">Password</span>
              <span className="text-[var(--fg)]">{ipmiData.password || 'N/A'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Telemetry & Hardware Specs */}
      <div className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md ring-1 ring-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] overflow-hidden">
        <div className="p-6 space-y-5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">Network & Chassis</h2>
          <div className="divide-y divide-[var(--line)]">
            <div className="flex items-center justify-between gap-4 pb-3">
              <span className="text-xs text-[var(--fg-muted)]">Primary IPv4</span>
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
              <span className="text-xs text-[var(--fg-muted)]">Chassis ID</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {service.provider_resource_id || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-[var(--fg-muted)]">Facility</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.location || (specs.datacenter === 'NL' ? 'Amsterdam, NL' : 'Frankfurt (DE-FRA1)')}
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
          <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">Bare-Metal Hardware</h2>
          <div className="divide-y divide-[var(--line)]">
            <div className="flex items-center justify-between gap-4 pb-3">
              <span className="text-xs text-[var(--fg-muted)]">Processor</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.cpu || specs.server_type || 'Dedicated CPU'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-[var(--fg-muted)]">ECC Memory</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.ram || 'ECC RAM'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-[var(--fg-muted)]">Storage Array</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.disk || 'Enterprise Storage'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 pt-3">
              <span className="text-xs text-[var(--fg-muted)]">Uplink</span>
              <span className="text-xs font-mono text-[var(--fg)]">
                {specs.uplink || specs.bandwidth || '1 Gbps / 10 Gbps'}
              </span>
            </div>
          </div>
        </div>
        <ServiceBillingPanel service={service} planName={product?.name} />
      </div>

      {Array.isArray(service.config?.quote_line_items) && service.config.quote_line_items.length > 0 && (
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">
              Server Configuration & Add-ons
            </h2>
            {service.config?.raw_response?.orderId && (
              <span className="text-xs font-mono text-[var(--fg-muted)]">
                Provisioning Reference #{service.config.raw_response.orderId}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-xs">
            {service.config.quote_line_items.map((item: any, idx: number) => (
              <div
                key={`${item.group_name}-${idx}`}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-[var(--line)]"
              >
                <span className="text-[var(--fg-muted)]">{item.group_name}</span>
                <span className="font-mono text-[var(--fg)] truncate max-w-[240px]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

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
              Your dedicated server will remain active until{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.next_due ? new Date(service.next_due).toLocaleDateString() : 'period end'}
              </span>
              .
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                Keep Server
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
          aria-label="Reinstall Bare-Metal OS"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-[var(--fg)]">Reinstall Bare-Metal OS</h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This will wipe all drives on{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.hostname || service.id.slice(0, 8)}
              </span>{' '}
              and trigger an automated PXE deployment.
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
          aria-label="Decommission Immediately"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-[var(--err)]">Decommission Immediately</h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This will permanently decommission{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.hostname || service.id.slice(0, 8)}
              </span>{' '}
              and erase all storage arrays.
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
