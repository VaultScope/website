import { Link, Outlet, useLocation } from 'react-router-dom';
import { User, Shield, CreditCard, Activity } from 'lucide-react';

const profileTabs = [
  { name: 'Account', path: '/dashboard/profile', icon: User },
  { name: 'Security', path: '/dashboard/profile/mfa', icon: Shield },
  { name: 'Billing', path: '/dashboard/profile/billing', icon: CreditCard },
  { name: 'Activity', path: '/dashboard/profile/activity', icon: Activity },
];

export function ProfileLayout() {
  const location = useLocation();

  const isTabActive = (tabPath: string) => {
    const p = location.pathname;
    if (tabPath === '/dashboard/profile') {
      return p === '/dashboard/profile' || p === '/dashboard/profile/account';
    }
    if (tabPath === '/dashboard/profile/mfa') {
      return p === '/dashboard/profile/mfa' || p === '/dashboard/profile/security';
    }
    if (tabPath === '/dashboard/profile/activity') {
      return p === '/dashboard/profile/activity' || p === '/dashboard/profile/logs';
    }
    return p === tabPath;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-0.5">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)]">
            Profile &amp; Settings
          </h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Account, security, and billing.
          </p>
        </div>

        {/* Clean Segmented Profile Navigation */}
        <nav
          aria-label="Profile sections"
          className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] self-start sm:self-auto"
        >
          {profileTabs.map((tab) => {
            const active = isTabActive(tab.path);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.path}
                to={tab.path}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                  active
                    ? 'border-foreground bg-[var(--bg-elevated)] text-[var(--fg)]'
                    : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    active ? 'text-[var(--accent-bright)]' : 'text-[var(--fg-faint)]'
                  }`}
                />
                <span>{tab.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div>
        <Outlet />
      </div>
    </div>
  );
}
