import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, Play, Plus, RotateCw, Square } from 'lucide-react';
import { CARD_ICON_BUTTON, ServiceBadge, ServiceCard, ServiceGrid } from '../../components/ServiceCard';
import { formatDate, formatMonthly } from '../../lib/serviceDisplay';
import { api } from '../../lib/api';
import { classifyService } from '../../lib/serviceKind';
import { gameFromSlug, gameIconUrl, gameName, joinAddress, type GameType } from '../../lib/gameServers';
import { LoadError } from '../../components/LoadError';
import { useToast } from '../../components/Toast';

type PowerAction = 'start' | 'stop' | 'restart';

const RUNNING = new Set(['running', 'active']);
const STOPPED = new Set(['stopped', 'offline']);
const BUSY = new Set(['pending', 'provisioning', 'installing', 'starting', 'stopping', 'reinstalling']);

/** /dashboard/games: every game server on the account. Each one is managed on its own page. */
export function GameServersList() {
  const { toast } = useToast();
  const [services, setServices] = useState<any[]>([]);
  const [games, setGames] = useState<Record<string, GameType>>({});
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pending, setPending] = useState<Record<string, PowerAction | undefined>>({});

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/storefront/services'),
      // The catalog tells game servers apart; game types only add display details; servers still list without them.
      api.get('/storefront/catalog').catch(() => []),
      api.get('/storefront/ocd/games').catch(() => []),
    ])
      .then(([srvData, catData, gameData]: any) => {
        if (!active) return;
        const catMap: Record<string, any> = {};
        if (Array.isArray(catData)) for (const p of catData) catMap[p.id] = p;
        const gameMap: Record<string, GameType> = {};
        if (Array.isArray(gameData)) for (const g of gameData) gameMap[g.slug] = g;
        setGames(gameMap);
        const list = Array.isArray(srvData) ? srvData : [];
        setServices(list.filter((s: any) => classifyService(s, catMap[s.product_id]) === 'game'));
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

  const reload = () => setReloadKey((k) => k + 1);
  const retry = () => {
    setLoading(true);
    reload();
  };

  const power = async (server: any, action: PowerAction) => {
    const label = server.name || server.hostname || 'this server';
    if (action === 'stop' && !window.confirm(`Stop ${label}? Players on it will be disconnected.`)) return;
    setPending((p) => ({ ...p, [server.id]: action }));
    try {
      await api.post(`/storefront/services/${encodeURIComponent(server.id)}/${action}`);
      toast(
        action === 'start' ? `${label} is starting.` : action === 'stop' ? `${label} is stopping.` : `${label} is restarting.`,
        'success',
      );
      reload();
    } catch (e: any) {
      toast(e?.message || `Could not ${action} ${label}.`, 'error');
    } finally {
      setPending((p) => ({ ...p, [server.id]: undefined }));
    }
  };

  const running = services.filter((s) => RUNNING.has(String(s.status))).length;
  // Several servers of the same game and plan get the same default name (and, when ordered within
  // about a minute, the same default hostname). Tag those with the random tail of their id.
  const baseTitle = (srv: any) => srv.name || srv.hostname || 'Game server';
  const titleCount = services.reduce<Record<string, number>>((acc, srv) => {
    acc[baseTitle(srv)] = (acc[baseTitle(srv)] ?? 0) + 1;
    return acc;
  }, {});
  const shortId = (srv: any) => String(srv.id).replace(/-/g, '').slice(-6);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">Game Servers</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Minecraft, FiveM, Rust, Palworld and Satisfactory servers.
            {services.length > 0 && (
              <span className="font-mono text-[var(--fg-faint)]">
                {' '}
                {running}/{services.length} running
              </span>
            )}
          </p>
        </div>
        <Link
          to="/dashboard/new?category=game"
          className="vs-btn-primary px-4 py-2 text-xs font-medium self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          New game server
        </Link>
      </div>

      {loading ? (
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center text-sm text-[var(--fg-muted)] font-mono">
          Loading...
        </div>
      ) : loadFailed ? (
        <LoadError what="your game servers" onRetry={retry} />
      ) : services.length === 0 ? (
        <div className="rounded-xl bg-[var(--bg-card)] ring-1 ring-[var(--line)] p-12 text-center space-y-3">
          <Gamepad2 className="w-6 h-6 mx-auto text-[var(--fg-faint)]" aria-hidden="true" />
          <p className="text-sm text-[var(--fg-muted)]">No game servers yet.</p>
          <Link to="/dashboard/new?category=game" className="vs-btn-secondary px-4 py-2 text-xs font-medium">
            <Plus className="w-3.5 h-3.5" />
            Create your first game server
          </Link>
        </div>
      ) : (
        <ServiceGrid
          label="Game servers"
          columns={[{ label: 'Address', wide: true }, { label: 'Ordered' }, { label: 'Price' }, { label: 'Next renewal' }]}
        >
          {services.map((srv) => {
            const type = srv.ocd_template_slug ? games[srv.ocd_template_slug] : undefined;
            const game = type?.game?.game || gameFromSlug(srv.ocd_template_slug);
            const status = String(srv.status || 'unknown');
            const isRunning = RUNNING.has(status);
            const isStopped = STOPPED.has(status);
            const isBusy = BUSY.has(status) || Boolean(pending[srv.id]);
            const duplicate = (titleCount[baseTitle(srv)] ?? 0) > 1;
            const tag = duplicate ? `#${shortId(srv)}` : undefined;
            const title = tag ? `${baseTitle(srv)} ${tag}` : baseTitle(srv);
            const port = Array.isArray(srv.ports) ? srv.ports.find((p: any) => p.is_primary)?.port : undefined;
            return (
              <ServiceCard
                key={srv.id}
                icon={Gamepad2}
                logoUrl={gameIconUrl(game) ?? type?.logo_url}
                logoFill
                title={baseTitle(srv)}
                titleSuffix={tag}
                href={`/dashboard/games/${srv.id}`}
                status={status}
                subtitle={type ? `${gameName(type.game?.game || '')} · ${type.name}` : srv.ocd_template_slug || 'Game server'}
                badges={
                  srv.cancel_at_period_end || srv.is_trial ? (
                    <>
                      {srv.is_trial && <ServiceBadge tone="accent">Trial</ServiceBadge>}
                      {srv.cancel_at_period_end && <ServiceBadge tone="warn">Cancels at period end</ServiceBadge>}
                    </>
                  ) : undefined
                }
                facts={[
                  { label: 'Address', value: joinAddress(srv.hostname, port, type?.game?.srv) || 'Pending', mono: true },
                  { label: 'Ordered', value: formatDate(srv.created_at), mono: true },
                  { label: 'Price', value: formatMonthly(srv.price, srv.billing_cycle), mono: true },
                  { label: 'Next renewal', value: formatDate(srv.next_due), mono: true },
                ]}
                actions={
                  <div className="flex items-center gap-1" role="group" aria-label={`Power controls for ${title}`}>
                    <button
                      type="button"
                      onClick={() => power(srv, 'start')}
                      disabled={isBusy || isRunning}
                      aria-label={`Start ${title}`}
                      title="Start"
                      className={`${CARD_ICON_BUTTON} hover:!text-[var(--ok)]`}
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => power(srv, 'restart')}
                      disabled={isBusy || isStopped}
                      aria-label={`Restart ${title}`}
                      title="Restart"
                      className={CARD_ICON_BUTTON}
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${pending[srv.id] === 'restart' ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => power(srv, 'stop')}
                      disabled={isBusy || isStopped}
                      aria-label={`Stop ${title}`}
                      title="Stop"
                      className={`${CARD_ICON_BUTTON} hover:!text-[var(--err)]`}
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>
                  </div>
                }
              />
            );
          })}
        </ServiceGrid>
      )}
    </div>
  );
}
