import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { docsTarget } from '../lib/docsSite';

/** Keeps old /docs links working for people who are already inside the app. */
export const DocsRedirect = () => {
  const target = docsTarget(useLocation().pathname);
  useEffect(() => {
    window.location.replace(target);
  }, [target]);
  return (
    <p className="vs-container py-32 text-[var(--fg-secondary)]">
      The documentation has moved to <a className="vs-link" href={target}>{target}</a>.
    </p>
  );
};
