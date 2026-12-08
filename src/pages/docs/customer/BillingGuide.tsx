import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const BillingGuide = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('Billing & invoices — VaultScope Docs', 'Abrechnung & Rechnungen — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Billing & invoices', 'Abrechnung & Rechnungen') }]}
        title={t('Billing & invoices', 'Abrechnung & Rechnungen')}
        description={t(
          'Pay an open invoice, download PDFs, know when an unpaid invoice suspends a service, send invoices to your accounting team, and cancel a service.',
          'Offene Rechnungen bezahlen, PDFs laden, wissen, wann eine unbezahlte Rechnung einen Dienst sperrt, Rechnungen an die Buchhaltung senden und Dienste kündigen.',
        )}
      />

      <section id="pdf-and-payment">
        <h2>{t('Pay an invoice and download the PDF', 'Rechnung bezahlen und PDF laden')}</h2>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/profile/billing')} className="vs-link">
              Dashboard → Account → Billing
            </Link>
            {t(
              '. It lists your open balance, renewals due in the next 7 days, active subscriptions, and past invoices.',
              '. Dort stehen offener Saldo, in den nächsten 7 Tagen fällige Verlängerungen, aktive Abonnements und bisherige Rechnungen.',
            )}
          </li>
          <li>
            {t('Select ', 'Wählen Sie ')}
            <strong>Pay Open Invoice</strong>
            {t(', or ', ' oder ')}
            <strong>Pay Now</strong>
            {t(' next to an invoice marked pending or overdue.', ' neben einer Rechnung mit Status „pending“ oder „overdue“.')}
          </li>
          <li>
            {t(
              'Pay in the Stripe form. It offers the payment methods Stripe enables for your country and device, typically cards and express wallets.',
              'Bezahlen Sie im Stripe-Formular. Es bietet die Zahlungsarten an, die Stripe für Ihr Land und Gerät freigibt, typischerweise Karten und Express-Wallets.',
            )}
          </li>
          <li>
            {t('Use the download icon on an invoice row to get its PDF.', 'Über das Download-Symbol in einer Rechnungszeile laden Sie das PDF.')}
          </li>
        </ol>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t('the invoice status changes to paid and the open balance goes down.', 'der Rechnungsstatus wechselt auf „paid“ und der offene Saldo sinkt.')}
        </p>
      </section>

      <section id="renewals-and-cancellations">
        <h2>{t('Due dates, renewals, and cancelling', 'Fälligkeit, Verlängerung und Kündigung')}</h2>
        <p>
          {t(
            'Services renew automatically at the end of each billing period. What happens to a renewal invoice:',
            'Dienste verlängern sich automatisch zum Ende jedes Abrechnungszeitraums. Was mit einer Verlängerungsrechnung passiert:',
          )}
        </p>
        <DocTable label={t('Renewal invoice timeline', 'Ablauf einer Verlängerungsrechnung')}>
          <thead>
            <tr>
              <th>{t('When', 'Wann')}</th>
              <th>{t('What happens', 'Was passiert')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('Issue date', 'Ausstellung')}</td>
              <td>{t('Invoice created as pending, due 14 days later.', 'Rechnung wird als „pending“ erstellt, fällig 14 Tage später.')}</td>
            </tr>
            <tr>
              <td>{t('7 days before due', '7 Tage vor Fälligkeit')}</td>
              <td>{t('Reminder email.', 'Erinnerung per E-Mail.')}</td>
            </tr>
            <tr>
              <td>{t('Day after due date', 'Tag nach Fälligkeit')}</td>
              <td>{t('Status changes to overdue.', 'Status wechselt auf „overdue“.')}</td>
            </tr>
            <tr>
              <td>{t('More than 7 days overdue', 'Mehr als 7 Tage überfällig')}</td>
              <td>
                <strong>{t('The service is suspended.', 'Der Dienst wird gesperrt.')}</strong>{' '}
                {t('Pay the invoice to restore it.', 'Bezahlen Sie die Rechnung, um ihn wiederherzustellen.')}
              </td>
            </tr>
          </tbody>
        </DocTable>
        <h3>{t('Domain Add-On', 'Domain-Add-on')}</h3>
        <p>
          {t(
            'The OCD Domain Add-On costs €1.99 per month per account. During a partner grant nothing is charged. If a renewal is not paid, the add-on is suspended; its due date is not pushed back.',
            'Das OCD-Domain-Add-on kostet 1,99 € pro Monat und Konto. Während einer Partner-Freischaltung wird nichts berechnet. Wird eine Verlängerung nicht bezahlt, wird das Add-on gesperrt; das Fälligkeitsdatum verschiebt sich nicht.',
          )}
        </p>
        <h3>{t('Cancel a service', 'Dienst kündigen')}</h3>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Cancel at Period End</strong>{' '}
            {t(
              'keeps the service running until the paid period ends, with no further charges. You can undo it until then.',
              'lässt den Dienst bis zum Ende des bezahlten Zeitraums laufen, ohne weitere Kosten. Bis dahin können Sie das rückgängig machen.',
            )}
          </li>
          <li>
            <strong>{t('Immediate deletion', 'Sofortige Löschung')}</strong>{' '}
            {t(
              'ends the service now and permanently deletes its files and domains.',
              'beendet den Dienst sofort und löscht seine Dateien und Domains endgültig.',
            )}
          </li>
        </ul>
      </section>

      <section id="invoice-recipients">
        <h2>{t('Invoice recipients', 'Rechnungsempfänger')}</h2>
        <p>
          {t('Under ', 'Unter ')}
          <Link to={path('/dashboard/profile')} className="vs-link">
            Dashboard → Account
          </Link>
          {t(', in ', ' können Sie im Bereich ')}
          <strong>Invoice Recipients</strong>
          {t(', add extra addresses such as ', ' zusätzliche Adressen wie ')}
          <code>accounting@example.com</code>
          {t(
            '. Each new address receives a verification link and gets invoices and billing notices only after it is confirmed. Use Resend if the link did not arrive.',
            ' hinzufügen. Jede neue Adresse erhält einen Bestätigungslink und bekommt Rechnungen und Abrechnungshinweise erst nach der Bestätigung. Mit „Resend“ senden Sie den Link erneut.',
          )}
        </p>
      </section>

      <section id="vat-taxation">
        <h2>{t('VAT and VAT ID', 'Umsatzsteuer und USt-IdNr.')}</h2>
        <p>
          {t(
            'Tax is calculated before payment and itemized on checkout and on the invoice, according to VaultScope’s current tax status. Where the German small-business rule applies, invoices carry the § 19 UStG notice instead of VAT.',
            'Die Steuer wird vor der Zahlung berechnet und an der Kasse sowie auf der Rechnung ausgewiesen, entsprechend dem aktuellen Steuerstatus von VaultScope. Gilt die Kleinunternehmerregelung, tragen Rechnungen den Hinweis nach § 19 UStG statt Umsatzsteuer.',
          )}
        </p>
        <p>
          {t('Business customers in the EU: enter your VAT ID, for example ', 'Geschäftskunden in der EU: Geben Sie Ihre USt-IdNr. ein, zum Beispiel ')}
          <code>DE123456789</code>
          {t(', under Dashboard → Account and select ', ', unter Dashboard → Account und wählen Sie ')}
          <strong>Verify</strong>
          {t(
            '. It is checked against the EU VIES service and the result is stored on your account.',
            '. Sie wird gegen den EU-Dienst VIES geprüft und das Ergebnis in Ihrem Konto gespeichert.',
          )}
        </p>
      </section>

      <section id="gobd-compliance">
        <h2>{t('What an invoice contains', 'Was eine Rechnung enthält')}</h2>
        <p>
          {t(
            'Invoices are designed for German bookkeeping rules (GoBD) and the DIN 5008 business letter layout:',
            'Rechnungen sind auf die deutschen Buchführungsregeln (GoBD) und das Geschäftsbrief-Layout nach DIN 5008 ausgelegt:',
          )}
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            {t('A unique, sequential number starting with ', 'Eine eindeutige, fortlaufende Nummer, beginnend mit ')}
            <code>INV-</code>.
          </li>
          <li>
            {t(
              'A SHA-256 checksum in the PDF footer, calculated from the core invoice fields, so changes to those fields can be detected.',
              'Eine SHA-256-Prüfsumme in der PDF-Fußzeile, berechnet aus den Kerndaten der Rechnung, sodass Änderungen daran erkennbar sind.',
            )}
          </li>
          <li>
            {t(
              'Issued invoices are retained and cannot be deleted while their statutory retention period applies.',
              'Ausgestellte Rechnungen werden aufbewahrt und können während der gesetzlichen Aufbewahrungsfrist nicht gelöscht werden.',
            )}
          </li>
        </ul>
      </section>

      <DocPagination />
    </article>
  );
};
