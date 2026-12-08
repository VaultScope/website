import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const OrderingGuide = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('Order a service — VaultScope Docs', 'Dienst bestellen — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Order a service', 'Dienst bestellen') }]}
        title={t('Order a service', 'Dienst bestellen')}
        description={t(
          'Place an order from the dashboard or a partner link, choose a billing term, apply a promo code, and follow the order until the service is ready.',
          'Bestellen Sie über das Dashboard oder einen Partner-Link, wählen Sie eine Laufzeit, lösen Sie einen Gutscheincode ein und verfolgen Sie die Bestellung, bis der Dienst bereit ist.',
        )}
      />

      <p>
        <strong>{t('Before you start:', 'Voraussetzungen:')}</strong>{' '}
        {t('a verified customer account (see ', 'ein bestätigtes Kundenkonto (siehe ')}
        <Link to={path('/docs/customer/getting-started')} className="vs-link">
          {t('Get started', 'Loslegen')}
        </Link>
        {t(
          ') and a service that currently has plans listed.',
          ') und ein Dienst, für den aktuell Tarife gelistet sind.',
        )}
      </p>

      <section id="deploy-flow" className="mt-10">
        <h2>{t('Start an order', 'Bestellung starten')}</h2>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            {t('In the dashboard, select ', 'Wählen Sie im Dashboard ')}
            <strong>Order New</strong>
            {t(' or ', ' oder ')}
            <strong>Deploy</strong>
            {t('. This opens ', '. Damit öffnet sich ')}
            <Link to={path('/dashboard/new')} className="vs-link">
              Deploy Infrastructure
            </Link>{' '}
            (<code>/dashboard/new</code>).
          </li>
          <li>
            {t(
              'Pick a category and a plan. Categories without listed plans show nothing to order.',
              'Wählen Sie Kategorie und Tarif. Kategorien ohne gelistete Tarife bieten nichts zum Bestellen an.',
            )}
          </li>
          <li>
            {t('Fill in what the plan asks for:', 'Füllen Sie aus, was der Tarif verlangt:')}
            <ul className="list-disc pl-5 mt-2 space-y-1.5">
              <li>
                <strong>One-Click Deploy (OCD):</strong>{' '}
                {t(
                  'an app from the catalog, or your own Docker Compose file (.yml or .yaml) on plans that allow it.',
                  'eine App aus dem Katalog oder Ihre eigene Docker-Compose-Datei (.yml oder .yaml), sofern der Tarif das erlaubt.',
                )}
              </li>
              <li>
                <strong>{t('Dedicated servers:', 'Dedizierte Server:')}</strong>{' '}
                {t(
                  'hardware options and the billing term. The price summary updates as you choose.',
                  'Hardware-Optionen und Laufzeit. Die Preisübersicht aktualisiert sich bei jeder Auswahl.',
                )}
              </li>
              <li>
                <strong>{t('SFTP Storage:', 'SFTP-Speicher:')}</strong>{' '}
                {t('the plan size only.', 'nur die Tarifgröße.')}
              </li>
            </ul>
          </li>
          <li>
            {t(
              'Check the summary on the right: recurring price, any one-time setup fee, VAT, and total.',
              'Prüfen Sie die Übersicht rechts: wiederkehrender Preis, ggf. einmalige Einrichtungsgebühr, Umsatzsteuer und Gesamtbetrag.',
            )}
          </li>
        </ol>
      </section>

      <section id="billing-cycles-promo">
        <h2>{t('Billing terms and promo codes', 'Laufzeiten und Gutscheincodes')}</h2>
        <p>
          {t(
            'Most plans renew monthly. Configurable dedicated servers can also offer longer terms, when enabled for that machine:',
            'Die meisten Tarife verlängern sich monatlich. Konfigurierbare dedizierte Server können zusätzlich längere Laufzeiten anbieten, sofern für die Maschine aktiviert:',
          )}
        </p>
        <DocTable label={t('Billing terms for dedicated servers', 'Laufzeiten für dedizierte Server')}>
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
                <td>
                  <code>{val}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </DocTable>
        <p>
          <strong>{t('Promo codes', 'Gutscheincodes')}</strong>{' '}
          {t(
            'are entered at checkout and checked by our server before payment, so the total you pay already includes the discount. An invalid code is rejected with a message; the order is not placed.',
            'geben Sie an der Kasse ein. Unser Server prüft sie vor der Zahlung, sodass der zu zahlende Betrag den Rabatt bereits enthält. Ein ungültiger Code wird mit einer Meldung abgelehnt; die Bestellung wird nicht ausgelöst.',
          )}
        </p>
        <p>
          <strong>{t('Trials', 'Testzeiträume')}</strong>{' '}
          {t(
            'show both the trial amount (often €0.00) and the regular price that applies after the trial, before you confirm.',
            'zeigen vor der Bestätigung sowohl den Testbetrag (oft 0,00 €) als auch den regulären Preis nach Ablauf.',
          )}
        </p>
      </section>

      <section id="partner-campaigns">
        <h2>{t('Partner links', 'Partner-Links')}</h2>
        <p>
          {t('Partners such as communities and creators get their own page at ', 'Partner wie Communities und Creator erhalten eine eigene Seite unter ')}
          <code>/ps/:slug</code>
          {t(
            '. Ordering from that page applies the campaign rules. Ordering the same plan from the dashboard does not.',
            '. Eine Bestellung über diese Seite wendet die Kampagnenregeln an. Eine Bestellung desselben Tarifs über das Dashboard tut das nicht.',
          )}
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>{t('Trial length:', 'Testdauer:')}</strong>{' '}
            {t(
              'a campaign can change the trial days or trial storage. The regular renewal price is still shown.',
              'eine Kampagne kann Testtage oder Testspeicher ändern. Der reguläre Verlängerungspreis wird trotzdem angezeigt.',
            )}
          </li>
          <li>
            <strong>{t('Preset app:', 'Vorgegebene App:')}</strong>{' '}
            {t(
              'OCD campaigns can lock the order to one app. You cannot replace it with your own Compose file.',
              'OCD-Kampagnen können die Bestellung auf eine App festlegen. Sie kann nicht durch eine eigene Compose-Datei ersetzt werden.',
            )}
          </li>
          <li>
            <strong>{t('One claim per account:', 'Eine Einlösung pro Konto:')}</strong>{' '}
            {t('most campaigns can be claimed once per customer account.', 'die meisten Kampagnen lassen sich einmal pro Kundenkonto einlösen.')}
          </li>
          <li>
            <strong>{t('Bundled Domain Add-On:', 'Enthaltenes Domain-Add-on:')}</strong>{' '}
            {t(
              'some OCD campaigns include the Domain Add-On for 1 to 12 months. It ends when that period ends or when you delete the OCD instance from the campaign, whichever comes first. It never replaces an add-on you already pay for.',
              'manche OCD-Kampagnen enthalten das Domain-Add-on für 1 bis 12 Monate. Es endet mit Ablauf dieses Zeitraums oder wenn Sie die OCD-Instanz aus der Kampagne löschen, je nachdem, was zuerst eintritt. Ein bereits bezahltes Add-on wird nie ersetzt.',
            )}
          </li>
        </ul>
      </section>

      <section id="checkout-and-tracking">
        <h2>{t('Pay and track the order', 'Bezahlen und Bestellung verfolgen')}</h2>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            {t(
              'Tick the two confirmations: that you agree to the Terms of Service, Hosting Terms, and Cancellation Policy, and that you request provisioning to start before the 14-day withdrawal period ends.',
              'Setzen Sie die beiden Bestätigungen: Zustimmung zu Terms of Service, Hosting Terms und Cancellation Policy sowie der Wunsch, dass die Bereitstellung vor Ablauf der 14-tägigen Widerrufsfrist beginnt.',
            )}
          </li>
          <li>
            {t(
              'Pay with the Stripe payment form. It offers the methods Stripe enables for your country and device, such as cards and express wallets. Orders with a total of €0, such as many trials, skip payment.',
              'Bezahlen Sie über das Stripe-Zahlungsformular. Es bietet die Zahlungsarten an, die Stripe für Ihr Land und Gerät freigibt, etwa Karten und Express-Wallets. Bestellungen mit 0 € Gesamtbetrag, etwa viele Testzeiträume, überspringen die Zahlung.',
            )}
          </li>
          <li>
            {t('Follow progress under ', 'Verfolgen Sie den Fortschritt unter ')}
            <Link to={path('/dashboard/orders')} className="vs-link">
              Dashboard → Orders
            </Link>
            {t('. A note from our team may appear under the status.', '. Unter dem Status kann ein Hinweis unseres Teams erscheinen.')}
          </li>
        </ol>
        <DocTable label={t('Order statuses', 'Bestellstatus')}>
          <thead>
            <tr>
              <th>{t('Status shown', 'Angezeigter Status')}</th>
              <th>{t('Meaning', 'Bedeutung')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Payment Received</td>
              <td>{t('Payment is confirmed; setup is queued.', 'Zahlung bestätigt; Einrichtung eingeplant.')}</td>
            </tr>
            <tr>
              <td>Provisioning</td>
              <td>{t('We are setting up the service. Dedicated servers can take up to 7 business days.', 'Der Dienst wird eingerichtet. Dedizierte Server können bis zu 7 Werktage dauern.')}</td>
            </tr>
            <tr>
              <td>Hardware Setup &amp; OS Install</td>
              <td>{t('Dedicated servers only: hardware is assembled and the OS installed.', 'Nur dedizierte Server: Hardware wird aufgebaut und das Betriebssystem installiert.')}</td>
            </tr>
            <tr>
              <td>Action Required</td>
              <td>{t('We need something from you. Read the note, or check your tickets.', 'Wir benötigen etwas von Ihnen. Lesen Sie den Hinweis oder prüfen Sie Ihre Tickets.')}</td>
            </tr>
            <tr>
              <td>Active / Ready</td>
              <td>{t('Done. The service appears in its dashboard section.', 'Fertig. Der Dienst erscheint im zugehörigen Dashboard-Bereich.')}</td>
            </tr>
            <tr>
              <td>Cancelled</td>
              <td>{t('The order was cancelled.', 'Die Bestellung wurde storniert.')}</td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t(
            'the order shows Active / Ready, the service is listed in its dashboard section, and the invoice for it appears under ',
            'Die Bestellung zeigt Active / Ready, der Dienst steht im zugehörigen Dashboard-Bereich, und die Rechnung dazu erscheint unter ',
          )}
          <Link to={path('/docs/customer/billing#pdf-and-payment')} className="vs-link">
            {t('Billing', 'Abrechnung')}
          </Link>
          .
        </p>
        <Callout type="tip" title={t('After a trial', 'Nach dem Testzeitraum')}>
          {t('The renewal invoice is created automatically before the trial ends. See ', 'Die Verlängerungsrechnung wird automatisch vor Ende des Testzeitraums erstellt. Siehe ')}
          <Link to={path('/docs/customer/billing#renewals-and-cancellations')} className="vs-link">
            {t('Due dates, renewals, and cancelling', 'Fälligkeit, Verlängerung und Kündigung')}
          </Link>
          .
        </Callout>
      </section>

      <DocPagination />
    </article>
  );
};
