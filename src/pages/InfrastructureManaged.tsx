import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { Band, Btn, Facts, Section } from '../components/site';
import { useLanguage } from '../i18n';

export const InfrastructureManaged = () => {
  const { t } = useLanguage();
  const { infrastructureManaged: page, home } = t;

  return (
    <>
      <SeoHead
        title={t.infrastructureManaged.title.replace(' — VaultScope', '')}
        description={t.infrastructureManaged.metaDescription}
        path="/infrastructure/managed"
      />

      <PageHero
        photo="drives"
        photoAlt={home.more.managed.alt}
        breadcrumbs={[{ label: t.nav.infrastructure, href: '/infrastructure/' }, { label: page.breadcrumb }]}
        title={home.more.managed.name}
        description={page.lead}
        primaryCta={{ label: t.common.getInTouch, href: '/company/contact/' }}
        secondaryCta={{ label: page.included, href: '#included' }}
      />

      <Section id="included" title={page.included}>
        <Facts items={page.capabilities.items.map((item) => ({ title: item.title, text: item.desc }))} min={320} />
      </Section>

      <Section title={page.process.title}>
        <ol className="s-steps">
          {page.process.steps.map((step, i) => (
            <li key={step.title}>
              <b aria-hidden="true">{i + 1}</b>
              <h3 className="s-h3">{step.title}</h3>
              <p className="s-dim">{step.desc}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <div className="s-two">
          <h2 className="s-h2">{page.whoItsFor.title}</h2>
          <ul className="s-list">
            {page.whoItsFor.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Section>
        <Band title={page.pricing.title} text={page.pricing.description}>
          <Btn href="/company/contact/">{page.pricing.cta}</Btn>
          <Btn soft href="/legal/dpa">{home.companies.dpa}</Btn>
        </Band>
      </Section>
    </>
  );
};
export default InfrastructureManaged;
