import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Square,
  RotateCw,
  Terminal,
  Copy,
  Check,
  AlertTriangle,
  Trash2,
  Layers,
  ShieldCheck,
  ExternalLink,
  Plus,
  Save,
  Lock,
  Zap,
} from 'lucide-react';
import { api } from '../../lib/api';
import { sanitizeSafeUrl } from '../../lib/auth';
import { checkAppOnPlan } from '../../lib/ocdTiers';
import { useToast } from '../../components/Toast';
import { DomainAddonCheckoutModal } from '../../components/DomainAddonCheckoutModal';
import { OcdGlassPanel, OcdGlassPhaseNav } from '../../components/OcdLiquidGlass';

export function OdpDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState<any>(null);
  const [product, setProduct] = useState<any>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [targetNodes, setTargetNodes] = useState<any[]>([]);
  const [discoverableServers, setDiscoverableServers] = useState<any[]>([]);
  const [templateInfo, setTemplateInfo] = useState<any>(null);
  const [, setPortableBundle] = useState<any>(null);
  const [customComposeText, setCustomComposeText] = useState<string>('');
  const [detectedVars, setDetectedVars] = useState<any[]>([]);
  const [containerLogs, setContainerLogs] = useState<string>('');
  const [envRows, setEnvRows] = useState<Array<{ key: string; value: string }>>([]);
  const [savingEnv, setSavingEnv] = useState(false);
  const [pelicanInfo, setPelicanInfo] = useState<any>(null);
  const [databases, setDatabases] = useState<any[]>([]);
  const [dbHosts, setDbHosts] = useState<any[]>([]);
  const [newDbName, setNewDbName] = useState('');
  const [newDbRemote, setNewDbRemote] = useState('%');
  const [creatingDb, setCreatingDb] = useState(false);
  const [domains, setDomains] = useState<any[]>([]);
  const [domainQuota, setDomainQuota] = useState<any>(null);
  const [domainAddon, setDomainAddon] = useState<any>(null);
  const [newDomainType, setNewDomainType] = useState<'vaultscope_subdomain' | 'custom_domain'>('vaultscope_subdomain');
  const [newDomainInput, setNewDomainInput] = useState('');
  const [newDomainPort, setNewDomainPort] = useState('');
  const [addingDomain, setAddingDomain] = useState(false);
  const [verifyingDomainId, setVerifyingDomainId] = useState<string | null>(null);
  const [togglingAddon, setTogglingAddon] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'domains' | 'compose' | 'env' | 'databases' | 'logs'>('overview');
  const [showMigrateModal, setShowMigrateModal] = useState(false);
  const [migDestType, setMigDestType] = useState<'vaultscope_vps' | 'external_vps' | 'export_bundle'>('vaultscope_vps');
  const [migDestNodeId, setMigDestNodeId] = useState('');
  const [migLinkedServerId, setMigLinkedServerId] = useState('');
  const [migExternalIp, setMigExternalIp] = useState('');
  const [migrating, setMigrating] = useState(false);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showKillModal, setShowKillModal] = useState(false);
  const [showReinstallModal, setShowReinstallModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const { toast } = useToast();
  const [addonCheckoutOpen, setAddonCheckoutOpen] = useState(false);
  const [refreshingLogs, setRefreshingLogs] = useState(false);
  const runtimeTimersRef = useRef<number[]>([]);

  const encodedId = id ? encodeURIComponent(id) : '';

  const clearRuntimeTimers = useCallback(() => {
    for (const tid of runtimeTimersRef.current) {
      window.clearTimeout(tid);
    }
    runtimeTimersRef.current = [];
  }, []);

  useEffect(() => clearRuntimeTimers, [clearRuntimeTimers]);

  const refreshRuntimeStatus = useCallback(
    (targetStates?: string[]) => {
      if (!encodedId) return;
      api
        .get(`/storefront/ocd/instances/${encodedId}/pelican`)
        .then((peliData: any) => {
          if (!peliData) return;
          setPelicanInfo(peliData);
          const state =
            typeof peliData?.wings_state === 'string'
              ? peliData.wings_state.toLowerCase()
              : '';
          if (targetStates && targetStates.includes(state)) {
            clearRuntimeTimers();
          }
        })
        .catch(() => {});
    },
    [clearRuntimeTimers, encodedId],
  );

  const refreshServiceOnly = useCallback(() => {
    if (!encodedId) return;
    api
      .get(`/storefront/services/${encodedId}`)
      .then((srv) => {
        if (srv) setService(srv);
      })
      .catch(() => {});
  }, [encodedId]);

  const refreshDomainsOnly = useCallback(() => {
    if (!encodedId) return;
    api
      .get(`/storefront/ocd/domains?service_id=${encodedId}`)
      .then((domsData: any) => {
        if (!domsData) return;
        setDomains(Array.isArray(domsData?.domains) ? domsData.domains : []);
        setDomainQuota(domsData?.quota || null);
        setDomainAddon(domsData?.addon || null);
      })
      .catch(() => {});
  }, [encodedId]);

  const scheduleRuntimeRefresh = useCallback(
    (targetStates: string[]) => {
      clearRuntimeTimers();
      for (const delay of [1200, 3000, 5500, 8500, 12000, 16500, 22000]) {
        runtimeTimersRef.current.push(
          window.setTimeout(() => refreshRuntimeStatus(targetStates), delay),
        );
      }
    },
    [clearRuntimeTimers, refreshRuntimeStatus],
  );

  const handleRefreshLogs = useCallback(async () => {
    if (!encodedId || refreshingLogs) return;
    setRefreshingLogs(true);
    try {
      const logsData: any = await api.get(`/storefront/ocd/instances/${encodedId}/logs`);
      if (logsData?.logs !== undefined) setContainerLogs(logsData.logs);
    } catch {
      // ignore transient log fetch errors
    } finally {
      setRefreshingLogs(false);
    }
  }, [encodedId, refreshingLogs]);

  const loadData = useCallback(() => {
    if (!encodedId) return;
    Promise.all([
      api.get(`/storefront/services/${encodedId}`).catch(() => null),
      api.get('/storefront/catalog').catch(() => []),
      api.get('/storefront/ocd/groups').catch(() => []),
      api.get('/storefront/ocd/nodes').catch(() => ({ connected_nodes: [], discoverable_vaultscope_servers: [] })),
      api.get('/storefront/ocd/apps').catch(() => []),
      api.get(`/storefront/ocd/export?scope=app&service_id=${encodedId}`).catch(() => null),
      api.get(`/storefront/ocd/instances/${encodedId}/logs`).catch(() => null),
      api.get(`/storefront/ocd/instances/${encodedId}/pelican`).catch(() => null),
      api.get(`/storefront/ocd/instances/${encodedId}/databases`).catch(() => null),
      api.get(`/storefront/ocd/domains?service_id=${encodedId}`).catch(() => null),
    ]).then(([srv, cat, grpList, nodesData, appsList, bundleData, logsData, peliData, dbsData, domsData]: any) => {
      setService(srv);
      setPelicanInfo(peliData);
      setDatabases(Array.isArray(dbsData?.databases) ? dbsData.databases : []);
      setDbHosts(Array.isArray(dbsData?.hosts) ? dbsData.hosts : []);
      setDomains(Array.isArray(domsData?.domains) ? domsData.domains : []);
      setDomainQuota(domsData?.quota || null);
      setDomainAddon(domsData?.addon || null);
      if (srv && Array.isArray(cat)) {
        setProduct(cat.find((p: any) => p.id === (srv as any).product_id) || null);
      }
      setGroups(Array.isArray(grpList) ? grpList : []);
      const cNodes = Array.isArray(nodesData?.connected_nodes) ? nodesData.connected_nodes : [];
      const dServers = Array.isArray(nodesData?.discoverable_vaultscope_servers)
        ? nodesData.discoverable_vaultscope_servers
        : [];
      setTargetNodes(cNodes);
      setDiscoverableServers(dServers);
      if (cNodes.length > 0) setMigDestNodeId(cNodes[0].id);
      else if (dServers.length > 0) setMigLinkedServerId(dServers[0].service_id);

      if (srv && Array.isArray(appsList)) {
        const slug = srv.ocd_template_slug || srv.config?.app_slug || '';
        const matched =
          appsList.find((a: any) => a.slug === slug || (slug && (srv.name || '').toLowerCase().includes(a.slug))) ||
          appsList.find((a: any) => (srv.name || '').toLowerCase().includes(a.slug)) ||
          appsList[0] ||
          null;
        setTemplateInfo(matched);
      }

      if (srv?.config?.env && typeof srv.config.env === 'object') {
        setEnvRows(
          Object.entries(srv.config.env).map(([k, v]) => ({
            key: String(k),
            value: String(v ?? ''),
          }))
        );
      } else {
        setEnvRows([{ key: 'TZ', value: 'Europe/Berlin' }]);
      }

      setPortableBundle(bundleData);
      if (srv?.config?.custom_compose_yaml) {
        setCustomComposeText(String(srv.config.custom_compose_yaml));
      } else if (bundleData?.docker_compose_yml) {
        setCustomComposeText(String(bundleData.docker_compose_yml));
      }
      setContainerLogs(logsData?.logs || '');
      setLoading(false);
    });
  }, [encodedId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const triggerActionFeedback = (actionKey: string) => {
    setActionFeedback(actionKey);
    setTimeout(() => {
      setActionFeedback((curr) => (curr === actionKey ? null : curr));
    }, 2500);
  };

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
      } else {
        const optimisticState: Record<string, string> = {
          start: 'starting',
          restart: 'starting',
          stop: 'stopping',
          kill: 'offline',
        };
        const nextState =
          action === 'start' || action === 'restart'
            ? res?.wings_state === 'running'
              ? 'running'
              : optimisticState[action]
            : action === 'kill'
            ? res?.wings_state === 'offline'
              ? 'offline'
              : 'stopping'
            : res?.wings_state || optimisticState[action];
        if (nextState) {
          setPelicanInfo((prev: any) =>
            prev ? { ...prev, wings_state: nextState } : prev
          );
        }
        const labels: Record<string, string> = {
          start: 'Container start signal sent.',
          restart: 'Container restart signal sent.',
          stop: 'Graceful stop signal sent to container.',
          kill: 'Container force-killed immediately.',
        };
        toast(labels[action] || `Container ${action} executed.`, 'success');
        triggerActionFeedback(action);
        if (action === 'kill') {
          setShowKillModal(false);
        }
      }
      if (action !== 'console') {
        scheduleRuntimeRefresh(
          action === 'stop' || action === 'kill'
            ? ['offline', 'stopped']
            : ['running', 'active'],
        );
      }
    } catch (e: any) {
      toast(e.message || `Failed to ${action} container`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReinstall = async () => {
    if (!encodedId) return;
    setActionLoading('reinstall');
    try {
      await api.post(`/storefront/ocd/instances/${encodedId}/reinstall`);
      setShowReinstallModal(false);
      toast('Container reinstall triggered on Panel.', 'success');
      triggerActionFeedback('reinstall');
      scheduleRuntimeRefresh(['running', 'active']);
    } catch (e: any) {
      toast(e.message || 'Failed to reinstall container', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleGroupChange = async (newGroupId: string) => {
    if (!encodedId) return;
    try {
      await api.post(`/storefront/ocd/instances/${encodedId}/assign-group`, {
        group_id: newGroupId || null,
      });
      toast('OCD group assignment updated.', 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to assign group', 'error');
    }
  };

  const handleSaveEnv = async () => {
    if (!encodedId || savingEnv) return;
    setSavingEnv(true);
    try {
      const envMap: Record<string, string> = {};
      for (const r of envRows) {
        if (r.key.trim()) envMap[r.key.trim()] = r.value;
      }
      await api.put(`/storefront/ocd/instances/${encodedId}/env`, {
        env: envMap,
        ocd_template_slug: templateInfo?.slug,
        custom_compose_yaml: customComposeText.trim() || undefined,
      });
      toast('Environment variables saved & compose definition updated.', 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to update environment variables', 'error');
    } finally {
      setSavingEnv(false);
    }
  };

  const handleMigrateInstance = async () => {
    if (!service || migrating) return;
    setMigrating(true);
    try {
      const res = await api.post<{ portable_bundle: any }>('/storefront/ocd/migrate', {
        scope: 'app',
        service_ids: [service.id],
        destination_type: migDestType,
        destination_node_id: migDestNodeId || undefined,
        new_target_linked_service_id:
          migDestType === 'vaultscope_vps' && !migDestNodeId && migLinkedServerId
            ? migLinkedServerId
            : undefined,
        new_target_host_ip:
          migDestType === 'external_vps' && migExternalIp.trim()
            ? migExternalIp.trim()
            : undefined,
        include_volumes: true,
        cutover_ingress: true,
      });
      if (res?.portable_bundle) {
        setPortableBundle(res.portable_bundle);
      }
      setShowMigrateModal(false);
      setActiveTab('compose');
      toast('Application migrated & portable Docker Compose stack updated!', 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Migration failed', 'error');
    } finally {
      setMigrating(false);
    }
  };

  const handleCancel = async () => {
    if (!encodedId) return;
    setActionLoading('cancel');
    try {
      await api.post(`/storefront/services/${encodedId}/cancel`, { mode: 'period_end' });
      setShowCancelModal(false);
      setService((prev: any) => (prev ? { ...prev, cancel_at_period_end: true } : prev));
      toast('OCD service scheduled for cancellation at period end.', 'success');
      refreshServiceOnly();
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
      setService((prev: any) => (prev ? { ...prev, cancel_at_period_end: false } : prev));
      toast('Cancellation revoked.', 'success');
      refreshServiceOnly();
    } catch (e: any) {
      toast(e.message || 'Failed to revoke cancellation', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteNow = async () => {
    if (!encodedId) return;
    setActionLoading('delete');
    try {
      await api.delete(`/storefront/services/${encodedId}`);
      toast('OCD application permanently deleted.', 'success');
      navigate('/dashboard/odp');
    } catch (e: any) {
      toast(e.message || 'Failed to delete application', 'error');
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
          to="/dashboard/odp"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          One-Click Deploy (OCD)
        </Link>
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)] font-mono">
          Loading...
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)]">
        Service not found
      </div>
    );
  }

  const specs = product?.specs || {};
  const wingsState =
    typeof pelicanInfo?.wings_state === 'string'
      ? pelicanInfo.wings_state.toLowerCase()
      : undefined;
  const runtimeState =
    wingsState || (service.status === 'stopped' ? 'offline' : service.status);
  const isOffline = runtimeState === 'offline' || runtimeState === 'stopped';
  const isTransitioning = runtimeState === 'starting' || runtimeState === 'stopping';
  const isRunning = runtimeState === 'running' || runtimeState === 'active';
  const currentGroup = groups.find((g) => g.id === service.ocd_group_id);
  const currentTargetNode = targetNodes.find((n) => n.id === service.ocd_target_node_id);
  const planCompatibility = templateInfo && product ? checkAppOnPlan(templateInfo, product) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/dashboard/odp"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          One-Click Deploy (OCD)
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
            <Layers className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
            <span>OCD Group:</span>
            <select
              value={service.ocd_group_id || ''}
              onChange={(e) => handleGroupChange(e.target.value)}
              aria-label="OCD Group"
              className="rounded-lg bg-[var(--bg-card)] border border-[var(--line)] px-2.5 py-1 text-xs text-[var(--fg)]"
            >
              <option value="">Ungrouped</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.network_name})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-subtle)] text-[var(--fg-faint)] border border-[var(--line)] opacity-60 cursor-not-allowed select-none"
            title="VPS migration is currently locked"
          >
            <Lock className="w-3.5 h-3.5" />
            Migrate to VPS
          </button>
        </div>
      </div>

      <OcdGlassPanel
        material="clear"
        radius={20}
        refraction={48}
        filaments="hero"
        className="p-6 sm:p-8"
        contentClassName="flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${
                isRunning
                  ? 'bg-[var(--ok)] shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                  : isTransitioning
                  ? 'bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                  : 'bg-[var(--warn)]'
              }`}
            />
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--fg)] font-mono">
              {service.name || product?.name || `ocd-${service.id.slice(0, 8)}`}
            </h1>
            <span className="text-[11px] font-mono uppercase px-2.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
              {runtimeState}
            </span>
            {templateInfo?.spdx_license && (
              <span className="vs-tag-spdx">
                SPDX: {templateInfo.spdx_license}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            <span>{product?.name || 'One-Click Deploy Instance'}</span> ·{' '}
            <span className="font-mono text-[var(--fg-faint)]">{service.id}</span>
            {currentGroup && (
              <>
                {' '}
                · <span className="text-[var(--accent-bright)]">Group: {currentGroup.name}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOffline ? (
            <button
              type="button"
              onClick={() => handleAction('start')}
              disabled={!!actionLoading}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer ${
                actionFeedback === 'start'
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/20'
                  : 'bg-[var(--ok-bg)] text-[var(--ok)] border-[var(--ok)]/25 hover:bg-[var(--ok)]/20'
              }`}
            >
              {actionLoading === 'start' ? (
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
              ) : actionFeedback === 'start' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {actionLoading === 'start'
                ? 'Starting...'
                : actionFeedback === 'start'
                ? 'Started'
                : 'Start'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleAction('restart')}
                disabled={!!actionLoading}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer ${
                  actionFeedback === 'restart'
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/20'
                    : 'bg-[var(--bg)] border-[var(--line)] hover:border-[var(--line-bright)] text-[var(--fg)]'
                }`}
              >
                {actionFeedback === 'restart' && actionLoading !== 'restart' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                ) : (
                  <RotateCw
                    className={`w-3.5 h-3.5 ${actionLoading === 'restart' ? 'animate-spin' : ''}`}
                  />
                )}
                {actionLoading === 'restart'
                  ? 'Restarting...'
                  : actionFeedback === 'restart'
                  ? 'Restarted'
                  : 'Restart'}
              </button>
              <button
                type="button"
                onClick={() => handleAction('stop')}
                disabled={!!actionLoading}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer ${
                  actionFeedback === 'stop'
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/20'
                    : 'bg-[var(--err-bg)] text-[var(--err)] border-[var(--err)]/25 hover:bg-[var(--err)]/20'
                }`}
              >
                {actionLoading === 'stop' ? (
                  <RotateCw className="w-3.5 h-3.5 animate-spin" />
                ) : actionFeedback === 'stop' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Square className="w-3.5 h-3.5" />
                )}
                {actionLoading === 'stop'
                  ? 'Stopping...'
                  : actionFeedback === 'stop'
                  ? 'Stopped'
                  : 'Stop'}
              </button>
              <button
                type="button"
                onClick={() => setShowKillModal(true)}
                disabled={!!actionLoading}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer ${
                  actionFeedback === 'kill'
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                }`}
              >
                {actionLoading === 'kill' ? (
                  <RotateCw className="w-3.5 h-3.5 animate-spin" />
                ) : actionFeedback === 'kill' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Zap className="w-3.5 h-3.5" />
                )}
                {actionLoading === 'kill'
                  ? 'Killing...'
                  : actionFeedback === 'kill'
                  ? 'Killed'
                  : 'Kill'}
              </button>
            </>
          )}

          <a
            href={
              sanitizeSafeUrl(pelicanInfo?.panel_url, false, ['https:', 'http:']) ||
              'https://ocd.vaultscope.de'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/30 hover:bg-[var(--accent)] hover:text-white transition-all duration-150 active:scale-95"
          >
            <Terminal className="w-3.5 h-3.5" />
            Panel
            <ExternalLink className="w-3 h-3" />
          </a>

          <button
            type="button"
            onClick={() => setShowReinstallModal(true)}
            disabled={!!actionLoading}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer ${
              actionFeedback === 'reinstall'
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/20'
                : 'bg-[var(--bg)] border-[var(--line)] hover:border-[var(--line-bright)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            }`}
          >
            {actionFeedback === 'reinstall' && actionLoading !== 'reinstall' ? (
              <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
            ) : (
              <RotateCw className={`w-3.5 h-3.5 ${actionLoading === 'reinstall' ? 'animate-spin' : ''}`} />
            )}
            {actionLoading === 'reinstall'
              ? 'Reinstalling...'
              : actionFeedback === 'reinstall'
              ? 'Reinstalled'
              : 'Reinstall'}
          </button>

          {service.cancel_at_period_end ? (
            <button
              key="revoke-cancel"
              type="button"
              onClick={handleUncancel}
              disabled={!!actionLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--warn-bg)] text-[var(--warn)] border border-[var(--warn)]/25 hover:bg-[var(--warn)]/20 transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              Revoke Cancel
            </button>
          ) : (
            <button
              key="cancel-period-end"
              type="button"
              onClick={() => setShowCancelModal(true)}
              disabled={!!actionLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg)] border border-[var(--line)] hover:bg-[var(--warn-bg)] text-[var(--fg-muted)] hover:text-[var(--warn)] hover:border-[var(--warn)]/30 transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              Cancel at Period End
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg)] border border-[var(--line)] hover:bg-[var(--err-bg)] text-[var(--fg-muted)] hover:text-[var(--err)] hover:border-[var(--err)]/30 transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer"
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
            Scheduled for cancellation at the end of the current period
            {service.next_due ? ` (${new Date(service.next_due).toLocaleDateString()})` : ''}.
          </span>
        </div>
      )}

      {planCompatibility && !planCompatibility.compatible && planCompatibility.warning && (
        <div
          role="alert"
          className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-5 py-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>{planCompatibility.warning}</span>
        </div>
      )}

      {/* Optical Segmented Navigation Tabs */}
      <div className="overflow-x-auto pb-1">
        <OcdGlassPhaseNav
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as typeof activeTab)}
          material="regular"
          items={[
            { value: 'overview', label: 'Overview & Runtime' },
            { value: 'domains', label: `Domains & Routing (${domains.length})` },
            { value: 'compose', label: 'Portable Docker Compose & Migration' },
            { value: 'env', label: 'Environment Variables (.env)' },
            { value: 'databases', label: `Pelican Databases (${databases.length})` },
            { value: 'logs', label: 'Container Logs' },
          ]}
        />
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md border border-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] overflow-hidden">
            <div className="p-6 space-y-5">
              <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">
                Endpoint & Identifiers
              </h2>
              <div className="divide-y divide-[var(--line)]">
                <div className="flex items-center justify-between gap-4 pb-3">
                  <span className="text-xs text-[var(--fg-muted)]">Application Endpoint</span>
                  <div className="flex items-center gap-1.5 font-mono text-sm text-[var(--fg)]">
                    <span>{service.hostname || service.ip || 'Unassigned'}</span>
                    {(service.hostname || service.ip) && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(service.hostname || service.ip, 'endpoint')}
                        aria-label="Copy application endpoint"
                        className="p-1 rounded-md text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors"
                      >
                        {copied === 'endpoint' ? (
                          <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-[var(--fg-muted)]">Service ID</span>
                  <span className="text-xs font-mono text-[var(--fg)]">{service.id}</span>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-[var(--fg-muted)]">Container ID</span>
                  <span className="text-xs font-mono text-[var(--fg)]">
                    {service.provider_resource_id || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-[var(--fg-muted)]">Execution Host</span>
                  <span className="text-xs font-mono text-[var(--fg)]">
                    {currentTargetNode
                      ? `${currentTargetNode.name} (${currentTargetNode.host_ip})`
                      : 'VaultScope Managed OCD Cloud'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 pt-3">
                  <span className="text-xs text-[var(--fg-muted)]">Region</span>
                  <span className="text-xs font-mono text-[var(--fg)]">
                    {specs.location || 'Frankfurt (DE-FRA1)'}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">
                Runtime Environment
              </h2>
              <div className="divide-y divide-[var(--line)]">
                <div className="flex items-center justify-between gap-4 pb-3">
                  <span className="text-xs text-[var(--fg-muted)]">Engine</span>
                  <span className="text-xs font-mono text-[var(--fg)]">
                    {specs.runtime || 'Pelican Panel (ocd.vaultscope.de)'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-[var(--fg-muted)]">OCD Network</span>
                  <span className="text-xs font-mono text-[var(--fg)]">
                    {currentGroup ? currentGroup.network_name : 'vs_ocd_default (Isolated Bridge)'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-[var(--fg-muted)]">CPU / Memory</span>
                  <span className="text-xs font-mono text-[var(--fg)]">
                    {specs.cpu || 'Shared vCPU'} · {specs.ram || 'Shared RAM'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-[var(--fg-muted)]">Persistent Volume</span>
                  <span className="text-xs font-mono text-[var(--fg)]">
                    {specs.disk || 'Enterprise HDD Persistent Volume'}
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
          </div>

          {/* Open-Source License & AGPLv3 Section 13 Disclosure Box */}
          {templateInfo && (
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[var(--accent-bright)] mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[var(--fg)]">
                    Open-Source License Compliance ({templateInfo.spdx_license})
                  </div>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Image: <code className="font-mono">{templateInfo.image_repo}:{templateInfo.default_tag}</code>. Unmodified upstream container image & source repository disclosed in accordance with open-source and AGPLv3 Section 13 requirements.
                  </p>
                </div>
              </div>
              {sanitizeSafeUrl(templateInfo.source_code_url, false, ['https:', 'http:']) && (
                <a
                  href={sanitizeSafeUrl(templateInfo.source_code_url, false, ['https:', 'http:']) || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] shrink-0"
                >
                  Upstream Source <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'domains' && (
        <div className="space-y-6">
          {/* Account Quota & €1.99/mo Account-Level Domain Add-On Card */}
          <OcdGlassPanel
            className="p-6"
            contentClassName="space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-sm font-semibold text-[var(--fg)]">
                    Subdomain &amp; Custom Domain Routing (Account-Wide Quota)
                  </h2>
                  {domainAddon?.active ? (
                    <span className="vs-tag-beta">
                      Account Add-On Active (€1.99 / mo)
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)] border border-[var(--line)]">
                      Free Base Quota (1 Subdomain / OCD)
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--fg-muted)]">
                  Every OCD instance includes <strong>1 free VaultScope subdomain</strong> (<code>*.vaultscope.dev</code>) auto-created in Cloudflare DNS. When routing your own custom domains (via the €1.99/mo Account Add-On), each added domain or subdomain requires its own DNS record verification setup so subdomains are never auto-created on your custom domain.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {domainAddon?.active ? (
                  domainAddon?.subscription?.cancel_at_period_end ? (
                    <button
                      type="button"
                      disabled={togglingAddon}
                      onClick={async () => {
                        setTogglingAddon(true);
                        try {
                          await api.post('/storefront/ocd/domains/addon', {});
                          toast('Account Domain Add-On reactivated.', 'success');
                          loadData();
                        } catch (e: any) {
                          toast(e.message || 'Failed to reactivate add-on', 'error');
                        } finally {
                          setTogglingAddon(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-white cursor-pointer disabled:opacity-50"
                    >
                      {togglingAddon ? 'Updating...' : 'Resume Account Add-On (€1.99/mo)'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={togglingAddon}
                      onClick={async () => {
                        setTogglingAddon(true);
                        try {
                          await api.delete('/storefront/ocd/domains/addon');
                          toast('Account Domain Add-On scheduled for cancellation at period end.', 'success');
                          loadData();
                        } catch (e: any) {
                          toast(e.message || 'Failed to cancel add-on', 'error');
                        } finally {
                          setTogglingAddon(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--warn)] hover:border-[var(--warn)]/40 cursor-pointer disabled:opacity-50"
                    >
                      {togglingAddon ? 'Canceling...' : 'Cancel Add-On at Period End'}
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    disabled={togglingAddon}
                    onClick={() => setAddonCheckoutOpen(true)}
                    className="vs-btn-primary px-4 py-2 text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Unlock Custom Domains + 5 Subdomains (€1.99 / mo per Account)
                  </button>
                )}
              </div>
            </div>
            <DomainAddonCheckoutModal
              open={addonCheckoutOpen}
              onClose={() => setAddonCheckoutOpen(false)}
              onActivated={(msg) => {
                toast(
                  msg || 'Account Domain Add-On (€1.99/mo per Account) activated!',
                  'success'
                );
                loadData();
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] space-y-1">
                <div className="text-[11px] font-mono uppercase text-[var(--fg-faint)]">
                  VaultScope Subdomains (*.vaultscope.dev)
                </div>
                <div className="text-lg font-semibold font-mono text-[var(--fg)]">
                  {domainQuota?.used_subdomains ?? 0} / {domainQuota?.total_subdomain_limit ?? 1}
                </div>
                <div className="text-xs text-[var(--fg-muted)]">
                  {domainQuota?.free_subdomains_included ?? 1} free (1 per OCD)
                  {domainAddon?.active ? ' + 5 from Account Add-On' : ''}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] space-y-1">
                <div className="text-[11px] font-mono uppercase text-[var(--fg-faint)]">
                  Own Custom Domains (DNS Verified)
                </div>
                <div className="text-lg font-semibold font-mono text-[var(--fg)]">
                  {domainAddon?.active
                    ? `${domainQuota?.used_custom_domains ?? 0} / Unlimited`
                    : 'Locked (0)'}
                </div>
                <div className="text-xs text-[var(--fg-muted)]">
                  {domainAddon?.active
                    ? 'Unlimited custom domain slots active on your account'
                    : 'Included in the €1.99/mo Account Add-On'}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] space-y-1">
                <div className="text-[11px] font-mono uppercase text-[var(--fg-faint)]">
                  Optional Account Add-On
                </div>
                <div className="text-lg font-semibold font-mono text-[var(--accent-bright)]">
                  €1.99 / Month
                </div>
                <div className="text-xs text-[var(--fg-muted)]">
                  Billed <strong>per Account</strong> (not per Service) · Unlimited custom domains + 5 VaultScope subdomains
                </div>
              </div>
            </div>
          </OcdGlassPanel>

          {/* Subdomain & Custom Domain Setup Form */}
          <div className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md border border-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--fg)]">
                Add VaultScope Subdomain (Auto-Created in Cloudflare) or Route Own Custom Domain
              </h3>
              <p className="text-xs text-[var(--fg-muted)]">
                VaultScope subdomains (<code>*.vaultscope.dev</code>) are automatically created in Cloudflare DNS. For your own custom domains, each added domain or subdomain requires the same DNS record verification setup (`TXT` + `CNAME`) so it doesn&apos;t auto-create wildcard subdomains on your domain.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setNewDomainType('vaultscope_subdomain')}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  newDomainType === 'vaultscope_subdomain'
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                }`}
              >
                VaultScope Subdomain (<code>&lt;name&gt;.vaultscope.dev</code>)
              </button>
              <button
                type="button"
                onClick={() => setNewDomainType('custom_domain')}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  newDomainType === 'custom_domain'
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                }`}
              >
                Route Own Custom Domain (Unlimited Slots · DNS Verification)
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1 flex items-center rounded-lg bg-[var(--bg)] border border-[var(--line)] overflow-hidden">
                <input
                  type="text"
                  value={newDomainInput}
                  onChange={(e) => setNewDomainInput(e.target.value)}
                  placeholder={
                    newDomainType === 'vaultscope_subdomain'
                      ? 'Subdomain prefix (e.g. my-cloud)'
                      : 'Full custom domain (e.g. cloud.yourdomain.com)'
                  }
                  className="flex-1 bg-transparent px-3 py-2 text-xs font-mono text-[var(--fg)] focus:outline-none"
                />
                {newDomainType === 'vaultscope_subdomain' && (
                  <span className="px-3 py-2 text-xs font-mono text-[var(--fg-muted)] bg-[var(--bg-subtle)] border-l border-[var(--line)]">
                    .vaultscope.dev
                  </span>
                )}
              </div>

              <input
                type="number"
                value={newDomainPort}
                onChange={(e) => setNewDomainPort(e.target.value)}
                placeholder="Target Port (auto)"
                min={1}
                max={65535}
                className="w-full sm:w-40 rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)]"
              />

              <button
                type="button"
                disabled={addingDomain || !newDomainInput.trim()}
                onClick={async () => {
                  if (!service || !newDomainInput.trim() || addingDomain) return;
                  setAddingDomain(true);
                  try {
                    const parsedPort = newDomainPort.trim()
                      ? parseInt(newDomainPort.trim(), 10)
                      : undefined;
                    await api.post('/storefront/ocd/domains', {
                      service_id: service.id,
                      domain_type: newDomainType,
                      domain: newDomainInput.trim(),
                      target_port: Number.isFinite(parsedPort) ? parsedPort : undefined,
                    });
                    setNewDomainInput('');
                    setNewDomainPort('');
                    toast(
                      'Domain setup created! Review the verification record below and click "Verify & Activate Route" to enable routing.',
                      'success'
                    );
                    refreshDomainsOnly();
                    refreshServiceOnly();
                  } catch (e: any) {
                    toast(e.message || 'Failed to add domain route', 'error');
                  } finally {
                    setAddingDomain(false);
                  }
                }}
                className="vs-btn-primary px-4 py-2 text-xs font-medium cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {addingDomain ? 'Adding...' : 'Add Domain Setup'}
              </button>
            </div>
          </div>

          {/* Configured Domains & DNS Verification Table */}
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[var(--fg)]">
              Configured Subdomains &amp; Custom Domains for This Instance ({domains.length})
            </h3>

            {domains.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--fg-muted)] border border-dashed border-[var(--line)] rounded-xl">
                No VaultScope subdomain or custom domain configured for this OCD instance yet. Add one above to set up routing.
              </div>
            ) : (
              <div className="divide-y divide-[var(--line)] border border-[var(--line)] rounded-xl overflow-hidden">
                {domains.map((dom: any) => (
                  <div key={dom.id} className="p-4 bg-[var(--bg)] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-[var(--fg)]">
                            {dom.domain}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)] border border-[var(--line)]">
                            {dom.domain_type === 'vaultscope_subdomain'
                              ? 'VaultScope Subdomain'
                              : 'Custom Domain'}
                          </span>
                          {dom.dns_verified ? (
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok)]">
                              Verified &amp; Active
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn)]">
                              Pending Setup Verification
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-[var(--fg-muted)]">
                          Target Route: <span className="text-[var(--fg)]">{dom.routing_target}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={verifyingDomainId === dom.id}
                          onClick={async () => {
                            setVerifyingDomainId(dom.id);
                            try {
                              const res: any = await api.post(
                                `/storefront/ocd/domains/${dom.id}/verify`,
                                { set_as_primary_hostname: true }
                              );
                              if (res?.verified) {
                                toast(res.message || `Domain ${dom.domain} verified & activated!`, 'success');
                              } else {
                                toast(
                                  res?.message ||
                                    `DNS records for ${dom.domain} not detected yet. Check the required TXT and CNAME records below.`,
                                  'error'
                                );
                              }
                              refreshDomainsOnly();
                              refreshServiceOnly();
                            } catch (e: any) {
                              toast(e.message || 'Verification check failed', 'error');
                            } finally {
                              setVerifyingDomainId(null);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/30 hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {verifyingDomainId === dom.id
                            ? 'Verifying...'
                            : dom.dns_verified
                            ? 'Re-Verify Route'
                            : 'Verify & Activate Route'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.delete(`/storefront/ocd/domains/${dom.id}`);
                              toast(`Removed ${dom.domain}.`, 'success');
                              refreshDomainsOnly();
                              refreshServiceOnly();
                            } catch (e: any) {
                              toast(e.message || 'Failed to delete domain', 'error');
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-faint)] hover:text-[var(--err)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Explicit Setup & DNS Verification Instructions */}
                    <div className="p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--line)] text-xs font-mono space-y-1.5">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--fg-faint)]">
                        {dom.domain_type === 'vaultscope_subdomain'
                          ? 'Subdomain Route Verification Record'
                          : 'Required DNS Records for Custom Domain Verification'}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[var(--fg-muted)]">
                          {dom.verification_record_type}:{' '}
                          <span className="text-[var(--fg)]">{dom.verification_record_name}</span>
                        </span>
                        <span className="text-[var(--accent-bright)] break-all">
                          {dom.verification_record_value}
                        </span>
                      </div>
                      {dom.domain_type === 'custom_domain' && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--line)]">
                          <span className="text-[var(--fg-muted)]">
                            CNAME: <span className="text-[var(--fg)]">{dom.domain}</span>
                          </span>
                          <span className="text-[var(--accent-bright)]">fsn1.vaultscope.dev</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'compose' && (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">
                Interactive Docker Compose v2 Editor & Auto-Variable Detector
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Edit your <code>docker-compose.yml</code> directly, click <strong>Auto-Detect Variables</strong> to extract <code>{'${VAR}'}</code> & <code>environment:</code> keys into your <code>.env</code> tab, or migrate to any VPS.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res: any = await api.post('/storefront/ocd/parse-compose', {
                      yaml: customComposeText,
                    });
                    if (res && Array.isArray(res.detected_variables)) {
                      setDetectedVars(res.detected_variables);
                      const existingKeys = new Set(envRows.map((r) => r.key));
                      const merged = [...envRows];
                      for (const v of res.detected_variables) {
                        if (!existingKeys.has(v.key)) {
                          merged.push({ key: v.key, value: v.default_value || '' });
                        }
                      }
                      setEnvRows(merged);
                      toast(
                        `Auto-detected ${res.detected_variables.length} variable(s) across ${res.services?.length || 0} service(s) and synced to .env tab!`,
                        'success'
                      );
                    }
                  } catch (e: any) {
                    toast(e.message || 'Failed to parse compose YAML', 'error');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-[var(--accent)]/40 bg-[var(--accent-subtle)] text-[var(--accent-bright)] hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
              >
                Auto-Detect Variables
              </button>
              <button
                type="button"
                onClick={handleSaveEnv}
                disabled={savingEnv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg)] hover:border-[var(--line-strong)] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {savingEnv ? 'Saving...' : 'Save YAML'}
              </button>
              <button
                type="button"
                onClick={() => copyToClipboard(customComposeText, 'compose')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {copied === 'compose' ? <Check className="w-3.5 h-3.5 text-[var(--ok)]" /> : <Copy className="w-3.5 h-3.5" />}
                Copy
              </button>
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--fg-faint)] opacity-60 cursor-not-allowed select-none"
                title="VPS migration is currently locked"
              >
                <Lock className="w-3.5 h-3.5" />
                Migrate to VPS
              </button>
            </div>
          </div>

          {detectedVars.length > 0 && (
            <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--line)] flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[11px] font-mono text-[var(--fg-faint)]">
                Auto-Detected Variables:
              </span>
              {detectedVars.map((v) => (
                <span
                  key={v.key}
                  className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--line)] font-mono text-[11px] text-[var(--accent-bright)]"
                >
                  {v.key}
                  {v.default_value ? `=${v.default_value}` : ''}
                </span>
              ))}
            </div>
          )}

          <textarea
            rows={16}
            value={customComposeText}
            onChange={(e) => setCustomComposeText(e.target.value)}
            spellCheck={false}
            className="w-full p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] font-mono text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] leading-relaxed"
          />
        </div>
      )}

      {activeTab === 'env' && (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">Container Environment Variables (.env)</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Variables are injected into the container and included when migrating to your VPS.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEnvRows([...envRows, { key: '', value: '' }])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variable
              </button>
              <button
                type="button"
                onClick={handleSaveEnv}
                disabled={savingEnv}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-white cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" /> {savingEnv ? 'Saving...' : 'Save & Apply'}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {envRows.map((row, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={row.key}
                  onChange={(e) =>
                    setEnvRows(envRows.map((r, i) => (i === idx ? { ...r, key: e.target.value } : r)))
                  }
                  placeholder="ENV_KEY"
                  className="w-1/3 rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)]"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) =>
                    setEnvRows(envRows.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)))
                  }
                  placeholder="Value"
                  className="flex-1 rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)]"
                />
                <button
                  type="button"
                  onClick={() => setEnvRows(envRows.filter((_, i) => i !== idx))}
                  className="px-2.5 rounded-lg border border-[var(--line)] text-[var(--fg-faint)] hover:text-[var(--err)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'databases' && (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">
                Pelican Managed Container Databases (<code>ocd.vaultscope.de</code>)
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Provision and manage MySQL/MariaDB/PostgreSQL databases attached to this Pelican server via <code>/api/application/servers/&#123;server&#125;/databases</code>.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)]">
            <input
              type="text"
              value={newDbName}
              onChange={(e) => setNewDbName(e.target.value)}
              placeholder="Database name (e.g. app_prod)"
              maxLength={48}
              disabled={Boolean(pelicanInfo?.pelican_configured && dbHosts.length === 0)}
              className="flex-1 rounded-lg bg-[var(--bg-card)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)] disabled:opacity-50"
            />
            <input
              type="text"
              value={newDbRemote}
              onChange={(e) => setNewDbRemote(e.target.value)}
              placeholder="Allowed remote (default: %)"
              maxLength={15}
              disabled={Boolean(pelicanInfo?.pelican_configured && dbHosts.length === 0)}
              className="w-full sm:w-44 rounded-lg bg-[var(--bg-card)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)] disabled:opacity-50"
            />
            <button
              type="button"
              disabled={
                creatingDb ||
                !newDbName.trim() ||
                Boolean(pelicanInfo?.pelican_configured && dbHosts.length === 0)
              }
              onClick={async () => {
                if (!encodedId || !newDbName.trim()) return;
                setCreatingDb(true);
                try {
                  await api.post(`/storefront/ocd/instances/${encodedId}/databases`, {
                    database: newDbName.trim(),
                    remote: newDbRemote.trim() || '%',
                    host: dbHosts[0]?.id || 1,
                  });
                  setNewDbName('');
                  toast('Pelican database provisioned.', 'success');
                  loadData();
                } catch (e: any) {
                  toast(e.message || 'Failed to create database', 'error');
                } finally {
                  setCreatingDb(false);
                }
              }}
              className="vs-btn-primary px-4 py-2 text-xs font-medium disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {creatingDb ? 'Creating...' : 'Create Database'}
            </button>
          </div>

          {pelicanInfo?.pelican_configured && dbHosts.length === 0 && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              No shared Pelican database host is attached to this node yet. Deploy a dedicated <strong>PostgreSQL</strong> or <strong>MariaDB</strong> container from the OCD App Store and link both apps via an <strong>OCD Group</strong>.
            </div>
          )}

          {databases.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--fg-muted)] border border-dashed border-[var(--line)] rounded-xl">
              No Pelican databases created for this server yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)] border border-[var(--line)] rounded-xl overflow-hidden">
              {databases.map((db: any) => (
                <div
                  key={db.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--bg)]"
                >
                  <div className="space-y-1 font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--fg)]">{db.database}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
                        Host #{db.host}
                      </span>
                    </div>
                    <div className="text-[var(--fg-muted)]">
                      User: <span className="text-[var(--fg)]">{db.username}</span> · Remote:{' '}
                      <span className="text-[var(--fg)]">{db.remote}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.post(
                            `/storefront/ocd/instances/${encodedId}/databases/${db.id}/reset-password`
                          );
                          toast('Database password rotated in Pelican Panel.', 'success');
                        } catch (e: any) {
                          toast(e.message || 'Failed to rotate password', 'error');
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      Rotate Password
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.delete(
                            `/storefront/ocd/instances/${encodedId}/databases/${db.id}`
                          );
                          toast('Database deleted.', 'success');
                          loadData();
                        } catch (e: any) {
                          toast(e.message || 'Failed to delete database', 'error');
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-faint)] hover:text-[var(--err)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[var(--fg)]">Container Runtime Output</h2>
            <button
              type="button"
              onClick={handleRefreshLogs}
              disabled={refreshingLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--line-strong)] text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${refreshingLogs ? 'animate-spin' : ''}`} />
              {refreshingLogs ? 'Refreshing...' : 'Refresh Logs'}
            </button>
          </div>
          <pre className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] font-mono text-xs text-[var(--fg-muted)] overflow-x-auto">
            {containerLogs || '[system] Container running normally.'}
          </pre>
        </div>
      )}

      {/* Migrate Single OCD Instance Modal */}
      {showMigrateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Migrate Application to VPS"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-lg p-5 sm:p-6 space-y-4">
            <div className="rounded-lg border border-[var(--line)] bg-[var(--bg-elevated)] p-4">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--fg)]">
                  Migrate {service.name || 'OCD Application'} to VPS
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Transfer this container, its environment configuration, and persistent volumes to any VaultScope VPS or external Linux VPS.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'vaultscope_vps', label: 'VaultScope VPS' },
                { id: 'external_vps', label: 'External VPS (SSH)' },
                { id: 'export_bundle', label: 'Export Bundle' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMigDestType(opt.id as any)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    migDestType === opt.id
                      ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                      : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {migDestType === 'vaultscope_vps' && (
              <div>
                {targetNodes.length > 0 ? (
                  <select
                    value={migDestNodeId}
                    onChange={(e) => setMigDestNodeId(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-xs text-[var(--fg)]"
                  >
                    {targetNodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name} ({n.host_ip})
                      </option>
                    ))}
                  </select>
                ) : discoverableServers.length > 0 ? (
                  <select
                    value={migLinkedServerId}
                    onChange={(e) => setMigLinkedServerId(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-xs text-[var(--fg)]"
                  >
                    {discoverableServers.map((s) => (
                      <option key={s.service_id} value={s.service_id}>
                        {s.name} ({s.ip || s.hostname})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-xs text-[var(--fg-muted)]">
                    No active VaultScope VPS found. Choose <strong>External VPS (SSH)</strong> or <strong>Export Bundle</strong>.
                  </div>
                )}
              </div>
            )}

            {migDestType === 'external_vps' && (
              <div>
                <label className="block text-xs text-[var(--fg-muted)] mb-1">
                  Target VPS IPv4 / Hostname
                </label>
                <input
                  type="text"
                  value={migExternalIp}
                  onChange={(e) => setMigExternalIp(e.target.value)}
                  placeholder="203.0.113.55"
                  className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)]"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMigrateModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleMigrateInstance}
                disabled={migrating}
                className="vs-btn-primary px-4 py-2 text-xs disabled:opacity-50"
              >
                {migrating ? 'Migrating...' : 'Confirm Migration'}
              </button>
            </div>
          </div>
        </div>
      )}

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
              Your application will stay online until{' '}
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

      {showKillModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kill Container"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-md p-6 space-y-4">
            <div className="flex items-center gap-2 text-rose-400">
              <Zap className="w-4 h-4" />
              <h3 className="text-base font-semibold">Kill Container Immediately</h3>
            </div>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This sends an immediate force-kill (<span className="font-mono text-[var(--fg)]">SIGKILL</span>) signal to{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.name || service.hostname || service.id.slice(0, 8)}
              </span>{' '}
              without waiting for graceful shutdown. Unsaved in-memory state or open database transactions may be lost.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowKillModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleAction('kill')}
                disabled={actionLoading === 'kill'}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-rose-500 text-white hover:bg-rose-400 transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading === 'kill' ? 'Killing...' : 'Kill Immediately'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showReinstallModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reinstall Container"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-amber-700 dark:text-amber-300">Reinstall Container</h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This will re-run the Pelican installation script for{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.name || service.hostname || service.id.slice(0, 8)}
              </span>{' '}
              and restart the container runtime. Existing configuration files managed by the installer may be overwritten.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReinstallModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReinstall}
                disabled={actionLoading === 'reinstall'}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-amber-500 text-black hover:bg-amber-400 transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer"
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
          aria-label="Delete Application"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-[var(--err)]">Delete Application</h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This will permanently remove{' '}
              <span className="text-[var(--fg)] font-mono">
                {service.hostname || service.id.slice(0, 8)}
              </span>{' '}
              and all container volumes.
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
export default OdpDetail;
