import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page, Tabs } from '../../../components/dash';
import { useLanguage } from '../../../i18n';
import { t } from '../../../i18n/pair';

/** A page of the account. On a narrow screen the navigation has no room for both, so they stand above it. */
export function Frame({ page, title, text, children }: { page: 'account' | 'security'; title: string; text?: ReactNode; children: ReactNode }) {
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  return (
    <Page title={title} text={text}>
      <div className="d-tools">
        <Tabs
          className="d-types"
          label={t('Account', 'Konto')}
          value={page}
          onChange={(to) => navigate(localePath(to === 'security' ? '/dashboard/profile/mfa' : '/dashboard/profile'), { replace: true })}
          items={[
            { id: 'account' as const, name: t('Details', 'Kontodaten') },
            { id: 'security' as const, name: t('Security', 'Sicherheit') },
          ]}
        />
      </div>
      {children}
    </Page>
  );
}
