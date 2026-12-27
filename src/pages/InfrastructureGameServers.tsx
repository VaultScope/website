import { useEffect, useMemo, useState } from 'react';
import { DashboardShowcase } from '../components/DashboardShowcase';
import { GameIcon } from '../components/GameIcon';
import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { Band, Btn, Facts, Section } from '../components/site';
import { fill, fitGame, gb, money, usePlans } from '../components/site/catalog';
import { Domains, PlanList, Questions } from '../components/site/products';
import { GAMES_SHOWCASE } from '../data/dashboardShowcases';
import { useTranslation } from '../i18n/context';
import { api } from '../lib/api';
import type { CatalogProduct } from '../lib/catalog';
import { GAMES, checkGameOnPlan, groupGameTypes, planSpecs, type GameType } from '../lib/gameServers';
import { buildBreadcrumbList, buildInfrastructureServiceSchema, summarizeOfferRange } from '../lib/seoSchema';
import { useDocumentMeta } from '../lib/useDocumentMeta';

/** "Minecraft: Paper" → "Paper"; single-type games keep their name. */
const variantLabel = (type: GameType) => type.name.split(': ').slice(1).join(': ') || type.name;

export function InfrastructureGameServers() {
  const { t, locale } = useTranslation();
  const isDe = locale === 'de';
  const { gameServers, home } = t;
  const source = usePlans('game');
  const { plans } = source;
  const [types, setTypes] = useState<GameType[]>([]);
  const [typesError, setTypesError] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get<GameType[]>('/storefront/ocd/games')
      .then((list) => {
        if (alive) setTypes(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (alive) setTypesError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const groups = useMemo(() => groupGameTypes(types), [types]);
  /** Games a plan runs at least one type of. */
  const gamesOn = (plan: CatalogProduct) =>
    groups.filter((g) => g.types.some((type) => type.deployable && checkGameOnPlan(type, plan.raw).ok)).map((g) => g.name.replace(': Java Edition', ''));

  const { title, description } = gameServers;
  useDocumentMeta({ title: `${title} | VaultScope`, description });

  return (
    <>
      <SeoHead
        title={title}
        description={description}
        path="/infrastructure/gameservers"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: isDe ? 'VaultScope Gameserver' : 'VaultScope Game Servers',
              description,
              path: '/infrastructure/gameservers',
              serviceType: 'Game Server Hosting',
              offers: summarizeOfferRange(plans),
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
              { name: isDe ? 'Gameserver' : 'Game Servers', path: '/infrastructure/gameservers' },
            ],
            isDe,
          ),
        ]}
      />

      <PageHero
        photo="fans"
        photoAlt={home.stage.gamesAlt}
        breadcrumbs={[{ label: t.nav.infrastructure, href: '/infrastructure/' }, { label: gameServers.name }]}
        title={gameServers.name}
        description={gameServers.lead}
        primaryCta={{ label: gameServers.seePlans, href: '#plans' }}
        secondaryCta={{ label: gameServers.seeGames, href: '#games' }}
      />

      <Section id="games" title={gameServers.games} text={gameServers.gamesText}>
        {typesError ? (
          <p className="s-dim">{gameServers.gamesFailed}</p>
        ) : (
          <div className="s-games">
            {GAMES.map((game) => {
              const list = groups.find((g) => g.id === game.id)?.types ?? [];
              const fit = fitGame(game.id, list.filter((type) => type.deployable), plans);
              return (
                <article key={game.id}>
                  <div className="flex items-center gap-3">
                    <GameIcon game={game.id} size="md" />
                    <h3 className="s-h3">{game.name}</h3>
                  </div>
                  <p>{home.stage.game[game.id as keyof typeof home.stage.game]}</p>
                  {list.length > 1 && (
                    <ul aria-label={fill(gameServers.types, { game: game.name })}>
                      {list.map((type) => (
                        <li key={type.slug} title={type.unavailable_reason ?? undefined} className={type.deployable ? undefined : 's-dim'}>
                          {variantLabel(type)}
                          {!type.deployable && ` · ${gameServers.soon}`}
                        </li>
                      ))}
                    </ul>
                  )}
                  {fit && (
                    <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-3">
                      <span className="s-price">
                        {fill(home.buy.from, { price: money(fit.plan.grossMonthly, isDe) })} <small>{gb(fit.ramMb)} RAM</small>
                      </span>
                      <Btn small soft href={fit.href}>{gameServers.order}</Btn>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </Section>

      <Section id="plans" title={gameServers.plans} text={gameServers.plansText}>
        <PlanList
          {...source}
          cols="1fr 1.1fr 1.6fr"
          empty={gameServers.empty}
          action={gameServers.order}
          href={(plan) => `/dashboard/new?${new URLSearchParams({ category: 'gameserver', product: plan.id })}`}
        >
          {(plan) => {
            const specs = planSpecs(plan.raw);
            return (
              <>
                <h3>{gb(specs.ramMb)} RAM</h3>
                <span>{specs.cpuCores} vCPU, {specs.diskGb}&nbsp;GB {gameServers.disk}</span>
                <span className="full">{gamesOn(plan).join(', ') || '—'}</span>
              </>
            );
          }}
        </PlanList>
      </Section>

      <Domains />
      <Section title={gameServers.included}>
        <Facts items={gameServers.facts} />
      </Section>
      <DashboardShowcase showcase={GAMES_SHOWCASE} />
      <Section>
        <Band title={gameServers.missing} text={gameServers.missingText}>
          <Btn soft href="/company/contact/">{gameServers.suggest}</Btn>
        </Band>
      </Section>
      <Questions title={home.faq.title} items={gameServers.faq.map(([q, a]) => [q, a] as const)} />
    </>
  );
}
export default InfrastructureGameServers;
