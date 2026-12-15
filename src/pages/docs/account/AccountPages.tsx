import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DocPage, Section, Steps } from '../components/DocPage';
import { DocTable } from '../components/DocTable';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale } from '../useDocsLocale';

/* ───────────────────────── Billing ───────────────────────── */

export const BillingPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Billing and invoices', de: 'Abrechnung und Rechnungen' }}
      description={{
        en: 'Pay open invoices, download PDFs, understand due dates and suspension, cancel services, and set invoice recipients and VAT details.',
        de: 'Offene Rechnungen bezahlen, PDFs laden, Fälligkeiten und Sperrung verstehen, Dienste kündigen sowie Rechnungsempfänger und USt-Angaben pflegen.',
      }}
    >
      <Section id="pdf-and-payment" title={t('Pay and download', 'Bezahlen und herunterladen')}>
        <Steps>
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/profile/billing')} className="vs-link">Dashboard → Account → Billing</Link>.
          </li>
          <li>{t('Select Pay Open Invoice for the whole balance, or Pay Now next to one invoice.', 'Wählen Sie „Pay Open Invoice“ für den gesamten Betrag oder „Pay Now“ neben einer Rechnung.')}</li>
          <li>{t('Download the PDF from the invoice row at any time.', 'Laden Sie das PDF jederzeit aus der Rechnungszeile herunter.')}</li>
        </Steps>
      </Section>

      <Section id="renewals-and-cancellations" title={t('Due dates, suspension and cancelling', 'Fälligkeit, Sperrung und Kündigung')}>
        <DocTable label={t('Invoice timeline', 'Rechnungsablauf')}>
          <thead><tr><th>{t('When', 'Wann')}</th><th>{t('What happens', 'Was passiert')}</th></tr></thead>
          <tbody>
            <tr><td>{t('Issued', 'Ausgestellt')}</td><td>{t('Invoice is pending and due in 14 days.', 'Rechnung ist offen und in 14 Tagen fällig.')}</td></tr>
            <tr><td>{t('7 days before due', '7 Tage vor Fälligkeit')}</td><td>{t('Reminder email.', 'Erinnerungs-E-Mail.')}</td></tr>
            <tr><td>{t('Day after due date', 'Tag nach Fälligkeit')}</td><td>{t('Marked overdue.', 'Als überfällig markiert.')}</td></tr>
            <tr><td>{t('More than 7 days overdue', 'Mehr als 7 Tage überfällig')}</td><td>{t('Service is suspended until paid. An unpaid Domain Add-On is suspended too.', 'Dienst wird bis zur Zahlung gesperrt. Ein unbezahltes Domain-Add-on wird ebenfalls gesperrt.')}</td></tr>
          </tbody>
        </DocTable>
        <p>
          <strong>Cancel at Period End</strong>{' '}
          {t('keeps the service until the paid period ends and stops renewal; you can revoke it until then. Immediate deletion removes the service and its data now.', 'behält den Dienst bis zum Ende des bezahlten Zeitraums und stoppt die Verlängerung; bis dahin können Sie es zurücknehmen. Sofortiges Löschen entfernt Dienst und Daten jetzt.')}
        </p>
      </Section>

      <Section id="invoice-recipients" title={t('Invoice recipients', 'Rechnungsempfänger')}>
        <p className="mt-3">
          {t('Add extra email addresses, for example your accounting team, under ', 'Fügen Sie weitere E-Mail-Adressen, etwa Ihrer Buchhaltung, unter ')}
          <Link to={path('/dashboard/profile/billing')} className="vs-link">Dashboard → Account → Billing</Link>
          {t(' → Invoice Recipients. Each address confirms by email before it receives invoices.', ' → „Invoice Recipients“ hinzu. Jede Adresse bestätigt per E-Mail, bevor sie Rechnungen erhält.')}
        </p>
      </Section>

      <Section id="vat-taxation" title={t('VAT', 'Umsatzsteuer')}>
        <p className="mt-3">{t('Business customers enter their EU VAT ID on the Account tab; it is checked against the EU VIES service. Invoices carry the notice required under § 19 UStG.', 'Geschäftskunden tragen ihre USt-IdNr. im Reiter „Account“ ein; sie wird gegen den EU-Dienst VIES geprüft. Rechnungen tragen den nach § 19 UStG erforderlichen Hinweis.')}</p>
      </Section>

      <Section id="gobd-compliance" title={t('Invoice records', 'Rechnungsaufbewahrung')}>
        <p className="mt-3">{t('Invoices are numbered consecutively with the prefix INV-, carry a SHA-256 checksum in the footer so changes can be detected, and are kept for the statutory retention period.', 'Rechnungen sind fortlaufend mit dem Präfix INV- nummeriert, tragen eine SHA-256-Prüfsumme in der Fußzeile, damit Änderungen erkennbar sind, und werden für die gesetzliche Aufbewahrungsfrist gespeichert.')}</p>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Support ───────────────────────── */

export const SupportPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Support', de: 'Support' }}
      description={{
        en: 'Open a ticket, choose the right priority, follow its status, and escalate outages.',
        de: 'Ticket eröffnen, passende Priorität wählen, Status verfolgen und Ausfälle eskalieren.',
      }}
    >
      <Section id="submitting-tickets" title={t('Open a ticket', 'Ticket eröffnen')}>
        <Steps>
          <li>
            {t('Open ', 'Öffnen Sie ')}
            <Link to={path('/dashboard/support')} className="vs-link">Dashboard → Support</Link>
            {t(' and select Open Ticket.', ' und wählen Sie „Open Ticket“.')}
          </li>
          <li>{t('Choose Technical Support, pick the affected service, and describe what you expected and what happened. Include error messages and times.', 'Wählen Sie „Technical Support“, den betroffenen Dienst, und beschreiben Sie, was Sie erwartet haben und was passiert ist. Nennen Sie Fehlermeldungen und Uhrzeiten.')}</li>
          <li>{t('Attach screenshots if useful: PNG, JPEG or WebP, up to 10 MB each.', 'Hängen Sie bei Bedarf Screenshots an: PNG, JPEG oder WebP, je bis 10 MB.')}</li>
        </Steps>
      </Section>
      <Section id="priority-slas" title={t('Priority', 'Priorität')}>
        <DocTable label={t('Priorities', 'Prioritäten')}>
          <thead><tr><th>{t('Priority', 'Priorität')}</th><th>{t('Use for', 'Für')}</th><th>{t('API value', 'API-Wert')}</th></tr></thead>
          <tbody>
            <tr><td>Low</td><td>{t('Questions and requests with no impact.', 'Fragen und Wünsche ohne Auswirkung.')}</td><td><code>low</code></td></tr>
            <tr><td>Normal</td><td>{t('Something is degraded but works.', 'Etwas ist beeinträchtigt, funktioniert aber.')}</td><td><code>normal</code></td></tr>
            <tr><td>High</td><td>{t('A service is down or unusable.', 'Ein Dienst ist ausgefallen oder unbenutzbar.')}</td><td><code>high</code></td></tr>
          </tbody>
        </DocTable>
      </Section>
      <Section id="ticket-lifecycle-attachments" title={t('Ticket status', 'Ticketstatus')}>
        <p className="mt-3">{t('Open → In Progress → Waiting Customer (we need your reply) → Closed. Replying to a closed ticket is not possible; open a new one and mention the old number.', 'Open → In Progress → Waiting Customer (wir brauchen Ihre Antwort) → Closed. Auf ein geschlossenes Ticket kann nicht geantwortet werden; eröffnen Sie ein neues und nennen Sie die alte Nummer.')}</p>
        <p>
          {t('Keys with ', 'Schlüssel mit ')}<code>tickets:write</code>
          {t(' can open and answer tickets, so an assistant can file a report with logs attached as text.', ' können Tickets eröffnen und beantworten, ein Assistent kann also eine Meldung mit Logs als Text einreichen.')}
        </p>
      </Section>
      <Section id="outage-escalation" title={t('Outages', 'Ausfälle')}>
        <p className="mt-3">
          {t('Check ', 'Prüfen Sie ')}
          <a href="https://status.vaultscope.de/status/vs" className="vs-link" target="_blank" rel="noreferrer">status.vaultscope.de</a>
          {t(' first. If it shows no incident, open a High ticket. If you cannot sign in, email ', ' zuerst. Zeigt sie keinen Vorfall, eröffnen Sie ein Ticket mit „High“. Können Sie sich nicht anmelden, schreiben Sie an ')}
          <a href="mailto:support@vaultscope.de" className="vs-link">support@vaultscope.de</a>.
        </p>
      </Section>
    </DocPage>
  );
};

/* ───────────────────────── Troubleshooting ───────────────────────── */

const Fix = ({ symptom, cause, children }: { symptom: string; cause: string; children: ReactNode }) => {
  const { t } = useDocsLocale();
  return (
    <div>
      <dt>{symptom}</dt>
      <dd>
        <p className="mt-0"><strong>{t('Cause:', 'Ursache:')}</strong> {cause}</p>
        <p className="mt-1"><strong>{t('Fix:', 'Lösung:')}</strong> {children}</p>
      </dd>
    </div>
  );
};

export const TroubleshootingPage = () => {
  const { t, path } = useDocsLocale();
  return (
    <DocPage
      title={{ en: 'Troubleshooting', de: 'Fehlerbehebung' }}
      description={{
        en: 'Fixes for the problems we see most: sign-in, domains, variables, SFTP, servers, API keys and assistants.',
        de: 'Lösungen für die häufigsten Probleme: Anmeldung, Domains, Variablen, SFTP, Server, API-Schlüssel und Assistenten.',
      }}
    >
      <Section id="account-recovery" title={t('Sign-in and 2FA', 'Anmeldung und 2FA')}>
        <dl className="vs-doc-rows">
          <Fix symptom={t('Lost the phone with my authenticator app', 'Telefon mit Authenticator-App verloren')} cause={t('Your 2FA codes were only on that device.', 'Ihre 2FA-Codes waren nur auf diesem Gerät.')}>
            {t('Sign in with a recovery code, then turn 2FA off and on again under ', 'Melden Sie sich mit einem Wiederherstellungscode an und schalten Sie 2FA unter ')}
            <Link to={path('/dashboard/profile/mfa')} className="vs-link">Security</Link>
            {t('.', ' aus und wieder ein.')}
          </Fix>
          <Fix symptom={t('No recovery codes either', 'Auch keine Wiederherstellungscodes')} cause={t('We cannot bypass 2FA without verifying the account is yours.', 'Ohne Nachweis, dass das Konto Ihnen gehört, können wir 2FA nicht umgehen.')}>
            {t('Email support@vaultscope.de from the account’s email address.', 'Schreiben Sie von der Kontoadresse an support@vaultscope.de.')}
          </Fix>
          <Fix symptom={t('Verification link expired', 'Bestätigungslink abgelaufen')} cause={t('Links are valid for a limited time.', 'Links sind nur begrenzt gültig.')}>
            {t('Request a new one under Dashboard → Account and check your spam folder.', 'Fordern Sie unter Dashboard → Account einen neuen an und prüfen Sie den Spam-Ordner.')}
          </Fix>
        </dl>
      </Section>

      <Section id="ocd-domain-troubleshooting" title={t('OCD apps and domains', 'OCD-Apps und Domains')}>
        <dl className="vs-doc-rows">
          <Fix symptom={t('Custom domain will not verify', 'Eigene Domain lässt sich nicht bestätigen')} cause={t('A DNS record is missing or not propagated, a proxy (such as Cloudflare’s orange cloud) hides the CNAME, or the Domain Add-On is not active.', 'Ein DNS-Eintrag fehlt oder ist nicht verbreitet, ein Proxy (etwa Cloudflares orange Wolke) verbirgt den CNAME, oder das Domain-Add-on ist nicht aktiv.')}>
            {t('Both checks below must return a value. Record format: ', 'Beide Prüfungen unten müssen einen Wert liefern. Eintragsformat: ')}
            <Link to={path('/docs/ocd/domains#dns-records')} className="vs-link">{t('DNS records', 'DNS-Einträge')}</Link>.
          </Fix>
          <Fix symptom={t('Saving variables fails with a rejected key', 'Speichern von Variablen schlägt mit abgelehntem Namen fehl')} cause={t('The name is reserved, or there are more than 64 variables.', 'Der Name ist reserviert, oder es sind mehr als 64 Variablen.')}>
            <Link to={path('/docs/ocd/manage#blocked-variables')} className="vs-link">{t('Reserved variable names', 'Reservierte Variablennamen')}</Link>
          </Fix>
          <Fix symptom={t('New variable value has no effect', 'Neuer Variablenwert wirkt nicht')} cause={t('Saved values apply after a restart.', 'Gespeicherte Werte wirken erst nach einem Neustart.')}>
            {t('Select Restart on the app.', 'Wählen Sie „Restart“ bei der App.')}
          </Fix>
          <Fix symptom={t('App stops shortly after starting', 'App stoppt kurz nach dem Start')} cause={t('Usually a missing variable or a startup error.', 'Meist eine fehlende Variable oder ein Startfehler.')}>
            {t('Read Container Logs, fix the variable, then Restart.', 'Lesen Sie „Container Logs“, korrigieren Sie die Variable und starten Sie neu.')}
          </Fix>
          <Fix symptom={t('Cannot add another *.vaultscope.dev subdomain', 'Keine weitere *.vaultscope.dev-Subdomain möglich')} cause={t('The included one per app is used and there is no Domain Add-On.', 'Die inklusive Subdomain pro App ist belegt und es gibt kein Domain-Add-on.')}>
            {t('Remove an unused subdomain or add the Domain Add-On for 5 more.', 'Entfernen Sie eine ungenutzte Subdomain oder buchen Sie das Domain-Add-on für 5 weitere.')}
          </Fix>
        </dl>
        <CodeBlock
          language="bash"
          title={t('Check DNS before verifying', 'DNS vor dem Bestätigen prüfen')}
          code={`dig +short TXT _vaultscope-challenge.app.example.com   # ${t('expect: the token', 'erwartet: das Token')}
dig +short CNAME app.example.com                       # ${t('expect: fsn1.vaultscope.dev.', 'erwartet: fsn1.vaultscope.dev.')}`}
        />
      </Section>

      <Section id="sftp-vps-ds-troubleshooting" title={t('SFTP and server access', 'SFTP und Serverzugriff')}>
        <dl className="vs-doc-rows">
          <Fix symptom={t('SFTP: connection refused or timeout', 'SFTP: Verbindung abgelehnt oder Zeitüberschreitung')} cause={t('The client uses port 22. Customer SFTP runs on port 2022 only.', 'Der Client nutzt Port 22. Kunden-SFTP läuft nur auf Port 2022.')}>
            {t('Set port 2022. If it still fails, test the credentials in the web client; if that works, the problem is in your client settings.', 'Setzen Sie Port 2022. Schlägt es weiter fehl, testen Sie die Zugangsdaten im Web-Client; funktioniert das, liegt es an den Client-Einstellungen.')}
          </Fix>
          <Fix symptom={t('VPS: locked out by the firewall', 'VPS: von der Firewall ausgesperrt')} cause={t('A ufw or nftables rule blocks SSH.', 'Eine ufw- oder nftables-Regel blockiert SSH.')}>
            {t('Open Console on the server page, sign in, and fix the rule. No reinstall needed.', 'Öffnen Sie „Console“ auf der Serverseite, melden Sie sich an und korrigieren Sie die Regel. Keine Neuinstallation nötig.')}
          </Fix>
          <Fix symptom={t('Dedicated server does not boot', 'Dedizierter Server startet nicht')} cause={t('Kernel, boot loader or disk configuration.', 'Kernel, Bootloader oder Festplattenkonfiguration.')}>
            {t('Open an IPMI / KVM session to reach GRUB or the BIOS, or boot a rescue ISO.', 'Öffnen Sie eine IPMI/KVM-Sitzung, um GRUB oder das BIOS zu erreichen oder ein Rettungs-ISO zu starten.')}
          </Fix>
        </dl>
      </Section>

      <Section id="api-mcp-troubleshooting" title={t('API keys and assistants', 'API-Schlüssel und Assistenten')}>
        <dl className="vs-doc-rows">
          <Fix symptom="401 Unauthorized" cause={t('The key is missing, mistyped, revoked or expired.', 'Der Schlüssel fehlt, ist falsch, widerrufen oder abgelaufen.')}>
            {t('Send Authorization: Bearer vs_live_… and check the key under Dashboard → API.', 'Senden Sie Authorization: Bearer vs_live_… und prüfen Sie den Schlüssel unter Dashboard → API.')}
          </Fix>
          <Fix symptom={t('403 “does not have the permission”', '403 „does not have the permission“')} cause={t('The key lacks the permission for that endpoint.', 'Dem Schlüssel fehlt die Berechtigung für diesen Endpunkt.')}>
            {t('Call GET /api/storefront/api-keys/self to see its permissions, then create a key with the one needed. ', 'Rufen Sie GET /api/storefront/api-keys/self auf, um die Berechtigungen zu sehen, und erstellen Sie einen Schlüssel mit der nötigen. ')}
            <Link to={path('/docs/api/permissions')} className="vs-link">{t('Permissions', 'Berechtigungen')}</Link>
          </Fix>
          <Fix symptom={t('403 “restricted to the VaultScope MCP server” or “not enabled for MCP”', '403 „restricted to the VaultScope MCP server“ oder „not enabled for MCP“')} cause={t('The key’s channels do not include the way you are calling.', 'Die Kanäle des Schlüssels umfassen Ihren Aufrufweg nicht.')}>
            <Link to={path('/docs/api/permissions#channels')} className="vs-link">{t('Channels', 'Kanäle')}</Link>
          </Fix>
          <Fix symptom={t('402 Payment Required when ordering', '402 Payment Required beim Bestellen')} cause={t('Expected: keys cannot pay.', 'Erwartet: Schlüssel können nicht bezahlen.')}>
            {t('Open the checkout_url from the response in a browser. ', 'Öffnen Sie die checkout_url aus der Antwort im Browser. ')}
            <Link to={path('/docs/api/orders')} className="vs-link">{t('Orders and checkout links', 'Bestellungen und Checkout-Links')}</Link>
          </Fix>
        </dl>
      </Section>

      <Section id="abuse-dmca-reports" title={t('Report abuse or copyright', 'Missbrauch oder Urheberrecht melden')}>
        <p className="mt-3">{t('Anyone, customer or not, can use these public forms:', 'Jeder, ob Kunde oder nicht, kann diese öffentlichen Formulare nutzen:')}</p>
        <dl className="vs-doc-rows">
          <div><dt><Link to={path('/report/abuse')} className="vs-link">{t('Report abuse', 'Missbrauch melden')}</Link></dt><dd>{t('Spam, phishing, malware, DDoS or scanning from a VaultScope IP.', 'Spam, Phishing, Malware, DDoS oder Scans von einer VaultScope-IP.')}</dd></div>
          <div><dt><Link to={path('/report/dmca')} className="vs-link">{t('Copyright (DMCA)', 'Urheberrecht (DMCA)')}</Link></dt><dd>{t('Infringement notices with the affected URLs and rights holder details.', 'Hinweise auf Verletzungen mit betroffenen URLs und Angaben zum Rechteinhaber.')}</dd></div>
          <div><dt><Link to={path('/report/other')} className="vs-link">{t('Other reports', 'Sonstige Meldungen')}</Link></dt><dd>{t('Security disclosures, law-enforcement and privacy requests.', 'Sicherheitsmeldungen, Behörden- und Datenschutzanfragen.')}</dd></div>
        </dl>
      </Section>
    </DocPage>
  );
};
