import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const SupportGuide = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('Support tickets — VaultScope Docs', 'Support-Tickets — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Support tickets', 'Support-Tickets') }]}
        title={t('Support tickets', 'Support-Tickets')}
        description={t(
          'Open a ticket with the details we need to help quickly, follow replies, and know where to look during an outage.',
          'Eröffnen Sie ein Ticket mit den Angaben, die wir für schnelle Hilfe brauchen, verfolgen Sie Antworten und wissen Sie, wo Sie bei einer Störung nachsehen.',
        )}
      />

      <section id="submitting-tickets">
        <h2>{t('Open a ticket', 'Ticket eröffnen')}</h2>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            {t('Go to ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/support')} className="vs-link">
              Dashboard → Support
            </Link>
            {t(' and select ', ' und wählen Sie ')}
            <strong>Open Ticket</strong>.
          </li>
          <li>
            {t(
              'Write a subject that names the service and the problem, for example “OCD app nextcloud: 502 on custom domain”.',
              'Formulieren Sie einen Betreff, der Dienst und Problem nennt, zum Beispiel „OCD-App nextcloud: 502 auf eigener Domain“.',
            )}
          </li>
          <li>
            {t('In the description, include:', 'Nennen Sie in der Beschreibung:')}
            <ul className="list-disc pl-5 mt-2 space-y-1.5">
              <li>{t('the affected service, IP address, or domain', 'den betroffenen Dienst, die IP-Adresse oder Domain')}</li>
              <li>{t('what you expected and what happened instead, with exact error messages', 'was Sie erwartet haben und was stattdessen passiert ist, mit genauen Fehlermeldungen')}</li>
              <li>{t('when it started and what you already tried', 'seit wann es auftritt und was Sie schon versucht haben')}</li>
            </ul>
          </li>
          <li>{t('Choose a category and priority (see below), then submit.', 'Wählen Sie Kategorie und Priorität (siehe unten) und senden Sie ab.')}</li>
        </ol>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t('the ticket appears in the list with status Open.', 'das Ticket erscheint in der Liste mit dem Status „Open“.')}
        </p>
      </section>

      <section id="priority-slas">
        <h2>{t('Category and priority', 'Kategorie und Priorität')}</h2>
        <p>
          {t(
            'Choose Technical Support for any request, including billing questions and reverse DNS, and say what it is about in the subject. Priority tells us how much it affects you:',
            'Wählen Sie für jedes Anliegen Technical Support, auch für Abrechnungsfragen und Reverse DNS, und nennen Sie das Thema im Betreff. Die Priorität sagt uns, wie stark es Sie betrifft:',
          )}
        </p>
        <DocTable label={t('Ticket priorities', 'Ticket-Prioritäten')}>
          <thead>
            <tr>
              <th>{t('Priority', 'Priorität')}</th>
              <th>{t('Use it for', 'Verwenden für')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Low</td>
              <td>{t('Questions and requests that are not time-sensitive.', 'Fragen und Wünsche ohne Zeitdruck.')}</td>
            </tr>
            <tr>
              <td>Normal</td>
              <td>{t('Something is not working as expected but you can still work.', 'Etwas funktioniert nicht wie erwartet, Sie können aber weiterarbeiten.')}</td>
            </tr>
            <tr>
              <td>High</td>
              <td>{t('A service is down or badly degraded.', 'Ein Dienst ist ausgefallen oder stark beeinträchtigt.')}</td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          {t(
            'We do not publish guaranteed response times. Tickets are handled by priority and then in order of arrival.',
            'Wir veröffentlichen keine garantierten Reaktionszeiten. Tickets werden nach Priorität und dann in Eingangsreihenfolge bearbeitet.',
          )}
        </p>
        <Callout type="info" title={t('If submitting fails', 'Wenn das Absenden fehlschlägt')}>
          {t(
            'The form currently also offers categories and an Urgent priority that are not accepted yet. If you see an error, choose Technical Support and High, or email ',
            'Das Formular bietet derzeit auch Kategorien und die Priorität „Urgent“ an, die noch nicht angenommen werden. Erscheint ein Fehler, wählen Sie Technical Support und High oder schreiben Sie an ',
          )}
          <a href="mailto:support@vaultscope.de" className="vs-link">
            support@vaultscope.de
          </a>
          .
        </Callout>
      </section>

      <section id="ticket-lifecycle-attachments">
        <h2>{t('Replies, status, and attachments', 'Antworten, Status und Anhänge')}</h2>
        <p>
          {t(
            'We email you when our team replies. Reply in the ticket itself so the whole conversation stays in one place.',
            'Wir benachrichtigen Sie per E-Mail, wenn unser Team antwortet. Antworten Sie im Ticket selbst, damit der ganze Verlauf an einem Ort bleibt.',
          )}
        </p>
        <DocTable label={t('Ticket statuses', 'Ticket-Status')}>
          <thead>
            <tr>
              <th>Status</th>
              <th>{t('Meaning', 'Bedeutung')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Open</td>
              <td>{t('Received, not yet picked up.', 'Eingegangen, noch nicht übernommen.')}</td>
            </tr>
            <tr>
              <td>In Progress</td>
              <td>{t('Someone is working on it.', 'Jemand arbeitet daran.')}</td>
            </tr>
            <tr>
              <td>Waiting Customer</td>
              <td>{t('We need an answer from you before we can continue.', 'Wir brauchen eine Antwort von Ihnen, bevor es weitergeht.')}</td>
            </tr>
            <tr>
              <td>Closed</td>
              <td>{t('Resolved. Open a new ticket if the problem returns.', 'Erledigt. Eröffnen Sie ein neues Ticket, falls das Problem wiederkommt.')}</td>
            </tr>
          </tbody>
        </DocTable>
        <p>
          <strong>{t('Attachments:', 'Anhänge:')}</strong>{' '}
          {t(
            'screenshots in PNG, JPEG, or WebP, up to 10 MB per file. Paste logs as text in your reply rather than as images.',
            'Screenshots als PNG, JPEG oder WebP, bis 10 MB pro Datei. Logs fügen Sie besser als Text in die Antwort ein statt als Bild.',
          )}
        </p>
      </section>

      <section id="outage-escalation">
        <h2>{t('Outages', 'Störungen')}</h2>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            {t('Check ', 'Prüfen Sie ')}
            <a href="https://status.vaultscope.de/status/vs" className="vs-link" target="_blank" rel="noreferrer">
              status.vaultscope.de
            </a>
            {t('. If the incident is listed, we already know about it.', '. Ist die Störung dort gelistet, wissen wir bereits davon.')}
          </li>
          <li>
            {t('If it is not listed, open a High priority ticket. If you cannot reach the dashboard, email ', 'Ist sie nicht gelistet, eröffnen Sie ein Ticket mit Priorität High. Erreichen Sie das Dashboard nicht, schreiben Sie an ')}
            <a href="mailto:support@vaultscope.de" className="vs-link">
              support@vaultscope.de
            </a>
            .
          </li>
        </ol>
        <p>
          {t('Many problems can be solved without waiting for us; see ', 'Viele Probleme lassen sich ohne Warten lösen; siehe ')}
          <Link to={path('/docs/customer/troubleshooting')} className="vs-link">
            {t('Troubleshooting', 'Fehlerbehebung')}
          </Link>
          .
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
