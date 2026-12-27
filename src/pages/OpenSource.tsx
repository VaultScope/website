import { PageHero } from '../components/Shared';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { useLanguage } from '../i18n';
import { SeoHead } from '../components/SeoHead';

// Licences below match the LICENSE file of each repository. Change them only together with those files.
type Text = [en: string, de: string];
type Project = { name: string; what: Text; repo: string };

const OPEN_SOURCE: Project[] = [
  { name: 'Website and dashboard', what: ['This website and the customer dashboard.', 'Diese Website und das Kunden-Dashboard.'], repo: 'VaultScope/website' },
  { name: 'VAMOS', what: ['The API behind orders, provisioning and billing. Rust.', 'Die API für Bestellungen, Bereitstellung und Abrechnung. Rust.'], repo: 'VaultScope/vamos' },
  { name: 'CAMOS', what: ['The control panel our staff works in.', 'Die Verwaltungsoberfläche unseres Teams.'], repo: 'VaultScope/camos' },
  { name: 'MCP server', what: ['Connects AI assistants to your account.', 'Verbindet KI-Assistenten mit Ihrem Konto.'], repo: 'VaultScope/mcp' },
  { name: 'Vi', what: ['Our Discord bot.', 'Unser Discord-Bot.'], repo: 'VaultScope/vi' },
  { name: 'vaultscope.dev', what: ['The One-Click Deploy landing page.', 'Die Landingpage zu One-Click Deploy.'], repo: 'VaultScope/vaultscope.dev' },
];

const SOURCE_AVAILABLE: Project[] = [
  { name: 'VaultScope for Android', what: ['The Android app. Alpha.', 'Die Android-App. Alpha.'], repo: 'VaultScope/android-client' },
  { name: 'VaultScope for iOS', what: ['The iPhone and iPad app. Alpha.', 'Die App für iPhone und iPad. Alpha.'], repo: 'VaultScope/ios-client' },
  { name: 'Pegasus', what: ['Discord community management bot.', 'Discord-Bot für die Community-Verwaltung.'], repo: 'semi-constructor/pegasus' },
  { name: 'Pegasus Dashboard', what: ['The web interface for Pegasus.', 'Die Weboberfläche zu Pegasus.'], repo: 'semi-constructor/pegasus-dashboard' },
];

const RIGHTS: Array<{ question: Text; open: [boolean, Text]; available: [boolean, Text] }> = [
  { question: ['Read the code', 'Code lesen'], open: [true, ['Yes', 'Ja']], available: [true, ['Yes', 'Ja']] },
  { question: ['Change it and run it yourself', 'Ändern und selbst betreiben'], open: [true, ['Yes', 'Ja']], available: [true, ['For noncommercial purposes', 'Für nicht-kommerzielle Zwecke']] },
  { question: ['Share it with others', 'Weitergeben'], open: [true, ['Yes, under AGPL-3.0', 'Ja, unter AGPL-3.0']], available: [true, ['For noncommercial purposes', 'Für nicht-kommerzielle Zwecke']] },
  { question: ['Use it commercially', 'Kommerziell nutzen'], open: [true, ['Yes, under AGPL-3.0', 'Ja, unter AGPL-3.0']], available: [false, ['Not without permission', 'Nicht ohne Erlaubnis']] },
];

const TOOLS: Array<{ name: string; use: Text; url: string }> = [
  { name: 'Debian', use: ['Server operating system', 'Server-Betriebssystem'], url: 'https://www.debian.org' },
  { name: 'Proxmox', use: ['Virtualisation', 'Virtualisierung'], url: 'https://www.proxmox.com' },
  { name: 'Pelican', use: ['Containers and game servers', 'Container und Gameserver'], url: 'https://pelican.dev' },
  { name: 'Coolify', use: ['Deployments', 'Deployments'], url: 'https://coolify.io' },
  { name: 'Forgejo', use: ['Git hosting and CI', 'Git-Hosting und CI'], url: 'https://forgejo.org' },
  { name: 'Uptime Kuma', use: ['Uptime monitoring', 'Verfügbarkeits-Monitoring'], url: 'https://uptime.kuma.pet' },
  { name: 'Beszel', use: ['Server monitoring', 'Server-Monitoring'], url: 'https://beszel.dev' },
  { name: 'Mailcow', use: ['Email', 'E-Mail'], url: 'https://mailcow.email' },
  { name: 'Listmonk', use: ['Newsletters', 'Newsletter'], url: 'https://listmonk.app' },
  { name: 'Nodvard Deck', use: ['Project planning', 'Projektplanung'], url: 'https://nodvard.com' },
  { name: 'OpenCode', use: ['AI coding assistant', 'KI-Programmierassistent'], url: 'https://opencode.ai' },
];

export const OpenSource = () => {
  const { t, locale } = useLanguage();
  const tr = ([en, de]: Text) => (locale === 'de' ? de : en);

  const group = (title: string, licence: string, licenceUrl: string, summary: string, projects: Project[]) => (
    <div className="flex flex-col">
      <h2 className="text-display-m text-[var(--fg)]">{title}</h2>
      <a href={licenceUrl} target="_blank" rel="noreferrer" className="vs-link mt-2 inline-flex items-center gap-1 text-sm font-semibold self-start">
        {licence}
        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
      </a>
      <p className="mt-4 text-body-m text-[var(--fg-secondary)] max-w-[52ch]">{summary}</p>
      <ul className="mt-6 border-t border-[var(--line)] divide-y divide-[var(--line)]">
        {projects.map((p) => (
          <li key={p.repo}>
            <a href={`https://github.com/${p.repo}`} target="_blank" rel="noreferrer" className="group flex items-start justify-between gap-4 py-4 hover:bg-[var(--bg-hover)] transition-colors px-2 -mx-2">
              <span>
                <span className="block text-sm font-semibold text-[var(--fg)]">{p.name}</span>
                <span className="block text-sm text-[var(--fg-secondary)]">{tr(p.what)}</span>
              </span>
              <ArrowUpRight className="w-4 h-4 shrink-0 mt-0.5 text-[var(--fg-muted)] group-hover:text-[var(--fg)]" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  const answer = ([allowed, text]: [boolean, Text]) => (
    <td className="py-4 pr-4 align-top">
      <span className="inline-flex items-start gap-2">
        {allowed ? <Check className="w-4 h-4 mt-0.5 shrink-0 text-[var(--link)]" aria-hidden="true" /> : <X className="w-4 h-4 mt-0.5 shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />}
        <span>{tr(text)}</span>
      </span>
    </td>
  );

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={tr(['Open source and source-available software', 'Open Source und quelloffene Software'])}
        description={tr([
          'Which VaultScope code is open source (AGPL-3.0), which is source-available (PolyForm Noncommercial), and what you may do with it.',
          'Welcher VaultScope-Code Open Source (AGPL-3.0) ist, welcher quelloffen (PolyForm Noncommercial) und was Sie damit tun dürfen.',
        ])}
        path="/company/open-source"
      />

      <PageHero
        breadcrumbs={[{ label: t.nav.company, href: '/company/about/' }, { label: t.openSource.breadcrumb }]}
        title={tr(['Our code, and what you may do with it.', 'Unser Code und was Sie damit tun dürfen.'])}
        description={tr([
          'We publish the source of our software, but not all of it under the same terms. Some of it is open source. Some of it is source-available: you can read and use it, but not commercially.',
          'Wir veröffentlichen den Quellcode unserer Software, aber nicht alles zu denselben Bedingungen. Ein Teil ist Open Source. Ein Teil ist quelloffen: Sie dürfen ihn lesen und nutzen, aber nicht kommerziell.',
        ])}
        align="left"
      />

      <section className="py-20 border-b border-[var(--line)]">
        <div className="vs-container grid lg:grid-cols-2 gap-x-16 gap-y-16">
          {group(
            tr(['Open source', 'Open Source']),
            'GNU AGPL-3.0-only',
            'https://www.gnu.org/licenses/agpl-3.0.html',
            tr([
              'Use, change and share it, commercially too. If you distribute a changed version, or let others use it over a network, you have to publish your changes under the same licence.',
              'Sie dürfen die Software nutzen, ändern und weitergeben, auch kommerziell. Wenn Sie eine geänderte Version verbreiten oder anderen über ein Netzwerk bereitstellen, müssen Sie Ihre Änderungen unter derselben Lizenz veröffentlichen.',
            ]),
            OPEN_SOURCE,
          )}
          {group(
            tr(['Source-available', 'Quelloffen']),
            'PolyForm Noncommercial 1.0.0',
            'https://polyformproject.org/licenses/noncommercial/1.0.0',
            tr([
              'The code is public and you may use, change and share it for noncommercial purposes. Commercial use needs our permission, so this is not open source in the usual sense.',
              'Der Code ist öffentlich, und Sie dürfen ihn für nicht-kommerzielle Zwecke nutzen, ändern und weitergeben. Kommerzielle Nutzung braucht unsere Erlaubnis. Deshalb ist das kein Open Source im üblichen Sinn.',
            ]),
            SOURCE_AVAILABLE,
          )}
        </div>
      </section>

      <section className="py-20 border-b border-[var(--line)]">
        <div className="vs-container">
          <h2 className="text-display-m text-[var(--fg)]">{tr(['Side by side', 'Im Vergleich'])}</h2>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm text-left">
              <thead>
                <tr className="border-b border-[var(--line)] text-[var(--fg)]">
                  <th scope="col" className="py-3 pr-4 font-semibold">{tr(['May I…', 'Darf ich …'])}</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">AGPL-3.0</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">PolyForm Noncommercial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-[var(--fg-secondary)]">
                {RIGHTS.map((r) => (
                  <tr key={r.question[0]}>
                    <th scope="row" className="py-4 pr-4 font-medium text-[var(--fg)] align-top">{tr(r.question)}</th>
                    {answer(r.open)}
                    {answer(r.available)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 text-[13px] text-[var(--fg-muted)] max-w-[70ch]">
            {tr([
              'This is a summary. The LICENSE file in each repository is what counts. Our documentation and knowledgebase repositories have their own content licence: public to read and to contribute articles to, but not open source. Commercial licensing questions: ',
              'Dies ist eine Zusammenfassung. Verbindlich ist die LICENSE-Datei im jeweiligen Repository. Unsere Dokumentations- und Wissensdatenbank-Repositories haben eine eigene Inhaltslizenz: öffentlich lesbar und für Artikelbeiträge offen, aber kein Open Source. Fragen zur kommerziellen Lizenzierung: ',
            ])}
            <a href="mailto:opensource@vaultscope.de" className="vs-link">opensource@vaultscope.de</a>
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="vs-container">
          <h2 className="text-display-m text-[var(--fg)]">{tr(['Software we run on', 'Software, auf der wir aufbauen'])}</h2>
          <p className="mt-4 text-body-m text-[var(--fg-secondary)] max-w-[70ch]">
            {tr([
              'These are other people’s projects, each under its own licence. Not everything we depend on is open source: payments run through Stripe and DNS through Cloudflare, for example, which are commercial services.',
              'Das sind Projekte anderer, jedes mit eigener Lizenz. Nicht alles, worauf wir aufbauen, ist Open Source: Zahlungen laufen zum Beispiel über Stripe und DNS über Cloudflare, beides kommerzielle Dienste.',
            ])}
          </p>
          <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
            {TOOLS.map((tool) => (
              <li key={tool.name} className="border-t border-[var(--line)]">
                <a href={tool.url} target="_blank" rel="noreferrer" className="flex items-baseline justify-between gap-4 py-3.5 text-sm hover:text-[var(--fg)]">
                  <span className="font-semibold text-[var(--fg)]">{tool.name}</span>
                  <span className="text-[var(--fg-secondary)] text-right">{tr(tool.use)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
