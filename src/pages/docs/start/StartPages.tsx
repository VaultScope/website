import { Link } from 'react-router-dom';
import { DocPage, LinkCards, Section, SectionCards, Steps, Verify } from '../components/DocPage';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { matchesProductCategory, useCatalogProducts, type ProductCategoryFilter } from '../../../lib/catalog';
import { useDocsLocale } from '../useDocsLocale';

/* ───────────────────────── Getting started (section landing) ───────────────────────── */

export const GettingStartedPage = () => {
  const { t } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Getting started', de: 'Loslegen' }}
      description={{
        en: 'Four steps take you from no account to a running service. Each step has its own page; most people are done in ten minutes.',
        de: 'Vier Schritte führen vom fehlenden Konto zum laufenden Dienst. Jeder Schritt hat eine eigene Seite; die meisten sind in zehn Minuten fertig.',
      }}
    >
      <Section id="steps" title={t('The four steps', 'Die vier Schritte')}>
        <Steps>
          <li>
            <strong>{t('Create your account.', 'Konto anlegen.')}</strong>{' '}
            {t(
              'Register with your email, confirm it, and add billing details. Open to private and business customers in the EU.',
              'Mit Ihrer E-Mail registrieren, bestätigen und Rechnungsdaten eintragen. Offen für Privat- und Geschäftskunden in der EU.',
            )}
          </li>
          <li>
            <strong>{t('Secure it.', 'Absichern.')}</strong>{' '}
            {t(
              'Turn on two-factor authentication and store the recovery codes offline.',
              'Zwei-Faktor-Authentifizierung einschalten und Wiederherstellungscodes offline aufbewahren.',
            )}
          </li>
          <li>
            <strong>{t('Choose a service.', 'Dienst wählen.')}</strong>{' '}
            {t(
              'Apps without server work (OCD), backup storage (SFTP), or a whole machine (dedicated).',
              'Apps ohne Serverarbeit (OCD), Backup-Speicher (SFTP) oder eine ganze Maschine (dediziert).',
            )}
          </li>
          <li>
            <strong>{t('Order it.', 'Bestellen.')}</strong>{' '}
            {t(
              'Pick a plan, pay, and follow the order until it is active.',
              'Tarif wählen, bezahlen und die Bestellung verfolgen, bis sie aktiv ist.',
            )}
          </li>
        </Steps>
        <SectionCards />
      </Section>

      <Section id="automate" title={t('Prefer to automate?', 'Lieber automatisieren?')}>
        <p className="mt-3">
          {t(
            'After step 2 you can do almost everything else with the REST API or let an AI assistant do it over MCP. Create an API key with only the permissions it needs.',
            'Nach Schritt 2 können Sie fast alles Weitere mit der REST-API erledigen oder einen KI-Assistenten über MCP arbeiten lassen. Erstellen Sie einen API-Schlüssel mit nur den nötigen Berechtigungen.',
          )}
        </p>
        <LinkCards
          label={t('Automation', 'Automatisierung')}
          items={[
            { to: '/docs/api', title: t('API quickstart', 'API-Schnellstart'), text: t('Your first request in a minute.', 'Ihre erste Anfrage in einer Minute.') },
            { to: '/docs/mcp/connect', title: t('Connect an assistant', 'Assistenten verbinden'), text: t('Claude, Cursor, VS Code and more.', 'Claude, Cursor, VS Code und mehr.') },
          ]}
        />
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Create your account ───────────────────────── */

export const AccountPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Create your account', de: 'Konto anlegen' }}
      description={{
        en: 'Register, confirm your email address, sign in, and find your account settings.',
        de: 'Registrieren, E-Mail-Adresse bestätigen, anmelden und die Kontoeinstellungen finden.',
      }}
    >
      <Section id="create-account" title={t('Register', 'Registrieren')}>
        <p className="mt-3">
          {t(
            'Registration is open to private and business customers in the 27 EU member states.',
            'Die Registrierung steht Privat- und Geschäftskunden in den 27 EU-Mitgliedstaaten offen.',
          )}
        </p>
        <Steps>
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/register')} className="vs-link">/register</Link>.
          </li>
          <li>
            {t(
              'Enter a username, your full name, your email address, and a password of at least 8 characters.',
              'Geben Sie Benutzernamen, vollständigen Namen, E-Mail-Adresse und ein Passwort mit mindestens 8 Zeichen ein.',
            )}
          </li>
          <li>
            {t(
              'Choose your country, then start typing your street. Suggestions are limited to that country and fill in postal code and city.',
              'Wählen Sie Ihr Land und beginnen Sie, die Straße einzugeben. Vorschläge sind auf dieses Land beschränkt und füllen PLZ und Ort aus.',
            )}
          </li>
          <li>
            {t('Business customers can add a company name and EU VAT ID, for example ', 'Geschäftskunden können Firmennamen und USt-IdNr. angeben, zum Beispiel ')}
            <code>DE123456789</code>
            {t('. You can also add it later.', '. Sie können sie auch später ergänzen.')}
          </li>
        </Steps>
        <Callout type="tip" title={t('Coming from a partner link?', 'Über einen Partner-Link gekommen?')}>
          {t(
            'Partner pages live at /ps/:slug. Create your account or sign in, then complete checkout from that partner page. Otherwise the trial, preset app, and bundled add-ons are not attached to your order.',
            'Partnerseiten liegen unter /ps/:slug. Legen Sie Ihr Konto an oder melden Sie sich an und schließen Sie die Bestellung auf dieser Partnerseite ab. Sonst werden Testzeitraum, vorgegebene App und gebündelte Add-ons nicht übernommen.',
          )}
        </Callout>
      </Section>

      <Section id="verify-email" title={t('Confirm your email', 'E-Mail bestätigen')}>
        <p className="mt-3">
          {t(
            'We send a time-limited link to the address you registered with. Open it before it expires.',
            'Wir senden einen befristeten Link an die registrierte Adresse. Öffnen Sie ihn, bevor er abläuft.',
          )}
        </p>
        <p>
          {t('No email? Check your spam folder for mail from vaultscope.de, then request a new link under ', 'Keine E-Mail? Prüfen Sie den Spam-Ordner auf Mails von vaultscope.de und fordern Sie dann unter ')}
          <Link to={path('/dashboard/profile')} className="vs-link">Dashboard → Account</Link>
          {t('.', ' einen neuen Link an.')}
        </p>
      </Section>

      <Section id="sign-in" title={t('Sign in', 'Anmelden')}>
        <p className="mt-3">
          {t('Sign in at ', 'Melden Sie sich unter ')}
          <Link to={path('/login')} className="vs-link">/login</Link>
          {t(
            ' with your email and password. With two-factor authentication on, you also enter the 6-digit code or a recovery code. You land on ',
            ' mit E-Mail und Passwort an. Mit Zwei-Faktor-Authentifizierung geben Sie zusätzlich den 6-stelligen Code oder einen Wiederherstellungscode ein. Danach sind Sie auf ',
          )}
          <code>/dashboard</code>.
        </p>
        <Verify>
          {t('the dashboard shows your name in the top bar and an empty services overview.', 'Das Dashboard zeigt Ihren Namen oben und eine leere Dienstübersicht.')}
        </Verify>
      </Section>

      <Section id="account-settings" title={t('Account settings', 'Kontoeinstellungen')}>
        <p className="mt-3">
          {t('Your profile at ', 'Ihr Profil unter ')}
          <code>/dashboard/profile</code>
          {t(' has six pages, listed in its sidebar:', ' hat sechs Seiten, aufgelistet in der Seitenleiste:')}
        </p>
        <DocTable label={t('Profile pages', 'Profilseiten')}>
          <thead>
            <tr>
              <th>{t('Page', 'Seite')}</th>
              <th>{t('Path', 'Pfad')}</th>
              <th>{t('What you manage there', 'Was Sie dort verwalten')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Account</td>
              <td><code>/dashboard/profile</code></td>
              <td>{t('Name, username, contact and billing details, and the VAT ID check.', 'Name, Benutzername, Kontakt- und Rechnungsdaten sowie die USt-IdNr.-Prüfung.')}</td>
            </tr>
            <tr>
              <td>Security</td>
              <td><code>/dashboard/profile/mfa</code></td>
              <td>{t('Password, passkeys, two-factor authentication, and your SFTP password.', 'Passwort, Passkeys, Zwei-Faktor-Authentifizierung und Ihr SFTP-Passwort.')}</td>
            </tr>
            <tr>
              <td>Billing</td>
              <td><code>/dashboard/profile/billing</code></td>
              <td>{t('Open invoices, renewals, payments, invoice PDFs, and invoice recipients.', 'Offene Rechnungen, Verlängerungen, Zahlungen, Rechnungs-PDFs und Rechnungsempfänger.')}</td>
            </tr>
            <tr>
              <td>Preferences</td>
              <td><code>/dashboard/profile/preferences</code></td>
              <td>{t('Quick navigation shortcuts on your dashboard, and linking Discord.', 'Schnellzugriffe auf Ihrem Dashboard und die Discord-Verknüpfung.')}</td>
            </tr>
            <tr>
              <td>Activity</td>
              <td><code>/dashboard/profile/activity</code></td>
              <td>{t('Sign-ins, billing events, service changes, domain actions, and API key changes.', 'Anmeldungen, Abrechnungsereignisse, Dienständerungen, Domain-Aktionen und Änderungen an API-Schlüsseln.')}</td>
            </tr>
            <tr>
              <td>Privacy &amp; data</td>
              <td><code>/dashboard/profile/privacy</code></td>
              <td>{t('Export your data, and Close Account.', 'Datenexport und „Close Account“.')}</td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          {t(
            'Close Account asks for your current password and works once every service on the account has been terminated. Open invoices do not block it: they stay payable, and we keep only the details needed to collect them, plus the invoices we must keep by law. Everything else is deleted.',
            '„Close Account“ fragt Ihr aktuelles Passwort ab und funktioniert, sobald alle Dienste des Kontos beendet sind. Offene Rechnungen verhindern das nicht: Sie bleiben zahlbar, und wir behalten nur die Angaben, die zu ihrer Begleichung nötig sind, sowie die Rechnungen, die wir gesetzlich aufbewahren müssen. Alles andere wird gelöscht.',
          )}
        </p>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Secure your account ───────────────────────── */

export const SecurityPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Secure your account', de: 'Konto absichern' }}
      description={{
        en: 'Two-factor authentication, recovery codes, and the activity log. Do this before you order or create API keys.',
        de: 'Zwei-Faktor-Authentifizierung, Wiederherstellungscodes und das Aktivitätsprotokoll. Erledigen Sie das vor der Bestellung oder dem Erstellen von API-Schlüsseln.',
      }}
    >
      <Section id="two-factor-auth" title={t('Turn on two-factor authentication', 'Zwei-Faktor-Authentifizierung einschalten')}>
        <p className="mt-3">
          {t(
            'Two-factor authentication (2FA) asks for a time-based one-time code (TOTP) from an app on your phone in addition to your password. Any TOTP app works, for example Ente Auth, Bitwarden, 1Password, or Google Authenticator.',
            'Zwei-Faktor-Authentifizierung (2FA) verlangt zusätzlich zum Passwort einen zeitbasierten Einmalcode (TOTP) aus einer App auf Ihrem Telefon. Jede TOTP-App funktioniert, etwa Ente Auth, Bitwarden, 1Password oder Google Authenticator.',
          )}
        </p>
        <Steps>
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/profile/mfa')} className="vs-link">Dashboard → Account → Security</Link>.
          </li>
          <li>
            {t('Select ', 'Wählen Sie ')}<strong>Set up 2FA</strong>
            {t('. A QR code and the secret as text appear.', '. Ein QR-Code und das Geheimnis als Text erscheinen.')}
          </li>
          <li>{t('Scan the QR code in your app and confirm with the current 6-digit code.', 'Scannen Sie den QR-Code mit der App und bestätigen Sie mit dem aktuellen 6-stelligen Code.')}</li>
          <li>
            {t(
              'Save the recovery codes somewhere offline, such as a password manager or on paper. Each code works once.',
              'Speichern Sie die Wiederherstellungscodes offline, etwa im Passwortmanager oder auf Papier. Jeder Code funktioniert einmal.',
            )}
          </li>
        </Steps>
        <Verify>
          {t('sign out and sign in again. You are asked for a 6-digit code.', 'Abmelden und erneut anmelden. Sie werden nach einem 6-stelligen Code gefragt.')}
        </Verify>
      </Section>

      <Section id="passkeys" title={t('Sign in with a passkey', 'Mit Passkey anmelden')}>
        <p className="mt-3">
          {t(
            'A passkey lets you sign in with your fingerprint, face or device PIN instead of your password and 2FA code. It is stored on your device or in your password manager (for example iCloud Keychain, Google Password Manager, Windows Hello, 1Password or Bitwarden) and cannot be phished. It also works for the OCD Panel, which signs in through VaultScope.',
            'Mit einem Passkey melden Sie sich per Fingerabdruck, Gesicht oder Geräte-PIN an statt mit Passwort und 2FA-Code. Er liegt auf Ihrem Gerät oder in Ihrem Passwortmanager (etwa iCloud-Schlüsselbund, Google Passwortmanager, Windows Hello, 1Password oder Bitwarden) und kann nicht abgefischt werden. Er funktioniert auch im OCD Panel, das sich über VaultScope anmeldet.',
          )}
        </p>
        <Steps>
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/profile/mfa')} className="vs-link">Dashboard → Account → Security</Link>
            {t(' and find ', ' und dort ')}<strong>Passkeys</strong>.
          </li>
          <li>
            {t('Select ', 'Wählen Sie ')}<strong>Add passkey</strong>
            {t(', give it a name and confirm with your VaultScope password.', ', vergeben Sie einen Namen und bestätigen Sie mit Ihrem VaultScope-Passwort.')}
          </li>
          <li>{t('Confirm on your device with fingerprint, face or PIN.', 'Bestätigen Sie auf dem Gerät per Fingerabdruck, Gesicht oder PIN.')}</li>
        </Steps>
        <Verify>
          {t(
            'sign out, then select Sign in with a passkey on the sign-in page. No email, password or code is needed.',
            'Abmelden und auf der Anmeldeseite Mit Passkey anmelden wählen. E-Mail, Passwort und Code sind nicht nötig.',
          )}
        </Verify>
        <p className="mt-3">
          {t(
            'Your password and 2FA keep working as a fallback. If you lose a device, remove its passkey under Dashboard → Account → Security → Passkeys.',
            'Passwort und 2FA funktionieren weiter als Ausweichweg. Geht ein Gerät verloren, entfernen Sie seinen Passkey unter Dashboard → Account → Security → Passkeys.',
          )}
        </p>
      </Section>

      <Section id="recovery" title={t('Lost your phone', 'Telefon verloren')}>
        <p className="mt-3">
          {t(
            'At sign-in, enter one of your recovery codes instead of the 6-digit code. Then open the Security tab, turn 2FA off, and set it up again on the new device. To turn 2FA off you need your current password plus a current code or a recovery code.',
            'Geben Sie bei der Anmeldung einen Wiederherstellungscode statt des 6-stelligen Codes ein. Öffnen Sie dann den Reiter „Security“, schalten Sie 2FA aus und richten Sie es auf dem neuen Gerät neu ein. Zum Ausschalten brauchen Sie Ihr aktuelles Passwort und einen aktuellen Code oder einen Wiederherstellungscode.',
          )}
        </p>
        <p>
          {t('No recovery codes left? Email ', 'Keine Wiederherstellungscodes mehr? Schreiben Sie an ')}
          <a href="mailto:support@vaultscope.de" className="vs-link">support@vaultscope.de</a>
          {t(' from the account’s email address.', ' von der E-Mail-Adresse des Kontos.')}
        </p>
      </Section>

      <Section id="api-keys" title={t('API keys and assistants', 'API-Schlüssel und Assistenten')}>
        <p className="mt-3">
          {t(
            'API keys bypass 2FA by design, so treat each one like a password. Give every key only the permissions it needs, set an expiry, and revoke keys you no longer use. Keys can never change your password, 2FA, or other keys.',
            'API-Schlüssel umgehen 2FA absichtlich, behandeln Sie jeden wie ein Passwort. Geben Sie jedem Schlüssel nur die nötigen Berechtigungen, setzen Sie ein Ablaufdatum und widerrufen Sie ungenutzte Schlüssel. Schlüssel können nie Passwort, 2FA oder andere Schlüssel ändern.',
          )}
        </p>
        <p>
          <Link to={path('/docs/api/permissions')} className="vs-link">{t('Choose permissions for a key', 'Berechtigungen für einen Schlüssel wählen')}</Link>
        </p>
      </Section>

      <Section id="activity" title={t('Review activity', 'Aktivität prüfen')}>
        <p className="mt-3">
          {t('The ', 'Der Reiter ')}
          <Link to={path('/dashboard/profile/activity')} className="vs-link">Activity</Link>
          {t(
            ' tab lists sign-ins, billing events, service changes, domain actions and API key changes. If you see something you did not do, change your password, revoke all API keys, and open a ticket.',
            ' listet Anmeldungen, Abrechnungsereignisse, Dienständerungen, Domain-Aktionen und Änderungen an API-Schlüsseln. Sehen Sie etwas, das Sie nicht getan haben, ändern Sie Ihr Passwort, widerrufen Sie alle API-Schlüssel und eröffnen Sie ein Ticket.',
          )}
        </p>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Choose a service ───────────────────────── */

interface ServiceRow {
  filter: ProductCategoryFilter;
  name: { en: string; de: string };
  what: { en: string; de: string };
  goodFor: { en: string; de: string };
  productPage: string;
  guide: string;
  whenEmpty: { en: string; de: string };
  emptyLink?: { to: string; en: string; de: string };
}

const SERVICES: ServiceRow[] = [
  {
    filter: 'odp',
    name: { en: 'One-Click Deploy (OCD)', de: 'One-Click Deploy (OCD)' },
    what: {
      en: 'Runs apps from a catalog or your own Docker Compose file in containers. No server administration.',
      de: 'Betreibt Apps aus einem Katalog oder Ihrer eigenen Docker-Compose-Datei in Containern. Keine Serveradministration.',
    },
    goodFor: { en: 'Self-hosted apps, databases, small web services', de: 'Selbst gehostete Apps, Datenbanken, kleine Webdienste' },
    productPage: '/deploy',
    guide: '/docs/ocd',
    whenEmpty: {
      en: 'No plans listed right now. Partner links can still include an OCD trial.',
      de: 'Derzeit keine Tarife gelistet. Partner-Links können trotzdem einen OCD-Testzeitraum enthalten.',
    },
  },
  {
    filter: 'storage',
    name: { en: 'SFTP storage', de: 'SFTP-Speicher' },
    what: {
      en: 'Storage for backups and files over SFTP, rclone, SSHFS, or a browser.',
      de: 'Speicher für Backups und Dateien per SFTP, rclone, SSHFS oder Browser.',
    },
    goodFor: { en: 'Offsite backups, archives, file exchange', de: 'Externe Backups, Archive, Dateiaustausch' },
    productPage: '/infrastructure/storage',
    guide: '/docs/storage',
    whenEmpty: { en: 'No plans listed right now.', de: 'Derzeit keine Tarife gelistet.' },
  },
  {
    filter: 'dedicated',
    name: { en: 'Dedicated servers', de: 'Dedizierte Server' },
    what: {
      en: 'A whole physical machine with root access and an IPMI/KVM console.',
      de: 'Eine ganze physische Maschine mit Root-Zugriff und IPMI/KVM-Konsole.',
    },
    goodFor: { en: 'Heavy workloads, GPUs, full control', de: 'Rechenintensive Lasten, GPUs, volle Kontrolle' },
    productPage: '/infrastructure/dedicated',
    guide: '/docs/dedicated',
    whenEmpty: { en: 'No plans listed right now.', de: 'Derzeit keine Tarife gelistet.' },
  },
  {
    filter: 'vps',
    name: { en: 'Cloud VPS', de: 'Cloud VPS' },
    what: {
      en: 'A virtual server with root access, a browser console, and one-click reinstalls.',
      de: 'Ein virtueller Server mit Root-Zugriff, Browser-Konsole und Neuinstallation per Klick.',
    },
    goodFor: { en: 'General Linux hosting', de: 'Allgemeines Linux-Hosting' },
    productPage: '/infrastructure/cloud',
    guide: '/docs/vps',
    whenEmpty: { en: 'Not orderable yet.', de: 'Noch nicht bestellbar.' },
    emptyLink: { to: '/infrastructure/cloud#waitlist', en: 'Join the waitlist', de: 'Auf die Warteliste' },
  },
];

const ServiceAvailability = () => {
  const { de, t, path } = useDocsLocale();
  const { allProducts, status, reload } = useCatalogProducts('all');
  const label = (l: { en: string; de: string }) => (de ? l.de : l.en);

  const availability = (row: ServiceRow) => {
    if (status === 'loading') return <span>{t('Checking…', 'Wird geprüft …')}</span>;
    if (status === 'error')
      return (
        <span>
          {t('Could not load. ', 'Konnte nicht geladen werden. ')}
          <button type="button" onClick={reload} className="vs-link cursor-pointer">
            {t('Retry', 'Erneut versuchen')}
          </button>
        </span>
      );
    const plans = allProducts.filter((p) => matchesProductCategory(p, row.filter));
    if (plans.length === 0) {
      return (
        <span>
          {label(row.whenEmpty)}
          {row.emptyLink && (
            <>
              {' '}
              <Link to={path(row.emptyLink.to)} className="vs-link">{label(row.emptyLink)}</Link>
            </>
          )}
        </span>
      );
    }
    const preorder = plans.filter((p) => p.preorder).length;
    const n = plans.length;
    return (
      <span className="text-[var(--fg)]">
        {de ? `${n} ${n === 1 ? 'Tarif' : 'Tarife'} bestellbar` : `${n} ${n === 1 ? 'plan' : 'plans'} to order`}
        {preorder > 0 && (
          <span className="text-[var(--fg-secondary)]">{de ? `, davon ${preorder} als Vorbestellung` : `, ${preorder} as pre-order`}</span>
        )}
      </span>
    );
  };

  return (
    <DocTable label={t('Services and live availability', 'Dienste und aktuelle Verfügbarkeit')}>
      <thead>
        <tr>
          <th>{t('Service', 'Dienst')}</th>
          <th>{t('What it is', 'Was es ist')}</th>
          <th>{t('Good for', 'Gut für')}</th>
          <th>{t('Available now', 'Jetzt verfügbar')}</th>
          <th>{t('Guide', 'Anleitung')}</th>
        </tr>
      </thead>
      <tbody aria-busy={status === 'loading'}>
        {SERVICES.map((row) => (
          <tr key={row.filter}>
            <td>
              <Link to={path(row.productPage)} className="vs-link">{label(row.name)}</Link>
            </td>
            <td>{label(row.what)}</td>
            <td>{label(row.goodFor)}</td>
            <td>{availability(row)}</td>
            <td>
              <Link to={path(row.guide)} className="vs-link">{t('Guide', 'Anleitung')}</Link>
            </td>
          </tr>
        ))}
      </tbody>
    </DocTable>
  );
};

export const ChooseServicePage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Choose a service', de: 'Dienst wählen' }}
      description={{
        en: 'What each service is for and which ones have plans you can order right now. Availability is read live from the catalog.',
        de: 'Wofür jeder Dienst gedacht ist und welche aktuell bestellbare Tarife haben. Die Verfügbarkeit wird live aus dem Katalog gelesen.',
      }}
    >
      <Section id="choose-service" title={t('Services', 'Dienste')}>
        <ServiceAvailability />
        <p>
          {t('Not sure? For backups, start with SFTP storage. To run an app without managing a server, use OCD. Prices are on each product page and in ', 'Unsicher? Für Backups beginnen Sie mit SFTP-Speicher. Um eine App ohne Serververwaltung zu betreiben, nutzen Sie OCD. Preise stehen auf jeder Produktseite und unter ')}
          <Link to={path('/dashboard/new')} className="vs-link">Deploy Infrastructure</Link>.
        </p>
      </Section>
      <Section id="compare" title={t('Who manages what', 'Wer verwaltet was')}>
        <DocTable label={t('Responsibilities by service', 'Zuständigkeiten nach Dienst')}>
          <thead>
            <tr>
              <th>{t('Task', 'Aufgabe')}</th>
              <th>OCD</th>
              <th>SFTP</th>
              <th>{t('Dedicated / VPS', 'Dediziert / VPS')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('Hardware and network', 'Hardware und Netzwerk')}</td>
              <td>VaultScope</td>
              <td>VaultScope</td>
              <td>VaultScope</td>
            </tr>
            <tr>
              <td>{t('Operating system and updates', 'Betriebssystem und Updates')}</td>
              <td>VaultScope</td>
              <td>VaultScope</td>
              <td>{t('You', 'Sie')}</td>
            </tr>
            <tr>
              <td>{t('App configuration', 'App-Konfiguration')}</td>
              <td>{t('You (environment variables)', 'Sie (Umgebungsvariablen)')}</td>
              <td>—</td>
              <td>{t('You', 'Sie')}</td>
            </tr>
            <tr>
              <td>{t('Backups of your data', 'Backups Ihrer Daten')}</td>
              <td>{t('You (export or copy to SFTP)', 'Sie (Export oder Kopie auf SFTP)')}</td>
              <td>{t('You decide what to store', 'Sie entscheiden, was gespeichert wird')}</td>
              <td>{t('You', 'Sie')}</td>
            </tr>
            <tr>
              <td>{t('HTTPS certificates', 'HTTPS-Zertifikate')}</td>
              <td>{t('Automatic', 'Automatisch')}</td>
              <td>{t('Automatic (web client)', 'Automatisch (Web-Client)')}</td>
              <td>{t('You', 'Sie')}</td>
            </tr>
          </tbody>
        </DocTable>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Place your first order ───────────────────────── */

export const FirstOrderPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Place your first order', de: 'Erste Bestellung' }}
      description={{
        en: 'Order a plan in the dashboard, apply a promo code or partner link, pay, and follow the order until it is active.',
        de: 'Einen Tarif im Dashboard bestellen, Gutscheincode oder Partner-Link nutzen, bezahlen und die Bestellung verfolgen, bis sie aktiv ist.',
      }}
    >
      <Section id="deploy-flow" title={t('Start an order', 'Bestellung beginnen')}>
        <Steps>
          <li>
            {t('In the dashboard, select ', 'Wählen Sie im Dashboard ')}
            <strong>Order New</strong>
            {t(' or ', ' oder ')}
            <strong>Deploy</strong>
            {t('. This opens ', '. Das öffnet ')}
            <Link to={path('/dashboard/new')} className="vs-link">Deploy Infrastructure</Link> (<code>/dashboard/new</code>).
          </li>
          <li>{t('Pick a category and a plan. Categories without listed plans show nothing to order.', 'Wählen Sie Kategorie und Tarif. Kategorien ohne Tarife zeigen nichts zum Bestellen.')}</li>
          <li>
            {t('Fill in what the plan asks for:', 'Füllen Sie aus, was der Tarif verlangt:')}
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>OCD:</strong> {t('an app from the catalog, or your own Docker Compose file on plans that allow it.', 'eine App aus dem Katalog oder Ihre eigene Docker-Compose-Datei bei Tarifen, die das erlauben.')}</li>
              <li><strong>{t('Dedicated:', 'Dediziert:')}</strong> {t('hardware options and the billing term. The price updates as you choose.', 'Hardware-Optionen und Laufzeit. Der Preis aktualisiert sich bei der Auswahl.')}</li>
              <li><strong>SFTP:</strong> {t('the plan size only.', 'nur die Tarifgröße.')}</li>
            </ul>
          </li>
          <li>{t('Check the summary: recurring price, any one-time setup fee, VAT, and total.', 'Prüfen Sie die Zusammenfassung: wiederkehrender Preis, ggf. Einrichtungsgebühr, USt. und Gesamtbetrag.')}</li>
        </Steps>
      </Section>

      <Section id="billing-cycles-promo" title={t('Billing terms and promo codes', 'Laufzeiten und Gutscheincodes')}>
        <p className="mt-3">
          {t('Most plans renew monthly. Configurable dedicated servers can offer longer terms when enabled for that machine:', 'Die meisten Tarife verlängern sich monatlich. Konfigurierbare dedizierte Server können längere Laufzeiten anbieten, wenn sie für die Maschine freigeschaltet sind:')}
        </p>
        <DocTable label={t('Billing terms', 'Laufzeiten')}>
          <thead>
            <tr>
              <th>{t('Term', 'Laufzeit')}</th>
              <th>{t('Length', 'Dauer')}</th>
              <th>{t('API value', 'API-Wert')}</th>
            </tr>
          </thead>
          <tbody>
            {[
              [t('Monthly', 'Monatlich'), t('1 month', '1 Monat'), 'monthly'],
              [t('Quarterly', 'Vierteljährlich'), t('3 months', '3 Monate'), 'quarterly'],
              [t('Semiannual', 'Halbjährlich'), t('6 months', '6 Monate'), 'semiannually'],
              [t('Annual', 'Jährlich'), t('12 months', '12 Monate'), 'annually'],
              [t('Triennial', 'Dreijährlich'), t('36 months', '36 Monate'), 'triennially'],
            ].map(([name, len, val]) => (
              <tr key={val}>
                <td>{name}</td>
                <td>{len}</td>
                <td><code>{val}</code></td>
              </tr>
            ))}
          </tbody>
        </DocTable>
        <p>
          <strong>{t('Promo codes', 'Gutscheincodes')}</strong>{' '}
          {t('are checked by our server before payment, so the total already includes the discount. An invalid code is rejected and the order is not placed.', 'werden vor der Zahlung von unserem Server geprüft, der Gesamtbetrag enthält den Rabatt also bereits. Ein ungültiger Code wird abgelehnt und die Bestellung nicht aufgegeben.')}
        </p>
        <p>
          <strong>{t('Trials', 'Testzeiträume')}</strong>{' '}
          {t('show both the trial amount (often €0.00) and the regular price that applies afterwards.', 'zeigen den Testbetrag (oft 0,00 €) und den danach geltenden regulären Preis.')}
        </p>
      </Section>

      <Section id="partner-campaigns" title={t('Partner links', 'Partner-Links')}>
        <p className="mt-3">
          {t('Partners get their own page at ', 'Partner erhalten eine eigene Seite unter ')}
          <code>/ps/:slug</code>
          {t('. Ordering from that page applies the campaign; ordering the same plan from the dashboard does not.', '. Eine Bestellung über diese Seite wendet die Kampagne an; dieselbe Bestellung im Dashboard nicht.')}
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>{t('A campaign can change the trial days or trial storage. The regular renewal price is still shown.', 'Eine Kampagne kann Testtage oder Testspeicher ändern. Der reguläre Verlängerungspreis wird weiterhin angezeigt.')}</li>
          <li>{t('OCD campaigns can lock the order to one app; you cannot replace it with your own Compose file.', 'OCD-Kampagnen können die Bestellung auf eine App festlegen; eine eigene Compose-Datei ist dann nicht möglich.')}</li>
          <li>{t('Most campaigns can be claimed once per customer account.', 'Die meisten Kampagnen sind einmal pro Kundenkonto einlösbar.')}</li>
          <li>{t('Some OCD campaigns include the Domain Add-On for 1 to 12 months. It ends with that period or when you delete the campaign app, whichever comes first, and never replaces an add-on you already pay for.', 'Manche OCD-Kampagnen enthalten das Domain-Add-on für 1 bis 12 Monate. Es endet mit diesem Zeitraum oder beim Löschen der Kampagnen-App, je nachdem, was zuerst eintritt, und ersetzt nie ein bereits bezahltes Add-on.')}</li>
        </ul>
      </Section>

      <Section id="checkout-and-tracking" title={t('Pay and track the order', 'Bezahlen und Bestellung verfolgen')}>
        <Steps>
          <li>{t('Tick the two confirmations: agreement to the Terms of Service, Hosting Terms and Cancellation Policy, and your request that provisioning starts before the 14-day withdrawal period ends.', 'Setzen Sie die zwei Häkchen: Zustimmung zu AGB, Hosting-Bedingungen und Widerrufsbelehrung sowie Ihr Wunsch, dass die Bereitstellung vor Ende der 14-tägigen Widerrufsfrist beginnt.')}</li>
          <li>{t('Pay in the Stripe form. It offers the methods Stripe enables for your country and device. Orders with a total of €0, such as many trials, skip payment.', 'Bezahlen Sie im Stripe-Formular. Es bietet die Zahlungsarten, die Stripe für Ihr Land und Gerät freigibt. Bestellungen mit 0 € Gesamtbetrag, etwa viele Testzeiträume, überspringen die Zahlung.')}</li>
          <li>
            {t('Follow progress under ', 'Verfolgen Sie den Fortschritt unter ')}
            <Link to={path('/dashboard/orders')} className="vs-link">Dashboard → Orders</Link>.
          </li>
        </Steps>
        <DocTable label={t('Order statuses', 'Bestellstatus')}>
          <thead>
            <tr>
              <th>{t('Status', 'Status')}</th>
              <th>{t('Meaning', 'Bedeutung')}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Payment Received</td><td>{t('Payment confirmed; setup is queued.', 'Zahlung bestätigt; Einrichtung ist eingereiht.')}</td></tr>
            <tr><td>Provisioning</td><td>{t('We are setting up the service. Dedicated servers can take up to 7 business days.', 'Wir richten den Dienst ein. Dedizierte Server können bis zu 7 Werktage dauern.')}</td></tr>
            <tr><td>Hardware Setup &amp; OS Install</td><td>{t('Dedicated servers only: hardware is assembled and the OS installed.', 'Nur dedizierte Server: Hardware wird aufgebaut und das Betriebssystem installiert.')}</td></tr>
            <tr><td>Action Required</td><td>{t('We need something from you. Read the note or check your tickets.', 'Wir brauchen etwas von Ihnen. Lesen Sie die Notiz oder prüfen Sie Ihre Tickets.')}</td></tr>
            <tr><td>Active / Ready</td><td>{t('Done. The service appears in its dashboard section.', 'Fertig. Der Dienst erscheint in seinem Dashboard-Bereich.')}</td></tr>
            <tr><td>Cancelled</td><td>{t('The order was cancelled.', 'Die Bestellung wurde storniert.')}</td></tr>
          </tbody>
        </DocTable>
        <Verify>
          {t('the order shows Active / Ready, the service is listed in its dashboard section, and its invoice appears under Billing.', 'Die Bestellung zeigt „Active / Ready“, der Dienst steht in seinem Dashboard-Bereich und die Rechnung erscheint unter „Billing“.')}
        </Verify>
        <Callout type="info" title={t('Ordering with an API key or an assistant', 'Bestellen per API-Schlüssel oder Assistent')}>
          {t('Keys cannot pay. Paid orders placed with a key return a checkout link you open in the browser; free and trial orders start immediately. See ', 'Schlüssel können nicht bezahlen. Bezahlte Bestellungen per Schlüssel liefern einen Checkout-Link, den Sie im Browser öffnen; kostenlose und Test-Bestellungen starten sofort. Siehe ')}
          <Link to={path('/docs/api/orders')} className="vs-link">{t('Orders and checkout links', 'Bestellungen und Checkout-Links')}</Link>.
        </Callout>
      </Section>
    </DocPage>
  );
};
