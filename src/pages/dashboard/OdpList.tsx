import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  ArrowUpRight,
  Cpu,
  Layers,
  Server,
  Download,
  Play,
  Square,
  RotateCw,
  Trash2,
  X,
  Check,
  Copy,
  ShieldCheck,
  ExternalLink,
  Search,
  ArrowRightLeft,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { sanitizeSafeUrl } from '../../lib/auth';
import { getAppTierCompatibility, OCD_TIER_SPECS } from '../../lib/ocdTiers';
import { useToast } from '../../components/Toast';
import { DomainAddonCheckoutModal } from '../../components/DomainAddonCheckoutModal';
import { OcdGlassPanel } from '../../components/OcdLiquidGlass';
import { SELF_HOSTED_APP_CATALOG } from '../Odp';

interface OcdGroupItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  network_name: string;
  target_type: string;
  target_node_id?: string | null;
  target_node_name?: string | null;
  target_host_ip?: string | null;
  service_count: number;
  service_ids: string[];
}

interface OcdTargetNode {
  id: string;
  name: string;
  node_type: string;
  linked_service_id?: string | null;
  host_ip: string;
  ssh_port: number;
  ssh_user: string;
  status: string;
  docker_version: string;
}

interface DiscoverableServer {
  service_id: string;
  name: string;
  hostname: string;
  ip: string;
  category: string;
  already_linked: boolean;
}

interface PortableBundle {
  stack_name: string;
  docker_compose_yml: string;
  dotenv_content: string;
  restore_sh: string;
  readme_md: string;
  apps_count: number;
  groups: string[];
}

export function OdpList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const [services, setServices] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<Record<string, any>>({});
  const [groups, setGroups] = useState<OcdGroupItem[]>([]);
  const [targetNodes, setTargetNodes] = useState<OcdTargetNode[]>([]);
  const [discoverableServers, setDiscoverableServers] = useState<DiscoverableServer[]>([]);
  const [appTemplates, setAppTemplates] = useState<any[]>([]);
  const [domainQuota, setDomainQuota] = useState<any>(null);
  const [domainAddon, setDomainAddon] = useState<any>(null);
  const [addonCheckoutOpen, setAddonCheckoutOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showNodeModal, setShowNodeModal] = useState(false);
  const [showAppStoreModal, setShowAppStoreModal] = useState(false);
  const [showMigrateModal, setShowMigrateModal] = useState(false);

  // New Group form
  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    target_node_id: '',
    service_ids: [] as string[],
  });
  const [creatingGroup, setCreatingGroup] = useState(false);

  // Connect Target VPS Node form
  const [nodeMode, setNodeMode] = useState<'vaultscope_vps' | 'external_vps'>('vaultscope_vps');
  const [nodeForm, setNodeForm] = useState({
    name: '',
    linked_service_id: '',
    host_ip: '',
    ssh_port: 22,
    ssh_user: 'root',
    ssh_private_key: '',
  });
  const [connectingNode, setConnectingNode] = useState(false);

  // Universal Migration Wizard state
  const [migScope, setMigScope] = useState<'app' | 'group' | 'stack'>('group');
  const [migServiceIds, setMigServiceIds] = useState<string[]>([]);
  const [migGroupIds, setMigGroupIds] = useState<string[]>([]);
  const [migDestType, setMigDestType] = useState<'vaultscope_vps' | 'external_vps' | 'export_bundle'>('vaultscope_vps');
  const [migDestNodeId, setMigDestNodeId] = useState('');
  const [migLinkedVsServerId, setMigLinkedVsServerId] = useState('');
  const [migExternalIp, setMigExternalIp] = useState('');
  const [migExternalPort, setMigExternalPort] = useState(22);
  const [migExternalUser, setMigExternalUser] = useState('root');
  const [migExternalKey, setMigExternalKey] = useState('');
  const [migIncludeVolumes, setMigIncludeVolumes] = useState(true);
  const [migCutoverIngress, setMigCutoverIngress] = useState(true);
  const [migrating, setMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<{
    logs: string;
    bundle: PortableBundle;
  } | null>(null);
  const [activeBundleTab, setActiveBundleTab] = useState<'compose' | 'restore' | 'env' | 'logs'>('compose');
  const [copiedBundleKey, setCopiedBundleKey] = useState<string | null>(null);

  // App Store filter
  const [storeSearch, setStoreSearch] = useState('');
  const [storeCategory, setStoreCategory] = useState('all');

  const loadData = useCallback(() => {
    Promise.all([
      api.get('/storefront/services').catch(() => []),
      api.get('/storefront/catalog').catch(() => []),
      api.get<OcdGroupItem[]>('/storefront/ocd/groups').catch(() => []),
      api.get<{ connected_nodes: OcdTargetNode[]; discoverable_vaultscope_servers: DiscoverableServer[] }>('/storefront/ocd/nodes').catch(() => ({ connected_nodes: [], discoverable_vaultscope_servers: [] })),
      api.get<any[]>('/storefront/ocd/apps').catch(() => []),
      api.get<any>('/storefront/ocd/domains').catch(() => null),
    ]).then(([srvData, catData, grpData, nodesData, appsData, domsData]) => {
      setDomainQuota(domsData?.quota || null);
      setDomainAddon(domsData?.addon || null);
      const catMap: Record<string, any> = {};
      if (Array.isArray(catData)) {
        for (const p of catData) catMap[p.id] = p;
      }
      setCatalog(catMap);

      if (Array.isArray(srvData)) {
        const filtered = srvData.filter((s: any) => {
          const prod = catMap[s.product_id];
          return (
            (prod && (prod.category === 'odp' || prod.category === 'ocd')) ||
            Boolean(s.ocd_group_id) ||
            Boolean(s.ocd_template_slug)
          );
        });
        setServices(filtered);
      }

      setGroups(Array.isArray(grpData) ? grpData : []);
      setTargetNodes(Array.isArray(nodesData?.connected_nodes) ? nodesData.connected_nodes : []);
      setDiscoverableServers(
        Array.isArray(nodesData?.discoverable_vaultscope_servers)
          ? nodesData.discoverable_vaultscope_servers
          : []
      );
      setAppTemplates(Array.isArray(appsData) && appsData.length > 0 ? appsData : SELF_HOSTED_APP_CATALOG);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const deploySlug = searchParams.get('deploy');
    const mode = searchParams.get('mode');
    if (deploySlug && mode === 'vps') {
      setShowMigrateModal(true);
      setMigScope('stack');
      setMigDestType('export_bundle');
      setSearchParams({});
    } else if (deploySlug) {
      setShowAppStoreModal(true);
      setStoreSearch(deploySlug);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const handleCreateGroup = async () => {
    if (!groupForm.name.trim() || creatingGroup) return;
    setCreatingGroup(true);
    try {
      await api.post('/storefront/ocd/groups', {
        name: groupForm.name.trim(),
        description: groupForm.description.trim() || undefined,
        target_node_id: groupForm.target_node_id || undefined,
        service_ids: groupForm.service_ids.length > 0 ? groupForm.service_ids : undefined,
      });
      toast('OCD Group created with isolated bridge network.', 'success');
      setShowGroupModal(false);
      setGroupForm({ name: '', description: '', target_node_id: '', service_ids: [] });
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to create OCD group', 'error');
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleDeleteGroup = async (groupId: string, groupName: string) => {
    if (!confirm(`Delete OCD group "${groupName}"? Member applications will remain active and become ungrouped.`)) return;
    try {
      await api.delete(`/storefront/ocd/groups/${groupId}`);
      toast(`Group "${groupName}" deleted.`, 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to delete group', 'error');
    }
  };

  const handleGroupPowerAction = async (groupId: string, action: 'start' | 'stop' | 'restart') => {
    try {
      await api.post(`/storefront/ocd/groups/${groupId}/action`, { action });
      toast(`Group ${action} command dispatched to all member containers.`, 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || `Failed to ${action} group`, 'error');
    }
  };

  const handleConnectNode = async () => {
    if (connectingNode) return;
    setConnectingNode(true);
    try {
      if (nodeMode === 'vaultscope_vps') {
        const srv = discoverableServers.find((s) => s.service_id === nodeForm.linked_service_id);
        await api.post('/storefront/ocd/nodes', {
          name: nodeForm.name.trim() || srv?.name || 'VaultScope VPS',
          node_type: 'vaultscope_vps',
          linked_service_id: nodeForm.linked_service_id,
        });
      } else {
        await api.post('/storefront/ocd/nodes', {
          name: nodeForm.name.trim() || `External VPS (${nodeForm.host_ip})`,
          node_type: 'external_vps',
          host_ip: nodeForm.host_ip.trim(),
          ssh_port: nodeForm.ssh_port,
          ssh_user: nodeForm.ssh_user.trim() || 'root',
          ssh_private_key: nodeForm.ssh_private_key.trim() || undefined,
        });
      }
      toast('Target VPS connected for OCD deployments & migrations.', 'success');
      setShowNodeModal(false);
      setNodeForm({
        name: '',
        linked_service_id: '',
        host_ip: '',
        ssh_port: 22,
        ssh_user: 'root',
        ssh_private_key: '',
      });
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to connect VPS target', 'error');
    } finally {
      setConnectingNode(false);
    }
  };

  const openMigrationWizard = (
    scope: 'app' | 'group' | 'stack',
    preselectedIds: string[] = [],
    destType: 'vaultscope_vps' | 'external_vps' | 'export_bundle' = 'vaultscope_vps'
  ) => {
    setMigrationResult(null);
    setMigScope(scope);
    if (scope === 'app') {
      setMigServiceIds(preselectedIds);
      setMigGroupIds([]);
    } else if (scope === 'group') {
      setMigGroupIds(preselectedIds);
      setMigServiceIds([]);
    } else {
      setMigGroupIds(groups.map((g) => g.id));
      setMigServiceIds(services.map((s) => s.id));
    }
    setMigDestType(destType);
    if (destType !== 'export_bundle') {
      if (targetNodes.length > 0) {
        setMigDestNodeId(targetNodes[0].id);
      } else if (discoverableServers.length > 0) {
        setMigLinkedVsServerId(discoverableServers[0].service_id);
      } else {
        setMigDestType('external_vps');
      }
    }
    setShowMigrateModal(true);
  };

  const handleRunMigration = async () => {
    if (migrating) return;
    setMigrating(true);
    try {
      const res = await api.post<{ migration: { logs: string }; portable_bundle: PortableBundle }>(
        '/storefront/ocd/migrate',
        {
          scope: migScope,
          service_ids: migServiceIds,
          group_ids: migGroupIds,
          destination_type: migDestType,
          destination_node_id: migDestNodeId || undefined,
          new_target_linked_service_id:
            migDestType === 'vaultscope_vps' && !migDestNodeId && migLinkedVsServerId
              ? migLinkedVsServerId
              : undefined,
          new_target_host_ip:
            migDestType === 'external_vps' && !migDestNodeId && migExternalIp.trim()
              ? migExternalIp.trim()
              : undefined,
          new_target_ssh_port: migExternalPort,
          new_target_ssh_user: migExternalUser,
          new_target_ssh_key: migExternalKey.trim() || undefined,
          include_volumes: migIncludeVolumes,
          cutover_ingress: migCutoverIngress,
        }
      );
      setMigrationResult({
        logs: res.migration.logs,
        bundle: res.portable_bundle,
      });
      setActiveBundleTab(migDestType === 'export_bundle' ? 'compose' : 'logs');
      toast(
        migDestType === 'export_bundle'
          ? 'Portable Docker Compose v2 stack bundle generated!'
          : 'OCD migration completed successfully!',
        'success'
      );
      loadData();
    } catch (e: any) {
      toast(e.message || 'Migration failed', 'error');
    } finally {
      setMigrating(false);
    }
  };

  const handleAssignServiceToGroup = async (serviceId: string, groupId: string | null) => {
    try {
      await api.post(`/storefront/ocd/instances/${serviceId}/assign-group`, {
        group_id: groupId || null,
      });
      toast('Application group assignment updated.', 'success');
      loadData();
    } catch (e: any) {
      toast(e.message || 'Failed to update group assignment', 'error');
    }
  };

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const copyBundleContent = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedBundleKey(key);
    setTimeout(() => setCopiedBundleKey(null), 2000);
  };

  const ungroupedServices = services.filter((s) => !s.ocd_group_id);

  const renderServiceRow = (odp: any) => {
    const prod = catalog[odp.product_id] || {};
    const specs = prod.specs || {};
    const isHealthy = odp.status === 'running' || odp.status === 'active';
    const assignedNode = targetNodes.find((n) => n.id === odp.ocd_target_node_id);

    return (
      <div
        key={odp.id}
        className="hover:bg-[var(--bg-elevated)] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <Cpu className="w-4 h-4 text-[var(--accent-bright)] shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isHealthy ? 'bg-[var(--ok)]' : 'bg-[var(--warn)]'
                }`}
              />
              <span className="text-sm font-medium text-[var(--fg)] font-mono truncate">
                {odp.hostname || odp.name || `ocd-${odp.id.slice(0, 8)}`}
              </span>
              <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
                {odp.status}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-[var(--line)] text-[var(--fg-muted)]">
                {assignedNode
                  ? `VPS: ${assignedNode.name} (${assignedNode.host_ip})`
                  : 'VaultScope Managed Cloud'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--fg-faint)] mt-1">
              <span className="text-[var(--fg-muted)]">{odp.name || prod.name || 'OCD Application'}</span>
              <span>{specs.location || 'EU-Central (DE-FRA1)'}</span>
              <span className="font-mono">{odp.hostname || odp.ip || 'Pending'}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
          <select
            value={odp.ocd_group_id || ''}
            onChange={(e) => handleAssignServiceToGroup(odp.id, e.target.value || null)}
            aria-label="Assign OCD group"
            className="rounded-lg bg-[var(--bg)] border border-[var(--line)] px-2.5 py-1.5 text-xs text-[var(--fg-muted)] focus:outline-none focus:border-[var(--accent-bright)]"
          >
            <option value="">Ungrouped</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                Group: {g.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--line)] bg-[var(--bg-subtle)] text-[var(--fg-faint)] opacity-60 cursor-not-allowed select-none"
            title="VPS migration is currently locked"
          >
            <Lock className="w-3.5 h-3.5" />
            Migrate to VPS
          </button>

          <Link
            to={`/dashboard/odp/${odp.id}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            Manage
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header & Primary Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
              One-Click Deploy (OCD) & Stack Manager
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase tracking-wider bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/30">
              Beta
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Organize containerized apps into isolated OCD Groups and migrate a single app, a group, or your entire stack to any VaultScope or external VPS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAppStoreModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg-card)] border border-[var(--line)] text-[var(--fg)] hover:border-[var(--line-strong)] transition-colors cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
            Docker App Store
          </button>
          <button
            type="button"
            onClick={() => setShowGroupModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg-card)] border border-[var(--line)] text-[var(--fg)] hover:border-[var(--line-strong)] transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
            New Group
          </button>
          <button
            type="button"
            onClick={() => setShowNodeModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg-card)] border border-[var(--line)] text-[var(--fg)] hover:border-[var(--line-strong)] transition-colors cursor-pointer"
          >
            <Server className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
            Connect Target VPS
          </button>
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--fg-faint)] opacity-60 cursor-not-allowed select-none"
            title="VPS stack migration is currently locked"
          >
            <Lock className="w-3.5 h-3.5" />
            Migrate Stack / VPS
          </button>
          <Link
            to="/dashboard/new?category=odp"
            className="vs-btn-primary px-4 py-2 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Deploy OCD
          </Link>
        </div>
      </div>

      {/* Account-Level Subdomain Quota & €1.99/mo Custom Domain Add-On Banner */}
      <OcdGlassPanel
        material="clear"
        radius={18}
        refraction={44}
        filaments="subtle"
        className="p-4 sm:p-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--fg)]">
                OCD Subdomains &amp; Custom Domain Routing
              </span>
              {domainAddon?.active ? (
                <span className="vs-tag-beta">
                  Account Add-On Active (€1.99 / mo)
                </span>
              ) : (
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)] border border-[var(--line)]">
                  1 Free Subdomain / OCD Included
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--fg-muted)]">
              VaultScope Subdomains:{' '}
              <span className="font-mono text-[var(--fg)]">
                {domainQuota?.used_subdomains ?? 0} / {domainQuota?.total_subdomain_limit ?? services.length}
              </span>{' '}
              used ({services.length} free from your OCD instances
              {domainAddon?.active ? ' + 5 from Account Add-On' : ''}) · Own Custom Domains:{' '}
              <span className="font-mono text-[var(--fg)]">
                {domainAddon?.active
                  ? `${domainQuota?.used_custom_domains ?? 0} / Unlimited (DNS Verified)`
                  : 'Requires €1.99/mo Account Add-On'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!domainAddon?.active ? (
              <>
                <button
                  type="button"
                  onClick={() => setAddonCheckoutOpen(true)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/35 hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
                >
                  + Unlock Unlimited Custom Domains &amp; +5 Subdomains (€1.99 / mo per Account)
                </button>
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
              </>
            ) : (
              <span className="text-xs font-mono text-[var(--fg-muted)]">
                Billed per Account (€1.99/mo) · Manage domains inside any OCD instance&apos;s{' '}
                <strong className="text-[var(--fg)]">Domains &amp; Routing</strong> tab
              </span>
            )}
          </div>
        </div>
      </OcdGlassPanel>

      {/* Connected VPS Migration Targets Strip */}
      {(targetNodes.length > 0 || discoverableServers.length > 0) && (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)]">
              VPS Targets:
            </span>
            {targetNodes.map((n) => (
              <span
                key={n.id}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] text-xs font-mono text-[var(--fg)]"
              >
                <span className="w-2 h-2 rounded-full bg-[var(--ok)]" />
                <span>{n.name}</span>
                <span className="text-[var(--fg-faint)]">({n.host_ip})</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
                  {n.node_type === 'vaultscope_vps' ? 'VaultScope VPS' : 'External BYO VPS'}
                </span>
              </span>
            ))}
            {targetNodes.length === 0 && discoverableServers.length > 0 && (
              <span className="text-xs text-[var(--fg-muted)]">
                {discoverableServers.length} VaultScope VPS/Dedicated server(s) detected in your account and ready for 1-click OCD migration.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowNodeModal(true)}
            className="text-xs text-[var(--accent-bright)] hover:underline shrink-0 cursor-pointer"
          >
            + Add External or VaultScope VPS
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)] font-mono">
          Loading...
        </div>
      ) : (
        <div className="space-y-6">
          {/* OCD Groups Section */}
          {groups.map((grp) => {
            const groupServices = services.filter((s) => s.ocd_group_id === grp.id);
            return (
              <div
                key={grp.id}
                className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md border border-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] overflow-hidden"
              >
                <div className="px-5 py-4 bg-[var(--bg-elevated)]/85 border-b border-[var(--line)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Layers className="w-4 h-4 text-[var(--accent-bright)]" />
                      <h2 className="text-sm font-semibold text-[var(--fg)]">{grp.name}</h2>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--fg-muted)]">
                        Network: {grp.network_name}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-bright)]">
                        {grp.target_node_name
                          ? `Target VPS: ${grp.target_node_name} (${grp.target_host_ip})`
                          : 'VaultScope Managed OCD Cloud'}
                      </span>
                    </div>
                    {grp.description && (
                      <p className="text-xs text-[var(--fg-muted)]">{grp.description}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleGroupPowerAction(grp.id, 'start')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--ok)] hover:border-[var(--ok)]/40 transition-colors cursor-pointer"
                      title="Start all containers in group"
                    >
                      <Play className="w-3 h-3" />
                      Start Group
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGroupPowerAction(grp.id, 'restart')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                      title="Restart all containers in group"
                    >
                      <RotateCw className="w-3 h-3" />
                      Restart
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGroupPowerAction(grp.id, 'stop')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--err)] transition-colors cursor-pointer"
                      title="Stop all containers in group"
                    >
                      <Square className="w-3 h-3" />
                      Stop
                    </button>
                    <button
                      type="button"
                      onClick={() => openMigrationWizard('group', [grp.id], 'export_bundle')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                      title="Export portable docker-compose.yml & restore.sh for this group"
                    >
                      <Download className="w-3 h-3" />
                      Export Compose
                    </button>
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-subtle)] text-[var(--fg-faint)] border border-[var(--line)] opacity-60 cursor-not-allowed select-none"
                      title="Group VPS migration is currently locked"
                    >
                      <Lock className="w-3 h-3" />
                      Migrate Group to VPS
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGroup(grp.id, grp.name)}
                      className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--fg-faint)] hover:text-[var(--err)] hover:border-[var(--err)]/40 transition-colors cursor-pointer"
                      title="Delete Group"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {groupServices.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[var(--fg-muted)] flex flex-col sm:flex-row items-center justify-center gap-3">
                    <span>No OCD containers assigned to this group yet.</span>
                    <button
                      type="button"
                      onClick={() => setShowAppStoreModal(true)}
                      className="text-[var(--accent-bright)] hover:underline cursor-pointer"
                    >
                      + Add App from Docker App Store
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--line)]">
                    {groupServices.map(renderServiceRow)}
                  </div>
                )}
              </div>
            );
          })}

          {/* Ungrouped / All OCD Instances */}
          {services.length === 0 && groups.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md border border-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] p-12 text-center space-y-4">
              <p className="text-sm text-[var(--fg-muted)]">No OCD instances found.</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/dashboard/new?category=odp"
                  className="vs-btn-secondary px-4 py-2 text-xs font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Deploy First Application
                </Link>
                <button
                  type="button"
                  onClick={() => setShowAppStoreModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  Browse Docker App Store
                </button>
              </div>
            </div>
          ) : ungroupedServices.length > 0 ? (
            <div className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md border border-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] overflow-hidden">
              {groups.length > 0 && (
                <div className="px-5 py-3 bg-[var(--bg-elevated)]/85 border-b border-[var(--line)] flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-[var(--fg-muted)]">
                    Ungrouped OCD Applications ({ungroupedServices.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowGroupModal(true)}
                    className="text-xs text-[var(--accent-bright)] hover:underline cursor-pointer"
                  >
                    + Group These Applications
                  </button>
                </div>
              )}
              <div className="divide-y divide-[var(--line)]">
                {ungroupedServices.map(renderServiceRow)}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Modal 1: Create OCD Group */}
      {showGroupModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create OCD Group"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-lg p-6 space-y-5 overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[var(--accent-bright)]" />
                <h3 className="text-base font-semibold text-[var(--fg)]">Create OCD Group / Stack</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGroupModal(false)}
                className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Applications inside an OCD Group share an isolated Docker bridge network so databases, caches, and web apps can communicate privately and be migrated together to any VPS in one click.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                  Group Name *
                </label>
                <input
                  type="text"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                  placeholder="e.g. Production Cloud Stack"
                  className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={groupForm.description}
                  onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                  placeholder="Nextcloud + PostgreSQL + Authentik SSO"
                  className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                  Default Execution Target
                </label>
                <select
                  value={groupForm.target_node_id}
                  onChange={(e) => setGroupForm({ ...groupForm, target_node_id: e.target.value })}
                  className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)]"
                >
                  <option value="">VaultScope Managed OCD Cloud (DE-FRA1)</option>
                  {targetNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      Customer VPS: {n.name} ({n.host_ip})
                    </option>
                  ))}
                </select>
              </div>

              {services.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                    Include Existing OCD Applications
                  </label>
                  <div className="max-h-36 overflow-y-auto divide-y divide-[var(--line)] border border-[var(--line)] rounded-lg bg-[var(--bg)]">
                    {services.map((srv) => {
                      const checked = groupForm.service_ids.includes(srv.id);
                      return (
                        <label
                          key={srv.id}
                          className="flex items-center justify-between px-3 py-2 text-xs cursor-pointer hover:bg-[var(--bg-subtle)]"
                        >
                          <span className="font-mono text-[var(--fg)]">
                            {srv.hostname || srv.name || srv.id.slice(0, 8)}
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...groupForm.service_ids, srv.id]
                                : groupForm.service_ids.filter((id) => id !== srv.id);
                              setGroupForm({ ...groupForm, service_ids: next });
                            }}
                            className="accent-[var(--accent)]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowGroupModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateGroup}
                disabled={!groupForm.name.trim() || creatingGroup}
                className="vs-btn-primary px-4 py-2 text-xs disabled:opacity-50"
              >
                {creatingGroup ? 'Creating...' : 'Create Group'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Connect Target VPS (VaultScope VPS or External Third-Party VPS) */}
      {showNodeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Connect Target VPS"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-lg p-6 space-y-5 overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-[var(--accent-bright)]" />
                <h3 className="text-base font-semibold text-[var(--fg)]">
                  Connect Target VPS for OCD Migration
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNodeModal(false)}
                className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNodeMode('vaultscope_vps')}
                className={`px-3 py-2.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
                  nodeMode === 'vaultscope_vps'
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                }`}
              >
                <div className="font-semibold">VaultScope VPS / Dedicated</div>
                <div className="text-[11px] text-[var(--fg-muted)]">1-click link to your existing server</div>
              </button>
              <button
                type="button"
                onClick={() => setNodeMode('external_vps')}
                className={`px-3 py-2.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
                  nodeMode === 'external_vps'
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                }`}
              >
                <div className="font-semibold">Any External Linux VPS</div>
                <div className="text-[11px] text-[var(--fg-muted)]">Connect third-party VPS via SSH</div>
              </button>
            </div>

            {nodeMode === 'vaultscope_vps' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Select Your VaultScope Server *
                  </label>
                  {discoverableServers.length === 0 ? (
                    <div className="p-3.5 rounded-lg bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--fg-muted)]">
                      No active VaultScope Cloud VPS or Dedicated Servers found in your account. Switch to <strong>Any External Linux VPS</strong> to connect any IP address over SSH.
                    </div>
                  ) : (
                    <select
                      value={nodeForm.linked_service_id}
                      onChange={(e) =>
                        setNodeForm({ ...nodeForm, linked_service_id: e.target.value })
                      }
                      className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--fg)]"
                    >
                      <option value="">Choose server...</option>
                      {discoverableServers.map((s) => (
                        <option key={s.service_id} value={s.service_id}>
                          {s.name} — {s.ip || s.hostname} ({s.category})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    Display Alias (Optional)
                  </label>
                  <input
                    type="text"
                    value={nodeForm.name}
                    onChange={(e) => setNodeForm({ ...nodeForm, name: e.target.value })}
                    placeholder="e.g. Frankfurt Production VPS"
                    className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--fg)]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                      Target Label *
                    </label>
                    <input
                      type="text"
                      value={nodeForm.name}
                      onChange={(e) => setNodeForm({ ...nodeForm, name: e.target.value })}
                      placeholder="External Ubuntu VPS"
                      className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--fg)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                      Server IPv4 / Hostname *
                    </label>
                    <input
                      type="text"
                      value={nodeForm.host_ip}
                      onChange={(e) => setNodeForm({ ...nodeForm, host_ip: e.target.value })}
                      placeholder="203.0.113.42"
                      className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs font-mono text-[var(--fg)]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                      SSH User
                    </label>
                    <input
                      type="text"
                      value={nodeForm.ssh_user}
                      onChange={(e) => setNodeForm({ ...nodeForm, ssh_user: e.target.value })}
                      className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs font-mono text-[var(--fg)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                      SSH Port
                    </label>
                    <input
                      type="number"
                      value={nodeForm.ssh_port}
                      onChange={(e) =>
                        setNodeForm({ ...nodeForm, ssh_port: Number(e.target.value) || 22 })
                      }
                      className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs font-mono text-[var(--fg)]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                    SSH Private Key (Encrypted with AES-256-GCM at rest)
                  </label>
                  <textarea
                    rows={3}
                    value={nodeForm.ssh_private_key}
                    onChange={(e) =>
                      setNodeForm({ ...nodeForm, ssh_private_key: e.target.value })
                    }
                    placeholder="-----BEGIN OPENSSH PRIVATE KEY----- ..."
                    className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] p-2.5 text-xs font-mono text-[var(--fg)] resize-none"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNodeModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConnectNode}
                disabled={
                  connectingNode ||
                  (nodeMode === 'vaultscope_vps' && !nodeForm.linked_service_id) ||
                  (nodeMode === 'external_vps' && !nodeForm.host_ip.trim())
                }
                className="vs-btn-primary px-4 py-2 text-xs disabled:opacity-50"
              >
                {connectingNode ? 'Connecting...' : 'Connect VPS Target'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Universal Migration Wizard (Single App, Group, or Full Stack) */}
      {showMigrateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Universal OCD Migration Wizard"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-3xl max-h-[90dvh] overflow-y-auto p-6 space-y-5">
            {/* Topology Summary Banner — reflects actual configured scope & backend status */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <ArrowRightLeft className="w-4 h-4 text-[var(--accent-bright)] shrink-0" />
                    <div>
                      <h3 className="text-base font-semibold text-[var(--fg)]">
                        Universal OCD Stack &amp; VPS Migration Wizard
                      </h3>
                      <p className="text-xs text-[var(--fg-muted)]">
                        Migrate a single OCD app, an entire OCD Group, or your complete multi-group stack to any VaultScope or external VPS.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMigrateModal(false)}
                    className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Topology Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[var(--line)] font-mono text-[10.5px]">
                  <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] px-3 py-2">
                    <div className="text-[9px] uppercase tracking-wider text-[var(--fg-faint)]">Source Provider</div>
                    <div className="text-[var(--fg)] font-medium truncate mt-0.5">VaultScope Managed Cloud</div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--accent-border)] px-3 py-2">
                    <div className="text-[9px] uppercase tracking-wider text-[var(--accent-bright)]">Payload &amp; Status</div>
                    <div className="text-[var(--fg)] font-medium truncate mt-0.5">
                      {migrating
                        ? 'Transferring via Backend...'
                        : migrationResult
                          ? `Complete (${migrationResult.bundle.apps_count} container(s))`
                          : `${migScope.toUpperCase()} · ${migIncludeVolumes ? 'Volumes + .env' : 'Compose Only'}`}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] px-3 py-2">
                    <div className="text-[9px] uppercase tracking-wider text-[var(--fg-muted)]">Destination</div>
                    <div className="text-[var(--fg)] font-medium truncate mt-0.5">
                      {migDestType === 'export_bundle'
                        ? 'Portable Compose Bundle'
                        : migDestType === 'external_vps'
                          ? migExternalIp.trim() || 'External Linux VPS (SSH)'
                          : targetNodes.find((n) => n.id === migDestNodeId)?.name ||
                            discoverableServers.find((s) => s.service_id === migLinkedVsServerId)?.name ||
                            'VaultScope VPS'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {!migrationResult ? (
              <div className="space-y-5">
                {/* Step 1: Scope */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)] mb-2">
                    1. Select Migration Scope
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      {
                        id: 'app',
                        title: 'Single Application',
                        desc: 'Migrate one specific OCD container & its volumes',
                      },
                      {
                        id: 'group',
                        title: 'OCD Group',
                        desc: 'Migrate an entire group + shared bridge network',
                      },
                      {
                        id: 'stack',
                        title: 'Full Stack (All Groups)',
                        desc: 'Migrate multiple groups or all OCD apps together',
                      },
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setMigScope(s.id as any)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          migScope === s.id
                            ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{s.title}</div>
                        <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">{s.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scope Item Picker */}
                {migScope === 'group' && groups.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                      Select OCD Group(s) to Migrate
                    </label>
                    <div className="divide-y divide-[var(--line)] border border-[var(--line)] rounded-xl bg-[var(--bg)] max-h-40 overflow-y-auto">
                      {groups.map((g) => {
                        const checked = migGroupIds.includes(g.id);
                        return (
                          <label
                            key={g.id}
                            className="flex items-center justify-between px-3.5 py-2.5 text-xs cursor-pointer hover:bg-[var(--bg-subtle)]"
                          >
                            <div>
                              <span className="font-semibold text-[var(--fg)]">{g.name}</span>
                              <span className="ml-2 font-mono text-[11px] text-[var(--fg-faint)]">
                                ({g.service_count} apps · {g.network_name})
                              </span>
                            </div>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...migGroupIds, g.id]
                                  : migGroupIds.filter((id) => id !== g.id);
                                setMigGroupIds(next);
                              }}
                              className="accent-[var(--accent)]"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {migScope === 'app' && services.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                      Select Application(s) to Migrate
                    </label>
                    <div className="divide-y divide-[var(--line)] border border-[var(--line)] rounded-xl bg-[var(--bg)] max-h-40 overflow-y-auto">
                      {services.map((s) => {
                        const checked = migServiceIds.includes(s.id);
                        return (
                          <label
                            key={s.id}
                            className="flex items-center justify-between px-3.5 py-2.5 text-xs cursor-pointer hover:bg-[var(--bg-subtle)]"
                          >
                            <span className="font-mono text-[var(--fg)]">
                              {s.hostname || s.name || s.id.slice(0, 8)}
                            </span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...migServiceIds, s.id]
                                  : migServiceIds.filter((id) => id !== s.id);
                                setMigServiceIds(next);
                              }}
                              className="accent-[var(--accent)]"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Step 2: Destination Target */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[var(--fg-faint)] mb-2">
                    2. Choose Destination VPS or Portable Export
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMigDestType('vaultscope_vps')}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        migDestType === 'vaultscope_vps'
                          ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                          : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                      }`}
                    >
                      <div className="text-xs font-semibold">My VaultScope VPS</div>
                      <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                        Automated live migration to your VaultScope server
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMigDestType('external_vps');
                        setMigDestNodeId('');
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        migDestType === 'external_vps'
                          ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                          : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                      }`}
                    >
                      <div className="text-xs font-semibold">Any External VPS (SSH)</div>
                      <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                        Migrate to any third-party Linux VPS via SSH
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMigDestType('export_bundle')}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        migDestType === 'export_bundle'
                          ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                          : 'bg-[var(--bg)] border-[var(--line)] text-[var(--fg-muted)]'
                      }`}
                    >
                      <div className="text-xs font-semibold">Portable Compose Bundle</div>
                      <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                        Download docker-compose.yml + restore.sh
                      </div>
                    </button>
                  </div>
                </div>

                {/* Destination details */}
                {migDestType === 'vaultscope_vps' && (
                  <div className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] space-y-3">
                    {targetNodes.length > 0 ? (
                      <div>
                        <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                          Select Connected Target Node
                        </label>
                        <select
                          value={migDestNodeId}
                          onChange={(e) => setMigDestNodeId(e.target.value)}
                          className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] px-3 py-2 text-xs text-[var(--fg)]"
                        >
                          {targetNodes.map((n) => (
                            <option key={n.id} value={n.id}>
                              {n.name} — {n.host_ip} ({n.node_type})
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : discoverableServers.length > 0 ? (
                      <div>
                        <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                          Select Your VaultScope Server
                        </label>
                        <select
                          value={migLinkedVsServerId}
                          onChange={(e) => setMigLinkedVsServerId(e.target.value)}
                          className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] px-3 py-2 text-xs text-[var(--fg)]"
                        >
                          {discoverableServers.map((s) => (
                            <option key={s.service_id} value={s.service_id}>
                              {s.name} — {s.ip || s.hostname}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="text-xs text-[var(--fg-muted)]">
                        No active VaultScope VPS found in your account. Use <strong>Any External VPS (SSH)</strong> or <strong>Portable Compose Bundle</strong>, or{' '}
                        <Link to="/dashboard/new?category=vps" className="text-[var(--accent-bright)] underline">
                          deploy a Cloud VPS
                        </Link>{' '}
                        first.
                      </div>
                    )}
                  </div>
                )}

                {migDestType === 'external_vps' && (
                  <div className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                          External VPS IPv4 / Hostname *
                        </label>
                        <input
                          type="text"
                          value={migExternalIp}
                          onChange={(e) => setMigExternalIp(e.target.value)}
                          placeholder="e.g. 203.0.113.55"
                          className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                          SSH Port & User
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={migExternalUser}
                            onChange={(e) => setMigExternalUser(e.target.value)}
                            className="w-20 rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] px-2.5 py-2 text-xs font-mono text-[var(--fg)]"
                          />
                          <input
                            type="number"
                            value={migExternalPort}
                            onChange={(e) => setMigExternalPort(Number(e.target.value) || 22)}
                            className="w-20 rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] px-2.5 py-2 text-xs font-mono text-[var(--fg)]"
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1">
                        SSH Private Key (Optional — used to stream volume snapshots & run docker compose up)
                      </label>
                      <textarea
                        rows={2}
                        value={migExternalKey}
                        onChange={(e) => setMigExternalKey(e.target.value)}
                        placeholder="-----BEGIN OPENSSH PRIVATE KEY----- ..."
                        className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] p-2 text-xs font-mono text-[var(--fg)] resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* Step 3: Migration Options */}
                <div className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs text-[var(--fg)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={migIncludeVolumes}
                      onChange={(e) => setMigIncludeVolumes(e.target.checked)}
                      className="accent-[var(--accent)]"
                    />
                    <span>
                      Include persistent Docker volume snapshots (<code>.tar.zst</code>) and environment secrets (<code>.env</code>)
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-[var(--fg)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={migCutoverIngress}
                      onChange={(e) => setMigCutoverIngress(e.target.checked)}
                      className="accent-[var(--accent)]"
                    />
                    <span>
                      Zero-downtime ingress cutover: keep <code>*.vaultscope.dev</code> HTTPS reverse proxy pointing to the migrated VPS
                    </span>
                  </label>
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
                    onClick={handleRunMigration}
                    disabled={migrating}
                    className="vs-btn-primary px-5 py-2 text-xs disabled:opacity-50"
                  >
                    {migrating
                      ? 'Migrating Stack...'
                      : migDestType === 'export_bundle'
                        ? 'Generate Portable Stack Bundle'
                        : 'Start Live VPS Migration'}
                  </button>
                </div>
              </div>
            ) : (
              /* Migration Complete & Portable Bundle Inspector */
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[var(--ok-bg)] border border-[var(--ok-border)] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-xs text-[var(--ok)]">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      Stack <strong>{migrationResult.bundle.stack_name}</strong> ({migrationResult.bundle.apps_count} container(s)) ready! You can also download the portable files below for any VPS.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          'docker-compose.yml',
                          migrationResult.bundle.docker_compose_yml
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg)] border border-[var(--line)] text-[var(--fg)] hover:border-[var(--line-strong)] cursor-pointer"
                    >
                      docker-compose.yml
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile('restore.sh', migrationResult.bundle.restore_sh)
                      }
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-white cursor-pointer"
                    >
                      restore.sh
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between border-b border-[var(--line)]">
                  <div className="flex gap-4">
                    {[
                      { id: 'compose', label: 'docker-compose.yml' },
                      { id: 'restore', label: 'restore.sh (1-Command VPS Script)' },
                      { id: 'env', label: '.env' },
                      { id: 'logs', label: 'Migration Execution Log' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveBundleTab(tab.id as any)}
                        className={`py-2 text-xs font-mono border-b-2 -mb-px cursor-pointer ${
                          activeBundleTab === tab.id
                            ? 'border-[var(--accent-bright)] text-[var(--fg)] font-semibold'
                            : 'border-transparent text-[var(--fg-muted)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const text =
                        activeBundleTab === 'compose'
                          ? migrationResult.bundle.docker_compose_yml
                          : activeBundleTab === 'restore'
                            ? migrationResult.bundle.restore_sh
                            : activeBundleTab === 'env'
                              ? migrationResult.bundle.dotenv_content
                              : migrationResult.logs;
                      copyBundleContent(text, activeBundleTab);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    {copiedBundleKey === activeBundleTab ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--ok)]" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>

                <pre className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--line)] font-mono text-xs text-[var(--fg-muted)] overflow-x-auto max-h-80">
                  {activeBundleTab === 'compose' && migrationResult.bundle.docker_compose_yml}
                  {activeBundleTab === 'restore' && migrationResult.bundle.restore_sh}
                  {activeBundleTab === 'env' && migrationResult.bundle.dotenv_content}
                  {activeBundleTab === 'logs' && migrationResult.logs}
                </pre>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setMigrationResult(null)}
                    className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    ← Back to Migration Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMigrateModal(false)}
                    className="vs-btn-primary px-4 py-2 text-xs"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 4: In-Dashboard License-Compliant Docker App Store */}
      {showAppStoreModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="OCD Docker App Store"
          className="vs-modal-backdrop"
        >
          <div className="vs-modal-panel max-w-4xl max-h-[90dvh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
              <div>
                <h3 className="text-base font-semibold text-[var(--fg)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent-bright)]" />
                  VaultScope OCD Docker App Store
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  All templates are SPDX license-verified for commercial managed hosting or direct deployment onto your own VPS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAppStoreModal(false)}
                className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[var(--fg-faint)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={storeSearch}
                  onChange={(e) => setStoreSearch(e.target.value)}
                  placeholder={`Search ${appTemplates.length}+ Docker apps by name, category, or SPDX license...`}
                  className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] pl-9 pr-3.5 py-2 text-xs text-[var(--fg)]"
                />
              </div>
              <select
                value={storeCategory}
                onChange={(e) => setStoreCategory(e.target.value)}
                className="rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--fg)]"
              >
                <option value="all">All Categories ({appTemplates.length})</option>
                {Array.from(new Set(appTemplates.map((a: any) => a.category))).map((c: any) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <Link
                to="/dashboard/new?category=odp&app=custom-compose"
                onClick={() => setShowAppStoreModal(false)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent-subtle)] border border-[var(--accent)]/40 text-[var(--accent-bright)] hover:bg-[var(--accent)] hover:text-white transition-colors shrink-0"
              >
                + Custom docker-compose.yml
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {appTemplates
                .filter((a: any) => {
                  if (storeCategory !== 'all' && a.category !== storeCategory) return false;
                  if (storeSearch.trim()) {
                    const q = storeSearch.toLowerCase();
                    const hay = `${a.name} ${a.slug || a.id || ''} ${a.category} ${a.spdx_license || a.spdxLicense || ''} ${a.description || ''}`.toLowerCase();
                    return hay.includes(q);
                  }
                  return true;
                })
                .map((app: any) => {
                  const slug = app.slug || app.id;
                  const spdx = app.spdx_license || app.spdxLicense || 'MIT';
                  const tier = app.license_tier || app.licenseTier || 'osi_permissive';
                  const allowManaged =
                    app.allow_managed_commercial !== undefined
                      ? app.allow_managed_commercial
                      : app.allowManaged !== false;
                  const sourceUrl = app.source_code_url || app.sourceUrl || '';
                  const imageTag =
                    app.image_repo && app.default_tag
                      ? `${app.image_repo}:${app.default_tag}`
                      : app.imageTag || slug;
                  const tierCompat = getAppTierCompatibility(app);
                  const reqTier = OCD_TIER_SPECS[tierCompat.verifiedMinTier];

                  return (
                    <div
                      key={slug}
                      className="rounded-xl bg-[var(--bg)] border border-[var(--line)] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold text-[var(--fg)]">{app.name}</div>
                            <div className="text-[11px] text-[var(--fg-muted)]">{app.category}</div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                            {tier === 'licensed_commercial' && (
                              <span
                                className="text-[10px] font-mono px-2 py-0.5 rounded border border-[var(--accent)]/35 bg-[var(--accent-subtle)] text-[var(--accent-bright)]"
                                title="VaultScope holds a special commercial license with the maintainers allowing managed hosting for business and regular clients"
                              >
                                Commercial License
                              </span>
                            )}
                            <span
                              className={
                                tier === 'byo_only_restricted'
                                  ? 'text-[10px] font-mono px-2 py-0.5 rounded border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn)]'
                                  : 'vs-tag-spdx'
                              }
                            >
                              {spdx}
                            </span>
                            {tierCompat.verifiedMinTier !== 'starter' && (
                              <span
                                title={tierCompat.tierWarnings.starter || tierCompat.summary || undefined}
                                className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                              >
                                <AlertTriangle className="w-3 h-3" />
                                Min: {reqTier.label.replace('OCD Container ', '')}
                              </span>
                            )}
                          </div>
                        </div>
                        {app.description && (
                          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                            {app.description}
                          </p>
                        )}
                        {tierCompat.verifiedMinTier !== 'starter' && tierCompat.tierWarnings.starter && (
                          <p className="text-[11px] text-amber-800 dark:text-amber-300/90 leading-relaxed flex items-start gap-1.5">
                            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{tierCompat.tierWarnings.starter}</span>
                          </p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--fg-faint)] truncate">
                          <span className="truncate">{imageTag}</span>
                          {sanitizeSafeUrl(sourceUrl, false, ['https:', 'http:']) && (
                            <a
                              href={sanitizeSafeUrl(sourceUrl, false, ['https:', 'http:']) || undefined}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[var(--fg-muted)] hover:text-[var(--fg)]"
                              title="Upstream Source Repository"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {allowManaged ? (
                            <Link
                              to={`/dashboard/new?category=odp&app=${encodeURIComponent(slug)}`}
                              onClick={() => setShowAppStoreModal(false)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-white hover:opacity-90"
                            >
                              Deploy Managed
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setShowAppStoreModal(false);
                                openMigrationWizard('stack', [], 'export_bundle');
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                              title="Restricted by upstream license to unmanaged BYO VPS deployment"
                            >
                              BYO VPS Export Only
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default OdpList;
