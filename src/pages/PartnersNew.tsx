import { ArrowRight, Mail } from 'lucide-react';
import { useLanguage } from '../i18n';
import { PageHero } from '../components/Shared';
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
        { title: 'Content Creator', desc: 'Du erstellst Videos, Streams, Artikel oder Tutorials rund um Hosting, Self-Hosting oder Entwicklung.' },
        { title: 'Entwickler', desc: 'Du baust Tools, Bibliotheken oder Anwendungen, die mit VaultScope-Diensten zusammenpassen.' },
        { title: 'Projekte', desc: 'Du betreibst ein Open-Source-Projekt oder eine Community, die von unserer Infrastruktur profitieren kann.' },
      ]
    : [
        { title: 'Content Creators', desc: 'You make videos, streams, articles, or tutorials about hosting, self-hosting, or development.' },
        { title: 'Developers', desc: 'You build tools, libraries, or applications that work well with VaultScope services.' },
        { title: 'Projects', desc: 'You run an open-source project or community that could benefit from our infrastructure.' },
      ];

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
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
        eyebrow={isDe ? 'Partnerschaften' : 'Partnerships'}
        title={isDe ? 'Partner von VaultScope werden.' : 'Partner with VaultScope.'}
        description={
          isDe
            ? 'Wir arbeiten mit Menschen und Projekten zusammen, bei denen beide Seiten etwas davon haben. Jede Partnerschaft wird einzeln entschieden. Auf dieser Seite steht, wie.'
            : 'We work with people and projects where both sides gain something. Every partnership is decided individually. This page explains how.'
        }
        align="left"
      />

      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-4 space-y-2.5">
            <span className="vs-eyebrow block">{isDe ? 'Entscheidung' : 'How we decide'}</span>
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Zwei Fragen.' : 'Two questions.'}
            </h2>
          </div>
          <div className="lg:col-span-8 divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {criteria.map((c, i) => (
              <div key={c.title} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4 flex items-baseline gap-3">
                  <span className="font-mono text-xs text-[var(--fg-faint)]">0{i + 1}</span>
                  <h3 className="text-base font-semibold text-[var(--fg)]">{c.title}</h3>
                </div>
                <p className="sm:col-span-8 text-sm text-[var(--fg-secondary)] leading-relaxed">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-4 space-y-2.5">
            <span className="vs-eyebrow block">{isDe ? 'Für wen' : 'Who it is for'}</span>
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Creator, Entwickler, Projekte.' : 'Creators, developers, projects.'}
            </h2>
          </div>
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            {who.map((w) => (
              <div key={w.title} className="space-y-2">
                <h3 className="text-lg font-semibold text-[var(--fg)]">{w.title}</h3>
                <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 border-b border-[var(--line)]">
        <div className="vs-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-4 space-y-2.5">
            <span className="vs-eyebrow block">{isDe ? 'Konditionen' : 'Terms'}</span>
            <h2 className="text-display-m text-[var(--fg)]">
              {isDe ? 'Bis zu 15 %.' : 'Up to 15%.'}
            </h2>
          </div>
          <div className="lg:col-span-8 space-y-4 max-w-[64ch]">
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Wenn eine Partnerschaft eine Umsatzbeteiligung enthält, liegt sie bei bis zu 15 %. Die genaue Höhe, falls es eine gibt, legen wir nach Prüfung im Einzelfall fest.'
                : 'If a partnership includes a revenue share, it is up to 15%. The exact amount, if any, is decided case by case after we review your request.'}
            </p>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Eine Anfrage ist keine Zusage. Wir können keine Partnerschaft, keine Konditionen und keinen Zeitplan im Voraus garantieren.'
                : 'Sending a request is not a commitment. We cannot guarantee a partnership, specific terms, or a timeline in advance.'}
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="vs-container flex flex-col sm:flex-row sm:items-center justify-between gap-8">
          <div className="max-w-[58ch]">
            <h2 className="text-display-m text-[var(--fg)] mb-2.5">
              {isDe ? 'Interesse?' : 'Interested?'}
            </h2>
            <p className="text-body-m text-[var(--fg-secondary)]">
              {isDe
                ? 'Schreib uns, wer du bist, woran du arbeitest und was du dir von einer Zusammenarbeit vorstellst.'
                : 'Tell us who you are, what you work on, and what you have in mind for a collaboration.'}
            </p>
          </div>
          <a
            href={`mailto:partner@vaultscope.de?subject=${encodeURIComponent(
              isDe ? 'Partnerschaftsanfrage' : 'Partnership request',
            )}`}
            className="vs-btn-primary shrink-0"
          >
            <Mail className="w-4 h-4" />
            <span>partner@vaultscope.de</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>
    </div>
  );
};

export default PartnersNew;
