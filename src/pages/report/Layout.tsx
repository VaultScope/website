import { Outlet, NavLink } from 'react-router-dom';
import { useLocalePath } from '../../i18n/context';

export function ReportLayout() {
  const lp = useLocalePath();

  return (
    <div className="vs-container pt-14 lg:pt-20 pb-24">
      <div className="mb-10 border-b border-[var(--line)] pb-6 space-y-2.5">
        <h1 className="text-display-m font-semibold tracking-tight text-[var(--fg)]">Report an Issue</h1>
        <p className="text-body-m text-[var(--fg-secondary)] max-w-2xl">
          Please select the appropriate category below to submit a structured report for our abuse and compliance team at{' '}
          <a href="mailto:info@vaultscope.de" className="vs-link font-medium">
            info@vaultscope.de
          </a>.
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <aside className="lg:col-span-4 lg:border-r lg:border-[var(--line)] lg:pr-8 space-y-8">
          <nav
            aria-label="Report categories"
            className="flex flex-col border-t border-b border-[var(--line)] divide-y divide-[var(--line)]"
          >
            <NavLink
              to={lp('/report/abuse')}
              className={({ isActive }) =>
                `py-3 text-sm transition-colors ${
                  isActive
                    ? 'text-[var(--link)] font-semibold pl-3 border-l-2 border-[var(--link)]'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                }`
              }
            >
              Abuse
            </NavLink>
            <NavLink
              to={lp('/report/dmca')}
              className={({ isActive }) =>
                `py-3 text-sm transition-colors ${
                  isActive
                    ? 'text-[var(--link)] font-semibold pl-3 border-l-2 border-[var(--link)]'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                }`
              }
            >
              DMCA Takedown
            </NavLink>
            <NavLink
              to={lp('/report/other')}
              className={({ isActive }) =>
                `py-3 text-sm transition-colors ${
                  isActive
                    ? 'text-[var(--link)] font-semibold pl-3 border-l-2 border-[var(--link)]'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg)]'
                }`
              }
            >
              Other Issue
            </NavLink>
          </nav>

          <div className="space-y-3">
            <div className="text-[13px] font-semibold text-[var(--fg)]">
              Compliance &amp; Response Protocol
            </div>
            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                <dt className="text-[var(--fg-secondary)]">Abuse Desk</dt>
                <dd className="text-[var(--fg)]">info@vaultscope.de</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                <dt className="text-[var(--fg-secondary)]">Jurisdiction</dt>
                <dd className="text-[var(--fg)]">Germany (EU / GDPR)</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--fg-secondary)]">Required Evidence</dt>
                <dd className="text-[var(--fg)]">UTC Timestamps + IP/URL</dd>
              </div>
            </dl>
          </div>
        </aside>
        <div className="lg:col-span-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
