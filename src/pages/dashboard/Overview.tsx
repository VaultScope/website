import { useState, useEffect } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  ArrowUpRight,
  Server,
  HardDrive,
  Cpu,
  FolderLock,
  SlidersHorizontal,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { api } from '../../lib/api';
import { classifyService, managePath as managePathFor } from '../../lib/serviceKind';
import { LoadError } from '../../components/LoadError';
import { getQuickNavItems, type QuickNavItem } from '../../lib/quickNav';
import { getOrderStateDisplay } from '../../lib/orderState';
import { DEFAULT_TAX_POLICY, grossOf, parseTaxPolicy, type TaxPolicy } from '../../lib/taxPolicy';

interface ServiceItem {
  id: string;
  name?: string;
  hostname?: string;
  status: string;
  order_state?: string;
  order_state_note?: string | null;
  product_id?: string;
  product_category?: string | null;
  product_provider?: string | null;
  ip?: string;
  price?: string;
  billing_cycle?: string;
  next_due?: string | null;
}

interface CatalogProduct {
  id: string;
  name: string;
  category?: string;
  provider?: string;
  specs?: Record<string, unknown>;
}

export function DashboardOverview() {
  const [searchParams] = useSearchParams();
  const deploySlug = searchParams.get('deploy')?.trim() || '';
  const deployMode = searchParams.get('mode')?.trim() || '';
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [catalog, setCatalog] = useState<Record<string, CatalogProduct>>({});
  const [billingInfo, setBillingInfo] = useState<any>(null);
  const [taxPolicy, setTaxPolicy] = useState<TaxPolicy>(DEFAULT_TAX_POLICY);
  const [loading, setLoading] = useState(true);
  const [quickNavItems, setQuickNavItems] = useState<QuickNavItem[]>(() => getQuickNavItems());

  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (deploySlug) return;
    let active = true;
    Promise.all([
      api.get('/storefront/services').then(
        (d) => ({ ok: true as const, d }),
        () => ({ ok: false as const, d: [] }),
      ),
      api.get('/storefront/catalog').catch(() => []),
      api.get('/storefront/billing').catch(() => null),
      api.get('/storefront/config').catch(() => null),
    ]).then(([srvRes, catData, billData, cfgData]) => {
      if (!active) return;
      const srvData = srvRes.d;
      setLoadFailed(!srvRes.ok);
      setServices(Array.isArray(srvData) ? srvData : []);
      const map: Record<string, CatalogProduct> = {};
      if (Array.isArray(catData)) {
        for (const p of catData) {
          map[p.id] = p;
        }
      }
      setCatalog(map);
      if (billData && !Array.isArray(billData)) {
        setBillingInfo(billData);
      }
      setTaxPolicy(parseTaxPolicy(cfgData));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [deploySlug, reloadKey]);

  const retryLoad = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    const syncQuickNav = () => setQuickNavItems(getQuickNavItems());
    window.addEventListener('vs-quick-nav-updated', syncQuickNav);
    window.addEventListener('storage', syncQuickNav);
    return () => {
      window.removeEventListener('vs-quick-nav-updated', syncQuickNav);
      window.removeEventListener('storage', syncQuickNav);
    };
  }, []);

  const activeServices = services.filter((s) => s.status !== 'terminated');

  const allOperational =
    activeServices.length === 0 ||
    activeServices.every((s) => s.status === 'running' || s.status === 'active');

  const monthlyNet = activeServices.reduce((sum, s) => {
    const p = parseFloat(s.price || '0');
    if (isNaN(p) || p <= 0) return sum;
    if (s.billing_cycle === 'yearly' || s.billing_cycle === 'annual') return sum + p / 12;
    return sum + p;
  }, 0);

  const monthlyGross = grossOf(monthlyNet, taxPolicy);

  const hasOverdueInvoices = Boolean(billingInfo?.has_overdue_invoices);
  const hasUnpaidInvoices = Boolean(billingInfo?.has_unpaid_invoices);
  const upcomingRenewalsCount = Number(billingInfo?.upcoming_renewals_count || 0);

  const KIND_ICON = { storage: FolderLock, dedicated: HardDrive, ocd: Cpu, vps: Server, unknown: Server } as const;

  if (deploySlug) {
    const target =
      deployMode === 'vps'
        ? `/dashboard/odp?deploy=${encodeURIComponent(deploySlug)}&mode=vps`
        : `/dashboard/new?category=odp&app=${encodeURIComponent(deploySlug)}`;
    return <Navigate to={target} replace />;
  }

  return (
    <div className="space-y-6">
      {/* Operational Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-0.5">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)]">Overview</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Infrastructure health, active run rate, and deployed services.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link to="/dashboard/support" className="vs-btn-secondary h-8.5 px-3.5 text-xs">
            View tickets
          </Link>
          <Link to="/dashboard/new" className="vs-btn-primary h-8.5 px-3.5 text-xs">
            <Plus className="w-3.5 h-3.5" />
            <span>Order New</span>
          </Link>
        </div>
      </div>

      {/* Status & Payment Warnings */}
      {!loading && !loadFailed && !allOperational && (
        <div className="rounded-lg bg-[var(--warn-bg)] border border-[var(--warn-border)] px-4 py-3 flex items-center gap-2.5 text-xs font-mono text-[var(--warn)]">
          <span className="w-2 h-2 rounded-full bg-[var(--warn)] shrink-0" />
          <span>Some services need attention</span>
        </div>
      )}

      {!loading && (hasOverdueInvoices || hasUnpaidInvoices || upcomingRenewalsCount > 0) && (
        <div
          role={hasOverdueInvoices ? 'alert' : 'status'}
          className={`rounded-lg border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            hasOverdueInvoices
              ? 'bg-[var(--err-bg)] border-[var(--err-border)] text-[var(--err)]'
              : 'bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn)]'
          }`}
        >
          <div className="flex items-start gap-3">
            {hasOverdueInvoices || hasUnpaidInvoices ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5 text-xs">
              <div className="font-semibold">
                {hasOverdueInvoices
                  ? 'Overdue Invoice Payment Required'
                  : hasUnpaidInvoices
                    ? 'Open Invoice Awaiting Payment'
                    : 'Upcoming Payment Required Within 7 Days'}
              </div>
              <p className="text-[var(--fg-muted)]">
                {hasOverdueInvoices || hasUnpaidInvoices
                  ? `Outstanding amount: ${billingInfo?.balance || '€0.00'} (${billingInfo?.status || 'open invoice'}).`
                  : `${upcomingRenewalsCount} subscription renewal(s) scheduled within the next 7 days.`}
              </p>
            </div>
          </div>
          <Link to="/dashboard/profile/billing" className="vs-btn-primary h-8.5 px-3.5 text-xs shrink-0">
            {hasOverdueInvoices || hasUnpaidInvoices ? 'Pay Invoice' : 'Review Billing'}
          </Link>
        </div>
      )}

      {/* Minimal Operational Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-[var(--line)] pb-6 gap-6 sm:gap-0 sm:divide-x divide-[var(--line)]">
        <div className="sm:pr-6 space-y-1">
          <div className="text-xs text-[var(--fg-faint)]">Instances</div>
          <div className="text-lg font-semibold text-[var(--fg)] font-mono tabular-nums">
            {loading || loadFailed
              ? '—'
              : `${activeServices.length} ${activeServices.length === 1 ? 'Service' : 'Services'}`}
          </div>
          <div className="text-xs text-[var(--fg-muted)]">Active resources</div>
        </div>

        <div className="sm:px-6 space-y-1">
          <div className="text-xs text-[var(--fg-faint)]">Run Rate</div>
          <div className="text-lg font-semibold text-[var(--fg)] font-mono tabular-nums">
            {loading || loadFailed
              ? '—'
              : monthlyGross > 0
                ? `€${monthlyGross.toFixed(2)} / month${taxPolicy.exempt ? '' : ' incl. VAT'}`
                : 'No active spend'}
          </div>
          <div className="text-xs text-[var(--fg-muted)]">
            {monthlyNet > 0
              ? taxPolicy.exempt
                ? 'No VAT charged (§ 19 UStG)'
                : `€${monthlyNet.toFixed(2)} net + ${taxPolicy.ratePercent}% VAT`
              : 'Predictable monthly billing'}
          </div>
        </div>

        <div className="sm:pl-6 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--fg-faint)]">Quick Navigation</span>
            <Link
              to="/dashboard/profile"
              className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
              title="Customize shortcuts in Profile Settings"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Customize</span>
            </Link>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {quickNavItems.length > 0 ? (
              quickNavItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.path}
                  className="px-2.5 py-1 rounded text-xs bg-[var(--bg-secondary)] hover:bg-[var(--bg-hover)] border border-[var(--line)] text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
                >
                  {item.label}
                </Link>
              ))
            ) : (
              <Link
                to="/dashboard/profile"
                className="text-xs text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors"
              >
                Add shortcuts in Profile Settings →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Deployed Services Table / Ledger */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium text-[var(--fg-secondary)]">
            Deployed Infrastructure &amp; Orders
          </h2>
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard/orders"
              className="text-xs text-[var(--fg-secondary)] hover:text-[var(--fg)] transition-colors"
            >
              View Orders →
            </Link>
            <span className="text-xs font-mono text-[var(--fg-faint)]">
              {activeServices.length} total
            </span>
          </div>
        </div>

        {loading ? (
          <div className="vs-card p-10 text-center text-sm text-[var(--fg-muted)] font-mono">
            Loading services...
          </div>
        ) : loadFailed ? (
          <LoadError what="your services" onRetry={retryLoad} />
        ) : activeServices.length === 0 ? (
          <div className="vs-card p-10 text-center space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[var(--fg)]">No services yet</h3>
              <p className="text-xs text-[var(--fg-muted)] max-w-md mx-auto">
                Deploy a Cloud VPS, Dedicated Server, One-Click application, or SFTP storage vault in seconds.
              </p>
            </div>
            <div>
              <Link to="/dashboard/new" className="vs-btn-primary h-9 px-4 text-xs">
                <Plus className="w-3.5 h-3.5" />
                <span>Deploy First Service</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="vs-card divide-y divide-[var(--line)] overflow-hidden">
            {activeServices.map((service) => {
              const prod = service.product_id ? catalog[service.product_id] : undefined;
              const kind = classifyService(service, prod);
              const managePath = managePathFor(kind, service.id);
              const Icon = KIND_ICON[kind];
              const isHealthy = service.status === 'running' || service.status === 'active';
              const isPending = service.status === 'provisioning' || service.status === 'pending';

              return (
                <div
                  key={service.id}
                  className="group hover:bg-[var(--bg-elevated)]/60 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Icon className="w-4 h-4 text-[var(--fg-faint)] group-hover:text-[var(--fg)] transition-colors shrink-0" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isHealthy
                              ? 'bg-[var(--ok)]'
                              : isPending
                                ? 'bg-[var(--warn)] animate-pulse'
                                : 'bg-[var(--err)]'
                          }`}
                        />
                        <span className="text-sm font-medium text-[var(--fg)] font-mono truncate">
                          {service.hostname || service.name || `srv-${service.id.slice(0, 8)}`}
                        </span>
                        <span className="vs-tag uppercase">{service.status}</span>
                        {service.order_state && (
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded ${getOrderStateDisplay(service.order_state).badgeClass}`}
                          >
                            {getOrderStateDisplay(service.order_state).label}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--fg-faint)] mt-1">
                        <span>{prod?.name || service.name || 'Infrastructure Node'}</span>
                        {service.order_state_note && (
                          <span className="text-[var(--fg-muted)]">{service.order_state_note}</span>
                        )}
                        {service.ip && (
                          <span className="font-mono text-[var(--fg-muted)]">{service.ip}</span>
                        )}
                        {service.next_due && (
                          <span className="font-mono">
                            Due {new Date(service.next_due).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 shrink-0">
                    {service.price && parseFloat(service.price) > 0 && (
                      <span className="text-xs font-mono tabular-nums text-[var(--fg-muted)] hidden md:inline">
                        €{grossOf(parseFloat(service.price), taxPolicy).toFixed(2)}/mo
                      </span>
                    )}
                    <Link
                      to={managePath}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--line)] text-[var(--fg)] hover:border-[var(--line-strong)] transition-colors"
                    >
                      <span>Manage</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
