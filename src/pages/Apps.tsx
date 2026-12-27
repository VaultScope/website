import { PageHero, CTABlock } from '../components/Shared';
import { SeoHead } from '../components/SeoHead';
import { Band, Btn, Facts, Section, To } from '../components/site';
import { useLanguage } from '../i18n';

const IOS_REPO = 'https://github.com/VaultScope/ios-client';
const ANDROID_REPO = 'https://github.com/VaultScope/android-client';
const DISCORD_INVITE = 'https://discord.gg/aP64jMRbeh';

/** Fingerprint of the certificate the Android APK is signed with, so sideloaded downloads can be checked. */
const ANDROID_SIGNING_SHA256 = 'd0c882836dc9446edf21b95c6484427e2fd0a828f648edd9000484300676088f';

type Copy = { en: string; de: string };

const FEATURES: { title: Copy; desc: Copy }[] = [
  {
    title: { en: 'Overview', de: 'Übersicht' },
    desc: {
      en: 'What needs your attention, your services by type, open invoices and recent account activity on one screen.',
      de: 'Was Ihre Aufmerksamkeit braucht, Ihre Dienste nach Typ, offene Rechnungen und die letzte Kontoaktivität auf einem Bildschirm.',
    },
  },
  {
    title: { en: 'Services', de: 'Dienste' },
    desc: {
      en: 'Start, stop and restart VPS, dedicated servers, OCD apps and game servers. Logs, environment, domains, databases, groups and your own nodes.',
      de: 'VPS, Dedicated Server, OCD-Apps und Gameserver starten, stoppen und neu starten. Logs, Umgebung, Domains, Datenbanken, Gruppen und eigene Nodes.',
    },
  },
  {
    title: { en: 'Account settings', de: 'Kontoeinstellungen' },
    desc: {
      en: 'Profile, password, two-factor authentication, API keys, billing emails, invoices with PDF, data export and account deletion.',
      de: 'Profil, Passwort, Zwei-Faktor-Authentifizierung, API-Schlüssel, Rechnungs-E-Mails, Rechnungen als PDF, Datenexport und Kontolöschung.',
    },
  },
  {
    title: { en: 'Support tickets', de: 'Support-Tickets' },
    desc: {
      en: 'Open tickets, reply with live updates and attach screenshots or photos.',
      de: 'Tickets eröffnen, mit Live-Updates antworten und Screenshots oder Fotos anhängen.',
    },
  },
  {
    title: { en: 'Notifications', de: 'Benachrichtigungen' },
    desc: {
      en: 'Get told when support replies, a service is ready, suspended or ends, or an invoice is due or overdue.',
      de: 'Hinweise, wenn der Support antwortet, ein Dienst bereit, gesperrt oder beendet ist oder eine Rechnung fällig oder überfällig ist.',
    },
  },
  {
    title: { en: 'Biometric lock', de: 'Biometrische Sperre' },
    desc: {
      en: 'Optionally unlock the app with your fingerprint or face, or the device PIN.',
      de: 'Optional entsperren Sie die App per Fingerabdruck, Gesichtserkennung oder Geräte-PIN.',
    },
  },
];

const PLATFORMS: {
  id: 'android' | 'ios';
  name: string;
  repo: string;
  requirements: Copy[];
  install: Copy[];
}[] = [
  {
    id: 'android',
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

export const Apps = () => {
  const { locale } = useLanguage();
  const isDe = locale === 'de';
  const tr = (copy: Copy) => (isDe ? copy.de : copy.en);

  return (
    <>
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
      />

      <Section>
        <Band
          title={isDe ? 'Nutzung auf eigenes Risiko' : 'Use at your own risk'}
          text={
            isDe
              ? 'Die Apps sind in einem frühen Stadium. Es gibt keine Garantie, dass alles einwandfrei funktioniert. Dienste über die Apps zu bestellen ist derzeit nicht geplant. Bitte melden Sie Fehler und Wünsche direkt an uns und nennen Sie, wenn möglich, Gerätemodell und Betriebssystemversion.'
              : 'The apps are at an early stage, and there is no guarantee that everything works properly. Ordering services through the apps is not planned yet. Please report bugs, issues and feature requests to us directly and, if possible, include your device model and operating system version.'
          }
        >
          <span className="s-chip flex items-center !bg-[var(--soft)] !text-[var(--fg)] !cursor-default">{isDe ? 'Alpha-Version' : 'Alpha release'}</span>
        </Band>
      </Section>

      <Section
        id="download"
        title={isDe ? 'Herunterladen' : 'Download'}
        text={
          isDe
            ? 'Jedes Release enthält eine .sha256-Datei, mit der Sie den Download prüfen können.'
            : 'Every release includes a .sha256 file so you can verify the download.'
        }
      >
        <div className="s-pair">
          {PLATFORMS.map((platform) => (
            <article key={platform.id} className="s-panel flex flex-col">
              <h3 className="s-h2">{platform.name}</h3>
              <ul className="s-chips mt-4">
                {platform.requirements.map((item) => (
                  <li key={item.en} className="px-3.5 py-1 rounded-full bg-[var(--soft)] text-[15px]">{tr(item)}</li>
                ))}
              </ul>
              <ol className="mt-5 mb-6 grid gap-1.5 list-decimal pl-5 s-dim">
                {platform.install.map((step) => (
                  <li key={step.en}>{tr(step)}</li>
                ))}
              </ol>
              {platform.id === 'android' && (
                <p className="s-note mb-6">
                  {isDe ? 'SHA-256 des Signaturzertifikats, zum Prüfen der APK:' : 'SHA-256 of the signing certificate, to verify the APK:'}
                  <code className="block mt-1 font-mono text-[13px] break-all">{ANDROID_SIGNING_SHA256}</code>
                </p>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3">
                <Btn small href={`${platform.repo}/releases/latest`}>{isDe ? 'Neuestes Release' : 'Latest release'}</Btn>
                <To className="s-link" href={platform.repo}>{isDe ? 'Quellcode' : 'Source code'}</To>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section title={isDe ? 'Was die Apps können' : 'What the apps do'}>
        <Facts min={320} items={FEATURES.map((feature) => ({ title: tr(feature.title), text: tr(feature.desc) }))} />
        <div className="s-pair mt-8">
          <div className="s-panel">
            <h3 className="s-h3">{isDe ? 'Wie Benachrichtigungen funktionieren' : 'How notifications work'}</h3>
            <p className="s-dim mt-1">
              {isDe
                ? 'Die Apps prüfen Ihr Konto im Hintergrund und benachrichtigen Sie direkt auf dem Gerät, ohne Push-Dienst eines Drittanbieters. Unter Android geschieht das etwa alle 15 Minuten, unter iOS entscheidet das System, wie oft. In den App-Einstellungen lassen sie sich abschalten.'
                : 'The apps check your account in the background and notify you on the device, without a third-party push service. On Android this runs about every 15 minutes; on iOS the system decides how often. You can turn them off in the app settings.'}
            </p>
          </div>
          <div className="s-panel">
            <h3 className="s-h3">{isDe ? 'Nicht in den Apps' : 'Not in the apps'}</h3>
            <p className="s-dim mt-1">
              {isDe ? 'Bestellungen und Zahlungen erledigen Sie im ' : 'Ordering and payments happen in the '}
              <To href="/dashboard" className="s-link">{isDe ? 'Web-Dashboard' : 'web dashboard'}</To>
              {isDe ? '. Offene Rechnungen in der App verlinken dorthin.' : '. Open invoices in the app link there.'}
            </p>
          </div>
        </div>
      </Section>

      <Section>
        <Band
          title={isDe ? 'Fehler melden' : 'Report a bug'}
          text={
            isDe
              ? 'Nennen Sie möglichst Gerätemodell und Betriebssystemversion, das hilft uns, Probleme nachzustellen.'
              : 'Include your device model and operating system version where you can; it helps us reproduce the problem.'
          }
        >
          <Btn small soft href={`${IOS_REPO}/issues`}>{isDe ? 'iOS-Issues' : 'iOS issues'}</Btn>
          <Btn small soft href={`${ANDROID_REPO}/issues`}>{isDe ? 'Android-Issues' : 'Android issues'}</Btn>
          <Btn small soft href={DISCORD_INVITE}>Discord</Btn>
          <Btn small soft href="/company/contact">{isDe ? 'Kontakt' : 'Contact'}</Btn>
        </Band>
      </Section>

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
    </>
  );
};
