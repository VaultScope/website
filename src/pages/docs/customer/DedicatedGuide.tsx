import { Link } from 'react-router-dom';
import { DocHeader } from '../components/DocHeader';
import { DocPagination } from '../components/DocPagination';
import { Callout } from '../components/Callout';
import { CodeBlock } from '../components/CodeBlock';
import { useDocsLocale, useDocsTitle } from '../useDocsLocale';

export const DedicatedGuide = () => {
  const { t, path } = useDocsLocale();
  useDocsTitle('Dedicated servers — VaultScope Docs', 'Dedizierte Server — VaultScope-Dokumentation');

  return (
    <article>
      <DocHeader
        breadcrumbs={[{ label: t('Dedicated servers', 'Dedizierte Server') }]}
        title={t('Dedicated servers', 'Dedizierte Server')}
        description={t(
          'Follow delivery, reach the server through IPMI/KVM even when the OS is down, reinstall it, and collect hardware diagnostics for support.',
          'Verfolgen Sie die Bereitstellung, erreichen Sie den Server über IPMI/KVM auch bei ausgefallenem Betriebssystem, installieren Sie ihn neu und sammeln Sie Hardware-Diagnosen für den Support.',
        )}
      />

      <section id="hardware-specs">
        <h2>{t('Delivery and where to manage it', 'Bereitstellung und Verwaltung')}</h2>
        <p>
          {t(
            'A dedicated server is a whole physical machine: CPU, memory, and disks are not shared with anyone. Hardware is assembled for your order, so delivery takes longer than for virtual services.',
            'Ein dedizierter Server ist eine ganze physische Maschine: CPU, Arbeitsspeicher und Festplatten teilen Sie mit niemandem. Die Hardware wird für Ihre Bestellung aufgebaut, daher dauert die Bereitstellung länger als bei virtuellen Diensten.',
          )}
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            {t('Follow progress under ', 'Fortschritt verfolgen unter ')}
            <Link to={path('/dashboard/orders')} className="vs-link">
              Dashboard → Orders
            </Link>
            {t(
              '. Standard builds can take up to 7 business days; machines sold as pre-order can take longer. The status steps are explained in ',
              '. Standardkonfigurationen können bis zu 7 Werktage dauern; als Vorbestellung verkaufte Maschinen können länger dauern. Die Statusschritte sind erklärt unter ',
            )}
            <Link to={path('/docs/customer/ordering#checkout-and-tracking')} className="vs-link">
              {t('Order statuses', 'Bestellstatus')}
            </Link>
            .
          </li>
          <li>
            {t('Once active, the server appears under ', 'Sobald aktiv, erscheint der Server unter ')}
            <Link to={path('/dashboard/ds')} className="vs-link">
              Dashboard → Dedicated
            </Link>{' '}
            {t('with its primary IPv4 address.', 'mit seiner primären IPv4-Adresse.')}
          </li>
        </ul>
        <p>
          <strong>{t('Check it worked:', 'So prüfen Sie es:')}</strong>{' '}
          {t('the server answers ', 'Der Server antwortet auf ')}
          <code>ping -c 3 SERVER_IP</code>
          {t(
            ', and the IPMI/KVM console below shows the login prompt of the installed system.',
            ', und die IPMI/KVM-Konsole unten zeigt den Login-Prompt des installierten Systems.',
          )}
        </p>
      </section>

      <section id="ipmi-kvm">
        <h2>{t('Open the IPMI/KVM console', 'IPMI/KVM-Konsole öffnen')}</h2>
        <p>
          {t(
            'IPMI/KVM is a management connection built into the server’s mainboard. It shows the screen and accepts keyboard input independently of the operating system, so you can reach BIOS/UEFI, the boot loader, or a broken install.',
            'IPMI/KVM ist ein im Mainboard eingebauter Verwaltungszugang. Er zeigt den Bildschirm und nimmt Tastatureingaben unabhängig vom Betriebssystem an, sodass Sie BIOS/UEFI, den Bootloader oder eine defekte Installation erreichen.',
          )}
        </p>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            {t('Open the server under Dashboard → Dedicated (', 'Öffnen Sie den Server unter Dashboard → Dedicated (')}
            <code>/dashboard/ds/:id</code>).
          </li>
          <li>
            {t('Select ', 'Wählen Sie ')}
            <strong>IPMI / KVM</strong>.
          </li>
          <li>
            {t('The panel ', 'Das Feld ')}
            <strong>IPMI / KVM Out-of-Band Session Active</strong>
            {t(
              ' shows a console URL with a username and password. Open the URL and sign in with them.',
              ' zeigt eine Konsolen-URL mit Benutzername und Passwort. Öffnen Sie die URL und melden Sie sich damit an.',
            )}
          </li>
        </ol>
        <p>
          {t(
            'In the console you can attach an ISO image as virtual media, for example to install a distribution we do not offer or to partition disks yourself.',
            'In der Konsole können Sie ein ISO-Image als virtuelles Medium einbinden, etwa um eine nicht angebotene Distribution zu installieren oder Festplatten selbst zu partitionieren.',
          )}
        </p>
      </section>

      <section id="power-reinstall">
        <h2>{t('Power and reinstall', 'Power und Neuinstallation')}</h2>
        <p>
          <strong>Start</strong>, <strong>Restart</strong>{t(' and ', ' und ')}
          <strong>Stop</strong>
          {t(
            ' switch the physical machine. Reinstall opens the ',
            ' schalten die physische Maschine. „Reinstall“ öffnet den Dialog ',
          )}
          <strong>Reinstall Bare-Metal OS</strong>
          {t(' dialog and installs the configured OS from scratch.', ' und installiert das konfigurierte Betriebssystem neu.')}
        </p>
        <Callout type="danger" title={t('Reinstalling erases the disks', 'Neuinstallation löscht die Festplatten')}>
          {t(
            'All partitions and data are removed. Copy what you need off the machine first.',
            'Alle Partitionen und Daten werden entfernt. Sichern Sie vorher alles Nötige.',
          )}
        </Callout>
      </section>

      <section id="hardware-diagnostics">
        <h2>{t('Collect diagnostics', 'Diagnose sammeln')}</h2>
        <p>
          {t(
            'Suspect a failing disk, overheating, or memory errors? Run these over SSH or in the IPMI console and attach the output to a ',
            'Verdacht auf defekte Festplatte, Überhitzung oder Speicherfehler? Führen Sie diese Befehle per SSH oder in der IPMI-Konsole aus und hängen Sie die Ausgabe an ein ',
          )}
          <Link to={path('/docs/customer/support#submitting-tickets')} className="vs-link">
            {t('support ticket', 'Support-Ticket')}
          </Link>
          {t('. Device names vary; list them with ', ' an. Gerätenamen variieren; listen Sie sie mit ')}
          <code>lsblk</code>
          {t('.', ' auf.')}
        </p>
        <CodeBlock
          language="bash"
          code={`# ${t('Disk health (repeat per disk; NVMe: /dev/nvme0n1)', 'Festplattenzustand (pro Festplatte; NVMe: /dev/nvme0n1)')}
sudo smartctl -x /dev/sda
sudo smartctl -t short /dev/sda    # ${t('non-destructive self-test, ~2 min', 'zerstörungsfreier Selbsttest, ca. 2 Min.')}

# ${t('Temperatures (package: lm-sensors)', 'Temperaturen (Paket: lm-sensors)')}
sensors

# ${t('Kernel reports of hardware and memory errors', 'Kernel-Meldungen zu Hardware- und Speicherfehlern')}
sudo dmesg | grep -iE "edac|mce|error"`}
        />
      </section>

      <section id="network-uplinks">
        <h2>{t('IP addresses and reverse DNS', 'IP-Adressen und Reverse DNS')}</h2>
        <p>
          {t(
            'The primary IPv4 address is on the server page. For reverse DNS or additional IPs, open a ticket with the IP and the hostname you want; the steps and a check command are in the ',
            'Die primäre IPv4-Adresse steht auf der Serverseite. Für Reverse DNS oder weitere IPs eröffnen Sie ein Ticket mit IP und gewünschtem Hostnamen; die Schritte und einen Prüfbefehl finden Sie in der ',
          )}
          <Link to={path('/docs/customer/vps#networking-rdns')} className="vs-link">
            {t('Cloud VPS guide', 'Cloud-VPS-Anleitung')}
          </Link>
          .
        </p>
      </section>

      <DocPagination />
    </article>
  );
};
