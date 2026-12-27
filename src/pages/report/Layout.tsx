import { NavLink, Outlet } from 'react-router-dom';
import { useLanguage } from '../../i18n';
import { PageHero } from '../../components/Shared';

export function ReportLayout() {
  const { locale, localePath } = useLanguage();
  const isDe = locale === 'de';
  const pages = [
    ['/report/abuse', isDe ? 'Missbrauch' : 'Abuse'],
    ['/report/dmca', isDe ? 'Urheberrecht (DMCA)' : 'DMCA Takedown'],
    ['/report/other', isDe ? 'Etwas anderes' : 'Other Issue'],
  ];

  return (
    <>
      <PageHero
        title={isDe ? 'Etwas melden' : 'Report an Issue'}
        description={
          isDe
            ? 'Wählen Sie die passende Kategorie. Ihre Meldung geht an unser Abuse- und Compliance-Team.'
            : 'Please select the appropriate category. Your report goes to our abuse and compliance team.'
        }
      />
      <section className="s-sec !mt-8">
        <div className="vs-container grid lg:grid-cols-[290px_minmax(0,1fr)] gap-x-14 gap-y-6 items-start">
          <aside className="lg:sticky lg:top-[92px]">
            <nav aria-label={isDe ? 'Kategorien' : 'Report categories'} className="flex flex-wrap lg:grid gap-1.5">
              {pages.map(([href, name]) => (
                <NavLink key={href} to={localePath(href)} className="s-chip !min-h-[46px] !px-5 flex items-center">{name}</NavLink>
              ))}
            </nav>
            <dl className="s-note mt-5 px-5 grid gap-2">
              {[
                [isDe ? 'Zuständig' : 'Abuse desk', 'info@vaultscope.de'],
                [isDe ? 'Rechtsraum' : 'Jurisdiction', isDe ? 'Deutschland (EU / DSGVO)' : 'Germany (EU / GDPR)'],
                [isDe ? 'Nötige Nachweise' : 'Evidence we need', isDe ? 'UTC-Zeitstempel und IP oder URL' : 'UTC timestamps and IP or URL'],
              ].map(([term, value]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd className="text-[var(--fg)]">{value.includes('@') ? <a href={`mailto:${value}`} className="hover:underline underline-offset-4">{value}</a> : value}</dd>
                </div>
              ))}
            </dl>
          </aside>
          <Outlet />
        </div>
      </section>
    </>
  );
}
