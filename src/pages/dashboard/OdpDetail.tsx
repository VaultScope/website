import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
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
import { ocdPanelLoginUrl } from '../../lib/ocdPanel';
import { checkAppOnPlan } from '../../lib/ocdTiers';
import { classifyService } from '../../lib/serviceKind';
import { useToast } from '../../components/Toast';
import { DomainManager } from '../../components/DomainManager';
import { AppVersionCard } from '../../components/AppVersionCard';
import { GameConnectCard } from '../../components/GameOrder';
import { ServiceName } from '../../components/ServiceName';
import { GameIcon } from '../../components/GameIcon';
import { gameFromSlug } from '../../lib/gameServers';
import { OcdGlassPanel, OcdGlassPhaseNav } from '../../components/OcdLiquidGlass';

export function OdpDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState<any>(null);
  const [product, setProduct] = useState<any>(null);
  const location = useLocation();
  // This page manages OCD apps and game servers. Game servers are listed under /dashboard/games.
  const onGamesRoute = /^(\/de)?\/dashboard\/games(\/|$)/.test(location.pathname);
  const isGameServer = service ? classifyService(service, product) === 'game' : onGamesRoute;
  const listPath = isGameServer ? '/dashboard/games' : '/dashboard/odp';
  const listLabel = isGameServer ? 'Game Servers' : 'One-Click Deploy (OCD)';
  useEffect(() => {
    if (!service?.id || isGameServer === onGamesRoute) return;
    navigate(`${isGameServer ? '/dashboard/games' : '/dashboard/odp'}/${encodeURIComponent(service.id)}`, { replace: true });
  }, [service?.id, isGameServer, onGamesRoute, navigate]);
  const [groups, setGroups] = useState<any[]>([]);
  const [targetNodes, setTargetNodes] = useState<any[]>([]);
  const [templateInfo, setTemplateInfo] = useState<any>(null);
  const [, setPortableBundle] = useState<any>(null);
  const [customComposeText, setCustomComposeText] = useState<string>('');
  const [detectedVars, setDetectedVars] = useState<any[]>([]);
  const [containerLogs, setContainerLogs] = useState<string>('');
  const [logsSource, setLogsSource] = useState<string>('');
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
  const [activeTab, setActiveTab] = useState<'overview' | 'domains' | 'compose' | 'env' | 'databases' | 'logs'>('overview');
  const [showMigrateModal, setShowMigrateModal] = useState(false);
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
      setLogsSource(logsData?.source || '');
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
      api.get('/storefront/ocd/games').catch(() => []),
    ]).then(([srv, cat, grpList, nodesData, appsListRaw, bundleData, logsData, peliData, dbsData, domsData, gamesList]: any) => {
      // Game servers aren't in the app store list; match them against the games instead.
      const isGame = String(srv?.product_category || '').toLowerCase() === 'gameserver';
      const appsList = isGame ? (Array.isArray(gamesList) ? gamesList : []) : appsListRaw;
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
      setTargetNodes(cNodes);

      if (srv && Array.isArray(appsList)) {
        const slug = srv.ocd_template_slug || srv.config?.app_slug || '';
        const matched =
          appsList.find((a: any) => a.slug === slug || (slug && (srv.name || '').toLowerCase().includes(a.slug))) ||
          appsList.find((a: any) => (srv.name || '').toLowerCase().includes(a.slug)) ||
          (isGame ? null : appsList[0]) ||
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
      setLogsSource(logsData?.source || '');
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
        destination_type: 'export_bundle',
        include_volumes: true,
      });
      if (res?.portable_bundle) {
        setPortableBundle(res.portable_bundle);
      }
      setShowMigrateModal(false);
      setActiveTab('compose');
      toast('Portable bundle generated. Download it and run restore.sh on your server.', 'success');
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
      toast(isGameServer ? 'Game server permanently deleted.' : 'OCD application permanently deleted.', 'success');
      navigate(listPath);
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
          to={listPath}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {listLabel}
        </Link>
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)] font-mono">
          Loading...
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)]">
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
  const eggVariables: Array<{
    env_variable: string;
    name: string;
    editable: boolean;
    secret: boolean;
    value: string | null;
    value_set: boolean;
  }> | null = Array.isArray(pelicanInfo?.egg_variables) ? pelicanInfo.egg_variables : null;
  const planCompatibility = templateInfo && product ? checkAppOnPlan(templateInfo, product) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to={listPath}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {listLabel}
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
            {isGameServer && (
              <GameIcon game={templateInfo?.game?.game || gameFromSlug(service.ocd_template_slug)} size="md" />
            )}
            <ServiceName
              serviceId={service.id}
              name={service.name}
              fallback={product?.name || `ocd-${service.id.slice(0, 8)}`}
              canRename={service.status !== 'terminated'}
              onRenamed={(name) => setService((prev: any) => ({ ...prev, name }))}
              className="font-mono"
            />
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
            href={ocdPanelLoginUrl(pelicanInfo?.panel_url)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/30 hover:bg-[var(--accent)] hover:text-white transition-all duration-150 active:scale-95"
          >
            <Terminal className="w-3.5 h-3.5" />
            View in OCD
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
            { value: 'domains', label: `Addresses (${domains.length})` },
            { value: 'compose', label: 'Portable Docker Compose & Migration' },
            { value: 'env', label: 'Environment Variables (.env)' },
            { value: 'databases', label: `Databases (${databases.length})` },
            { value: 'logs', label: 'Container Logs' },
          ]}
        />
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {String(service?.product_category || '').toLowerCase() === 'gameserver' && (
            <GameConnectCard serviceId={service.id} hostname={service.hostname} srv={templateInfo?.game?.srv} />
          )}
          {pelicanInfo?.pelican_server_id && (
            <AppVersionCard serviceId={service.id} running={pelicanInfo?.wings_state === 'running'} />
          )}
          <div className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md ring-1 ring-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] overflow-hidden">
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
                    {specs.runtime || 'OCD Panel (ocd.vaultscope.de)'}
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
            <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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

      {activeTab === 'domains' && service && (
        <DomainManager
          serviceId={service.id}
          hostname={service.hostname}
          isGame={isGameServer}
          gameIp={isGameServer ? String(service.ip || '').split(':')[0] || null : null}
          gamePort={isGameServer ? Number(String(service.ip || '').split(':')[1]) || null : null}
          srvService={templateInfo?.game?.srv ?? null}
          domains={domains}
          quota={domainQuota}
          addon={domainAddon}
          onChanged={() => {
            refreshDomainsOnly();
            refreshServiceOnly();
          }}
        />
      )}

      {activeTab === 'compose' && (
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-6 space-y-4">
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
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">Container Environment Variables (.env)</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Settings are applied to the container when the app reads them, and included in the portable bundle.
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

          {Array.isArray(eggVariables) && (
            <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--line)] space-y-1.5 text-xs">
              <div className="font-medium text-[var(--fg)]">Settings this app reads</div>
              {eggVariables.length === 0 ? (
                <p className="text-[var(--fg-muted)]">
                  This app doesn't read any custom settings. Variables you add below are saved for the portable bundle but are not passed to the running container.
                </p>
              ) : (
                <ul className="space-y-1">
                  {eggVariables.map((v) => (
                    <li key={v.env_variable} className="flex flex-wrap items-baseline gap-x-2">
                      <code className="font-mono text-[var(--fg)]">{v.env_variable}</code>
                      <span className="text-[var(--fg-muted)]">{v.name}</span>
                      {!v.editable && (
                        <span className="text-[10px] font-mono px-1.5 rounded border border-[var(--line)] text-[var(--fg-faint)]">
                          read-only
                        </span>
                      )}
                      {v.secret ? (
                        <span className="text-[var(--fg-faint)]">{v.value_set ? '(set)' : '(not set)'}</span>
                      ) : (
                        v.value && <span className="font-mono text-[var(--fg-faint)] break-all">= {v.value}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="space-y-2">
            {envRows.map((row, idx) => (
              <div key={idx} className="flex gap-2 items-center">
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
                {Array.isArray(eggVariables) &&
                  row.key.trim() !== '' &&
                  !eggVariables.some((v) => v.env_variable === row.key.trim()) && (
                    <span
                      className="shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn)]"
                      title="This app doesn't read this setting, so it is not passed to the running container."
                    >
                      not applied
                    </span>
                  )}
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
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">
                Managed Databases (<code>ocd.vaultscope.de</code>)
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Provision and manage MySQL/MariaDB/PostgreSQL databases attached to this server.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-xl bg-[var(--bg)] ring-1 ring-[var(--line)]">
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
                  toast('Database created.', 'success');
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
              No shared database host is attached to this node yet. Deploy a dedicated <strong>PostgreSQL</strong> or <strong>MariaDB</strong> container from the OCD App Store and link both apps via an <strong>OCD Group</strong>.
            </div>
          )}

          {databases.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--fg-muted)] border border-dashed border-[var(--line)] rounded-xl">
              No databases created for this server yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)] ring-1 ring-[var(--line)] rounded-xl overflow-hidden">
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
                          toast('Database password rotated.', 'success');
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
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-6 space-y-3">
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
          {/* Local development only: the API's debug builds send made-up lines (source "sample")
              when no panel is configured. Vite drops this block from production builds. */}
          {import.meta.env.DEV && logsSource === 'sample' && (
            <p className="rounded-lg bg-[var(--warn-bg)] px-3 py-2 text-xs text-[var(--warn)]">
              Sample output for local development. No panel is configured, so these lines are made up; production shows the container&apos;s real output.
            </p>
          )}
          <pre className="p-4 rounded-xl bg-[var(--bg)] ring-1 ring-[var(--line)] font-mono text-xs text-[var(--fg-muted)] overflow-x-auto">
            {containerLogs || 'No output from the container yet. If it was just created or restarted, refresh in a moment.'}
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
                  Generate a portable Docker Compose bundle for this app. Nothing is copied or moved: download the bundle and run its restore.sh on your server. Direct migration to a VPS is coming later.
                </p>
              </div>
            </div>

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
                {migrating ? 'Generating...' : 'Generate bundle'}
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
              This will re-run the installation script for{' '}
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
