import { useLanguage } from '../i18n';
import { PageHero } from '../components/Shared';
import { Band, Btn, Facts, Section } from '../components/site';
import { SeoHead } from '../components/SeoHead';

export const PartnersNew = () => {
  const { locale } = useLanguage();
  const isDe = locale === 'de';

  const criteria = isDe
    ? [
        {
          title: 'Nutzen für VaultScope',
          desc: 'Kann VaultScope intern von der Partnerschaft profitieren, zum Beispiel durch neue Kunden, bessere Produkte oder wertvolles Feedback?',
        },
        {
          title: 'Passt zu unseren Prinzipien',
          desc: 'Die Zusammenarbeit muss zu unseren Prinzipien passen: Transparenz, Community und Vertrauen, ohne Lock-in und ohne irreführende Versprechen.',
        },
      ]
    : [
        {
          title: 'Benefit for VaultScope',
          desc: 'Could VaultScope benefit internally from the partnership, for example through new customers, a better product, or useful feedback?',
        },
        {
          title: 'Fits our principles',
          desc: 'The collaboration has to follow our principles: transparency, community, and trust, with no lock-in and no misleading claims.',
        },
      ];

  const who = isDe
    ? [
        { title: 'Content Creator', desc: 'Sie erstellen Videos, Streams, Artikel oder Tutorials rund um Hosting, Self-Hosting oder Entwicklung.' },
        { title: 'Entwickler', desc: 'Sie bauen Tools, Bibliotheken oder Anwendungen, die mit VaultScope-Diensten zusammenpassen.' },
        { title: 'Projekte', desc: 'Sie betreiben ein Open-Source-Projekt oder eine Community, die von unserer Infrastruktur profitieren kann.' },
      ]
    : [
        { title: 'Content Creators', desc: 'You make videos, streams, articles, or tutorials about hosting, self-hosting, or development.' },
        { title: 'Developers', desc: 'You build tools, libraries, or applications that work well with VaultScope services.' },
        { title: 'Projects', desc: 'You run an open-source project or community that could benefit from our infrastructure.' },
      ];

  return (
    <>
      <SeoHead
        title={isDe ? 'Partner werden — VaultScope' : 'Become a Partner — VaultScope'}
        description={
          isDe
            ? 'So bewertet VaultScope Partnerschaften mit Content Creatorn, Entwicklern und Projekten. Bis zu 15 % Beteiligung, keine festen Zusagen.'
            : 'How VaultScope evaluates partnerships with content creators, developers, and projects. Up to 15% cut, no fixed promises.'
        }
        path="/company/partners/new/"
      />

      <PageHero
        breadcrumbs={[
          { label: isDe ? 'Unternehmen' : 'Company', href: '/company/about/' },
          { label: isDe ? 'Partner' : 'Partners', href: '/company/partners/' },
          { label: isDe ? 'Partner werden' : 'Become a partner' },
        ]}
        title={isDe ? 'Partner von VaultScope werden.' : 'Partner with VaultScope.'}
        description={
          isDe
            ? 'Wir arbeiten mit Menschen und Projekten zusammen, bei denen beide Seiten etwas davon haben. Jede Partnerschaft wird einzeln entschieden. Auf dieser Seite steht, wie.'
            : 'We work with people and projects where both sides gain something. Every partnership is decided individually. This page explains how.'
        }
      />

      <Section title={isDe ? 'Zwei Fragen' : 'Two questions'}>
        <Facts min={380} items={criteria.map((c) => ({ title: c.title, text: c.desc }))} />
      </Section>
      <Section title={isDe ? 'Mit wem wir arbeiten' : 'Who we work with'}>
        <Facts items={who.map((w) => ({ title: w.title, text: w.desc }))} />
      </Section>
      <Section title={isDe ? 'Bis zu 15\u00a0% Beteiligung' : 'Up to 15% revenue share'}>
        <div className="s-cols" style={{ '--col': '380px' } as React.CSSProperties}>
          <p>
            {isDe
              ? 'Wenn eine Partnerschaft eine Umsatzbeteiligung enthält, liegt sie bei bis zu 15 %. Die genaue Höhe, falls es eine gibt, legen wir nach Prüfung im Einzelfall fest.'
              : 'If a partnership includes a revenue share, it is up to 15%. The exact amount, if any, is decided case by case after we review your request.'}
          </p>
          <p>
            {isDe
              ? 'Eine Anfrage ist keine Zusage. Wir können keine Partnerschaft, keine Konditionen und keinen Zeitplan im Voraus garantieren.'
              : 'Sending a request is not a commitment. We cannot guarantee a partnership, specific terms, or a timeline in advance.'}
          </p>
        </div>
      </Section>
      <Section>
        <Band
          title={isDe ? 'Interesse?' : 'Interested?'}
          text={
            isDe
              ? 'Schreiben Sie uns, wer Sie sind, woran Sie arbeiten und was Sie sich von einer Zusammenarbeit vorstellen.'
              : 'Tell us who you are, what you work on, and what you have in mind for a collaboration.'
          }
        >
          <Btn href={`mailto:partner@vaultscope.de?subject=${encodeURIComponent(isDe ? 'Partnerschaftsanfrage' : 'Partnership request')}`}>partner@vaultscope.de</Btn>
        </Band>
      </Section>
    </>
  );
};

export default PartnersNew;
