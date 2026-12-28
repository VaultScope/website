import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent as Click, type ReactNode } from 'react';
import { Bell, BookOpen, Globe, History, KeyRound, Languages, Layers, LifeBuoy, LogOut, Moon, PanelLeftClose, PanelLeftOpen, ReceiptText, Search, ShieldCheck, Sun, UserRound, type LucideIcon } from 'lucide-react';
import { Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import '../../dash.css';
import { Menu, useDrop, Wait } from '../../components/dash';
import { Approvals } from '../../components/dash/Approvals';
import { Notices } from '../../components/dash/Notices';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { Logo } from '../../components/Logo';
import { Btn, To } from '../../components/site';
import { SignInGate } from '../../components/site/SignInGate';
import { useToast } from '../../components/Toast';
import { useTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { ACTIVITY } from '../../lib/activity';
import { getStoredClaims, logout, type AuthClaims } from '../../lib/auth';
import { demo } from '../../lib/demo';
import { forget, prefetch, useData } from '../../lib/live';
import { NOTICES, type Notice } from '../../lib/notices';
import { KINDS, orderType } from '../../lib/order';
import { useServiceEvents } from '../../lib/power';
import { PROFILE } from '../../lib/profile';
import { getStoredUsername } from '../../lib/quickNav';
import { isOver, kindOf, type Service } from '../../lib/services';
import { supportMode, useSupportSession } from '../../lib/supportSession';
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

/** The dashboard's parts. The kinds of services stand below the first one. */
const SECTIONS: Section[] = [
  { id: 'services', get name() { return t('Services', 'Dienste'); }, icon: Layers, path: '/dashboard', pages: /^\/dashboard(\/(orders|new|vps|ds|odp|games|sftp)(\/.*)?)?\/?$/, load: () => import('./Services'), data: ['/storefront/services', '/storefront/billing'] },
  { id: 'billing', get name() { return t('Billing', 'Abrechnung'); }, icon: ReceiptText, path: '/dashboard/billing', pages: /^\/dashboard\/(billing|profile\/billing|checkout|paid)(\/|$)/, load: () => import('./Billing'), data: ['/storefront/billing', '/storefront/invoices'] },
  { id: 'support', name: 'Support', icon: LifeBuoy, path: '/dashboard/support', pages: /^\/dashboard\/support(\/|$)/, load: () => import('./support/Tickets'), data: ['/storefront/tickets'] },
  { id: 'keys', get name() { return t('API keys', 'API-Schlüssel'); }, icon: KeyRound, path: '/dashboard/api', pages: /^\/dashboard\/api(\/|$)/, load: () => import('./keys/Keys'), data: ['/storefront/api-keys'] },
  { id: 'activity', get name() { return t('Activity', 'Aktivitäten'); }, icon: History, path: '/dashboard/profile/activity', pages: /^\/dashboard\/profile\/(activity|logs)(\/|$)/, load: () => import('./Activity'), data: [ACTIVITY] },
  { id: 'notices', get name() { return t('Notifications', 'Mitteilungen'); }, icon: Bell, path: '/dashboard/notifications', pages: /^\/dashboard\/notifications(\/|$)/, load: () => import('./Notifications'), data: [NOTICES] },
  { id: 'account', get name() { return t('Account', 'Konto'); }, icon: UserRound, path: '/dashboard/profile', pages: /^\/dashboard\/(profile|discord)(\/|$)/, load: () => import('./account/Account'), data: [PROFILE] },
];
const keys = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : t('Ctrl K', 'Strg K'));
/** Whether the navigation is narrow. The old dashboard kept it under the same name. */
const SLIM = 'vs_dashboard_sidebar_collapsed';

const Quick = lazy(() => import('../../components/dash/Quick'));
const Approve = lazy(() => import('./keys/Approve').then((m) => ({ default: m.Approve })));

export function DashboardLayout() {
  const { locale, localePath, switchLocale } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { pathname, search } = useLocation();
  const arrived = useNavigationType();
  const navigate = useNavigate();
  const { info: told } = useToast();
  const support = useSupportSession();
  const rail = useRef<HTMLElement>(null);
  const [slim, setSlim] = useState(() => localStorage.getItem(SLIM) === 'true');
  const [quick, setQuick] = useState(false);
  const claims = support.opening ? null : (getStoredClaims() as (AuthClaims & { name?: string }) | null);
  const signedIn = !!claims;
  const { data: all } = useData<Service[]>(signedIn ? '/storefront/services' : null);
  useServiceEvents(signedIn);
  const { data: bill } = useData<Bill>(signedIn ? '/storefront/billing' : null);
  const { data: tickets } = useData<{ status: string }[]>(signedIn ? '/storefront/tickets' : null);
  const { data: notices, loading: asking } = useData<Notice[]>(signedIn ? NOTICES : null);
  // Notices push the page down. So the page appears once they are known, or after a moment without them.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setWaited(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  const page = pathname.replace(/^\/de(?=\/|$)/, '').replace(/\/$/, '');
  const section = SECTIONS.find((s) => s.pages.test(page));
  // While ordering, the kind that is being ordered is lit up.
  const query = new URLSearchParams(search);
  const ordered = page === '/dashboard/new' && (query.get('category') ? orderType(query.get('category')) : query.get('app') ? 'odp' : query.get('game') ? 'game' : null);
  const kind = KINDS.find((k) => k.id === ordered || page === k.path || page.startsWith(`${k.path}/`));
  const here = kind?.path ?? section?.path ?? '';
  useDrop(rail, `${here} ${signedIn} ${locale}`);

  // Ctrl or Cmd and K. The console of a server and the editor get every key themselves.
  useEffect(() => {
    if (!signedIn) return;
    const press = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.defaultPrevented) return;
      if ((e.target as Element | null)?.closest?.('.d-screen, .d-editor') || document.querySelector('.d-dialog:not(.d-quick)')) return;
      e.preventDefault();
      setQuick((on) => !on);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [signedIn]);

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
  const resizeName = slim ? t('Expand navigation', 'Navigation ausklappen') : t('Collapse navigation', 'Navigation einklappen');

  const mode = supportMode();
  const staff = !!mode;
  const example = demo();

  const signOut = () => {
    if (!example) localStorage.removeItem('vs_impersonating');
    logout();
    forget();
    // Out of the example account it goes back to where it was opened, or to one's own.
    navigate(example ? (getStoredClaims() ? '/dashboard' : localePath('/')) : localePath('/login'));
  };
  // The apps of the example account don't run anywhere.
  const outside = (e: Click) => {
    const link = example && (e.target as Element).closest<HTMLAnchorElement>('a[target="_blank"]');
    if (!link || /^(docs|kb|status)\.vaultscope\.de$/.test(link.hostname)) return;
    e.preventDefault();
    told(t('This address belongs to the example account. Nothing runs there.', 'Diese Adresse gehört zum Beispielkonto. Dort läuft nichts.'));
  };

  return (
    // Every text is read while rendering, so another language builds the whole dashboard anew.
    <div key={locale} className="dash d-shell" data-slim={slim || undefined} onClickCapture={outside}>
      <aside className="d-rail">
        <a href="#page" className="d-skip">{t('Skip navigation', 'Navigation überspringen')}</a>
        <div className="d-brand">
          <To href="/dashboard" className="d-logo" aria-label={t('Services', 'Dienste')}><Logo imgClassName="h-[34px]" /></To>
          <button type="button" className="s-icon" onClick={resize} aria-label={resizeName} aria-expanded={!slim} title={resizeName}><Panel aria-hidden="true" /></button>
        </div>
        <button type="button" className="d-find" onClick={() => setQuick(true)} onPointerEnter={() => void import('../../components/dash/Quick')} aria-label={slim ? t('Search', 'Suchen') : undefined} aria-keyshortcuts="Control+K Meta+K" title={slim ? `${t('Quick search', 'Schnellsuche')} (${keys()})` : undefined}>
          <Search aria-hidden="true" />
          <span>{t('Search', 'Suchen')}</span>
          <small aria-hidden="true">{keys()}</small>
        </button>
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
          ])}
        </nav>
        <div className="d-user">
          <Menu
            label={`${name}, ${t('account menu', 'Kontomenü')}`}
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
              { label: example ? t('Leave the example', 'Beispiel verlassen') : t('Sign out', 'Abmelden'), icon: LogOut, onClick: signOut },
            ]}
          >
            <b aria-hidden="true">{name.replace('@', '').charAt(0)}</b>
            <span>{name}</span>
          </Menu>
          <button type="button" className="s-icon" onClick={toggleTheme} aria-label={isDark ? t('Switch to light mode', 'Zum hellen Design wechseln') : t('Switch to dark mode', 'Zum dunklen Design wechseln')} title={isDark ? t('Light mode', 'Helles Design') : t('Dark mode', 'Dunkles Design')}>
            {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </button>
        </div>
      </aside>
      {quick && (
        <Suspense>
          <Quick
            onClose={() => setQuick(false)}
            pages={[
              ...SECTIONS.map((s) => ({ name: s.name, path: s.path, icon: s.icon })),
              ...KINDS.map((k) => ({ name: k.name, path: k.path, icon: Layers })),
              { name: t('Password and two-factor authentication', 'Passwort und Zwei-Faktor-Anmeldung'), path: '/dashboard/profile/security', icon: ShieldCheck },
              { name: t('Signed-in devices', 'Angemeldete Geräte'), path: '/dashboard/profile/sessions', icon: ShieldCheck },
              { name: t('SSH keys and start scripts', 'SSH-Schlüssel und Startskripte'), path: '/dashboard/profile/keys', icon: ShieldCheck },
            ]}
          />
        </Suspense>
      )}
      <div id="page" className="d-main" tabIndex={-1}>
        {example && (
          <div className="d-note d-example">
            <span>{t('An example account. Have a look around: nothing here can be changed.', 'Ein Beispielkonto. Sehen Sie sich um: Hier lässt sich nichts ändern.')}</span>
            <div className="d-acts">
              <Btn small soft onClick={signOut}>{t('Leave', 'Verlassen')}</Btn>
              {!localStorage.getItem('vs_claims') && <Btn small soft href="/register">{t('Create an account', 'Konto erstellen')}</Btn>}
            </div>
          </div>
        )}
        {staff && (
          <div className="d-note" role="status">
            <span>{t('Support session: you are viewing the account of', 'Support-Sitzung: Sie sehen das Konto von')} <b>{claims.email || username || t('a customer', 'einem Kunden')}</b>. {mode === 'look' ? t('View only, changes are not possible.', 'Nur Ansicht, Änderungen sind nicht möglich.') : t('Changes apply to the customer’s account.', 'Änderungen gelten für das Konto des Kunden.')}</span>
            <button type="button" onClick={signOut}>{t('End session', 'Sitzung beenden')}</button>
          </div>
        )}
        {!staff && <Approvals />}
        {page !== '/dashboard/notifications' && <Notices support={staff} service={/^\/dashboard\/(?:odp|games|vps|ds|sftp)\/([\w-]{36})/.exec(page)?.[1]} />}
        <div className="contents" style={asking && !waited ? { visibility: 'hidden' } : undefined}>
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<Page />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </div>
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
