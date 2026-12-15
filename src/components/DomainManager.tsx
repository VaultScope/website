import { useState } from 'react';
import { Check, Copy, ExternalLink, Globe, Plus, RefreshCw, Star, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { sanitizeSafeUrl } from '../lib/auth';
import { joinAddress } from '../lib/gameServers';
import { useToast } from './Toast';
import { DomainAddonCheckoutModal } from './DomainAddonCheckoutModal';

export interface OcdDomainRow {
  id: string;
  domain: string;
  domain_type: 'vaultscope_subdomain' | 'custom_domain' | string;
  target_port: number;
  routing_target: string;
  routing_mode?: 'https' | 'game' | string;
  srv_service?: string | null;
  dns_verified: boolean;
  tls_status: string;
  verification_record_name: string;
  verification_record_value: string;
}

export interface DomainQuota {
  subdomain_base?: string;
  free_subdomains_included?: number;
  addon_extra_subdomains?: number;
  total_subdomain_limit?: number;
  used_subdomains?: number;
  remaining_subdomains?: number;
  used_custom_domains?: number;
}

export interface DomainAddon {
  active?: boolean;
  subscription?: { cancel_at_period_end?: boolean; next_due?: string } | null;
  partner_grant?: { expires_at?: string } | null;
}

const ROW_BUTTON =
  'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-[var(--fg-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)] disabled:opacity-50 disabled:pointer-events-none cursor-pointer transition-colors';

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() =>
        navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        })
      }
      className="p-1 rounded text-[var(--fg-faint)] hover:text-[var(--fg)] cursor-pointer shrink-0"
    >
      {done ? <Check className="w-3.5 h-3.5 text-[var(--ok)]" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

/** A DNS record the customer has to create at their own DNS provider. */
function RecordLine({ type, name, value }: { type: string; name: string; value: string }) {
  return (
    <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 px-3 py-2 text-xs font-mono">
      <span className="text-[var(--fg-muted)]">{type}</span>
      <span className="flex items-center gap-1 min-w-0">
        <span className="truncate text-[var(--fg)]">{name}</span>
        <CopyButton value={name} label={`Copy ${type} record name`} />
      </span>
      <span className="flex items-center gap-1 min-w-0">
        <span className="truncate text-[var(--accent-bright)]">{value}</span>
        <CopyButton value={value} label={`Copy ${type} record value`} />
      </span>
    </div>
  );
}

/**
 * The addresses of one OCD app or game server: its free VaultScope subdomain, any extra ones and
 * custom domains. Subdomain slots and the Domain Add-On belong to the account, not the service:
 * every app or game server adds one slot, the add-on adds five more and unlocks own domains.
 */
export function DomainManager({
  serviceId,
  hostname,
  isGame,
  gamePort,
  gameIp,
  srvService,
  domains,
  quota,
  addon,
  onChanged,
}: {
  serviceId: string;
  /** The service's main address. */
  hostname?: string | null;
  isGame: boolean;
  gamePort?: number | null;
  gameIp?: string | null;
  srvService?: string | null;
  domains: OcdDomainRow[];
  quota: DomainQuota | null;
  addon: DomainAddon | null;
  /** Reload domains, quota and the service after a change. */
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [kind, setKind] = useState<'vaultscope_subdomain' | 'custom_domain'>('vaultscope_subdomain');
  const [input, setInput] = useState('');
  const [port, setPort] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const base = quota?.subdomain_base || 'vaultscope.dev';
  const addonActive = Boolean(addon?.active);
  const cancelling = Boolean(addon?.subscription?.cancel_at_period_end);
  const used = quota?.used_subdomains ?? 0;
  const limit = quota?.total_subdomain_limit ?? 0;
  const remaining = quota?.remaining_subdomains ?? Math.max(0, limit - used);
  const services = quota?.free_subdomains_included ?? 0;
  const ownDomainLocked = kind === 'custom_domain' && !addonActive;
  const noSlotsLeft = kind === 'vaultscope_subdomain' && remaining <= 0;

  async function run(key: string, action: () => Promise<void>) {
    setBusy(key);
    try {
      await action();
    } catch (e: any) {
      toast(e?.message || 'Something went wrong', 'error');
    } finally {
      setBusy(null);
    }
  }

  const add = () =>
    run('add', async () => {
      const parsedPort = !isGame && port.trim() ? parseInt(port.trim(), 10) : undefined;
      const created: any = await api.post('/storefront/ocd/domains', {
        service_id: serviceId,
        domain_type: kind,
        domain: input.trim(),
        target_port: Number.isFinite(parsedPort) ? parsedPort : undefined,
      });
      setInput('');
      setPort('');
      toast(
        kind === 'custom_domain'
          ? `Added ${created?.domain || 'your domain'}. Create the DNS records shown below, then click Check DNS.`
          : `${created?.domain || 'Subdomain'} added.`,
        'success',
      );
      onChanged();
    });

  const check = (d: OcdDomainRow) =>
    run(`check-${d.id}`, async () => {
      const res: any = await api.post(`/storefront/ocd/domains/${d.id}/verify`, { set_as_primary_hostname: false });
      toast(res?.verified ? `${d.domain} is working.` : res?.message || `DNS for ${d.domain} is not set up yet.`, res?.verified ? 'success' : 'error');
      onChanged();
    });

  const makeMain = (d: OcdDomainRow) =>
    run(`main-${d.id}`, async () => {
      await api.post(`/storefront/ocd/domains/${d.id}/primary`, {});
      toast(`${d.domain} is now the main address.`, 'success');
      onChanged();
    });

  const remove = (d: OcdDomainRow) =>
    run(`remove-${d.id}`, async () => {
      await api.delete(`/storefront/ocd/domains/${d.id}`);
      setConfirmRemove(null);
      toast(`Removed ${d.domain}.`, 'success');
      onChanged();
    });

  const addonAction = () =>
    run('addon', async () => {
      if (cancelling) {
        await api.post('/storefront/ocd/domains/addon', {});
        toast('Domain Add-On continues.', 'success');
      } else {
        await api.delete('/storefront/ocd/domains/addon');
        toast('Domain Add-On ends at the end of the billing period.', 'success');
      }
      onChanged();
    });

  const sorted = [...domains].sort((a, b) => Number(b.domain === hostname) - Number(a.domain === hostname));

  return (
    <div className="space-y-4">
      {/* Account allowance */}
      <section
        aria-label="Domain allowance"
        className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center shrink-0">
            <Globe className="w-4.5 h-4.5 text-[var(--accent-bright)]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--fg)]">
              {used} of {limit} subdomains used <span className="font-normal text-[var(--fg-muted)]">on your account</span>
            </div>
            <div className="text-xs text-[var(--fg-muted)]">
              {services} included (one per app or game server){addonActive ? ' + 5 from the Domain Add-On' : ''}
              {' · '}
              {addonActive ? `own domains unlimited (${quota?.used_custom_domains ?? 0} in use)` : 'own domains need the Domain Add-On'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {addonActive ? (
            <>
              <span className="text-[11px] font-mono uppercase tracking-wide px-2 py-1 rounded bg-[var(--ok-bg)] text-[var(--ok)]">
                {cancelling ? 'Add-On ends at period end' : 'Domain Add-On active'}
              </span>
              {addon?.subscription && (
                <button type="button" onClick={addonAction} disabled={busy === 'addon'} className={ROW_BUTTON}>
                  {cancelling ? 'Keep Add-On' : 'Cancel Add-On'}
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="vs-btn-primary px-3.5 py-2 text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Domain Add-On · €1.99/mo per account
            </button>
          )}
        </div>
        <DomainAddonCheckoutModal
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          onActivated={(msg) => {
            toast(msg || 'Domain Add-On activated for your account.', 'success');
            onChanged();
          }}
        />
      </section>

      {/* This service's addresses */}
      <section aria-labelledby="domains-heading" className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)]">
        <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between gap-3">
          <h2 id="domains-heading" className="text-sm font-semibold text-[var(--fg)]">
            Addresses of this {isGame ? 'game server' : 'app'}
          </h2>
          <span className="text-xs text-[var(--fg-muted)]">
            {isGame
              ? srvService
                ? 'Players join with the name alone; the port is found through DNS.'
                : 'Players join with the name and the port.'
              : 'Served over HTTPS with an automatic certificate.'}
          </span>
        </div>

        {sorted.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-[var(--fg-muted)]">No address yet. Add a subdomain below.</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {sorted.map((d) => {
              const isMain = d.domain === hostname;
              const own = d.domain_type === 'custom_domain';
              const routePort = d.target_port || gamePort || null;
              const address = isGame ? joinAddress(d.domain, routePort, d.srv_service ?? srvService) : `https://${d.domain}`;
              const safeHref = !isGame && d.dns_verified ? sanitizeSafeUrl(address, false, ['https:']) : null;
              const ip = gameIp || d.routing_target.split(':')[0];
              return (
                <li key={d.id} className="px-5 py-3.5 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-mono text-sm font-semibold text-[var(--fg)] truncate">{address}</span>
                        <CopyButton value={isGame ? address : d.domain} label={`Copy ${d.domain}`} />
                        {safeHref && (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${d.domain}`}
                            className="p-1 rounded text-[var(--fg-faint)] hover:text-[var(--fg)]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {isMain && (
                          <span className="text-[10px] font-mono uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-bright)]">
                            Main
                          </span>
                        )}
                        <span className="text-[10px] font-mono uppercase tracking-wide px-1.5 py-0.5 rounded ring-1 ring-[var(--line)] text-[var(--fg-muted)]">
                          {own ? 'Own domain' : 'VaultScope'}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${d.dns_verified ? 'bg-[var(--ok)]' : 'bg-[var(--warn)]'}`}
                        />
                        <span className={d.dns_verified ? 'text-[var(--ok)]' : 'text-[var(--warn)]'}>
                          {d.dns_verified ? 'Working' : own ? 'Waiting for your DNS records' : 'DNS not set up yet'}
                        </span>
                        <span className="text-[var(--fg-faint)]">
                          {isGame ? `· leads to ${d.routing_target}` : `· port ${d.target_port}`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {d.dns_verified && !isMain && (
                        <button type="button" onClick={() => makeMain(d)} disabled={busy !== null} className={ROW_BUTTON}>
                          <Star className="w-3.5 h-3.5" />
                          Make main
                        </button>
                      )}
                      <button type="button" onClick={() => check(d)} disabled={busy !== null} className={ROW_BUTTON}>
                        <RefreshCw className={`w-3.5 h-3.5 ${busy === `check-${d.id}` ? 'animate-spin' : ''}`} />
                        Check DNS
                      </button>
                      {confirmRemove === d.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => remove(d)}
                            disabled={busy !== null}
                            className={`${ROW_BUTTON} text-[var(--err)] hover:text-[var(--err)]`}
                          >
                            Remove {d.domain}
                          </button>
                          <button type="button" onClick={() => setConfirmRemove(null)} className={ROW_BUTTON}>
                            Keep
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemove(d.id)}
                          aria-label={`Remove ${d.domain}`}
                          className={`${ROW_BUTTON} hover:text-[var(--err)]`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {own && !d.dns_verified && (
                    <div className="rounded-lg ring-1 ring-[var(--line)] bg-[var(--bg)]">
                      <div className="px-3 pt-2 text-[11px] text-[var(--fg-muted)]">
                        Create these records at your DNS provider, then click Check DNS:
                      </div>
                      <div className="divide-y divide-[var(--line)]">
                        <RecordLine type="TXT" name={d.verification_record_name} value={d.verification_record_value} />
                        {isGame ? (
                          <>
                            <RecordLine type="A" name={d.domain} value={ip} />
                            {(d.srv_service ?? srvService) && routePort ? (
                              <RecordLine
                                type="SRV"
                                name={`${d.srv_service ?? srvService}.${d.domain}`}
                                value={`0 5 ${routePort} ${d.domain}`}
                              />
                            ) : null}
                          </>
                        ) : (
                          <RecordLine type="CNAME" name={d.domain} value={`fsn1.${base}`} />
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {/* Add an address */}
        <div className="px-5 py-4 border-t border-[var(--line)] space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[var(--fg)]">Add an address</span>
            <div role="radiogroup" aria-label="Address type" className="inline-flex rounded-lg ring-1 ring-[var(--line)] p-0.5">
              {(
                [
                  ['vaultscope_subdomain', `Subdomain of ${base}`],
                  ['custom_domain', 'Your own domain'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={kind === value}
                  onClick={() => setKind(value)}
                  className={`px-3 py-1 rounded-md text-xs cursor-pointer transition-colors ${
                    kind === value ? 'bg-[var(--bg-subtle)] text-[var(--fg)] font-medium' : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--fg-muted)]">
              {kind === 'vaultscope_subdomain'
                ? `${remaining} left on your account`
                : addonActive
                  ? 'Unlimited with your Domain Add-On'
                  : 'Needs the Domain Add-On'}
            </span>
          </div>

          <form
            className="flex flex-col sm:flex-row gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (input.trim() && !ownDomainLocked && !noSlotsLeft) add();
            }}
          >
            <label className="flex-1 flex items-center rounded-lg bg-[var(--bg)] border border-[var(--line)] focus-within:border-[var(--accent-bright)] overflow-hidden">
              <span className="sr-only">{kind === 'vaultscope_subdomain' ? 'Subdomain name' : 'Domain'}</span>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={kind === 'vaultscope_subdomain' ? (isGame ? 'my-server' : 'my-app') : isGame ? 'play.example.com' : 'app.example.com'}
                autoComplete="off"
                spellCheck={false}
                className="flex-1 min-w-0 bg-transparent px-3 py-2 text-xs font-mono text-[var(--fg)] focus:outline-none"
              />
              {kind === 'vaultscope_subdomain' && (
                <span className="px-3 py-2 text-xs font-mono text-[var(--fg-muted)] bg-[var(--bg-subtle)] border-l border-[var(--line)]">
                  .{base}
                </span>
              )}
            </label>
            {!isGame && (
              <label className="sm:w-32">
                <span className="sr-only">Port</span>
                <input
                  type="number"
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  placeholder="Port (auto)"
                  min={1}
                  max={65535}
                  className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)]"
                />
              </label>
            )}
            <button
              type="submit"
              disabled={busy === 'add' || !input.trim() || ownDomainLocked || noSlotsLeft}
              className="vs-btn-primary px-4 py-2 text-xs font-medium cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {busy === 'add' ? 'Adding…' : 'Add'}
            </button>
          </form>
          {(ownDomainLocked || noSlotsLeft) && (
            <p className="text-xs text-[var(--fg-muted)]">
              {ownDomainLocked
                ? 'Your own domains need the Domain Add-On (€1.99/mo for the whole account). It also adds 5 subdomains.'
                : addonActive
                  ? 'All subdomains of your account are in use. Remove one, or use your own domain.'
                  : 'All subdomains of your account are in use. The Domain Add-On adds 5 more for the whole account.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
