import type { ReactNode } from 'react';
import { Navbar } from '../Shared';
import { SiteMotion } from './index';

/** Pages below /dashboard that belong to the public site: signing in first, and linking Discord. */
export function AccountPage({ children }: { children: ReactNode }) {
  return (
    <div className="site flex-1 flex flex-col">
      <SiteMotion>
        <Navbar />
        {children}
      </SiteMotion>
    </div>
  );
}
