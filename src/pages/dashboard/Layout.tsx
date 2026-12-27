import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Bell, BookOpen, Globe, History, KeyRound, Languages, Layers, LifeBuoy, LogOut, Moon, PanelLeftClose, PanelLeftOpen, ReceiptText, Sun, UserRound, type LucideIcon } from 'lucide-react';
import { Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import '../../dash.css';
import { Menu, useDrop, Wait } from '../../components/dash';
import { Notices } from '../../components/dash/Notices';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { Logo } from '../../components/Logo';
import { To } from '../../components/site';
import { SignInGate } from '../../components/site/SignInGate';
import { useTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { ACTIVITY } from '../../lib/activity';
import { getStoredClaims, logout, type AuthClaims } from '../../lib/auth';
import { forget, prefetch, useData } from '../../lib/live';
import { NOTICES, type Notice } from '../../lib/notices';
import { KINDS, orderType } from '../../lib/order';
import { PROFILE } from '../../lib/profile';
import { getStoredUsername } from '../../lib/quickNav';
import { isOver, kindOf, type Service } from '../../lib/services';
import { useSupportSession } from '../../lib/supportSession';
import type { Bill } from './Services';

interface Section {
  id: 'services' | 'billing' | 'support' | 'keys' | 'activity' | 'notices' | 'account';
  name: string;
  icon: LucideIcon;
  path: string;
  /** The addresses that belong to it. */
  pages: RegExp;
  load: () => Promise<unknown>;
  /** What its page asks the API for. */
  data: string[];
}

/** The dashboard's parts. The kinds of services stand below the first one, and security below the account. */
const SECTIONS: Section[] = [
  { id: 'services', get name() { return t('Services', 'Dienste'); }, icon: Layers, path: '/dashboard', pages: /^\/dashboard(\/(orders|new|vps|ds|odp|games|sftp)(\/.*)?)?\/?$/, load: () => import('./Services'), data: ['/storefront/services', '/storefront/billing'] },
  { id: 'billing', get name() { return t('Billing', 'Abrechnung'); }, icon: ReceiptText, path: '/dashboard/billing', pages: /^\/dashboard\/(billing|profile\/billing|checkout|paid)(\/|$)/, load: () => import('./Billing'), data: ['/storefront/billing', '/storefront/invoices'] },
  { id: 'support', name: 'Support', icon: LifeBuoy, path: '/dashboard/support', pages: /^\/dashboard\/support(\/|$)/, load: () => import('./support/Tickets'), data: ['/storefront/tickets'] },
  { id: 'keys', get name() { return t('API keys', 'API-Schlüssel'); }, icon: KeyRound, path: '/dashboard/api', pages: /^\/dashboard\/api(\/|$)/, load: () => import('./keys/Keys'), data: ['/storefront/api-keys'] },
  { id: 'activity', get name() { return t('Activity', 'Aktivitäten'); }, icon: History, path: '/dashboard/profile/activity', pages: /^\/dashboard\/profile\/(activity|logs)(\/|$)/, load: () => import('./Activity'), data: [ACTIVITY] },
  { id: 'notices', get name() { return t('Notifications', 'Mitteilungen'); }, icon: Bell, path: '/dashboard/notifications', pages: /^\/dashboard\/notifications(\/|$)/, load: () => import('./Notifications'), data: [NOTICES] },
  { id: 'account', get name() { return t('Account', 'Konto'); }, icon: UserRound, path: '/dashboard/profile', pages: /^\/dashboard\/(profile|discord)(\/|$)/, load: () => import('./account/Account'), data: [PROFILE] },
];
const SECURITY = '/dashboard/profile/mfa';
/** Whether the navigation is narrow. The old dashboard kept it under the same name. */
const SLIM = 'vs_dashboard_sidebar_collapsed';

const Approve = lazy(() => import('./keys/Approve').then((m) => ({ default: m.Approve })));

export function DashboardLayout() {
  const { locale, localePath, switchLocale } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { pathname, search } = useLocation();
  const arrived = useNavigationType();
  const navigate = useNavigate();
  const support = useSupportSession();
  const rail = useRef<HTMLElement>(null);
  const [slim, setSlim] = useState(() => localStorage.getItem(SLIM) === 'true');
  const claims = support.opening ? null : (getStoredClaims() as (AuthClaims & { name?: string }) | null);
  const signedIn = !!claims;
  const { data: all } = useData<Service[]>(signedIn ? '/storefront/services' : null);
  const { data: bill } = useData<Bill>(signedIn ? '/storefront/billing' : null);
  const { data: tickets } = useData<{ status: string }[]>(signedIn ? '/storefront/tickets' : null);
  const { data: notices } = useData<Notice[]>(signedIn ? NOTICES : null);

  const page = pathname.replace(/^\/de(?=\/|$)/, '').replace(/\/$/, '');
  const section = SECTIONS.find((s) => s.pages.test(page));
  // While ordering, the kind that is being ordered is lit up.
  const query = new URLSearchParams(search);
  const ordered = page === '/dashboard/new' && (query.get('category') ? orderType(query.get('category')) : query.get('app') ? 'odp' : query.get('game') ? 'game' : null);
  const kind = KINDS.find((k) => k.id === ordered || page === k.path || page.startsWith(`${k.path}/`));
  const here = kind?.path ?? (/^\/dashboard\/profile\/(mfa|security)$/.test(page) ? SECURITY : section?.path) ?? '';
  useDrop(rail, `${here} ${signedIn} ${locale}`);

  // A new page starts at the top. Going back keeps the place, as the browser does it.
  useEffect(() => {
    if (arrived !== 'POP') window.scrollTo(0, 0);
  }, [pathname, arrived]);

  // Once the page stands, the other parts of the dashboard come in behind it, one after the other.
  useEffect(() => {
    if (!signedIn || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let gone = false;
    const timer = window.setTimeout(async () => {
      for (const load of [SECTIONS[0].load, () => import('./NewService'), () => import('./AppDetail'), SECTIONS[1].load, SECTIONS[2].load]) {
        if (gone) return;
        await load().catch(() => {});
      }
    }, 1500);
    return () => {
      gone = true;
      window.clearTimeout(timer);
    };
  }, [signedIn]);

  if (support.opening) {
    return (
      <div className="dash flex-1 grid place-items-center p-6">
        <p role="status" className="s-dim">{t('Opening the support session…', 'Die Support-Sitzung wird geöffnet …')}</p>
      </div>
    );
  }
  if (!claims) return <SignInGate error={support.error} />;
  // On the way to the OCD panel there is nothing to navigate.
  if (page === '/dashboard/ocd-login') return <Outlet />;
  // An app asks for access: one question, and nothing beside it.
  if (page === '/dashboard/api' && (query.get('request') || query.get('client_id'))) return <Suspense><Approve key={search} /></Suspense>;

  const username = getStoredUsername() || claims.username;
  // Same name as in the public navigation: full name first, then @username, then the address.
  const name = claims.name || localStorage.getItem('vs_user_name') || (username ? `@${username}` : '') || claims.email || t('Account', 'Konto');
  const mine = (Array.isArray(all) ? all : []).filter((s) => !isOver(s));
  const answers = (Array.isArray(tickets) ? tickets : []).filter((ticket) => ticket.status === 'waiting_customer').length;
  const news = (Array.isArray(notices) ? notices : []).filter((n) => n.current && !n.hidden).length;
  const marks: Partial<Record<Section['id'], ReactNode>> = {
    services: !!mine.length && <small>{mine.length}</small>,
    billing: bill?.has_unpaid_invoices && <small className="d-mark" data-late={bill.has_overdue_invoices || undefined}>{bill.open_invoices_count || 1}<span className="sr-only"> {t('to pay', 'zu zahlen')}</span></small>,
    support: answers > 0 && <small className="d-mark">{answers}<span className="sr-only"> {t('answered', 'beantwortet')}</span></small>,
    notices: news > 0 && <small>{news}</small>,
  };

  const resize = () => {
    localStorage.setItem(SLIM, String(!slim));
    setSlim(!slim);
  };
  const Panel = slim ? PanelLeftOpen : PanelLeftClose;
  const resizeName = slim ? t('Expand the navigation', 'Navigation ausklappen') : t('Collapse the navigation', 'Navigation einklappen');

  const staff = localStorage.getItem('vs_impersonating') === 'true';

  const signOut = () => {
    localStorage.removeItem('vs_impersonating');
    logout();
    forget();
    navigate(localePath('/login'));
  };

  return (
    // Every text is read while rendering, so another language builds the whole dashboard anew.
    <div key={locale} className="dash d-shell" data-slim={slim || undefined}>
      <aside className="d-rail">
        <a href="#page" className="d-skip">{t('Skip the navigation', 'Navigation überspringen')}</a>
        <div className="d-brand">
          <To href="/dashboard" className="d-logo" aria-label={t('Services', 'Dienste')}><Logo imgClassName="h-[34px]" /></To>
          <button type="button" className="s-icon" onClick={resize} aria-label={resizeName} aria-expanded={!slim} title={resizeName}><Panel aria-hidden="true" /></button>
        </div>
        <nav ref={rail} aria-label="Dashboard" className="d-nav" data-still="">
          <i className="s-on" aria-hidden="true" />
          {SECTIONS.flatMap((s) => [
            <RailLink key={s.path} href={s.path} on={here === s.path} around={s === section} load={s.load} data={s.data} title={slim ? s.name : undefined}>
              <s.icon aria-hidden="true" />
              <span>{s.name}</span>
              {marks[s.id]}
            </RailLink>,
            ...(s.id !== 'services' ? [] : KINDS.map((k) => {
              const owned = mine.filter((it) => kindOf(it) === k.kind).length;
              return (
                <RailLink key={k.path} href={k.path} on={here === k.path} load={s.load} data={s.data} sub>
                  <span>{k.name}</span>
                  {owned > 0 && <small>{owned}</small>}
                </RailLink>
              );
            })),
            s.id === 'account' && (
              <RailLink key={SECURITY} href={SECURITY} on={here === SECURITY} load={() => import('./account/Security')} data={s.data} sub>
                <span>{t('Security', 'Sicherheit')}</span>
              </RailLink>
            ),
          ])}
        </nav>
        <div className="d-user">
          <Menu
            label={t('Account menu', 'Kontomenü')}
            head={
              <p>
                <b>{name}</b>
                {username && name !== `@${username}` && <>@{username}<br /></>}
                {name !== claims.email && claims.email}
              </p>
            }
            items={[
              { label: t('Documentation', 'Dokumentation'), icon: BookOpen, href: 'https://docs.vaultscope.de' },
              { label: t('VaultScope website', 'VaultScope-Website'), icon: Globe, href: '/' },
              // Named in the language it leads to, for whoever can't read this one.
              { label: t('Deutsch', 'English'), icon: Languages, onClick: () => switchLocale(locale === 'de' ? 'en' : 'de') },
              'line',
              { label: t('Sign out', 'Abmelden'), icon: LogOut, onClick: signOut },
            ]}
          >
            <b aria-hidden="true">{name.replace('@', '').charAt(0)}</b>
            <span>{name}</span>
          </Menu>
          <button type="button" className="s-icon" onClick={toggleTheme} aria-label={isDark ? t('Switch to the light design', 'Zum hellen Design wechseln') : t('Switch to the dark design', 'Zum dunklen Design wechseln')} title={isDark ? t('Light design', 'Helles Design') : t('Dark design', 'Dunkles Design')}>
            {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </button>
        </div>
      </aside>
      <div id="page" className="d-main" tabIndex={-1}>
        {staff && (
          <div className="d-note" role="status">
            <span>{t('Staff session: you see the account of', 'Support-Sitzung: Sie sehen das Konto von')} <b>{claims.email || username || t('a customer', 'einem Kunden')}</b>.</span>
            <button type="button" onClick={signOut}>{t('End session', 'Sitzung beenden')}</button>
          </div>
        )}
        {page !== '/dashboard/notifications' && <Notices support={staff} />}
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<Page />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

/** The place of a page that is still loading. */
const Page = () => (
  <>
    <div className="d-head" />
    <Wait rows={5} />
  </>
);

interface RailProps {
  href: string;
  on: boolean;
  /** The page shown belongs to it, even if it has an entry of its own further below. */
  around?: boolean;
  load: () => Promise<unknown>;
  data: string[];
  sub?: boolean;
  /** Its name, while only the icon is there. */
  title?: string;
  children: ReactNode;
}

/** Pointing at a part of the dashboard already loads it. */
function RailLink({ href, on, around, load, data, sub, title, children }: RailProps) {
  const ahead = () => {
    void load().catch(() => {});
    data.forEach(prefetch);
  };
  return (
    <span className="contents" onPointerEnter={ahead} onFocus={ahead}>
      <To href={href} title={title} className={sub ? 'sub' : undefined} {...(on && { 'aria-current': 'page' })} {...((on || around) && { 'data-on': '' })}>{children}</To>
    </span>
  );
}
