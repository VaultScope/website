import { DashboardShowcase } from '../components/DashboardShowcase';
import { SeoHead } from '../components/SeoHead';
import { PageHero } from '../components/Shared';
import { Band, Btn, Facts, Section } from '../components/site';
import { fill, usePlans } from '../components/site/catalog';
import { Code } from '../components/site/Code';
import { Newsletter, PlanList } from '../components/site/products';
import { SFTP_SHOWCASE } from '../data/dashboardShowcases';
import { useTranslation } from '../i18n/context';
import { buildBreadcrumbList, buildInfrastructureServiceSchema, summarizeOfferRange } from '../lib/seoSchema';
import { useDocumentMeta } from '../lib/useDocumentMeta';

export function InfrastructureStorage() {
  const { t, locale } = useTranslation();
  const isDe = locale === 'de';
  const source = usePlans('storage');
  const { sftp, home } = t;

  const storageTitle = isDe
    ? 'SFTP-Speicher — Verschlüsselter Offsite-Backup-Speicher | VaultScope'
    : 'SFTP Storage — Encrypted Offsite Backup Storage | VaultScope';
  const storageDescription = isDe
    ? 'Chroot-isolierter, ZFS-gestützter SFTP-, SCP-, rsync-, BorgBackup- und Restic-Speicher in Europa.'
    : 'Chroot-isolated, ZFS-backed SFTP, SCP, rsync, BorgBackup, and Restic storage in Europe.';
  useDocumentMeta({ title: storageTitle, description: storageDescription });

  return (
    <>
      <SeoHead
        title={storageTitle.replace(' | VaultScope', '')}
        description={storageDescription}
        path="/infrastructure/storage"
        jsonLd={[
          buildInfrastructureServiceSchema(
            {
              name: isDe ? 'VaultScope SFTP-Speicher' : 'VaultScope SFTP Storage',
              description: storageDescription,
              path: '/infrastructure/storage',
              serviceType: 'Encrypted Offsite ZFS SFTP Backup Storage',
              offers: summarizeOfferRange(source.plans),
            },
            isDe,
          ),
          buildBreadcrumbList(
            [
              { name: 'VaultScope', path: '/' },
              { name: isDe ? 'Infrastruktur' : 'Infrastructure', path: '/infrastructure' },
              { name: isDe ? 'SFTP-Speicher' : 'SFTP Storage', path: '/infrastructure/storage' },
            ],
            isDe,
          ),
        ]}
      />

      <PageHero
        photo="storage"
        photoAlt={home.more.storage.alt}
        breadcrumbs={[{ label: t.nav.infrastructure, href: '/infrastructure/' }, { label: home.more.storage.name }]}
        title={home.more.storage.name}
        description={sftp.lead}
        primaryCta={{ label: sftp.choose, href: '#plans' }}
        secondaryCta={{ label: home.dedicated.ask, href: '/company/contact/' }}
      />

      <div id="plans" className="vs-container mt-6">
        <PlanList {...source} cols="1.2fr 1fr 1.6fr" empty={sftp.empty} action={sftp.order}>
          {(plan) => (
            <>
              <h3>
                {plan.name.trim()}
                {plan.hasTrial && <small>{fill(sftp.trial, { days: plan.trialDays })}</small>}
              </h3>
              <span>{plan.storage !== '—' && plan.storage}</span>
              <span className="full">{[plan.location, plan.bandwidth].filter((part) => part && part !== '—').join(', ')}</span>
            </>
          )}
        </PlanList>
      </div>

      <Section>
        <div className="s-half">
          <div>
            <h2 className="s-h2">{sftp.connect}</h2>
            <p className="s-lead">{sftp.connectText}</p>
            <div className="mt-7">
              <Facts items={sftp.facts} min={230} />
            </div>
          </div>
          <Code>{`# ${sftp.browse}
sftp -P 2022 $USER@sftp.vaultscope.de

# ${sftp.restic}
export RESTIC_REPOSITORY="sftp://$USER@sftp.vaultscope.de:2022/backups"
restic init
restic backup ~/documents

# ${sftp.rclone}
rclone sync ~/photos \\
  ":sftp,host=sftp.vaultscope.de,port=2022,user=$USER,key_file=~/.ssh/id_ed25519:photos"`}</Code>
        </div>
      </Section>

      <DashboardShowcase showcase={SFTP_SHOWCASE} />

      <Section title={sftp.uses}>
        <Facts items={sftp.useCases} />
      </Section>
      <Section>
        <Band title={sftp.larger} text={sftp.largerText}>
          <Btn href="/company/contact/">{sftp.contact}</Btn>
        </Band>
      </Section>
      <Section>
        <Newsletter wide />
      </Section>
    </>
  );
}
export default InfrastructureStorage;
