import { Link, Outlet, useLocation } from 'react-router-dom';
import { User, Shield, CreditCard, Activity, SlidersHorizontal, Lock } from 'lucide-react';

const profileTabs = [
  { name: 'Account', path: '/dashboard/profile', icon: User, aliases: ['/dashboard/profile/account'] },
  { name: 'Security', path: '/dashboard/profile/mfa', icon: Shield, aliases: ['/dashboard/profile/security'] },
  { name: 'Billing', path: '/dashboard/profile/billing', icon: CreditCard, aliases: [] },
  { name: 'Preferences', path: '/dashboard/profile/preferences', icon: SlidersHorizontal, aliases: [] },
  { name: 'Activity', path: '/dashboard/profile/activity', icon: Activity, aliases: ['/dashboard/profile/logs'] },
  { name: 'Privacy & data', path: '/dashboard/profile/privacy', icon: Lock, aliases: [] },
];

export function ProfileLayout() {
  const location = useLocation();
  const current = location.pathname.replace(/^\/de(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  const isTabActive = (tab: (typeof profileTabs)[number]) => current === tab.path || tab.aliases.includes(current);

  return (
    <div>
      {/* Stays pinned under the dashboard top bar on desktop. */}
      <div className="lg:sticky lg:top-14 lg:z-20 bg-[var(--bg)] lg:-mt-6 lg:pt-6">
        <div className="space-y-0.5 pb-5 border-b border-[var(--line)]">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)]">Profile &amp; Settings</h1>
          <p className="text-xs text-[var(--fg-muted)]">Account, security, and billing.</p>
        </div>
      </div>

      <div className="mt-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <aside className="mb-6 lg:mb-0">
          <nav
            aria-label="Profile sections"
            className="lg:sticky lg:top-[10.5rem] flex lg:flex-col gap-1 lg:gap-0.5 overflow-x-auto -mx-1 px-1 lg:mx-0 lg:px-0"
          >
            {profileTabs.map((tab) => {
              const active = isTabActive(tab);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.path}
                  to={tab.path}
                  aria-current={active ? 'page' : undefined}
                  className={`relative shrink-0 flex items-center gap-2.5 h-9 px-2.5 rounded-md text-[12.5px] font-medium whitespace-nowrap transition-colors duration-150 ${
                    active
                      ? 'text-[var(--fg)] max-lg:bg-[var(--bg-hover)] lg:bg-[var(--bg-elevated)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="hidden lg:block absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[var(--fg)]"
                    />
                  )}
                  <Icon
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 transition-colors ${active ? 'text-[var(--fg)]' : 'text-[var(--fg-faint)]'}`}
                  />
                  <span>{tab.name}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
