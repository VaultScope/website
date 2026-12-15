import { DiscordCard } from '../Discord';
import { ProfileBilling } from './Billing';
import { DataExportCard } from './DataExportCard';
import { ProfileMfa } from './Mfa';
import { PasskeysCard } from './PasskeysCard';
import { SftpPasswordCard } from './SftpPasswordCard';
import { CloseAccountCard, InvoiceRecipientsCard, PasswordCard, QuickNavCard } from './SettingsCards';
import { PageIntro, Section } from './ui';

/** /dashboard/profile/security: everything about signing in. */
export function ProfileSecurity() {
  return (
    <div className="space-y-8">
      <PageIntro
        title="Security"
        description="How you sign in to VaultScope and the OCD Panel, and how you upload files to your servers."
      />
      <Section id="sign-in" title="Sign-in">
        <PasswordCard />
        <PasskeysCard />
      </Section>
      <Section id="two-factor" title="Two-factor authentication">
        <ProfileMfa />
      </Section>
      <Section id="file-access" title="File access">
        <SftpPasswordCard />
      </Section>
    </div>
  );
}

/** /dashboard/profile/billing: balance, invoices and who receives them. */
export function ProfileBillingPage() {
  return (
    <div className="space-y-8">
      <PageIntro title="Billing" description="Your balance, subscriptions and invoices, and who receives them." />
      <ProfileBilling />
      <Section id="invoice-recipients" title="Invoice recipients">
        <InvoiceRecipientsCard />
      </Section>
    </div>
  );
}

/** /dashboard/profile/preferences: dashboard layout and linked accounts. */
export function ProfilePreferences() {
  return (
    <div className="space-y-8">
      <PageIntro title="Preferences" description="Personalise your dashboard and link other accounts." />
      <Section id="dashboard" title="Dashboard" description="Stored in this browser.">
        <QuickNavCard />
      </Section>
      <Section id="connections" title="Connected accounts">
        <DiscordCard />
      </Section>
    </div>
  );
}

/** /dashboard/profile/privacy: data export and account closure. */
export function ProfilePrivacy() {
  return (
    <div className="space-y-8">
      <PageIntro title="Privacy & data" description="Your rights under the GDPR, self-service." />
      <Section id="export" title="Export">
        <DataExportCard />
      </Section>
      <Section id="danger" title="Close account">
        <CloseAccountCard />
      </Section>
    </div>
  );
}
