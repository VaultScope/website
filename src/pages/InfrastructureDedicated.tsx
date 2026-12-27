import { DashboardShowcase } from '../components/DashboardShowcase';
import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { Facts, Section } from '../components/site';
import { usePlans } from '../components/site/catalog';
import { HardwarePlans } from '../components/site/HardwarePlans';
import { Questions } from '../components/site/products';
import { DEDICATED_SHOWCASE } from '../data/dashboardShowcases';
import { useLanguage } from '../i18n';
import { buildBreadcrumbList, buildInfrastructureServiceSchema, summarizeOfferRange } from '../lib/seoSchema';

export const InfrastructureDedicated = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const servers = usePlans('dedicated');
  const { facts, faq } = t.infrastructureDedicated;
  const { dedicated } = t.home;
  
  return (
    <>
      <SeoHead
        title={t.infrastructureDedicated.title.replace(' — VaultScope', '')}
        description={t.infrastructureDedicated.metaDescription}
        path="/infrastructure/dedicated"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: isDe ? 'VaultScope Dedizierte Server' : 'VaultScope Dedicated Servers',
              description: t.infrastructureDedicated.metaDescription,
              path: '/infrastructure/dedicated',
              serviceType: 'Dedicated Bare-Metal Server Hosting',
              offers: summarizeOfferRange(servers.plans),
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
              {
                name: isDe ? 'Dedizierte Server' : 'Dedicated Servers',
                path: '/infrastructure/dedicated',
              },
            ],
            isDe,
          ),
        ]}
      />

      <PageHero
        photo="rack"
        photoAlt={dedicated.alt}
        breadcrumbs={[{ label: t.nav.infrastructure, href: '/infrastructure/' }, { label: t.infrastructureDedicated.breadcrumb }]}
        title={dedicated.title}
        description={dedicated.text}
        primaryCta={{ label: isDe ? 'Server auswählen' : 'Choose a server', href: '#servers' }}
        secondaryCta={{ label: dedicated.ask, href: '/company/contact/' }}
      />
      <div id="servers" className="vs-container mt-6">
        <HardwarePlans kind="dedicated" {...servers} />
      </div>
      <Section>
        <Facts items={facts} />
      </Section>
      <DashboardShowcase showcase={DEDICATED_SHOWCASE} />
      <Questions title={t.home.faq.title} items={faq.map(([q, a]) => [q, a] as const)} />
    </>
  );
};
