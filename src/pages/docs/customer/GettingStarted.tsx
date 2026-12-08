import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { matchesProductCategory, useCatalogProducts, type ProductCategoryFilter } from '../../../lib/catalog';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

interface ServiceRow {
  filter: ProductCategoryFilter;
  name: { en: string; de: string };
  what: { en: string; de: string };
  productPage: string;
  guide: string;
  /** Shown when the live catalog lists no plan for this service. */
  whenEmpty: { en: string; de: string };
  emptyLink?: { to: string; en: string; de: string };
}

const SERVICES: ServiceRow[] = [
  {
    filter: 'dedicated',
    name: { en: 'Dedicated servers', de: 'Dedizierte Server' },
    what: {
      en: 'A whole physical machine for you, with root access and an IPMI/KVM console for out-of-band access.',
      de: 'Eine ganze physische Maschine für Sie, mit Root-Zugriff und IPMI/KVM-Konsole für den Zugriff außerhalb des Betriebssystems.',
    },
    productPage: '/infrastructure/dedicated',
    guide: '/docs/customer/dedicated',
    whenEmpty: { en: 'No plans listed right now.', de: 'Derzeit keine Tarife gelistet.' },
  },
  {
    filter: 'storage',
    name: { en: 'SFTP Storage', de: 'SFTP-Speicher' },
    what: {
      en: 'Storage space for backups and files, reachable over SFTP, rclone, SSHFS, or a browser.',
      de: 'Speicherplatz für Backups und Dateien, erreichbar per SFTP, rclone, SSHFS oder im Browser.',
    },
    productPage: '/infrastructure/storage',
    guide: '/docs/customer/sftp',
    whenEmpty: { en: 'No plans listed right now.', de: 'Derzeit keine Tarife gelistet.' },
  },
  {
    filter: 'odp',
    name: { en: 'One-Click Deploy (OCD)', de: 'One-Click Deploy (OCD)' },
    what: {
      en: 'Runs apps from a catalog or your own Docker Compose file in containers we operate. No server administration.',
      de: 'Betreibt Apps aus einem Katalog oder aus Ihrer eigenen Docker-Compose-Datei in Containern, die wir verwalten. Keine Serveradministration.',
    },
    productPage: '/deploy',
    guide: '/docs/customer/ocd',
    whenEmpty: {
      en: 'No plans listed right now. Partner links can still include an OCD trial.',
      de: 'Derzeit keine Tarife gelistet. Partner-Links können trotzdem einen OCD-Testzeitraum enthalten.',
    },
  },
  {
    filter: 'vps',
    name: { en: 'Cloud VPS', de: 'Cloud VPS' },
    what: {
      en: 'A virtual server with root access, a browser console, and one-click OS reinstalls.',
      de: 'Ein virtueller Server mit Root-Zugriff, Browser-Konsole und Neuinstallation per Klick.',
    },
    productPage: '/infrastructure/cloud',
    guide: '/docs/customer/vps',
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
              <Link to={path(row.emptyLink.to)} className="vs-link">
                {label(row.emptyLink)}
              </Link>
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
          <span className="text-[var(--fg-secondary)]">
            {de ? `, davon ${preorder} als Vorbestellung` : `, ${preorder} as pre-order`}
          </span>
        )}
      </span>
    );
  };

  return (
    <dl className="vs-doc-rows" aria-busy={status === 'loading'}>
      {SERVICES.map((row) => (
        <div key={row.filter}>
          <dt>
            <Link to={path(row.productPage)} className="vs-link">
              {label(row.name)}
            </Link>
          </dt>
          <dd>
            {label(row.what)}
            <span className="block mt-1.5 text-[0.9375rem]">
              <span className="text-[var(--fg-secondary)]">{t('Available now: ', 'Jetzt verfügbar: ')}</span>
              {availability(row)}
              {' · '}
              <Link to={path(row.guide)} className="vs-link">
                {t('Guide', 'Anleitung')}
              </Link>
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
};

export const GettingStarted = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('Get started — VaultScope Docs', 'Loslegen — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Get started', 'Loslegen') }]}
        title={t('Get started', 'Loslegen')}
        description={t(
          'Pick a service you can order today, create your customer account, and secure it with two-factor authentication. Takes about ten minutes.',
          'Wählen Sie einen Dienst, der aktuell bestellbar ist, legen Sie Ihr Kundenkonto an und sichern Sie es mit Zwei-Faktor-Authentifizierung. Dauert etwa zehn Minuten.',
        )}
      />

      <section id="choose-service">
        <h2>{t('Choose a service', 'Dienst wählen')}</h2>
        <p className="mt-3">
          {t(
            'Availability below is read live from the same catalog the order page uses. A service without listed plans cannot be ordered yet.',
            'Die Verfügbarkeit unten stammt live aus demselben Katalog, den auch die Bestellseite nutzt. Ein Dienst ohne gelistete Tarife ist noch nicht bestellbar.',
          )}
        </p>
        <ServiceAvailability />
        <p>
          {t('Not sure? For backups, start with SFTP Storage. To run an app without managing a server, use OCD. Prices are on each product page and in ', 'Unsicher? Für Backups eignet sich SFTP-Speicher. Um eine App ohne eigene Serververwaltung zu betreiben, nutzen Sie OCD. Preise stehen auf den Produktseiten und unter ')}
          <Link to={path('/dashboard/new')} className="vs-link">
            Deploy Infrastructure
          </Link>
          .
        </p>
      </section>

      <section id="create-account" className="mt-14">
        <h2>{t('Create an account', 'Konto anlegen')}</h2>
        <p className="mt-3">
          {t('Registration at ', 'Die Registrierung unter ')}
          <Link to={path('/register')} className="vs-link">
            /register
          </Link>
          {t(
            ' is open to private and business customers in the 27 EU member states.',
            ' steht Privat- und Geschäftskunden in den 27 EU-Mitgliedstaaten offen.',
          )}
        </p>
        <ol className="mt-4 list-decimal pl-5 space-y-2.5">
          <li>
            {t('Enter a username, your full name, email address, and a password of ', 'Geben Sie Benutzernamen, vollständigen Namen, E-Mail-Adresse und ein Passwort mit ')}
            <strong>{t('at least 8 characters', 'mindestens 8 Zeichen')}</strong>
            {t('.', ' ein.')}
          </li>
          <li>
            {t(
              'Choose your country, then start typing your street. Suggestions are limited to that country and fill in postal code and city.',
              'Wählen Sie Ihr Land und tippen Sie dann Ihre Straße. Die Vorschläge sind auf dieses Land beschränkt und füllen PLZ und Ort aus.',
            )}
          </li>
          <li>
            {t('Business customers can add a company name and EU VAT ID, for example ', 'Geschäftskunden können Firmenname und USt-IdNr. angeben, zum Beispiel ')}
            <code>DE123456789</code>
            {t('. You can also add or verify it later under ', '. Sie können sie auch später unter ')}
            <Link to={path('/dashboard/profile')} className="vs-link">
              Dashboard → Account
            </Link>
            {t('.', ' ergänzen oder prüfen.')}
          </li>
        </ol>
        <Callout type="info" title={t('Arrived from a partner link?', 'Über einen Partner-Link gekommen?')}>
          {t('Partner pages live at ', 'Partnerseiten liegen unter ')}
          <code>/ps/:slug</code>
          {t(
            '. Create your account or sign in, then complete checkout from that partner page. Otherwise the trial length, preset app, and bundled add-ons are not attached to your order.',
            '. Legen Sie Ihr Konto an oder melden Sie sich an und schließen Sie die Bestellung dann auf dieser Partnerseite ab. Sonst werden Testdauer, vorgegebene App und enthaltene Add-ons nicht mit Ihrer Bestellung verknüpft.',
          )}
        </Callout>
      </section>

      <section id="verify-email" className="mt-14">
        <h2>{t('Verify your email', 'E-Mail bestätigen')}</h2>
        <p className="mt-3">
          {t(
            'We send a time-limited verification link to the address you registered with. Open it before it expires.',
            'Wir senden einen befristeten Bestätigungslink an die registrierte Adresse. Öffnen Sie ihn, bevor er abläuft.',
          )}
        </p>
        <p>
          {t('No email? Check your spam folder, then request a new link under ', 'Keine E-Mail? Prüfen Sie den Spam-Ordner und fordern Sie dann unter ')}
          <Link to={path('/dashboard/profile')} className="vs-link">
            Dashboard → Account
          </Link>
          {t('.', ' einen neuen Link an.')}
        </p>
      </section>

      <section id="sign-in" className="mt-14">
        <h2>{t('Sign in', 'Anmelden')}</h2>
        <p className="mt-3">
          {t('Sign in at ', 'Melden Sie sich unter ')}
          <Link to={path('/login')} className="vs-link">
            /login
          </Link>
          {t(
            ' with your email and password. With two-factor authentication on, you also enter the 6-digit code from your authenticator app, or one of your recovery codes. You land on ',
            ' mit E-Mail und Passwort an. Mit aktivierter Zwei-Faktor-Authentifizierung geben Sie zusätzlich den 6-stelligen Code aus Ihrer Authenticator-App oder einen Wiederherstellungscode ein. Danach landen Sie auf ',
          )}
          <code>/dashboard</code>.
        </p>
      </section>

      <section id="two-factor-auth" className="mt-14">
        <h2>{t('Turn on two-factor authentication', 'Zwei-Faktor-Authentifizierung aktivieren')}</h2>
        <p className="mt-3">
          {t(
            'Two-factor authentication (2FA) asks for a time-based one-time code (TOTP) from an app on your phone in addition to your password. Any TOTP app works, for example Ente Auth, Bitwarden, 1Password, or Google Authenticator.',
            'Die Zwei-Faktor-Authentifizierung (2FA) verlangt zusätzlich zum Passwort einen zeitbasierten Einmalcode (TOTP) aus einer App auf Ihrem Telefon. Jede TOTP-App funktioniert, zum Beispiel Ente Auth, Bitwarden, 1Password oder Google Authenticator.',
          )}
        </p>
        <ol className="mt-4 list-decimal pl-5 space-y-2.5">
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/profile/mfa')} className="vs-link">
              Dashboard → Account → Security
            </Link>
            {t('.', '.')}
          </li>
          <li>
            {t('Select ', 'Wählen Sie ')}
            <strong>Set up 2FA</strong>
            {t('. A QR code and the secret as text appear.', '. Ein QR-Code und das Geheimnis als Text erscheinen.')}
          </li>
          <li>{t('Scan the QR code in your app and confirm with the current 6-digit code.', 'Scannen Sie den QR-Code in Ihrer App und bestätigen Sie mit dem aktuellen 6-stelligen Code.')}</li>
          <li>
            {t(
              'Save the recovery codes somewhere offline. Each one works once and is your way back in if you lose the phone.',
              'Speichern Sie die Wiederherstellungscodes offline. Jeder funktioniert einmal und ist Ihr Weg zurück ins Konto, falls Sie das Telefon verlieren.',
            )}
          </li>
        </ol>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t(
            'sign out and sign in again. You should be asked for a 6-digit code.',
            'Melden Sie sich ab und wieder an. Sie sollten nach einem 6-stelligen Code gefragt werden.',
          )}
        </p>
        <p>
          {t(
            'To turn 2FA off, open the same page and enter your current password plus either a current code or a recovery code.',
            'Zum Deaktivieren öffnen Sie dieselbe Seite und geben Ihr aktuelles Passwort sowie einen aktuellen Code oder einen Wiederherstellungscode ein.',
          )}
        </p>
      </section>

      <section id="account-settings" className="mt-14">
        <h2>{t('Account settings', 'Kontoeinstellungen')}</h2>
        <p className="mt-3">
          {t('Your profile at ', 'Ihr Profil unter ')}
          <code>/dashboard/profile</code>
          {t(' has four tabs:', ' hat vier Reiter:')}
        </p>
        <DocTable label={t('Profile tabs', 'Reiter im Profil')}>
          <thead>
            <tr>
              <th>{t('Tab', 'Reiter')}</th>
              <th>{t('Path', 'Pfad')}</th>
              <th>{t('What you manage there', 'Was Sie dort verwalten')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Account</td>
              <td>
                <code>/dashboard/profile</code>
              </td>
              <td className="min-w-[16rem]">
                {t(
                  'Contact and billing details, VAT ID check, password, Quick Navigation shortcuts, extra invoice recipients, and Close Account.',
                  'Kontakt- und Rechnungsdaten, USt-IdNr.-Prüfung, Passwort, Quick Navigation, zusätzliche Rechnungsempfänger (Invoice Recipients) und Close Account.',
                )}
              </td>
            </tr>
            <tr>
              <td>Security</td>
              <td>
                <code>/dashboard/profile/mfa</code>
              </td>
              <td>{t('Turn 2FA on or off.', '2FA ein- oder ausschalten.')}</td>
            </tr>
            <tr>
              <td>Billing</td>
              <td>
                <code>/dashboard/profile/billing</code>
              </td>
              <td>
                {t('Open invoices, upcoming renewals, payments, and invoice PDFs. See ', 'Offene Rechnungen, anstehende Verlängerungen, Zahlungen und Rechnungs-PDFs. Siehe ')}
                <Link to={path('/docs/customer/billing')} className="vs-link">
                  {t('Billing & invoices', 'Abrechnung & Rechnungen')}
                </Link>
                .
              </td>
            </tr>
            <tr>
              <td>Activity</td>
              <td>
                <code>/dashboard/profile/activity</code>
              </td>
              <td>{t('A log of sign-ins, billing events, service changes, and domain actions.', 'Protokoll von Anmeldungen, Abrechnungsereignissen, Dienständerungen und Domain-Aktionen.')}</td>
            </tr>
          </tbody>
        </DocTable>
        <Callout type="warning" title={t('Closing your account', 'Konto schließen')}>
          {t(
            'Close Account asks for your current password and only works once every service on the account has been terminated.',
            'Close Account verlangt Ihr aktuelles Passwort und funktioniert erst, wenn alle Dienste des Kontos beendet sind.',
          )}
        </Callout>
        <p>
          {t('Next: ', 'Weiter: ')}
          <Link to={path('/docs/customer/ordering')} className="vs-link">
            {t('order your first service', 'ersten Dienst bestellen')}
          </Link>
          .
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
