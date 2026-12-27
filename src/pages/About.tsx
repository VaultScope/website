import { PageHero } from '../components/Shared';
import { useLanguage } from '../i18n';
import { Band, Btn, Facts, Section } from '../components/site';
import { SeoHead } from '../components/SeoHead';

export const About = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';

  return (
    <>
      <SeoHead
        title="About VaultScope — Independent Cloud & Software Engineering"
        description="Learn about VaultScope's mission: delivering transparent, high-performance infrastructure and open-source software engineered in Germany."
        path="/company/about"
      />

      <PageHero
        breadcrumbs={[
          { label: t.aboutPage.breadcrumbs.company },
          { label: t.aboutPage.breadcrumbs.about },
        ]}
        title={t.aboutPage.heroTitle}
        description={t.aboutPage.heroDescription}
      />

      <Section>
        <div className="s-cols" style={{ '--col': '300px' } as React.CSSProperties}>
          <div>
            <h2 className="s-h3">{t.aboutPage.whatIsTitle}</h2>
            <p>{t.aboutPage.whatIsDescription}</p>
          </div>
          <div>
            <h2 className="s-h3">{t.aboutPage.whatWeBuildTitle}</h2>
            {(
              [
                [t.about.whatWeBuild.infrastructure.title, t.aboutPage.whatWeBuildInfrastructure],
                [t.about.whatWeBuild.deploy.title, t.aboutPage.whatWeBuildDeploy],
                [t.about.whatWeBuild.software.title, t.aboutPage.whatWeBuildSoftware],
              ] as const
            ).map(([name, text]) => (
              <p key={name}>
                <strong className="text-[var(--fg)] font-semibold">{name}:</strong> {text}
              </p>
            ))}
          </div>
          <div>
            <h2 className="s-h3">{t.aboutPage.whyWeExistTitle}</h2>
            <p>{t.aboutPage.whyWeExistDescription}</p>
          </div>
        </div>
      </Section>

      <Section title={t.aboutPage.principlesTitle}>
        <Facts items={t.aboutPage.principles.map((item) => ({ title: item.title, text: item.desc }))} />
      </Section>

      <Section>
        <Band
          title={isDe ? 'Sprechen Sie mit uns' : 'Talk to us'}
          text={isDe ? 'Fragen zur Infrastruktur, zu unserer Software oder zu individuellen Setups?' : 'Questions about the infrastructure, our software or a custom setup?'}
        >
          <Btn href="/company/contact/">{t.about.cta}</Btn>
          <Btn soft href="/company/team/">Team</Btn>
        </Band>
      </Section>
    </>
  );
};
export default About;
