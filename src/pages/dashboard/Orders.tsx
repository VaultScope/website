import { useEffect, useState } from 'react';
import { ClipboardList, Cpu, FolderLock, Gamepad2, HardDrive, Info, Package, Server, type LucideIcon } from 'lucide-react';
import { api } from '../../lib/api';
import { classifyService, managePath as managePathFor, SERVICE_KIND_LABEL, type ServiceKind } from '../../lib/serviceKind';
import { LoadError } from '../../components/LoadError';
import { ServiceCard, ServiceGrid, type ServiceColumn } from '../../components/ServiceCard';
import { getOrderStateDisplay } from '../../lib/orderState';
import { formatDate, formatMonthly } from '../../lib/serviceDisplay';
import { gameFromSlug, gameIconUrl } from '../../lib/gameServers';

/**
 * Short order number. Service ids are time-ordered, so their first characters are the same for
 * orders placed close together; the last ones tell orders apart.
 */
function orderNumber(id: string): string {
  return id.replace(/-/g, '').slice(-8).toUpperCase();
}

const ORDER_COLUMNS: ServiceColumn[] = [
  { label: 'Order no.' },
  { label: 'Type' },
  { label: 'Address', wide: true, secondary: true },
  { label: 'Ordered' },
  { label: 'Price' },
];

const KIND_ICON: Record<ServiceKind, LucideIcon> = {
  vps: Server,
  dedicated: HardDrive,
  ocd: Cpu,
  game: Gamepad2,
  storage: FolderLock,
  unknown: Package,
};

interface ServiceOrder {
  id: string;
  name?: string;
  hostname?: string;
  status: string;
  order_state?: string;
  order_state_note?: string | null;
  order_state_updated_at?: string | null;
  product_id?: string;
  product_category?: string | null;
  product_provider?: string | null;
  ip?: string;
  price?: string;
  billing_cycle?: string | null;
  ocd_template_slug?: string | null;
  created_at?: string;
}

interface CatalogProduct {
  id: string;
  name: string;
  category?: string;
  provider?: string;
}

export function DashboardOrders() {
  const [services, setServices] = useState<ServiceOrder[]>([]);
  const [catalog, setCatalog] = useState<Record<string, CatalogProduct>>({});
  const [filterState, setFilterState] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/storefront/services'), api.get('/storefront/catalog').catch(() => [])])
      .then(([srvData, catData]) => {
        if (!active) return;
        setServices(Array.isArray(srvData) ? srvData : []);
        const map: Record<string, CatalogProduct> = {};
        if (Array.isArray(catData)) {
          for (const p of catData) map[p.id] = p;
        }
        setCatalog(map);
        setLoadFailed(false);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filtered = services.filter((s) => {
    if (filterState === 'all') return true;
    return (s.order_state || 'active').toLowerCase() === filterState;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
            Orders &amp; Provisioning Status
          </h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Track every order from payment to delivery. Dedicated servers are provisioned regularly within up to 7 business days after payment succeeds.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <select
            aria-label="Filter by order state"
            value={filterState}
            onChange={(e) => setFilterState(e.target.value)}
            className="rounded-md bg-[var(--bg-card)] border border-[var(--line)] px-3 py-2 text-xs text-[var(--fg)] focus:outline-none"
          >
            <option value="all">All Order States</option>
            <option value="payment_received">Payment Received</option>
            <option value="provisioning">Provisioning</option>
            <option value="hardware_setup">Hardware Setup</option>
            <option value="active">Active / Ready</option>
            <option value="action_required">Action Required</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)] font-mono">
          Loading orders...
        </div>
      ) : loadFailed ? (
        <LoadError
          what="your orders"
          onRetry={() => {
            setLoading(true);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center space-y-3">
          <ClipboardList className="w-6 h-6 mx-auto text-[var(--fg-faint)]" />
          <p className="text-sm text-[var(--fg-muted)]">No orders found matching this filter.</p>
        </div>
      ) : (
        <ServiceGrid label="Orders" nameHeading="Order" columns={ORDER_COLUMNS}>
          {filtered.map((order) => {
            const prod = order.product_id ? catalog[order.product_id] : undefined;
            const stateInfo = getOrderStateDisplay(order.order_state);
            const kind = classifyService(order, prod);
            const managePath = kind === 'unknown' ? undefined : managePathFor(kind, order.id);
            const title = order.name || prod?.name || 'Infrastructure Order';
            const icon = kind === 'game' ? gameIconUrl(gameFromSlug(order.ocd_template_slug)) : null;

            return (
              <ServiceCard
                key={order.id}
                icon={KIND_ICON[kind]}
                logoUrl={icon}
                logoFill={Boolean(icon)}
                title={title}
                subtitle={prod?.name && prod.name !== title ? prod.name : undefined}
                href={managePath}
                manageLabel="View details"
                status={stateInfo.value}
                statusLabel={stateInfo.shortLabel}
                tone={stateInfo.tone}
                facts={[
                  { label: 'Order no.', value: `#${orderNumber(order.id)}`, mono: true },
                  { label: 'Type', value: SERVICE_KIND_LABEL[kind] },
                  { label: 'Address', value: order.hostname || order.ip || '—', mono: true },
                  { label: 'Ordered', value: formatDate(order.created_at), mono: true },
                  { label: 'Price', value: formatMonthly(order.price, order.billing_cycle), mono: true },
                ]}
              >
                {order.order_state_note && (
                  <p className="flex items-start gap-2 rounded-md bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--fg-muted)]">
                    <Info className="w-3.5 h-3.5 mt-px shrink-0 text-[var(--fg-faint)]" aria-hidden="true" />
                    <span>{order.order_state_note}</span>
                  </p>
                )}
              </ServiceCard>
            );
          })}
        </ServiceGrid>
      )}
    </div>
  );
}
