import { DashboardShowcase } from '../components/DashboardShowcase';
import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { Btn, Facts, Notice, Section } from '../components/site';
import { usePlans } from '../components/site/catalog';
import { HardwarePlans } from '../components/site/HardwarePlans';
import { Newsletter } from '../components/site/products';
import { VPS_SHOWCASE } from '../data/dashboardShowcases';
import { useLanguage } from '../i18n';
import { buildBreadcrumbList, buildInfrastructureServiceSchema, summarizeOfferRange } from '../lib/seoSchema';

export const InfrastructureCloud = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';
  const source = usePlans('vps');
  /** Nothing to order yet, only to wait for. */
  const waiting = !source.plans.length;
  const { infrastructureCloud: page, home } = t;

  return (
    <>
      <SeoHead
        title={t.infrastructureCloud.title.replace(' — VaultScope', '')}
        description={t.infrastructureCloud.metaDescription}
        path="/infrastructure/cloud"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: 'VaultScope Cloud VPS',
              description: t.infrastructureCloud.metaDescription,
              path: '/infrastructure/cloud',
              serviceType: 'Cloud Virtual Private Server Hosting',
              offers: summarizeOfferRange(source.plans),
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
              { name: 'Cloud VPS', path: '/infrastructure/cloud' },
            ],
            isDe,
          ),
        ]}
      />

      <PageHero
        photo="inside"
        photoAlt={home.more.vps.alt}
        breadcrumbs={[{ label: t.nav.infrastructure, href: '/infrastructure/' }, { label: page.breadcrumb }]}
        title={page.breadcrumb}
        description={waiting ? `${page.lead} ${page.notYet}` : page.lead}
        primaryCta={waiting ? { label: t.common.joinWaitlist, href: '#waitlist' } : undefined}
        secondaryCta={{ label: t.common.getInTouch, href: '/company/contact/' }}
      />

      <div className="vs-container mt-6">
        <HardwarePlans
          kind="vps"
          {...source}
          soon={
            <Notice text={`${page.waitlist.description} ${page.pricing}`}>
              <Btn small href="#waitlist">{t.common.joinWaitlist}</Btn>
            </Notice>
          }
        />
      </div>

      <Section title={page.architecture.title} text={page.architecture.description}>
        <Facts items={page.architecture.items.map((item) => ({ title: item.title, text: item.desc }))} />
      </Section>
      <DashboardShowcase showcase={VPS_SHOWCASE} />
      <Section title={page.useCases.title}>
        <Facts items={page.useCases.items.map((item) => ({ title: item.title, text: item.desc }))} />
      </Section>
      {waiting && (
        <Section>
          <Newsletter wide title={page.waitlist.title} text={page.waitlist.description} />
        </Section>
      )}
    </>
  );
};
export default InfrastructureCloud;
