import React from 'react';
import { useDocsLocale } from '../useDocsLocale';

interface CalloutProps {
  type?: 'info' | 'warning' | 'tip' | 'danger';
  title?: string;
  children: React.ReactNode;
}

export const Callout = ({ type = 'info', title, children }: CalloutProps) => {
  const { t } = useDocsLocale();
  const styles = {
    info: { border: 'border-l-[var(--line-strong)]', label: 'text-[var(--fg)]', fallback: t('Note', 'Hinweis') },
    tip: { border: 'border-l-[var(--line-strong)]', label: 'text-[var(--fg)]', fallback: t('Tip', 'Tipp') },
    warning: { border: 'border-l-[var(--warn)]', label: 'text-[var(--warn)]', fallback: t('Warning', 'Achtung') },
    danger: { border: 'border-l-[var(--err)]', label: 'text-[var(--err)]', fallback: t('Important', 'Wichtig') },
  }[type];

  return (
    <aside role="note" className={`not-prose vs-callout my-6 pl-4 border-l-2 ${styles.border} max-w-[38rem]`}>
      <p className={`text-[13.5px] font-semibold mb-1 ${styles.label}`}>{title || styles.fallback}</p>
      <div className="text-[15px] leading-relaxed text-[var(--fg-secondary)]">{children}</div>
    </aside>
  );
};
