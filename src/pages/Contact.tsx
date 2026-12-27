import { PageHero } from '../components/Shared';
import {
  LifeBuoy,
  GitBranch,
  Shield,
  CreditCard,
  Handshake,
  Info,
} from 'lucide-react';
import { useLanguage } from '../i18n';
import { Btn, Rows, Section, To } from '../components/site';
import { Newsletter } from '../components/site/products';
import { SeoHead } from '../components/SeoHead';

export const Contact = () => {
  const { t, locale } = useLanguage();
  const isDe = locale === 'de';

  const contactLinks = [
    {
      email: 'support@vaultscope.de',
      label: isDe ? 'Technischer Support' : 'Technical Support',
      icon: LifeBuoy,
      desc: isDe ? 'Bei Fragen zu Ihren Servern und Diensten.' : 'For help with your instances and services.',
    },
    {
      email: 'billing@vaultscope.de',
      label: isDe ? 'Abrechnung & Vertrieb' : 'Billing & Sales',
      icon: CreditCard,
      desc: isDe ? 'Bei Fragen zu Rechnungen und Zahlungen.' : 'For invoice and payment inquiries.',
    },
    {
      email: 'data@vaultscope.de',
      label: isDe ? 'Daten & Datenschutz' : 'Data & Privacy',
      icon: Shield,
      desc: isDe ? 'Für DSGVO-Anfragen und Datenlöschung.' : 'For GDPR and data removal requests.',
    },
    {
      email: 'dmca@vaultscope.de',
      label: isDe ? 'Missbrauch & DMCA' : 'Abuse & DMCA',
      icon: Shield,
      desc: isDe ? 'Um Missbrauch oder Urheberrechtsverletzungen zu melden.' : 'To report abuse or copyright infringement.',
    },
    {
      email: 'opensource@vaultscope.de',
      label: 'Open Source',
      icon: GitBranch,
      desc: isDe ? 'Für die Zusammenarbeit an Open-Source-Projekten.' : 'For open-source project collaboration.',
    },
    {
      email: 'partner@vaultscope.de',
      label: isDe ? 'Partnerschaften' : 'Partnerships',
      icon: Handshake,
      desc: isDe ? 'Für geschäftliche Anfragen und Partnerschaften.' : 'For business inquiries and partnerships.',
    },
    {
      email: 'pegasus@vaultscope.de',
      label: 'Pegasus Bot',
      icon: Info,
      desc: isDe ? 'Bei Fragen zu Pegasus.' : 'For inquiries regarding Pegasus.',
    },
  ];

  const { links } = t.contactPage;
  const places = [
    {
      label: 'Discord',
      desc: isDe ? 'Sprechen Sie mit den Entwicklern über Funktionen und die Oberfläche (kein Kundensupport).' : 'Talk with the developers about features and the interface (no customer support).',
      href: 'https://discord.gg/84kMAY2aKm',
    },
    { ...links.serviceStatus, href: 'https://status.vaultscope.de/status/vs' },
    { ...links.github, href: 'https://github.com/semi-constructor' },
    { ...links.documentation, href: 'https://docs.vaultscope.de' },
    { ...links.imprint, href: '/legal/imprint/' },
  ];

  return (
    <>
      <SeoHead
        title="Contact & Enterprise Support"
        description="Get in touch with the VaultScope engineering team for enterprise deployments, custom setups, or technical support."
        path="/company/contact"
      />

      <PageHero
        breadcrumbs={[
          { label: t.contactPage.breadcrumbs.company, href: '/company/about/' },
          { label: t.contactPage.breadcrumbs.contact },
        ]}
        title={t.contactPage.heroTitle}
        description={t.contactPage.heroDescription}
      />

      <Section>
        <Rows items={contactLinks} cols="1fr 1.5fr 240px" rowKey={(item) => item.email}>
          {(item) => (
            <>
              <h2 className="s-h3 flex items-center gap-3">
                <item.icon className="w-[18px] h-[18px] text-[var(--fg-secondary)] shrink-0" aria-hidden="true" />
                {item.label}
              </h2>
              <span className="full">{item.desc}</span>
              <Btn small soft href={`mailto:${item.email}`}>{item.email}</Btn>
            </>
          )}
        </Rows>
      </Section>

      <Section title={isDe ? 'Weitere Anlaufstellen' : 'Other places to look'}>
        <div className="s-cols" style={{ '--col': '200px' } as React.CSSProperties}>
          {places.map((item) => (
            <div key={item.label}>
              <To className="s-link" href={item.href}>{item.label}</To>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <Newsletter wide title={t.contactPage.waitlist.title} text={t.contactPage.waitlist.description} />
      </Section>
    </>
  );
};
