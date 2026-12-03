import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowUpRight, HardDrive } from 'lucide-react';
import { api } from '../../lib/api';
import { getOrderStateDisplay } from '../../lib/orderState';

export function DsList() {
  const [services, setServices] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/storefront/services').catch(() => []),
      api.get('/storefront/catalog').catch(() => []),
    ]).then(([srvData, catData]) => {
      const catMap: Record<string, any> = {};
      if (Array.isArray(catData)) {
        for (const p of catData) catMap[p.id] = p;
      }
      setCatalog(catMap);

      if (Array.isArray(srvData)) {
        const filtered = srvData.filter((s: any) => {
          const prod = catMap[s.product_id];
          if (!prod) return false;
          const cat = String(prod.category || '').toLowerCase();
          const prov = String(prod.provider || '').toLowerCase();
          return (
            cat === 'ds' ||
            cat === 'dedicated' ||
            cat === 'dedicated servers' ||
            cat === 'bare-metal' ||
            prov === 'vaultscope_dedicated' ||
            prov === 'reliablesite'
          );
        });
        setServices(filtered);
      }
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
              Dedicated Servers
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase tracking-wider bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/30">
              Beta
            </span>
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
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)] font-mono">
          Loading...
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--line)] p-12 text-center space-y-3">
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
        <div className="rounded-xl bg-[var(--bg-card)] backdrop-blur-md border border-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] divide-y divide-[var(--line)] overflow-hidden">
          {services.map((ds) => {
            const prod = catalog[ds.product_id] || {};
            const specs = prod.specs || {};
            const isHealthy = ds.status === 'running' || ds.status === 'active';

            return (
              <div
                key={ds.id}
                className="hover:bg-[var(--bg-elevated)] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <HardDrive className="w-4 h-4 text-[var(--accent-bright)] shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isHealthy ? 'bg-[var(--ok)]' : 'bg-[var(--warn)]'
                        }`}
                      />
                      <span className="text-sm font-medium text-[var(--fg)] font-mono truncate">
                        {ds.hostname || `ds-${ds.id.slice(0, 8)}`}
                      </span>
                      <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--fg-muted)]">
                        {ds.status}
                      </span>
                      {ds.order_state && (
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded ${getOrderStateDisplay(ds.order_state).badgeClass}`}
                        >
                          {getOrderStateDisplay(ds.order_state).label}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--fg-faint)] mt-1">
                      <span className="text-[var(--fg-muted)]">
                        {prod.name || specs.server_type || 'Dedicated Server'}
                      </span>
                      <span>{specs.location || 'EU-Central'}</span>
                      <span className="font-mono">{specs.ram || '—'}</span>
                      {specs.disk && <span className="font-mono">{specs.disk}</span>}
                    </div>
                    {ds.order_state_note && (
                      <div className="text-[11px] text-[var(--fg-muted)] mt-1">
                        {ds.order_state_note}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 shrink-0">
                  {ds.ip && (
                    <span className="text-xs font-mono text-[var(--fg-muted)] bg-[var(--bg-subtle)] px-2.5 py-1 rounded">
                      {ds.ip}
                    </span>
                  )}
                  {ds.next_due && (
                    <span className="text-xs font-mono text-[var(--fg-faint)] hidden sm:inline">
                      Due {new Date(ds.next_due).toLocaleDateString()}
                    </span>
                  )}
                  <Link
                    to={`/dashboard/ds/${ds.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    Manage
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
