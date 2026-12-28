import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page, Tabs } from '../../../components/dash';
import { useLanguage } from '../../../i18n';
import { t } from '../../../i18n/pair';

const PAGES = { account: '/dashboard/profile', security: '/dashboard/profile/mfa', sessions: '/dashboard/profile/sessions', keys: '/dashboard/profile/keys' };

/** A page of the account, with the others above it. */
export function Frame({ page, text, children }: { page: keyof typeof PAGES; text?: ReactNode; children: ReactNode }) {
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const items: { id: keyof typeof PAGES; name: string }[] = [
    { id: 'account', name: t('Details', 'Kontodaten') },
    { id: 'security', name: t('Security', 'Sicherheit') },
    { id: 'sessions', name: t('Devices', 'Geräte') },
    { id: 'keys', name: t('SSH keys', 'SSH-Schlüssel') },
  ];
  return (
    <Page title={t('Account', 'Konto')} text={text}>
      <div className="d-tools">
        <Tabs label={t('Account', 'Konto')} value={page} onChange={(to) => navigate(localePath(PAGES[to]), { replace: true })} items={items} />
      </div>
      {children}
    </Page>
  );
}
