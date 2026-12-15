import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, HardDrive } from 'lucide-react';
import { ServiceBadge, ServiceCard, ServiceGrid } from '../../components/ServiceCard';
import { formatDate, formatMonthly } from '../../lib/serviceDisplay';
import { api } from '../../lib/api';
import { classifyService } from '../../lib/serviceKind';
import { LoadError } from '../../components/LoadError';
import { getOrderStateDisplay } from '../../lib/orderState';

export function DsList() {
  const [services, setServices] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/storefront/services'),
      // The catalog only adds display details; services still list without it.
      api.get('/storefront/catalog').catch(() => []),
    ])
      .then(([srvData, catData]) => {
        if (!active) return;
        const catMap: Record<string, any> = {};
        if (Array.isArray(catData)) {
          for (const p of catData) catMap[p.id] = p;
        }
        setCatalog(catMap);
        const list = Array.isArray(srvData) ? srvData : [];
        setServices(list.filter((s: any) => classifyService(s, catMap[s.product_id]) === 'dedicated'));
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

  const retry = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
              Dedicated Servers
            </h1>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Single-tenant bare-metal nodes with dedicated IPMI/KVM and hardware RAID storage.
          </p>
        </div>
        <Link
          to="/dashboard/new?category=ds"
          className="vs-btn-primary px-4 py-2 text-xs font-medium self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Order Dedicated
        </Link>
      </div>

      {loading ? (
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)] font-mono">
          Loading...
        </div>
      ) : loadFailed ? (
        <LoadError what="your services" onRetry={retry} />
      ) : services.length === 0 ? (
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center space-y-3">
          <p className="text-sm text-[var(--fg-muted)]">No Dedicated Servers found.</p>
          <Link
            to="/dashboard/new?category=ds"
            className="vs-btn-secondary px-4 py-2 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Order Bare-Metal Server
          </Link>
        </div>
      ) : (
        <ServiceGrid
          label="Dedicated servers"
          columns={[
            { label: 'IPv4' },
            { label: 'Hostname', secondary: true },
            { label: 'Processor' },
            { label: 'Memory' },
            { label: 'Storage', secondary: true },
            { label: 'Location', secondary: true },
            { label: 'Price' },
            { label: 'Next renewal' },
          ]}
        >
          {services.map((ds) => {
            const prod = catalog[ds.product_id] || {};
            const specs = prod.specs || {};
            const orderState = ds.order_state && ds.order_state !== 'active' ? getOrderStateDisplay(ds.order_state) : null;
            return (
              <ServiceCard
                key={ds.id}
                icon={HardDrive}
                title={ds.name || ds.hostname || `ds-${ds.id.slice(0, 8)}`}
                href={`/dashboard/ds/${ds.id}`}
                status={ds.status}
                subtitle={prod.name || specs.server_type || 'Dedicated Server'}
                badges={
                  orderState || ds.cancel_at_period_end ? (
                    <>
                      {orderState && (
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${orderState.badgeClass}`}>
                          {orderState.label}
                        </span>
                      )}
                      {ds.cancel_at_period_end && <ServiceBadge tone="warn">Cancels at period end</ServiceBadge>}
                    </>
                  ) : undefined
                }
                facts={[
                  { label: 'IPv4', value: ds.ip || 'Pending', mono: true },
                  { label: 'Hostname', value: ds.hostname || '—', mono: true },
                  { label: 'Processor', value: specs.cpu || specs.server_type || '—' },
                  { label: 'Memory', value: specs.ram || '—' },
                  { label: 'Storage', value: specs.disk || '—' },
                  { label: 'Location', value: specs.location || '—' },
                  { label: 'Price', value: formatMonthly(ds.price, ds.billing_cycle), mono: true },
                  { label: 'Next renewal', value: formatDate(ds.next_due), mono: true },
                ]}
              >
                {ds.order_state_note && <p className="text-[11px] text-[var(--fg-muted)]">{ds.order_state_note}</p>}
              </ServiceCard>
            );
          })}
        </ServiceGrid>
      )}
    </div>
  );
}
