import { useEffect, useMemo, useState } from 'react';
import { Zap, Network, MapPin, Layers } from 'lucide-react';
import { GameIcon } from '../components/GameIcon';
import { PageHero, CTABlock, CatalogErrorState, RuledTable } from '../components/Shared';
import { LocaleLink, useTranslation } from '../i18n/context';
import { useCatalogProducts, type CatalogProduct } from '../lib/catalog';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { SeoHead } from '../components/SeoHead';
import { buildBreadcrumbList, buildInfrastructureServiceSchema, summarizeOfferRange } from '../lib/seoSchema';
import { api } from '../lib/api';
import { BACKDROPS } from '../assets/backgrounds';
import { GAMES, checkGameOnPlan, groupGameTypes, planSpecs, type GameType } from '../lib/gameServers';
import { DashboardShowcase } from '../components/DashboardShowcase';
import { GAMES_SHOWCASE } from '../data/dashboardShowcases';

function variantLabel(t: GameType): string {
  // "Minecraft: Paper" → "Paper"; single-type games keep their name.
  const i = t.name.indexOf(': ');
  return i >= 0 ? t.name.slice(i + 2) : t.name;
}

function gb(mb: number): string {
  return `${Math.round(mb / 1024)} GB`;
}

export function InfrastructureGameServers() {
  const { locale } = useTranslation();
  const isDe = locale === 'de';
  const { products: plans, taxConfig, loading, error, reload } = useCatalogProducts('game');
  const isTaxExempt = taxConfig.smallBusinessExempt || taxConfig.taxRatePercent <= 0;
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
  const sortedPlans = useMemo(
    () => [...plans].sort((a, b) => planSpecs(a.raw).ramMb - planSpecs(b.raw).ramMb || a.grossMonthly - b.grossMonthly),
    [plans],
  );

  /** Games a plan runs at least one type of. */
  function gamesOn(plan: CatalogProduct): string[] {
    return groups
      .filter((g) => g.types.some((t) => t.deployable && checkGameOnPlan(t, plan.raw).ok))
      .map((g) => g.name.replace(': Java Edition', ''));
  }

  /** Cheapest plan that runs a type. */
  function cheapestFor(t: GameType): CatalogProduct | undefined {
    return sortedPlans.find((p) => !p.outOfStock && checkGameOnPlan(t, p.raw).ok);
  }

  const title = isDe ? 'Gameserver mieten — Minecraft, FiveM, Rust, Palworld | VaultScope' : 'Game Server Hosting — Minecraft, FiveM, Rust, Palworld | VaultScope';
  const description = isDe
    ? 'Gameserver in Falkenstein: Minecraft Java (Paper, Fabric, Forge, Modpacks), FiveM, Rust, Palworld und Satisfactory. Ein Tarif für jedes Spiel.'
    : 'Game servers in Falkenstein, Germany: Minecraft Java (Paper, Fabric, Forge, modpacks), FiveM, Rust, Palworld and Satisfactory. One plan for every game.';
  useDocumentMeta({ title, description });

  const priceNote = isTaxExempt
    ? isDe
      ? 'gem. § 19 UStG'
      : 'VAT‑exempt (§ 19 UStG)'
    : null;

  const features = [
    {
      icon: Zap,
      title: isDe ? 'In Minuten online' : 'Online in minutes',
      desc: isDe
        ? 'Nach der Zahlung wird der Server automatisch installiert und gestartet. Konsole, Logs und Neustart findest du im Dashboard.'
        : 'After payment the server is installed and started automatically. Console, logs and restarts are in your dashboard.',
    },
    {
      icon: Network,
      title: isDe ? 'Eigene Ports' : 'Your own ports',
      desc: isDe
        ? 'Jeder Server bekommt eigene Ports für Spiel, Query und RCON. Zwei Server desselben Spiels kommen sich nie in die Quere.'
        : 'Every server gets its own game, query and RCON ports, so two servers of the same game never get in each other’s way.',
    },
    {
      icon: Layers,
      title: isDe ? 'Ein Tarif, jedes Spiel' : 'One plan, every game',
      desc: isDe
        ? 'Die Tarife unterscheiden sich nur nach Arbeitsspeicher. Jeder Tarif mit genug RAM läuft mit jedem Spiel und jeder Minecraft-Variante.'
        : 'Plans differ only by memory. Any plan with enough RAM runs any game and every Minecraft type.',
    },
    {
      icon: MapPin,
      title: isDe ? 'Gehostet in Deutschland' : 'Hosted in Germany',
      desc: isDe
        ? 'Rechenzentrum in Falkenstein: kurze Pings in ganz Europa, Daten nach DSGVO.'
        : 'Data center in Falkenstein: low ping across Europe, data handled under the GDPR.',
    },
  ];

  return (
    <div className="bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={title.replace(' | VaultScope', '')}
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
        breadcrumbs={[
          { label: isDe ? 'Infrastruktur' : 'Infrastructure', href: '/infrastructure/' },
          { label: isDe ? 'Gameserver' : 'Game Servers' },
        ]}
        title={isDe ? '*Gameserver* für deine Community.' : '*Game servers* for your community.'}
        subtitle={
          isDe
            ? 'Minecraft, FiveM, Rust, Palworld und Satisfactory. Automatisch installiert, mit eigenen Ports, ab €1,50 pro GB RAM.'
            : 'Minecraft, FiveM, Rust, Palworld and Satisfactory. Installed automatically, with your own ports, from €1.50 per GB of RAM.'
        }
        primaryCta={{ label: isDe ? 'Tarife ansehen' : 'View plans', href: '#plans' }}
        secondaryCta={{ label: isDe ? 'Spiele ansehen' : 'Browse games', href: '#games' }}
        align="left"
        backdrop={BACKDROPS.games}
      />

      {/* Games */}
      <section id="games" className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-10 max-w-3xl space-y-3">
            <h2 className="text-display-m text-[var(--fg)]">{isDe ? 'Spiele zum Start' : 'Games at launch'}</h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Wähle beim Bestellen das Spiel und die Variante. Die Angabe „ab“ ist der kleinste Tarif, der die getesteten Mindestwerte erfüllt.'
                : 'Pick the game and type when you order. “From” is the smallest plan that meets the tested minimums.'}
            </p>
          </div>

          {typesError ? (
            <p className="text-sm text-[var(--fg-secondary)]">
              {isDe ? 'Die Spieleliste konnte nicht geladen werden.' : 'The game list could not be loaded.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--line)]">
              {GAMES.map((g) => {
                const list = groups.find((x) => x.id === g.id)?.types ?? [];
                const minRam = list.filter((t) => t.deployable).reduce((m, t) => Math.min(m, t.min_ram_mb), Infinity);
                return (
                  <article key={g.id} className="p-6 border-b border-r border-[var(--line)] space-y-3">
                    <div className="flex items-center gap-2.5">
                      <GameIcon game={g.id} size="md" />
                      <h3 className="text-h3 text-[var(--fg)]">{g.name}</h3>
                    </div>
                    <p className="text-body-m text-[var(--fg-secondary)]">{isDe ? g.blurb.de : g.blurb.en}</p>
                    {list.length > 1 ? (
                      <ul className="flex flex-wrap gap-1.5" aria-label={isDe ? `Varianten von ${g.name}` : `${g.name} types`}>
                        {list.map((t) => (
                          <li
                            key={t.slug}
                            className={`px-2 py-0.5 rounded border text-xs ${
                              t.deployable
                                ? 'border-[var(--line)] text-[var(--fg)]'
                                : 'border-dashed border-[var(--line)] text-[var(--fg-subtle)]'
                            }`}
                            title={t.unavailable_reason ?? undefined}
                          >
                            {variantLabel(t)}
                            {!t.deployable ? (isDe ? ' · bald' : ' · soon') : ''}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <p className="text-xs text-[var(--fg-secondary)]">
                      {Number.isFinite(minRam)
                        ? isDe
                          ? `ab ${gb(minRam)} RAM`
                          : `from ${gb(minRam)} RAM`
                        : list.length
                          ? isDe
                            ? 'Bald verfügbar'
                            : 'Coming soon'
                          : ' '}
                      {(() => {
                        const first = list.filter((t) => t.deployable).sort((a, b) => a.min_ram_mb - b.min_ram_mb)[0];
                        const p = first ? cheapestFor(first) : undefined;
                        return p ? ` · ${isDe ? 'ab' : 'from'} €${p.grossMonthly.toFixed(2)}/${isDe ? 'Monat' : 'mo'}` : '';
                      })()}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Plans */}
      <section id="plans" className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-10 max-w-3xl space-y-3">
            <h2 className="text-display-m text-[var(--fg)]">{isDe ? 'Gameserver-Tarife' : 'Game server plans'}</h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isTaxExempt
                ? isDe
                  ? 'Monatlich kündbar, Preise gem. § 19 UStG (keine USt.). Jeder Tarif läuft mit jedem Spiel, dessen Mindest-RAM er erfüllt.'
                  : 'Cancel monthly, VAT‑exempt prices (§ 19 UStG). Every plan runs every game whose minimum RAM it meets.'
                : isDe
                  ? `Monatlich kündbar, Preise inkl. ${taxConfig.taxRatePercent} % MwSt. Jeder Tarif läuft mit jedem Spiel, dessen Mindest-RAM er erfüllt.`
                  : `Cancel monthly, prices incl. ${taxConfig.taxRatePercent}% VAT. Every plan runs every game whose minimum RAM it meets.`}
            </p>
          </div>

          {loading ? (
            <div className="py-8 border-t border-b border-[var(--line)] text-sm text-[var(--fg-secondary)]">
              {isDe ? 'Tarife werden geladen…' : 'Loading plans…'}
            </div>
          ) : error ? (
            <CatalogErrorState
              locale={locale}
              productLabel={isDe ? 'Gameserver-Tarife' : 'Game server plans'}
              error={error}
              onRetry={reload}
              fallbackHref="/company/contact/"
              fallbackLabel={isDe ? 'Anfrage stellen' : 'Contact us'}
            />
          ) : sortedPlans.length ? (
            <RuledTable className="border-t border-[var(--line)]">
              <table className="vs-table min-w-[640px] w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th>{isDe ? 'Tarif' : 'Plan'}</th>
                    <th>{isDe ? 'Ressourcen' : 'Resources'}</th>
                    <th>{isDe ? 'Läuft mit' : 'Runs'}</th>
                    <th className="text-right">{isDe ? 'Monatlich' : 'Monthly'}</th>
                    <th className="text-right">
                      <span className="sr-only">{isDe ? 'Aktion' : 'Action'}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPlans.map((plan) => {
                    const s = planSpecs(plan.raw);
                    const runs = gamesOn(plan);
                    return (
                      <tr key={plan.id} className={`hover:bg-[var(--bg-hover)] transition-colors ${plan.outOfStock ? 'text-[var(--fg-secondary)]' : ''}`}>
                        <td className="align-top">
                          <div className="text-base font-semibold text-[var(--fg)]">{plan.name.trim()}</div>
                        </td>
                        <td className="align-top text-[13px]">
                          <div className="text-[var(--fg)] font-medium">{gb(s.ramMb)} RAM</div>
                          <div className="text-[var(--fg-secondary)] mt-0.5">
                            {s.cpuCores} vCPU · {s.diskGb} GB {isDe ? 'Speicher' : 'disk'}
                          </div>
                        </td>
                        <td className="align-top text-[13px] text-[var(--fg-secondary)] max-w-[22rem]">
                          {runs.length ? runs.join(', ') : '—'}
                        </td>
                        <td className="align-top text-right whitespace-nowrap">
                          <div className="text-base font-semibold text-[var(--fg)] tabular-nums">
                            {`€${plan.grossMonthly.toFixed(2)} / ${isDe ? 'Monat' : 'mo'}`}
                          </div>
                          <div className="text-xs text-[var(--fg-secondary)] mt-0.5">
                            {priceNote ?? `${plan.priceNetFormatted} ${isDe ? 'netto' : 'net'}`}
                          </div>
                        </td>
                        <td className="align-top text-right whitespace-nowrap">
                          {plan.outOfStock ? (
                            <span className="text-sm text-[var(--fg-subtle)]">{isDe ? 'Ausverkauft' : 'Sold out'}</span>
                          ) : (
                            <LocaleLink
                              to={`/dashboard/new?category=gameserver&product=${encodeURIComponent(plan.id)}`}
                              className="vs-link text-sm font-medium"
                            >
                              {isDe ? 'Bestellen' : 'Order'}
                            </LocaleLink>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </RuledTable>
          ) : (
            <div className="py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-b border-[var(--line)]">
              <div>
                <h3 className="text-base font-semibold text-[var(--fg)] tracking-tight mb-1">
                  {isDe ? 'Die Gameserver-Tarife starten in Kürze' : 'Game server plans launch soon'}
                </h3>
                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                  {isDe
                    ? 'Schreib uns, wenn du beim Start dabei sein möchtest.'
                    : 'Get in touch if you’d like a server at launch.'}
                </p>
              </div>
              <LocaleLink to="/company/contact/" className="vs-link text-sm font-medium shrink-0">
                {isDe ? 'Kontakt aufnehmen' : 'Get in touch'}
              </LocaleLink>
            </div>
          )}
        </div>
      </section>

      {/* What the dashboard looks like (real screenshots) */}
      <DashboardShowcase showcase={GAMES_SHOWCASE} />

      {/* Features */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="vs-container">
          <div className="mb-12 max-w-3xl">
            <h2 className="text-display-m text-[var(--fg)]">{isDe ? 'Was jeder Server mitbringt' : 'What every server includes'}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[var(--line)]">
            {features.map((f, idx) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className={`py-8 border-b border-[var(--line)] space-y-3 ${idx % 2 === 0 ? 'md:pr-10 md:border-r' : 'md:pl-10'}`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-[var(--fg)]" aria-hidden="true" />
                    <h3 className="text-h3 text-[var(--fg)]">{f.title}</h3>
                  </div>
                  <p className="text-body-m text-[var(--fg-secondary)]">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CTABlock
        title={isDe ? 'Ein anderes Spiel gewünscht?' : 'Want another game?'}
        subtitle={
          isDe
            ? 'Sag uns, welches Spiel dir fehlt. Neue Spiele nehmen wir nach Nachfrage auf.'
            : 'Tell us which game you’re missing. We add new games based on demand.'
        }
        primaryLabel={isDe ? 'Spiel vorschlagen' : 'Suggest a game'}
        primaryHref="/company/contact/"
        secondaryLabel={isDe ? 'Alle Infrastruktur-Produkte' : 'All infrastructure products'}
        secondaryHref="/infrastructure/"
      />
    </div>
  );
}
export default InfrastructureGameServers;
