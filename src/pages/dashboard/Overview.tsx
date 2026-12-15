import { useState, useEffect, type ReactNode } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Server,
  HardDrive,
  Cpu,
  Gamepad2,
  FolderLock,
  SlidersHorizontal,
  AlertTriangle,
  Clock,
  CreditCard,
  LifeBuoy,
  Activity,
  Info,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../../lib/api';
import { classifyService, managePath as managePathFor, SERVICE_KIND_LABEL, type ServiceKind } from '../../lib/serviceKind';
import { ServiceBadge, ServiceCard, ServiceGrid, type ServiceColumn } from '../../components/ServiceCard';
import { formatDate, formatMonthly } from '../../lib/serviceDisplay';
import { gameFromSlug, gameIconUrl } from '../../lib/gameServers';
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
  ocd_template_slug?: string | null;
}

const OVERVIEW_COLUMNS: ServiceColumn[] = [
  { label: 'Type' },
  { label: 'Address', wide: true, secondary: true },
  { label: 'Price' },
  { label: 'Next renewal' },
];

const KIND_ICON: Record<ServiceKind, LucideIcon> = {
  vps: Server,
  dedicated: HardDrive,
  ocd: Cpu,
  game: Gamepad2,
  storage: FolderLock,
  unknown: Server,
};

interface TicketItem {
  id: string;
  ticket_number?: string;
  subject: string;
  status: string;
  updated_at?: string;
}

interface ActivityItem {
  id: string;
  action?: string;
  detail?: string;
  created_at: string;
}

const TICKET_STATUS_LABEL: Record<string, string> = {
  open: 'Open',
  in_progress: 'In progress',
  waiting_customer: 'Waiting for you',
};

function timeAgo(iso?: string): string {
  if (!iso) return '';
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/** Right-hand panel card on wide screens: a titled block with a link to its full page. */
function RailCard({
  icon: Icon,
  title,
  link,
  linkLabel,
  children,
}: {
  icon: typeof Activity;
  title: string;
  link: string;
  linkLabel: string;
  children: ReactNode;
}) {
  return (
    <section className="vs-card overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--line)]">
        <h2 className="flex items-center gap-2 text-xs font-medium text-[var(--fg-secondary)]">
          <Icon className="w-3.5 h-3.5 text-[var(--fg-faint)]" />
          {title}
        </h2>
        <Link to={link} className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors">
          {linkLabel} →
        </Link>
      </div>
      {children}
    </section>
  );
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
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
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
      api.get('/storefront/tickets').catch(() => []),
      api.get('/storefront/activity?limit=6').catch(() => []),
    ]).then(([srvRes, catData, billData, cfgData, ticketData, activityData]) => {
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
      setTickets(Array.isArray(ticketData) ? ticketData : []);
      setActivity(Array.isArray(activityData) ? activityData.slice(0, 6) : []);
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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem] items-start">
      {/* Deployed Services Table / Ledger */}
      <div className="space-y-3 min-w-0">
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
          <ServiceGrid label="Your services" columns={OVERVIEW_COLUMNS}>
            {activeServices.map((service) => {
              const prod = service.product_id ? catalog[service.product_id] : undefined;
              const kind = classifyService(service, prod);
              const title = service.name || service.hostname || `srv-${service.id.slice(0, 8)}`;
              const icon = kind === 'game' ? gameIconUrl(gameFromSlug(service.ocd_template_slug)) : null;
              const orderState =
                service.order_state && service.order_state !== 'active' ? getOrderStateDisplay(service.order_state) : null;
              const price = Number.parseFloat(service.price || '0');

              return (
                <ServiceCard
                  key={service.id}
                  icon={KIND_ICON[kind]}
                  logoUrl={icon}
                  logoFill={Boolean(icon)}
                  title={title}
                  subtitle={prod?.name && prod.name !== title ? prod.name : undefined}
                  href={managePathFor(kind, service.id)}
                  status={service.status}
                  badges={orderState ? <ServiceBadge tone="warn">{orderState.shortLabel}</ServiceBadge> : undefined}
                  facts={[
                    { label: 'Type', value: SERVICE_KIND_LABEL[kind] },
                    {
                      label: 'Address',
                      value: service.hostname && service.hostname !== title ? service.hostname : service.ip || '—',
                      mono: true,
                    },
                    {
                      label: 'Price',
                      value: formatMonthly(price > 0 ? grossOf(price, taxPolicy) : 0, service.billing_cycle),
                      mono: true,
                    },
                    { label: 'Next renewal', value: formatDate(service.next_due), mono: true },
                  ]}
                >
                  {service.order_state_note && (
                    <p className="flex items-start gap-2 rounded-md bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--fg-muted)]">
                      <Info className="w-3.5 h-3.5 mt-px shrink-0 text-[var(--fg-faint)]" aria-hidden="true" />
                      <span>{service.order_state_note}</span>
                    </p>
                  )}
                </ServiceCard>
              );
            })}
          </ServiceGrid>
        )}
      </div>

      {!loading && !loadFailed && (
        <aside className="space-y-4 xl:sticky xl:top-20" aria-label="Account summary">
          <RailCard icon={CreditCard} title="Billing" link="/dashboard/profile/billing" linkLabel="Invoices">
            <dl className="divide-y divide-[var(--line)] text-xs">
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-[var(--fg-muted)]">Open balance</dt>
                <dd
                  className={`font-mono tabular-nums font-semibold ${
                    hasOverdueInvoices ? 'text-[var(--err)]' : 'text-[var(--fg)]'
                  }`}
                >
                  {billingInfo?.balance || '€0.00'}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-[var(--fg-muted)]">Open invoices</dt>
                <dd className="font-mono tabular-nums text-[var(--fg)]">
                  {Number(billingInfo?.open_invoices_count || 0)}
                  {Number(billingInfo?.overdue_invoices_count || 0) > 0 && (
                    <span className="text-[var(--err)]"> ({billingInfo.overdue_invoices_count} overdue)</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-[var(--fg-muted)]">Next charge</dt>
                <dd className="font-mono tabular-nums text-[var(--fg)]">
                  {billingInfo?.next_charge ? new Date(billingInfo.next_charge).toLocaleDateString() : '—'}
                </dd>
              </div>
            </dl>
          </RailCard>

          <RailCard icon={LifeBuoy} title="Open tickets" link="/dashboard/support" linkLabel="Support">
            {(() => {
              const open = tickets.filter((t) => t.status !== 'closed').slice(0, 4);
              if (open.length === 0) {
                return <p className="px-4 py-3 text-xs text-[var(--fg-faint)]">No open tickets.</p>;
              }
              return (
                <ul className="divide-y divide-[var(--line)]">
                  {open.map((t) => (
                    <li key={t.id}>
                      <Link
                        to={`/dashboard/support/${t.id}`}
                        className="block px-4 py-2.5 hover:bg-[var(--bg-elevated)]/60 transition-colors"
                      >
                        <div className="text-xs text-[var(--fg)] truncate">{t.subject}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--fg-faint)]">
                          <span
                            className={
                              t.status === 'waiting_customer' ? 'text-[var(--warn)] font-medium' : undefined
                            }
                          >
                            {TICKET_STATUS_LABEL[t.status] || t.status}
                          </span>
                          {t.updated_at && <span>· {timeAgo(t.updated_at)}</span>}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </RailCard>

          <RailCard icon={Activity} title="Recent activity" link="/dashboard/profile/activity" linkLabel="All activity">
            {activity.length === 0 ? (
              <p className="px-4 py-3 text-xs text-[var(--fg-faint)]">Nothing yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {activity.map((a) => (
                  <li key={a.id} className="px-4 py-2.5">
                    <div className="text-xs text-[var(--fg-secondary)] line-clamp-2">{a.detail || a.action}</div>
                    <div className="mt-0.5 text-[11px] text-[var(--fg-faint)]">{timeAgo(a.created_at)}</div>
                  </li>
                ))}
              </ul>
            )}
          </RailCard>
        </aside>
      )}
      </div>
    </div>
  );
}
