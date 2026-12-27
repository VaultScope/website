import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { Section, State, To } from '../components/site';
import { fill, lowestPrice, money, useLive } from '../components/site/catalog';
import { Newsletter, Tile } from '../components/site/products';
import type { PhotoName } from '../components/site/photos';
import { useLanguage } from '../i18n';
import { buildBreadcrumbList, buildInfrastructureServiceSchema } from '../lib/seoSchema';

export const InfrastructureOverview = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const { infrastructureOverview: page, home } = t;
  const { table } = page;
  const live = useLive();

  /** Lowest live price of a product and whether it can be ordered; blank until the catalogue has answered. */
  const sale = (id: keyof typeof live.plans) => {
    const lowest = lowestPrice(live.plans[id]);
    if (lowest !== null) return { note: fill(home.buy.from, { price: money(lowest, isDe) }), ok: true, status: table.available };
    const known = !live.loading && !live.failed.includes(id);
    return { note: known ? table.soldOut : '\u00a0', ok: false, status: known ? table.soldOut : '' };
  };
  const products: { id: keyof typeof table.rows; name: string; text: string; photo: PhotoName; alt: string; href: string; note: string; ok: boolean; status: string }[] = [
    { id: 'odp', name: home.stage.title, text: home.stage.text, photo: 'code', alt: home.stage.appsAlt, href: '/deploy/', ...sale('apps') },
    { id: 'dedicated', name: home.dedicated.title, text: home.dedicated.text, photo: 'rack', alt: home.dedicated.alt, href: '/infrastructure/dedicated/', ...sale('dedicated') },
    { id: 'game', name: t.gameServers.name, text: t.gameServers.lead, photo: 'fans', alt: home.stage.gamesAlt, href: '/infrastructure/gameservers/', ...sale('games') },
    { id: 'storage', ...home.more.storage, photo: 'storage', href: '/infrastructure/storage/', ...sale('storage') },
    { id: 'vps', ...home.more.vps, photo: 'inside', href: '/infrastructure/cloud/', note: table.soon, ok: false, status: table.soon },
    { id: 'managed', ...home.more.managed, photo: 'drives', href: '/infrastructure/managed/', note: table.onRequest, ok: true, status: table.onRequest },
  ];

  return (
    <>
      <SeoHead
        title={t.infrastructureOverview.title}
        description={t.infrastructureOverview.description}
        path="/infrastructure"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: isDe
                ? 'VaultScope Infrastruktur-Plattformen'
                : 'VaultScope Infrastructure Platforms',
              description: t.infrastructureOverview.description,
              path: '/infrastructure',
              serviceType: 'Cloud Infrastructure Hosting',
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
            ],
            isDe,
          ),
        ]}
      />

      <PageHero title={page.name} description={page.lead} />
      <div id="platforms" className="vs-container mt-8">
        <div className="s-tiles">
          {products.map(({ id, name, text, photo, alt, href, note }) => (
            <Tile key={id} name={name} text={text} photo={photo} alt={alt} href={href} note={note} />
          ))}
        </div>
      </div>

      <Section title={page.compare}>
        <div className="overflow-x-auto" data-lenis-prevent-horizontal>
          <table className="vs-table min-w-[860px] w-full text-left">
            <thead>
              <tr>
                {table.heads.map((head) => (
                  <th key={head}>{head}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <To href={product.href} className="font-semibold hover:underline underline-offset-4">{product.name}</To>
                  </td>
                  {table.rows[product.id].map((cell) => (
                    <td key={cell} className="text-[var(--fg-secondary)]">{cell}</td>
                  ))}
                  <td>{product.status && <State ok={product.ok}>{product.status}</State>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section>
        <div className="s-two">
          <div>
            <h2 className="s-h2">{page.technology.title}</h2>
            <p className="s-lead">{page.technology.description}</p>
            <p className="mt-4"><To className="s-link" href="/company/open-source/">{page.technology.cta}</To></p>
          </div>
          <dl className="s-cols" style={{ '--col': '250px' } as React.CSSProperties}>
            {page.technology.stack.map((item) => (
              <div key={item.title}>
                <dt className="font-semibold">{item.title}</dt>
                <dd className="s-dim">{item.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <Section>
        <Newsletter wide />
      </Section>
    </>
  );
};
export default InfrastructureOverview;
