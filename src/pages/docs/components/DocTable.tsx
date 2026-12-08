import React from 'react';

interface DocTableProps {
  /** Accessible name for the scroll region; also rendered as a visually hidden caption. */
  label: string;
  children: React.ReactNode;
}

/**
 * Wraps a docs table so that wide content scrolls inside its own region (keyboard-focusable)
 * instead of widening the page on narrow screens.
 */
export const DocTable = ({ label, children }: DocTableProps) => (
  <div className="vs-doc-table not-prose" role="region" aria-label={label} tabIndex={0}>
    <table>
      <caption className="sr-only">{label}</caption>
      {children}
    </table>
  </div>
);
