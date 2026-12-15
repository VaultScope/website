import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, EyeOff, Server } from 'lucide-react';
import { ServiceBadge, ServiceCard, ServiceGrid } from '../../components/ServiceCard';
import { formatDate, formatMonthly } from '../../lib/serviceDisplay';
import { api } from '../../lib/api';
import { classifyService } from '../../lib/serviceKind';
import { LoadError } from '../../components/LoadError';

function maskIp(ip?: string) {
  if (!ip || ip === 'Pending' || ip === 'Unassigned') return ip || 'Pending';
  const parts = ip.split('.');
  if (parts.length === 4) return `${parts[0]}.•••.•••.•••`;
  return ip.slice(0, 4) + '••••';
}

export function VpsList() {
  const [services, setServices] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [revealedIps, setRevealedIps] = useState<Record<string, boolean>>({});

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
        setServices(list.filter((s: any) => classifyService(s, catMap[s.product_id]) === 'vps'));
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

  const toggleIp = (id: string) =>
    setRevealedIps((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
            Virtual Private Servers
          </h1>
          <p className="text-xs text-[var(--fg-muted)]">
            KVM compute instances backed by AMD EPYC™ processors and Enterprise RAID storage.
          </p>
        </div>
        <Link
          to="/dashboard/new?category=vps"
          className="vs-btn-primary px-4 py-2 text-xs font-medium self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Deploy VPS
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
          <p className="text-sm text-[var(--fg-muted)]">No VPS instances found.</p>
          <Link
            to="/dashboard/new?category=vps"
            className="vs-btn-secondary px-4 py-2 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Deploy your first VPS
          </Link>
        </div>
      ) : (
        <ServiceGrid
          label="Virtual private servers"
          columns={[
            { label: 'IPv4' },
            { label: 'Hostname', secondary: true },
            { label: 'vCPU' },
            { label: 'Memory' },
            { label: 'Location', secondary: true },
            { label: 'OS', secondary: true },
            { label: 'Price' },
            { label: 'Next renewal' },
          ]}
        >
          {services.map((vps) => {
            const prod = catalog[vps.product_id] || {};
            const specs = prod.specs || {};
            const ip = vps.ip && vps.ip !== 'Pending' ? vps.ip : '';
            return (
              <ServiceCard
                key={vps.id}
                icon={Server}
                title={vps.name || vps.hostname || `srv-${vps.id.slice(0, 8)}`}
                href={`/dashboard/vps/${vps.id}`}
                status={vps.status}
                subtitle={prod.name || 'VPS'}
                badges={
                  vps.cancel_at_period_end || vps.suspended_for_nonpayment ? (
                    <>
                      {vps.cancel_at_period_end && <ServiceBadge tone="warn">Cancels at period end</ServiceBadge>}
                      {vps.suspended_for_nonpayment && <ServiceBadge tone="warn">Unpaid invoice</ServiceBadge>}
                    </>
                  ) : undefined
                }
                facts={[
                  {
                    label: 'IPv4',
                    mono: true,
                    value: ip ? (
                      <span className="inline-flex items-center gap-1">
                        {revealedIps[vps.id] ? ip : maskIp(ip)}
                        <button
                          type="button"
                          onClick={() => toggleIp(vps.id)}
                          aria-label={revealedIps[vps.id] ? 'Hide IP address' : 'Reveal IP address'}
                          title={revealedIps[vps.id] ? 'Hide IP' : 'Reveal IP'}
                          className="p-0.5 text-[var(--fg-faint)] hover:text-[var(--fg)] cursor-pointer"
                        >
                          {revealedIps[vps.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </span>
                    ) : (
                      'Pending'
                    ),
                  },
                  { label: 'Hostname', value: vps.hostname || '—', mono: true },
                  { label: 'vCPU', value: specs.cpu || specs.server_type || '—', mono: true },
                  { label: 'Memory', value: specs.ram || '—', mono: true },
                  { label: 'Location', value: specs.location || '—' },
                  { label: 'OS', value: vps.config?.os_template || specs.image || '—', mono: true },
                  { label: 'Price', value: formatMonthly(vps.price, vps.billing_cycle), mono: true },
                  { label: 'Next renewal', value: formatDate(vps.next_due), mono: true },
                ]}
              />
            );
          })}
        </ServiceGrid>
      )}
    </div>
  );
}
