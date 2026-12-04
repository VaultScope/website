import { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Server,
  HardDrive,
  Cpu,
  FolderLock,
  LifeBuoy,
  User,
  LogOut,
  Plus,
  Sun,
  Moon,
  Menu,
  X,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useTheme } from '../../hooks/useTheme';
import { getStoredUsername } from '../../lib/quickNav';
import {
  isAuthenticated,
  logout,
  sanitizeRedirectPath,
  type AuthClaims,
} from '../../lib/auth';

const navItems = [
  { name: 'Overview', path: '/dashboard', icon: LayoutDashboard, exact: true },
  { name: 'Orders', path: '/dashboard/orders', icon: ClipboardList },
  { name: 'VPS', path: '/dashboard/vps', icon: Server },
  { name: 'Dedicated', path: '/dashboard/ds', icon: HardDrive, beta: true },
  { name: 'OCD', path: '/dashboard/odp', icon: Cpu, beta: true },
  { name: 'SFTP', path: '/dashboard/sftp', icon: FolderLock },
  { name: 'Support', path: '/dashboard/support', icon: LifeBuoy },
  { name: 'Account', path: '/dashboard/profile', icon: User },
];

export function DashboardLayout() {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [impersonationError, setImpersonationError] = useState<string | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const [pendingImpersonateCode, setPendingImpersonateCode] = useState<string | null>(() => {
    if (typeof window === 'undefined' || !window.location.hash) return null;
    try {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const code = hashParams.get('impersonate_code')?.trim() || null;
      if (code || hashParams.has('impersonate_token')) {
        // Always strip impersonation parameters immediately from browser URL history
        window.history.replaceState({}, '', window.location.pathname + window.location.search);
      }
      return code;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!pendingImpersonateCode) return;
    let cancelled = false;

    const exchangeCode = async () => {
      try {
        const hasActiveOwnSession =
          Boolean(localStorage.getItem('vs_token')) &&
          isAuthenticated() &&
          localStorage.getItem('vs_impersonating') !== 'true';
        if (
          hasActiveOwnSession &&
          !window.confirm(
            'You are currently signed in to an account. Replace your active session with this support impersonation session?',
          )
        ) {
          if (!cancelled) setPendingImpersonateCode(null);
          return;
        }

        const res = await api.post<{
          token: string;
          claims: AuthClaims & { username?: string };
          username?: string;
          name?: string;
        }>('/auth/impersonate/exchange', { code: pendingImpersonateCode });

        if (cancelled) return;
        if (
          res?.token &&
          res?.claims &&
          res.claims.audience === 'storefront' &&
          typeof res.claims.exp === 'number' &&
          res.claims.exp * 1000 > Date.now()
        ) {
          localStorage.setItem('vs_token', res.token);
          localStorage.setItem('vs_impersonating', 'true');
          if (res.name) localStorage.setItem('vs_user_name', res.name);
          if (res.username || res.claims.username) {
            localStorage.setItem('vs_username', res.username || res.claims.username || '');
          }
          localStorage.setItem(
            'vs_claims',
            JSON.stringify({ ...res.claims, username: res.username || res.claims.username }),
          );
          setImpersonationError(null);
        } else {
          setImpersonationError('Invalid impersonation session returned by server.');
        }
      } catch (err) {
        if (!cancelled) {
          setImpersonationError(
            err instanceof Error ? err.message : 'Impersonation code expired or invalid.',
          );
        }
      } finally {
        if (!cancelled) setPendingImpersonateCode(null);
      }
    };

    void exchangeCode();
    return () => {
      cancelled = true;
    };
  }, [pendingImpersonateCode]);

  const token = typeof window !== 'undefined' ? localStorage.getItem('vs_token') : null;
  const isImpersonating =
    typeof window !== 'undefined' && localStorage.getItem('vs_impersonating') === 'true';
  const rawClaims = typeof window !== 'undefined' ? localStorage.getItem('vs_claims') : null;
  let claims: (AuthClaims & { name?: string; username?: string }) | null = null;
  if (rawClaims) {
    try {
      claims = JSON.parse(rawClaims);
    } catch {
      claims = null;
    }
  }
  const authenticated = Boolean(token) && isAuthenticated();
  const storedUsername = getStoredUsername() || claims?.username;

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setTimeout(() => {
      void import('./Overview').catch(() => {});
      void import('./VpsList').catch(() => {});
      void import('./DsList').catch(() => {});
      void import('./OdpList').catch(() => {});
      void import('./OdpDetail').catch(() => {});
      void import('./SftpStorage').catch(() => {});
      void import('./SupportList').catch(() => {});
      void import('./NewService').catch(() => {});
    }, 150);
    return () => window.clearTimeout(timer);
  }, [authenticated]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen]);

  const handleLogout = () => {
    localStorage.removeItem('vs_impersonating');
    logout();
    navigate('/login');
  };

  if (pendingImpersonateCode) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex items-center justify-center p-6">
        <div className="w-full max-w-md vs-card p-8 sm:p-10 text-center space-y-4">
          <div className="w-6 h-6 border-2 border-[var(--line-strong)] border-t-[var(--fg)] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[var(--fg-muted)] font-mono">
            Establishing support session...
          </p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex items-center justify-center p-6">
        <div className="w-full max-w-md vs-card p-8 sm:p-10 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-[var(--bg-elevated)] border border-[var(--line)] text-[var(--fg)] mx-auto">
            <LayoutDashboard className="w-4 h-4" />
          </div>
          {impersonationError && (
            <div className="rounded-[5px] border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {impersonationError}
            </div>
          )}
          <div className="space-y-2">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)]">
              VaultScope Dashboard
            </h1>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
              Sign in with your VaultScope credentials to manage your infrastructure services, billing, and support tickets.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              to={`/login?redirect=${encodeURIComponent(sanitizeRedirectPath(location.pathname + location.search, '/dashboard'))}`}
              className="vs-btn-primary w-full justify-center py-2.5 h-auto"
            >
              Sign In
            </Link>
          </div>
          <div className="pt-2">
            <Link
              to="/"
              className="text-xs text-[var(--fg-faint)] hover:text-[var(--fg)] transition-colors"
            >
              ← Return to storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const cleanPath = location.pathname.replace(/^\/de(?=\/|$)/, '') || '/';
  const isItemActive = (item: (typeof navItems)[number]) => {
    if (item.exact) {
      return cleanPath === '/dashboard' || cleanPath === '/dashboard/';
    }
    return cleanPath === item.path || cleanPath.startsWith(item.path + '/');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex flex-col">
      {isImpersonating && (
        <div className="z-50 bg-[var(--warn-bg)] border-b border-[var(--warn-border)] text-[var(--warn)] px-4 py-2 text-xs flex items-center justify-between gap-4">
          <span className="font-mono">
            CAMOS Staff Impersonation Active — viewing customer account{' '}
            <strong>{claims?.email || storedUsername || 'Customer'}</strong>
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="px-2.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--warn-border)] text-[var(--fg)] font-medium transition-colors cursor-pointer shrink-0"
          >
            End Impersonation
          </button>
        </div>
      )}

      {/* Operational Control-Plane Top Bar */}
      <header className="sticky top-0 left-0 right-0 h-14 z-50 bg-[var(--bg)] border-b border-[var(--line)]">
        <div className="w-full px-3 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 xl:gap-6 h-full min-w-0">
            <Link
              to="/"
              className="inline-flex items-center h-full select-none shrink-0 -ml-1 sm:-ml-2"
              title="Back to Storefront"
            >
              <img
                src={
                  theme === 'dark'
                    ? '/logos/vaultscope-lockup-dark.png'
                    : '/logos/vaultscope-lockup-light.png'
                }
                alt="VaultScope"
                width={1705}
                height={370}
                className="h-[28px] sm:h-[40px] xl:h-[44px] w-auto aspect-[1705/370] object-contain shrink-0"
              />
            </Link>

            <span className="hidden sm:inline-block h-4 w-px bg-[var(--line)]" aria-hidden="true" />

            <nav
              aria-label="Dashboard navigation"
              className="hidden lg:flex items-center gap-0.5 h-full"
            >
              {navItems.map((item) => {
                const active = isItemActive(item);
                const Icon = item.icon;
                return (
                  <div key={item.path} className="relative h-full flex items-center">
                    <Link
                      to={item.path}
                      className={`group h-8 px-2.5 rounded-md flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-150 ${
                        active
                          ? 'text-[var(--fg)] bg-[var(--bg-elevated)]'
                          : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)]/60'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                          active
                            ? 'text-[var(--fg)]'
                            : 'text-[var(--fg-faint)] group-hover:text-[var(--fg-muted)]'
                        }`}
                      />
                      <span>{item.name}</span>
                      {item.beta && <span className="vs-tag-beta">Beta</span>}
                    </Link>
                    {active && (
                      <span className="pointer-events-none absolute bottom-0 inset-x-2 h-[1.5px] bg-[var(--fg)]" />
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Right Operational Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to="/dashboard/new"
              className="vs-btn-primary h-8 px-3 text-xs rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Deploy</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--line)] transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <div className="hidden sm:block h-4 w-px bg-[var(--line)] mx-0.5" />

            <div className="relative hidden md:block" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-2 h-8 px-2.5 rounded-md border text-xs font-medium text-[var(--fg)] transition-colors cursor-pointer max-w-[175px] ${
                  userMenuOpen
                    ? 'border-[var(--line-strong)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--line)] bg-[var(--bg-surface)] hover:border-[var(--line-strong)] hover:bg-[var(--bg-elevated)]'
                }`}
                title={storedUsername || claims?.email || 'Account'}
              >
                <User className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                <span className="truncate font-mono text-[11.5px]">
                  {storedUsername ? `@${storedUsername}` : claims?.name || claims?.email || 'Account'}
                </span>
                <ChevronDown
                  className={`w-3 h-3 text-[var(--fg-faint)] shrink-0 transition-transform duration-150 ${
                    userMenuOpen ? 'rotate-180 text-[var(--fg)]' : ''
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 vs-dropdown-panel p-1.5 z-50">
                  <div className="px-3 py-2 mb-1 border-b border-[var(--line)] min-w-0">
                    <p className="text-xs font-semibold text-[var(--fg)] truncate">
                      {storedUsername ? `@${storedUsername}` : claims?.name || 'VaultScope User'}
                    </p>
                    <p className="text-[11px] font-mono text-[var(--fg-muted)] truncate mt-0.5">
                      {claims?.email || 'Authenticated Session'}
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <Link
                      to="/dashboard/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="group flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <User className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                        <span>Account &amp; Quick Nav</span>
                      </span>
                      <ChevronRight className="w-3 h-3 text-[var(--fg-faint)]" />
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setUserMenuOpen(false)}
                      className="group flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                        <span>Return to Storefront</span>
                      </span>
                    </Link>
                  </div>

                  <div className="my-1 border-t border-[var(--line)]" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-[var(--err)] hover:bg-[var(--err-bg)] transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="w-3.5 h-3.5 text-[var(--err)] shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="md:hidden w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--err)] hover:bg-[var(--err-bg)] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-8 h-8 rounded-md inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Operational Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-h-[calc(100dvh-3.5rem)] overflow-y-auto px-4 pb-4 pt-2 bg-[var(--bg)] border-b border-[var(--line)] space-y-1 shadow-lg">
            {navItems.map((item) => {
              const active = isItemActive(item);
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--fg)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[var(--fg-secondary)]" />
                  <span>{item.name}</span>
                  {item.beta && <span className="vs-tag-beta">Beta</span>}
                </Link>
              );
            })}
            <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between px-3 text-xs text-[var(--fg-muted)]">
              <Link to="/" className="inline-flex items-center gap-1 hover:text-[var(--fg)]">
                <span>Storefront</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Control Plane Workspace */}
      <main className="flex-1 w-full vs-container-wide py-7 sm:py-9">
        <Outlet />
      </main>
    </div>
  );
}
