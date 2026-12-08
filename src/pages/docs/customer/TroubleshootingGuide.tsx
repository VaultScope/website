import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

/** One symptom with its likely cause and fix. */
const Problem = ({ symptom, cause, children }: { symptom: string; cause: string; children: ReactNode }) => (
  <div>
    <dt>{symptom}</dt>
    <dd>
      <span className="block text-[var(--fg-secondary)]">{cause}</span>
      <span className="block mt-1.5 text-[var(--fg)]">{children}</span>
    </dd>
  </div>
);

export const TroubleshootingGuide = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('Troubleshooting — VaultScope Docs', 'Fehlerbehebung — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Troubleshooting', 'Fehlerbehebung') }]}
        title={t('Troubleshooting', 'Fehlerbehebung')}
        description={t(
          'Fixes for the problems we see most: lost 2FA devices, custom domains that will not verify, rejected variables, SFTP connection errors, and servers you locked yourself out of.',
          'Lösungen für die häufigsten Probleme: verlorenes 2FA-Gerät, eigene Domains, die sich nicht bestätigen lassen, abgelehnte Variablen, SFTP-Verbindungsfehler und Server, aus denen Sie sich ausgesperrt haben.',
        )}
      />

      <section id="account-recovery">
        <h2>{t('Sign-in and 2FA', 'Anmeldung und 2FA')}</h2>
        <dl className="vs-doc-rows">
          <Problem
            symptom={t('Lost the phone with my authenticator app', 'Telefon mit Authenticator-App verloren')}
            cause={t('Your 2FA codes were only on that device.', 'Ihre 2FA-Codes waren nur auf diesem Gerät.')}
          >
            {t('At sign-in, enter one of your saved recovery codes instead of the 6-digit code. Then open ', 'Geben Sie bei der Anmeldung statt des 6-stelligen Codes einen gespeicherten Wiederherstellungscode ein. Öffnen Sie dann ')}
            <Link to={path('/dashboard/profile/mfa')} className="vs-link">
              Dashboard → Account → Security
            </Link>
            {t(', turn 2FA off, and set it up again on your new device.', ', schalten Sie 2FA aus und richten Sie es auf dem neuen Gerät neu ein.')}
          </Problem>
          <Problem
            symptom={t('No recovery codes either', 'Auch keine Wiederherstellungscodes')}
            cause={t('We cannot bypass 2FA without verifying that the account is yours.', 'Ohne Nachweis, dass das Konto Ihnen gehört, können wir 2FA nicht umgehen.')}
          >
            {t('Email ', 'Schreiben Sie von der Kontoadresse an ')}
            <a href="mailto:support@vaultscope.de" className="vs-link">
              support@vaultscope.de
            </a>
            {t(' from the account’s email address.', '.')}
          </Problem>
          <Problem
            symptom={t('Verification link expired', 'Bestätigungslink abgelaufen')}
            cause={t('Links are valid for a limited time only.', 'Links sind nur begrenzt gültig.')}
          >
            {t('Request a new one under ', 'Fordern Sie unter ')}
            <Link to={path('/dashboard/profile')} className="vs-link">
              Dashboard → Account
            </Link>
            {t(' and check your spam folder for mail from vaultscope.de.', ' einen neuen an und prüfen Sie den Spam-Ordner auf Mails von vaultscope.de.')}
          </Problem>
        </dl>
      </section>

      <section id="ocd-domain-troubleshooting">
        <h2>{t('OCD apps and domains', 'OCD-Apps und Domains')}</h2>
        <dl className="vs-doc-rows">
          <Problem
            symptom={t('Custom domain will not verify', 'Eigene Domain lässt sich nicht bestätigen')}
            cause={t(
              'One of the two DNS records is missing or has not propagated yet, a proxy (such as Cloudflare’s orange cloud) hides the CNAME, or the Domain Add-On is not active.',
              'Einer der beiden DNS-Einträge fehlt oder ist noch nicht verbreitet, ein Proxy (etwa Cloudflares orange Wolke) verbirgt den CNAME, oder das Domain-Add-on ist nicht aktiv.',
            )}
          >
            {t('Run the two checks below. Both must return a value before you select Verify & Activate Route. For the record format see ', 'Führen Sie die beiden Prüfungen unten aus. Beide müssen einen Wert liefern, bevor Sie „Verify & Activate Route“ wählen. Zum Format der Einträge siehe ')}
            <Link to={path('/docs/customer/ocd#dns-and-security-guardrails')} className="vs-link">
              {t('DNS records', 'DNS-Einträge')}
            </Link>
            .
          </Problem>
          <Problem
            symptom={t('Saving variables fails with a rejected key', 'Speichern von Variablen schlägt mit abgelehntem Namen fehl')}
            cause={t('The name is reserved, for example PATH, HOME, LD_PRELOAD, or anything starting with PELICAN_ or SERVER_.', 'Der Name ist reserviert, zum Beispiel PATH, HOME, LD_PRELOAD oder alles, was mit PELICAN_ oder SERVER_ beginnt.')}
          >
            {t('Rename the variable. The full list is in ', 'Benennen Sie die Variable um. Die vollständige Liste steht unter ')}
            <Link to={path('/docs/customer/ocd#dns-and-security-guardrails')} className="vs-link">
              {t('Blocked environment variables', 'Gesperrte Umgebungsvariablen')}
            </Link>
            .
          </Problem>
          <Problem
            symptom={t('App stops shortly after starting', 'App stoppt kurz nach dem Start')}
            cause={t('Usually a missing variable or a startup error inside the app.', 'Meist eine fehlende Variable oder ein Startfehler in der App.')}
          >
            {t('Read the Container Logs tab, fix the variable in Environment Variables (.env), then select Restart.', 'Lesen Sie den Reiter Container Logs, korrigieren Sie die Variable unter Environment Variables (.env) und wählen Sie dann Restart.')}
          </Problem>
          <Problem
            symptom={t('Cannot add another *.vaultscope.dev subdomain', 'Keine weitere *.vaultscope.dev-Subdomain möglich')}
            cause={t('You have used the one included per app and have no Domain Add-On.', 'Das eine inklusive Kontingent pro App ist belegt und es gibt kein Domain-Add-on.')}
          >
            {t('Remove an unused subdomain in Domains & Routing, or add the Domain Add-On for 5 more.', 'Entfernen Sie eine ungenutzte Subdomain unter Domains & Routing oder buchen Sie das Domain-Add-on für 5 weitere.')}
          </Problem>
        </dl>
        <CodeBlock
          language="bash"
          title={t('Check DNS before verifying', 'DNS vor dem Bestätigen prüfen')}
          code={`dig +short TXT _vaultscope-challenge.app.example.com   # ${t('expect: the token', 'erwartet: das Token')}
dig +short CNAME app.example.com                       # ${t('expect: fsn1.vaultscope.dev.', 'erwartet: fsn1.vaultscope.dev.')}`}
        />
      </section>

      <section id="sftp-vps-ds-troubleshooting">
        <h2>{t('SFTP and server access', 'SFTP und Serverzugriff')}</h2>
        <dl className="vs-doc-rows">
          <Problem
            symptom={t('SFTP: connection refused or timeout', 'SFTP: Verbindung abgelehnt oder Zeitüberschreitung')}
            cause={t('The client is using port 22. Customer SFTP runs on port 2022 only.', 'Der Client nutzt Port 22. Kunden-SFTP läuft nur auf Port 2022.')}
          >
            {t('Set port 2022 explicitly (', 'Geben Sie Port 2022 explizit an (')}
            <code>sftp -P 2022</code>
            {t('). If it still fails, test your username and password in the ', '). Schlägt es weiter fehl, testen Sie Benutzername und Passwort im ')}
            <a href="https://sftp.vaultscope.de/web/client" className="vs-link" target="_blank" rel="noreferrer">
              {t('web client', 'Web-Client')}
            </a>
            {t('; if that works, the problem is in your client settings.', '; funktioniert das, liegt das Problem in den Client-Einstellungen.')}
          </Problem>
          <Problem
            symptom={t('VPS: locked out by the firewall', 'VPS: von der Firewall ausgesperrt')}
            cause={t('A ufw or nftables rule blocks SSH.', 'Eine ufw- oder nftables-Regel blockiert SSH.')}
          >
            {t('Open the server under ', 'Öffnen Sie den Server unter ')}
            <Link to={path('/dashboard/vps')} className="vs-link">
              Dashboard → VPS
            </Link>
            {t(', select Console, sign in, and fix the rule. No reinstall needed.', ', wählen Sie Console, melden Sie sich an und korrigieren Sie die Regel. Keine Neuinstallation nötig.')}
          </Problem>
          <Problem
            symptom={t('Dedicated server does not boot', 'Dedizierter Server startet nicht')}
            cause={t('Kernel, boot loader, or disk configuration problem.', 'Problem mit Kernel, Bootloader oder Festplattenkonfiguration.')}
          >
            {t('Open an IPMI / KVM session from ', 'Öffnen Sie eine IPMI/KVM-Sitzung unter ')}
            <Link to={path('/dashboard/ds')} className="vs-link">
              Dashboard → Dedicated
            </Link>
            {t(' to reach GRUB, the BIOS, or boot a rescue ISO.', ', um GRUB oder das BIOS zu erreichen oder ein Rettungs-ISO zu starten.')}
          </Problem>
        </dl>
      </section>

      <section id="abuse-dmca-reports">
        <h2>{t('Report abuse or copyright', 'Missbrauch oder Urheberrecht melden')}</h2>
        <p>
          {t('Anyone, customer or not, can use these public forms:', 'Jeder, ob Kunde oder nicht, kann diese öffentlichen Formulare nutzen:')}
        </p>
        <dl className="vs-doc-rows">
          <div>
            <dt>
              <Link to={path('/report/abuse')} className="vs-link">
                {t('Report abuse', 'Missbrauch melden')}
              </Link>
            </dt>
            <dd>{t('Spam, phishing, malware, DDoS, or scanning from a VaultScope IP.', 'Spam, Phishing, Malware, DDoS oder Scans von einer VaultScope-IP.')}</dd>
          </div>
          <div>
            <dt>
              <Link to={path('/report/dmca')} className="vs-link">
                {t('Copyright (DMCA)', 'Urheberrecht (DMCA)')}
              </Link>
            </dt>
            <dd>{t('Copyright infringement notices with the affected URLs and rights holder details.', 'Hinweise auf Urheberrechtsverletzungen mit betroffenen URLs und Angaben zum Rechteinhaber.')}</dd>
          </div>
          <div>
            <dt>
              <Link to={path('/report/other')} className="vs-link">
                {t('Other reports', 'Sonstige Meldungen')}
              </Link>
            </dt>
            <dd>{t('Security disclosures, law-enforcement requests, and privacy requests.', 'Sicherheitsmeldungen, Behördenanfragen und Datenschutzanfragen.')}</dd>
          </div>
        </dl>
      </section>

      <DocPagination />
    </article>
  );
};
