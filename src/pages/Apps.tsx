import {
  ArrowUpRight,
  Bell,
  Bug,
  Fingerprint,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  MessageSquare,
  Server,
  Smartphone,
  UserCog,
} from 'lucide-react';
import { PageHero, StatusChip, CTABlock } from '../components/Shared';
import { SeoHead } from '../components/SeoHead';
import { LocaleLink } from '../i18n/LocaleLink';
import { useLanguage } from '../i18n';

const IOS_REPO = 'https://github.com/VaultScope/ios-client';
const ANDROID_REPO = 'https://github.com/VaultScope/android-client';
const DISCORD_INVITE = 'https://discord.gg/aP64jMRbeh';

/** Fingerprint of the certificate the Android APK is signed with, so sideloaded downloads can be checked. */
const ANDROID_SIGNING_SHA256 = 'd0c882836dc9446edf21b95c6484427e2fd0a828f648edd9000484300676088f';

type Copy = { en: string; de: string };

const FEATURES: { icon: typeof Server; title: Copy; desc: Copy }[] = [
  {
    icon: LayoutDashboard,
    title: { en: 'Overview', de: 'Übersicht' },
    desc: {
      en: 'What needs your attention, your services by type, open invoices and recent account activity on one screen.',
      de: 'Was Ihre Aufmerksamkeit braucht, Ihre Dienste nach Typ, offene Rechnungen und die letzte Kontoaktivität auf einem Bildschirm.',
    },
  },
  {
    icon: Server,
    title: { en: 'Services', de: 'Dienste' },
    desc: {
      en: 'Start, stop and restart VPS, dedicated servers, OCD apps and game servers. Logs, environment, domains, databases, groups and your own nodes.',
      de: 'VPS, Dedicated Server, OCD-Apps und Gameserver starten, stoppen und neu starten. Logs, Umgebung, Domains, Datenbanken, Gruppen und eigene Nodes.',
    },
  },
  {
    icon: UserCog,
    title: { en: 'Account settings', de: 'Kontoeinstellungen' },
    desc: {
      en: 'Profile, password, two-factor authentication, API keys, billing emails, invoices with PDF, data export and account deletion.',
      de: 'Profil, Passwort, Zwei-Faktor-Authentifizierung, API-Schlüssel, Rechnungs-E-Mails, Rechnungen als PDF, Datenexport und Kontolöschung.',
    },
  },
  {
    icon: LifeBuoy,
    title: { en: 'Support tickets', de: 'Support-Tickets' },
    desc: {
      en: 'Open tickets, reply with live updates and attach screenshots or photos.',
      de: 'Tickets eröffnen, mit Live-Updates antworten und Screenshots oder Fotos anhängen.',
    },
  },
  {
    icon: Bell,
    title: { en: 'Notifications', de: 'Benachrichtigungen' },
    desc: {
      en: 'Get told when support replies, a service is ready, suspended or ends, or an invoice is due or overdue.',
      de: 'Hinweise, wenn der Support antwortet, ein Dienst bereit, gesperrt oder beendet ist oder eine Rechnung fällig oder überfällig ist.',
    },
  },
  {
    icon: Fingerprint,
    title: { en: 'Biometric lock', de: 'Biometrische Sperre' },
    desc: {
      en: 'Optionally unlock the app with your fingerprint or face, or the device PIN.',
      de: 'Optional entsperren Sie die App per Fingerabdruck, Gesichtserkennung oder Geräte-PIN.',
    },
  },
];

const PLATFORMS: {
  id: 'android' | 'ios';
  icon: typeof Server;
  name: string;
  repo: string;
  requirements: Copy[];
  install: Copy[];
}[] = [
  {
    id: 'android',
    icon: Smartphone,
    name: 'Android',
    repo: ANDROID_REPO,
    requirements: [
      { en: 'Android 11 or newer', de: 'Android 11 oder neuer' },
      { en: 'All current GrapheneOS releases', de: 'Alle aktuellen GrapheneOS-Versionen' },
      { en: 'No Google Play services needed', de: 'Keine Google-Play-Dienste nötig' },
      { en: 'Phones, tablets and foldables', de: 'Smartphones, Tablets und Foldables' },
    ],
    install: [
      {
        en: 'Download VaultScope.apk from the latest release.',
        de: 'Laden Sie VaultScope.apk aus dem neuesten Release herunter.',
      },
      {
        en: 'Open it and allow your browser or file manager to install apps when asked.',
        de: 'Öffnen Sie die Datei und erlauben Sie Ihrem Browser oder Dateimanager bei Nachfrage, Apps zu installieren.',
      },
      {
        en: 'Sign in with your VaultScope account.',
        de: 'Melden Sie sich mit Ihrem VaultScope-Konto an.',
      },
    ],
  },
  {
    id: 'ios',
    icon: Smartphone,
    name: 'iOS & iPadOS',
    repo: IOS_REPO,
    requirements: [
      { en: 'iOS 18 or newer', de: 'iOS 18 oder neuer' },
      { en: 'iPhone and iPad, including iPhone Duo', de: 'iPhone und iPad, inklusive iPhone Duo' },
      { en: 'Unsigned IPA for sideloading', de: 'Unsignierte IPA zum Sideloading' },
    ],
    install: [
      {
        en: 'Download VaultScope.ipa from the latest release.',
        de: 'Laden Sie VaultScope.ipa aus dem neuesten Release herunter.',
      },
      {
        en: 'Install it with Sideloadly, AltStore / SideStore or TrollStore.',
        de: 'Installieren Sie sie mit Sideloadly, AltStore / SideStore oder TrollStore.',
      },
      {
        en: 'Sign in with your VaultScope account.',
        de: 'Melden Sie sich mit Ihrem VaultScope-Konto an.',
      },
    ],
  },
];

const ExternalLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center gap-1 text-[var(--link)] hover:underline underline-offset-4"
  >
    {children}
    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
  </a>
);

export const Apps = () => {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const tr = (copy: Copy) => (isDe ? copy.de : copy.en);

  return (
    <div className="flex flex-col w-full bg-[var(--bg)] text-[var(--fg)]">
      <SeoHead
        title={isDe ? 'VaultScope Apps für iOS und Android' : 'VaultScope Apps for iOS and Android'}
        description={
          isDe
            ? 'Verwalten Sie Ihre VaultScope-Dienste, Support-Tickets und Ihr Konto mit den Apps für iPhone, iPad und Android. Derzeit in der Alpha.'
            : 'Manage your VaultScope services, support tickets and account with the apps for iPhone, iPad and Android. Currently in alpha.'
        }
        path="/apps"
      />

      <PageHero
        eyebrow="Alpha"
        breadcrumbs={[{ label: 'Software' }, { label: 'Apps' }]}
        title={isDe ? 'VaultScope Apps' : 'VaultScope Apps'}
        description={
          isDe
            ? 'Ihr VaultScope-Dashboard als native App für iPhone, iPad und Android: Dienste, Support, Abrechnung und Konto. Bestellungen und Zahlungen bleiben auf vaultscope.de.'
            : 'Your VaultScope dashboard as a native app for iPhone, iPad and Android: services, support, billing and your account. Ordering and payments stay on vaultscope.de.'
        }
        primaryCta={isDe ? 'Für Android herunterladen' : 'Download for Android'}
        primaryLink={`${ANDROID_REPO}/releases/latest`}
        secondaryCta={isDe ? 'Für iOS herunterladen' : 'Download for iOS'}
        secondaryLink={`${IOS_REPO}/releases/latest`}
        align="left"
      />

      {/* Alpha notice */}
      <section className="border-b border-[var(--line)]" aria-labelledby="apps-alpha">
        <div className="vs-container py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-6 lg:gap-12 items-start">
          <StatusChip status="warn" label={isDe ? 'Alpha-Version' : 'Alpha release'} />
          <div className="max-w-[70ch]">
            <h2 id="apps-alpha" className="text-base font-semibold text-[var(--fg)] mb-2">
              {isDe ? 'Nutzung auf eigenes Risiko' : 'Use at your own risk'}
            </h2>
            <p className="text-[15px] text-[var(--fg-secondary)] leading-relaxed">
              {isDe
                ? 'Die Apps sind in einem frühen Stadium. Es gibt keine Garantie, dass alles einwandfrei funktioniert. Dienste über die Apps zu bestellen ist derzeit nicht geplant. Bitte melden Sie Fehler und Wünsche direkt an uns und nennen Sie, wenn möglich, Gerätemodell und Betriebssystemversion.'
                : 'The apps are at an early stage, and there is no guarantee that everything works properly. Ordering services through the apps is not planned yet. Please report bugs, issues and feature requests to us directly and, if possible, include your device model and operating system version.'}
            </p>
          </div>
        </div>
      </section>

      {/* Downloads */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]" aria-labelledby="apps-download">
        <div className="vs-container">
          <h2 id="apps-download" className="text-display-m text-[var(--fg)] mb-10">
            {isDe ? 'Herunterladen' : 'Download'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[var(--line)] divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
            {PLATFORMS.map((platform, index) => {
              const Icon = platform.icon;
              return (
                <div
                  key={platform.id}
                  className={`py-8 flex flex-col gap-6 ${index === 0 ? 'md:pr-10' : 'md:pl-10'}`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 text-[var(--fg-secondary)]" aria-hidden="true" />
                    <h3 className="text-xl font-semibold text-[var(--fg)]">{platform.name}</h3>
                  </div>

                  <ul className="space-y-1.5 text-[15px] text-[var(--fg-secondary)]">
                    {platform.requirements.map((item) => (
                      <li key={item.en} className="flex gap-2">
                        <span className="text-[var(--fg-faint)]" aria-hidden="true">–</span>
                        <span>{tr(item)}</span>
                      </li>
                    ))}
                  </ul>

                  <div>
                    <p className="text-xs text-[var(--fg-faint)] mb-2">
                      {isDe ? 'Installation' : 'Install'}
                    </p>
                    <ol className="space-y-1.5 text-[15px] text-[var(--fg-secondary)] list-decimal pl-5">
                      {platform.install.map((step) => (
                        <li key={step.en}>{tr(step)}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <ExternalLink href={`${platform.repo}/releases/latest`}>
                      {isDe ? 'Neuestes Release' : 'Latest release'}
                    </ExternalLink>
                    <ExternalLink href={`${platform.repo}/issues`}>
                      {isDe ? 'Fehler melden' : 'Report an issue'}
                    </ExternalLink>
                    <ExternalLink href={platform.repo}>{isDe ? 'Quellcode' : 'Source code'}</ExternalLink>
                  </div>

                  {platform.id === 'android' && (
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      {isDe
                        ? 'SHA-256 des Signaturzertifikats, zum Prüfen der APK:'
                        : 'SHA-256 of the signing certificate, to verify the APK:'}
                      <code className="block mt-1 font-mono text-[11px] break-all text-[var(--fg-secondary)]">
                        {ANDROID_SIGNING_SHA256}
                      </code>
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <p className="mt-8 text-sm text-[var(--fg-muted)] max-w-[70ch]">
            {isDe
              ? 'Jedes Release enthält eine .sha256-Datei, mit der Sie den Download prüfen können.'
              : 'Every release includes a .sha256 file so you can verify the download.'}
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 lg:py-24 border-b border-[var(--line)]" aria-labelledby="apps-features">
        <div className="vs-container">
          <h2 id="apps-features" className="text-display-m text-[var(--fg)] mb-10">
            {isDe ? 'Was die Apps können' : 'What the apps do'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-[var(--line)]">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title.en} className="py-7 pr-8 border-b border-[var(--line)]">
                  <Icon className="w-5 h-5 text-[var(--fg-secondary)] mb-4" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[var(--fg)] mb-2">{tr(feature.title)}</h3>
                  <p className="text-[15px] text-[var(--fg-secondary)] leading-relaxed">{tr(feature.desc)}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8 text-[15px] text-[var(--fg-secondary)] leading-relaxed">
            <p>
              <span className="font-semibold text-[var(--fg)]">
                {isDe ? 'Wie Benachrichtigungen funktionieren. ' : 'How notifications work. '}
              </span>
              {isDe
                ? 'Die Apps prüfen Ihr Konto im Hintergrund und benachrichtigen Sie direkt auf dem Gerät, ohne Push-Dienst eines Drittanbieters. Unter Android geschieht das etwa alle 15 Minuten, unter iOS entscheidet das System, wie oft. In den App-Einstellungen lassen sie sich abschalten.'
                : 'The apps check your account in the background and notify you on the device, without a third-party push service. On Android this runs about every 15 minutes; on iOS the system decides how often. You can turn them off in the app settings.'}
            </p>
            <p>
              <span className="font-semibold text-[var(--fg)]">
                {isDe ? 'Nicht in den Apps. ' : 'Not in the apps. '}
              </span>
              {isDe ? 'Bestellungen und Zahlungen erledigen Sie im ' : 'Ordering and payments happen in the '}
              <LocaleLink to="/dashboard" className="text-[var(--link)] hover:underline underline-offset-4">
                {isDe ? 'Web-Dashboard' : 'web dashboard'}
              </LocaleLink>
              {isDe
                ? '. Offene Rechnungen in der App verlinken dorthin.'
                : '. Open invoices in the app link there.'}
            </p>
          </div>
        </div>
      </section>

      {/* Bug reports */}
      <section className="py-16 lg:py-24" aria-labelledby="apps-feedback">
        <div className="vs-container">
          <h2 id="apps-feedback" className="text-display-m text-[var(--fg)] mb-4">
            {isDe ? 'Fehler melden' : 'Report a bug'}
          </h2>
          <p className="text-body-l text-[var(--fg-secondary)] max-w-[62ch] mb-10">
            {isDe
              ? 'Nennen Sie möglichst Gerätemodell und Betriebssystemversion, das hilft uns, Probleme nachzustellen.'
              : 'Include your device model and operating system version where you can; it helps us reproduce the problem.'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-[var(--line)] divide-y md:divide-y-0 md:divide-x divide-[var(--line)]">
            <div className="py-6 md:pr-8 flex flex-col gap-3">
              <Bug className="w-5 h-5 text-[var(--fg-secondary)]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[var(--fg)]">GitHub</h3>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <ExternalLink href={`${IOS_REPO}/issues`}>{isDe ? 'iOS-Issues' : 'iOS issues'}</ExternalLink>
                <ExternalLink href={`${ANDROID_REPO}/issues`}>
                  {isDe ? 'Android-Issues' : 'Android issues'}
                </ExternalLink>
              </div>
            </div>
            <div className="py-6 md:px-8 flex flex-col gap-3">
              <MessageSquare className="w-5 h-5 text-[var(--fg-secondary)]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[var(--fg)]">Discord</h3>
              <div className="text-sm">
                <ExternalLink href={DISCORD_INVITE}>
                  {isDe ? 'VaultScope-Discord beitreten' : 'Join the VaultScope Discord'}
                </ExternalLink>
              </div>
            </div>
            <div className="py-6 md:pl-8 flex flex-col gap-3">
              <Mail className="w-5 h-5 text-[var(--fg-secondary)]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[var(--fg)]">{isDe ? 'E-Mail' : 'Email'}</h3>
              <div className="text-sm">
                <LocaleLink
                  to="/company/contact"
                  className="text-[var(--link)] hover:underline underline-offset-4"
                >
                  {isDe ? 'Kontaktformular' : 'Contact page'}
                </LocaleLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CTABlock
        title={isDe ? 'Noch kein Konto?' : 'No account yet?'}
        subtitle={
          isDe
            ? 'Erstellen Sie ein VaultScope-Konto im Web und melden Sie sich dann in der App an.'
            : 'Create a VaultScope account on the web, then sign in to the app.'
        }
        primaryLabel={isDe ? 'Konto erstellen' : 'Create account'}
        primaryHref="/register"
        secondaryLabel={isDe ? 'Anmelden' : 'Sign in'}
        secondaryHref="/login"
      />
    </div>
  );
};
