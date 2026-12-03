import React from 'react';

interface CalloutProps {
  type?: 'info' | 'warning' | 'tip' | 'danger';
  title?: string;
  children: React.ReactNode;
}

export const Callout = ({ type = 'info', title, children }: CalloutProps) => {
  const styles = {
    info: {
      border: 'border-l-[var(--line-strong)]',
      labelColor: 'text-[var(--fg)]',
      defaultTitle: 'Note',
    },
    tip: {
      border: 'border-l-[var(--line-strong)]',
      labelColor: 'text-[var(--fg)]',
      defaultTitle: 'Tip',
    },
    warning: {
      border: 'border-l-[var(--warn)]',
      labelColor: 'text-[var(--warn)]',
      defaultTitle: 'Warning',
    },
    danger: {
      border: 'border-l-[var(--err)]',
      labelColor: 'text-[var(--err)]',
      defaultTitle: 'Important',
    },
  }[type];

  return (
    <aside
      className={`my-6 pl-4 py-0.5 border-l-2 ${styles.border} text-sm leading-relaxed not-prose`}
    >
      <div className={`text-xs font-semibold mb-1 ${styles.labelColor}`}>
        {title || styles.defaultTitle}
      </div>
      <div className="text-[var(--fg-secondary)] text-[13.5px] leading-relaxed">{children}</div>
    </aside>
  );
};
