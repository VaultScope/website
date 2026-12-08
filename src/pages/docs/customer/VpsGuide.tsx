import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { DocTable } from '../components/DocTable';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useCatalogProducts } from '../../../lib/catalog';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const VpsGuide = () => {
  const { t, path } = useDocsLocale();
  const { status } = useCatalogProducts('vps');
  useDocsTitle('Cloud VPS — VaultScope Docs', 'Cloud VPS — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: 'Cloud VPS' }]}
        title="Cloud VPS"
        description={t(
          'Connect to a virtual server with SSH, control power, use the browser console when SSH is unreachable, reinstall the OS, and request reverse DNS.',
          'Verbinden Sie sich per SSH mit einem virtuellen Server, steuern Sie den Betriebszustand, nutzen Sie die Browser-Konsole, wenn SSH nicht erreichbar ist, installieren Sie das Betriebssystem neu und beantragen Sie Reverse DNS.',
        )}
      />

      {status === 'empty' && (
        <Callout type="info" title={t('Not orderable yet', 'Noch nicht bestellbar')}>
          {t(
            'Cloud VPS has no plans listed right now. This guide applies once you have a VPS. ',
            'Für Cloud VPS sind derzeit keine Tarife gelistet. Diese Anleitung gilt, sobald Sie einen VPS haben. ',
          )}
          <Link to={path('/infrastructure/cloud#waitlist')} className="vs-link">
            {t('Join the waitlist', 'Auf die Warteliste')}
          </Link>
          .
        </Callout>
      )}

      <section id="connecting-ssh">
        <h2>{t('Connect with SSH', 'Per SSH verbinden')}</h2>
        <p>
          {t(
            'SSH keys are safer than passwords. Create an Ed25519 key on your own computer once; the public half (the .pub file) is what you give to servers. The server’s IPv4 address is shown in ',
            'SSH-Schlüssel sind sicherer als Passwörter. Erzeugen Sie einmalig einen Ed25519-Schlüssel auf Ihrem Rechner; die öffentliche Hälfte (die .pub-Datei) geben Sie an Server weiter. Die IPv4-Adresse des Servers steht unter ',
          )}
          <Link to={path('/dashboard/vps')} className="vs-link">
            Dashboard → VPS
          </Link>
          .
        </p>
        <CodeBlock
          language="bash"
          code={`# ${t('Create a key pair: ~/.ssh/id_ed25519 and ~/.ssh/id_ed25519.pub', 'Schlüsselpaar erzeugen: ~/.ssh/id_ed25519 und ~/.ssh/id_ed25519.pub')}
ssh-keygen -t ed25519 -C "you@example.com"

# ${t('Connect (replace SERVER_IP)', 'Verbinden (SERVER_IP ersetzen)')}
ssh -i ~/.ssh/id_ed25519 root@SERVER_IP`}
        />
        <p>
          {t('To type less, add a host entry to ', 'Um weniger zu tippen, legen Sie einen Eintrag in ')}
          <code>~/.ssh/config</code>
          {t(' and connect with ', ' an und verbinden Sie sich mit ')}
          <code>ssh my-vps</code>:
        </p>
        <CodeBlock
          language="ssh-config"
          title="~/.ssh/config"
          code={`Host my-vps
  HostName SERVER_IP
  User root
  IdentityFile ~/.ssh/id_ed25519`}
        />
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          <code>ssh my-vps 'uname -a; uptime'</code>
          {t(' prints the kernel version and uptime of the server.', ' gibt Kernel-Version und Laufzeit des Servers aus.')}
        </p>
      </section>

      <section id="power-management">
        <h2>{t('Power, console, reinstall, cancel', 'Power, Konsole, Neuinstallation, Kündigung')}</h2>
        <p>
          {t('These buttons are at the top of the server page (', 'Diese Schaltflächen stehen oben auf der Serverseite (')}
          <code>/dashboard/vps/:id</code>
          ).
        </p>
        <DocTable label={t('VPS actions', 'VPS-Aktionen')}>
          <thead>
            <tr>
              <th>{t('Button', 'Schaltfläche')}</th>
              <th>{t('What it does', 'Was sie tut')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Start, Restart, Stop</td>
              <td>{t('Changes the power state of the virtual machine.', 'Ändert den Betriebszustand der virtuellen Maschine.')}</td>
            </tr>
            <tr>
              <td>Console</td>
              <td>
                {t(
                  'Opens a screen-and-keyboard session in a new tab. Use it when SSH is unreachable, for example after a firewall mistake.',
                  'Öffnet eine Bildschirm-und-Tastatur-Sitzung in einem neuen Tab. Nutzen Sie sie, wenn SSH nicht erreichbar ist, etwa nach einem Firewall-Fehler.',
                )}
              </td>
            </tr>
            <tr>
              <td>Reinstall</td>
              <td>
                {t('Opens the ', 'Öffnet den Dialog ')}
                <strong>Reinstall Operating System</strong>
                {t(' dialog and rebuilds the disk with the server’s OS image (Debian 12 by default).', ' und baut die Festplatte mit dem Betriebssystem-Image des Servers neu auf (standardmäßig Debian 12).')}
              </td>
            </tr>
            <tr>
              <td>Cancel at Period End</td>
              <td>
                {t('Ends the service when the paid period runs out. Until then you can undo it with ', 'Beendet den Dienst zum Ende des bezahlten Zeitraums. Bis dahin können Sie das mit ')}
                <strong>Revoke Cancel</strong>
                {t('.', ' rückgängig machen.')}
              </td>
            </tr>
            <tr>
              <td>Delete Instance Immediately</td>
              <td>{t('Ends the service now. Cannot be undone.', 'Beendet den Dienst sofort. Nicht umkehrbar.')}</td>
            </tr>
          </tbody>
        </DocTable>
        <Callout type="danger" title={t('Reinstall and deletion erase data', 'Neuinstallation und Löschung löschen Daten')}>
          {t(
            'Reinstalling wipes the disk. Deleting removes the server with all data and settings. Copy anything you need first, for example to ',
            'Eine Neuinstallation löscht die Festplatte. Eine Löschung entfernt den Server samt aller Daten und Einstellungen. Sichern Sie vorher alles Nötige, zum Beispiel auf ',
          )}
          <Link to={path('/docs/customer/sftp')} className="vs-link">
            {t('SFTP Storage', 'SFTP-Speicher')}
          </Link>
          .
        </Callout>
      </section>

      <section id="networking-rdns">
        <h2>{t('OCD node and reverse DNS', 'OCD-Node und Reverse DNS')}</h2>
        <p>
          <strong>{t('Run OCD apps on your VPS:', 'OCD-Apps auf dem VPS betreiben:')}</strong>{' '}
          {t('register it under Dashboard → OCD → My Nodes, then deploy or move apps onto it. See ', 'registrieren Sie ihn unter Dashboard → OCD → My Nodes und stellen Sie dann Apps darauf bereit oder verschieben Sie sie dorthin. Siehe ')}
          <Link to={path('/docs/customer/ocd#groups-nodes-migration')} className="vs-link">
            {t('Groups, your own server, and export', 'Gruppen, eigener Server und Export')}
          </Link>
          .
        </p>
        <p>
          <strong>{t('Reverse DNS (PTR):', 'Reverse DNS (PTR):')}</strong>{' '}
          {t(
            'mail servers in particular need the IP to resolve back to your hostname. First create an A (or AAAA) record for the hostname pointing at the server IP, then ',
            'insbesondere Mailserver brauchen eine Rückauflösung der IP auf Ihren Hostnamen. Legen Sie zuerst einen A- (oder AAAA-)Eintrag für den Hostnamen auf die Server-IP an, dann ',
          )}
          <Link to={path('/docs/customer/support#submitting-tickets')} className="vs-link">
            {t('open a ticket', 'eröffnen Sie ein Ticket')}
          </Link>
          {t(' with the IP and the hostname.', ' mit IP und Hostnamen.')}
        </p>
        <CodeBlock
          language="bash"
          title={t('Check after we confirm', 'Nach unserer Bestätigung prüfen')}
          code={`dig +short -x SERVER_IP          # ${t('should print your hostname', 'sollte Ihren Hostnamen ausgeben')}
dig +short mail.example.com      # ${t('should print SERVER_IP', 'sollte SERVER_IP ausgeben')}`}
        />
      </section>

      <DocPagination />
    </article>
  );
};
