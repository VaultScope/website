import { Suspense, lazy, useEffect, type ComponentType } from 'react';
import { LEGACY_PREFIX_REDIRECTS, LEGACY_REDIRECTS } from './pages/docs/docsNav';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import * as Sentry from '@sentry/react';
import { HelmetProvider } from 'react-helmet-async';
import { Navbar, Footer } from './components/Shared';
import { AtmosphericBackdrop } from './components/AtmosphericBackdrop';
import { ConsentBanner } from './components/ConsentBanner';
import { LanguageProvider, useLanguage } from './i18n';
import { ToastProvider } from './components/Toast';
import { ExplainModeProvider } from './components/HelpTooltip';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initAnalyticsConsent, trackPageView } from './lib/analytics';
import { captureVisit } from './lib/attribution';
import { CHUNK_RELOAD_TRIGGERED_KEY, tryChunkReload } from './lib/chunkReload';

// ─── Eagerly loaded (homepage + primary routes) ───────────────────────────────
import { Home }       from './pages/Home';
import { InfrastructureOverview } from './pages/InfrastructureOverview';
import { Odp }        from './pages/Odp';
import { Contact }    from './pages/Contact';
import { NotFound }   from './pages/NotFound';

// Resilient React.lazy wrapper that retries transient network blips and never resolves with an undefined default export
function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const mod = await factory();
        if (mod && typeof mod === 'object' && 'default' in mod && mod.default) {
          return mod;
        }
        throw new Error('Chunk resolved without a default component export');
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        }
      }
    }
    if (await tryChunkReload(CHUNK_RELOAD_TRIGGERED_KEY)) {
      return new Promise<{ default: T }>(() => {});
    }
    throw lastError instanceof Error ? lastError : new Error('Failed to load page module');
  });
}

// ─── Lazily loaded ───────────────────────────────────────────────────────────
const InfrastructureCloud     = lazyWithRetry(() => import('./pages/InfrastructureCloud').then(m => ({ default: m.InfrastructureCloud })));
const InfrastructureDedicated = lazyWithRetry(() => import('./pages/InfrastructureDedicated').then(m => ({ default: m.InfrastructureDedicated })));
const InfrastructureManaged   = lazyWithRetry(() => import('./pages/InfrastructureManaged').then(m => ({ default: m.InfrastructureManaged })));
const InfrastructureStorage   = lazyWithRetry(() => import('./pages/InfrastructureStorage').then(m => ({ default: m.InfrastructureStorage })));
const InfrastructureGameServers = lazyWithRetry(() => import('./pages/InfrastructureGameServers').then(m => ({ default: m.InfrastructureGameServers })));
const OpenSource   = lazyWithRetry(() => import('./pages/OpenSource').then(m => ({ default: m.OpenSource })));
const About        = lazyWithRetry(() => import('./pages/About').then(m => ({ default: m.About })));
const Team         = lazyWithRetry(() => import('./pages/Team').then(m => ({ default: m.Team })));
const Pegasus      = lazyWithRetry(() => import('./pages/Pegasus').then(m => ({ default: m.Pegasus })));
const Vamos        = lazyWithRetry(() => import('./pages/Vamos').then(m => ({ default: m.Vamos })));
const Camos        = lazyWithRetry(() => import('./pages/Camos').then(m => ({ default: m.Camos })));
const Privacy      = lazyWithRetry(() => import('./pages/Privacy').then(m => ({ default: m.Privacy })));
const Terms        = lazyWithRetry(() => import('./pages/Terms').then(m => ({ default: m.Terms })));
const Imprint      = lazyWithRetry(() => import('./pages/Imprint').then(m => ({ default: m.Imprint })));
const HostingTerms = lazyWithRetry(() => import('./pages/HostingTerms').then(m => ({ default: m.HostingTerms })));
const Cancellation = lazyWithRetry(() => import('./pages/Cancellation').then(m => ({ default: m.Cancellation })));
const Aup          = lazyWithRetry(() => import('./pages/Aup').then(m => ({ default: m.Aup })));
const Dpa          = lazyWithRetry(() => import('./pages/Dpa').then(m => ({ default: m.Dpa })));
const Partners     = lazyWithRetry(() => import('./pages/Partners').then(m => ({ default: m.Partners })));
const PartnersNew  = lazyWithRetry(() => import('./pages/PartnersNew').then(m => ({ default: m.PartnersNew })));
const PressKit     = lazyWithRetry(() => import('./pages/PressKit').then(m => ({ default: m.PressKit })));
const Roadmap      = lazyWithRetry(() => import('./pages/Roadmap').then(m => ({ default: m.Roadmap })));

// ─── Dashboard Routes ────────────────────────────────────────────────────────
const DashboardLayout = lazyWithRetry(() => import('./pages/dashboard/Layout').then(m => ({ default: m.DashboardLayout })));
const DashboardOverview = lazyWithRetry(() => import('./pages/dashboard/Overview').then(m => ({ default: m.DashboardOverview })));
const DashboardOrders = lazyWithRetry(() => import('./pages/dashboard/Orders').then(m => ({ default: m.DashboardOrders })));
const NewService = lazyWithRetry(() => import('./pages/dashboard/NewService').then(m => ({ default: m.NewService })));

const VpsList = lazyWithRetry(() => import('./pages/dashboard/VpsList').then(m => ({ default: m.VpsList })));
const VpsDetail = lazyWithRetry(() => import('./pages/dashboard/VpsDetail').then(m => ({ default: m.VpsDetail })));
const DsList = lazyWithRetry(() => import('./pages/dashboard/DsList').then(m => ({ default: m.DsList })));
const DsDetail = lazyWithRetry(() => import('./pages/dashboard/DsDetail').then(m => ({ default: m.DsDetail })));
const OdpList = lazyWithRetry(() => import('./pages/dashboard/OdpList').then(m => ({ default: m.OdpList })));
const OdpDetail = lazyWithRetry(() => import('./pages/dashboard/OdpDetail').then(m => ({ default: m.OdpDetail })));
const GameServersList = lazyWithRetry(() => import('./pages/dashboard/GameServersList').then(m => ({ default: m.GameServersList })));
const SftpStorage = lazyWithRetry(() => import('./pages/dashboard/SftpStorage').then(m => ({ default: m.default })));

const SupportList = lazyWithRetry(() => import('./pages/dashboard/SupportList').then(m => ({ default: m.SupportList })));
const SupportDetail = lazyWithRetry(() => import('./pages/dashboard/SupportDetail').then(m => ({ default: m.SupportDetail })));
const ApiKeys = lazyWithRetry(() => import('./pages/dashboard/ApiKeys').then(m => ({ default: m.ApiKeys })));
const DashboardCheckout = lazyWithRetry(() => import('./pages/dashboard/Checkout').then(m => ({ default: m.Checkout })));

const ProfileLayout = lazyWithRetry(() => import('./pages/dashboard/profile/Layout').then(m => ({ default: m.ProfileLayout })));
const ProfileAccount = lazyWithRetry(() => import('./pages/dashboard/profile/Account').then(m => ({ default: m.ProfileAccount })));
const OcdLogin = lazyWithRetry(() => import('./pages/dashboard/OcdLogin').then(m => ({ default: m.OcdLogin })));
const DiscordCallback = lazyWithRetry(() => import('./pages/dashboard/Discord').then(m => ({ default: m.DiscordCallback })));
const DiscordLinkStart = lazyWithRetry(() => import('./pages/dashboard/Discord').then(m => ({ default: m.DiscordLinkStart })));
const DiscordLinkRedirect = lazyWithRetry(() => import('./pages/dashboard/Discord').then(m => ({ default: m.DiscordLinkRedirect })));
const ProfileSecurity = lazyWithRetry(() => import('./pages/dashboard/profile/Subpages').then(m => ({ default: m.ProfileSecurity })));
const ProfileBillingPage = lazyWithRetry(() => import('./pages/dashboard/profile/Subpages').then(m => ({ default: m.ProfileBillingPage })));
const ProfilePreferences = lazyWithRetry(() => import('./pages/dashboard/profile/Subpages').then(m => ({ default: m.ProfilePreferences })));
const ProfilePrivacy = lazyWithRetry(() => import('./pages/dashboard/profile/Subpages').then(m => ({ default: m.ProfilePrivacy })));
const ProfileLogs = lazyWithRetry(() => import('./pages/dashboard/profile/Logs').then(m => ({ default: m.ProfileLogs })));

// ─── Resources Routes ────────────────────────────────────────────────────────
const BlogList = lazyWithRetry(() => import('./pages/BlogList').then(m => ({ default: m.BlogList })));
const BlogDetail = lazyWithRetry(() => import('./pages/BlogDetail').then(m => ({ default: m.BlogDetail })));
const GuidesIndex = lazyWithRetry(() => import('./pages/GuidesIndex').then(m => ({ default: m.GuidesIndex })));
const GuideDetail = lazyWithRetry(() => import('./pages/GuideDetail').then(m => ({ default: m.GuideDetail })));
const ForumList = lazyWithRetry(() => import('./pages/ForumList').then(m => ({ default: m.ForumList })));
const ForumCategory = lazyWithRetry(() => import('./pages/ForumCategory').then(m => ({ default: m.ForumCategory })));
const ForumThread = lazyWithRetry(() => import('./pages/ForumThread').then(m => ({ default: m.ForumThread })));

// ─── Report Routes ────────────────────────────────────────────────────────
const ReportLayout = lazyWithRetry(() => import('./pages/report/Layout').then(m => ({ default: m.ReportLayout })));
const ReportAbuse = lazyWithRetry(() => import('./pages/report/Abuse').then(m => ({ default: m.ReportAbuse })));
const ReportDmca = lazyWithRetry(() => import('./pages/report/Dmca').then(m => ({ default: m.ReportDmca })));
const ReportOther = lazyWithRetry(() => import('./pages/report/Other').then(m => ({ default: m.ReportOther })));

// ─── Docs Routes ──────────────────────────────────────────────────────────
const DocsLayout = lazyWithRetry(() => import('./pages/docs/Layout').then(m => ({ default: m.DocsLayout })));
const DocsOverview = lazyWithRetry(() => import('./pages/docs/Overview').then(m => ({ default: m.DocsOverview })));
const LEGACY_DOCS_PATHS = [
  ...Object.keys(LEGACY_REDIRECTS).map((p) => p.replace(/^\/docs\//, '')),
  ...LEGACY_PREFIX_REDIRECTS.map((p) => `${p.prefix.replace(/^\/docs\//, '').replace(/\/$/, '')}/*`),
];
const DocsGettingStartedPage = lazyWithRetry(() => import('./pages/docs/start/StartPages').then(m => ({ default: m.GettingStartedPage })));
const DocsAccountPage = lazyWithRetry(() => import('./pages/docs/start/StartPages').then(m => ({ default: m.AccountPage })));
const DocsSecurityPage = lazyWithRetry(() => import('./pages/docs/start/StartPages').then(m => ({ default: m.SecurityPage })));
const DocsChooseServicePage = lazyWithRetry(() => import('./pages/docs/start/StartPages').then(m => ({ default: m.ChooseServicePage })));
const DocsFirstOrderPage = lazyWithRetry(() => import('./pages/docs/start/StartPages').then(m => ({ default: m.FirstOrderPage })));
const DocsOcdOverviewPage = lazyWithRetry(() => import('./pages/docs/ocd/OcdPages').then(m => ({ default: m.OcdOverviewPage })));
const DocsOcdDeployPage = lazyWithRetry(() => import('./pages/docs/ocd/OcdPages').then(m => ({ default: m.OcdDeployPage })));
const DocsOcdManagePage = lazyWithRetry(() => import('./pages/docs/ocd/OcdPages').then(m => ({ default: m.OcdManagePage })));
const DocsOcdDomainsPage = lazyWithRetry(() => import('./pages/docs/ocd/OcdPages').then(m => ({ default: m.OcdDomainsPage })));
const DocsOcdPanelPage = lazyWithRetry(() => import('./pages/docs/games/GamePages').then(m => ({ default: m.OcdPanelPage })));
const DocsGameServersPage = lazyWithRetry(() => import('./pages/docs/games/GamePages').then(m => ({ default: m.GameServersOverviewPage })));
const DocsGameServersManagePage = lazyWithRetry(() => import('./pages/docs/games/GamePages').then(m => ({ default: m.GameServersManagePage })));
const DocsOcdDatabasesPage = lazyWithRetry(() => import('./pages/docs/ocd/OcdPages').then(m => ({ default: m.OcdDatabasesPage })));
const DocsOcdOwnServerPage = lazyWithRetry(() => import('./pages/docs/ocd/OcdPages').then(m => ({ default: m.OcdOwnServerPage })));
const DocsStoragePage = lazyWithRetry(() => import('./pages/docs/infra/InfraPages').then(m => ({ default: m.StoragePage })));
const DocsBackupsPage = lazyWithRetry(() => import('./pages/docs/infra/InfraPages').then(m => ({ default: m.BackupsPage })));
const DocsDedicatedPage = lazyWithRetry(() => import('./pages/docs/infra/InfraPages').then(m => ({ default: m.DedicatedPage })));
const DocsDedicatedMaintenancePage = lazyWithRetry(() => import('./pages/docs/infra/InfraPages').then(m => ({ default: m.DedicatedMaintenancePage })));
const DocsVpsPage = lazyWithRetry(() => import('./pages/docs/infra/InfraPages').then(m => ({ default: m.VpsPage })));
const DocsBillingPage = lazyWithRetry(() => import('./pages/docs/account/AccountPages').then(m => ({ default: m.BillingPage })));
const DocsSupportPage = lazyWithRetry(() => import('./pages/docs/account/AccountPages').then(m => ({ default: m.SupportPage })));
const DocsTroubleshootingPage = lazyWithRetry(() => import('./pages/docs/account/AccountPages').then(m => ({ default: m.TroubleshootingPage })));
const DocsApiOverviewPage = lazyWithRetry(() => import('./pages/docs/api/ApiPages').then(m => ({ default: m.ApiOverviewPage })));
const DocsApiKeysPage = lazyWithRetry(() => import('./pages/docs/api/ApiPages').then(m => ({ default: m.ApiKeysPage })));
const DocsApiPermissionsPage = lazyWithRetry(() => import('./pages/docs/api/ApiPages').then(m => ({ default: m.ApiPermissionsPage })));
const DocsApiOrdersPage = lazyWithRetry(() => import('./pages/docs/api/ApiPages').then(m => ({ default: m.ApiOrdersPage })));
const DocsApiReferencePage = lazyWithRetry(() => import('./pages/docs/api/ApiPages').then(m => ({ default: m.ApiReferencePage })));
const DocsApiErrorsPage = lazyWithRetry(() => import('./pages/docs/api/ApiPages').then(m => ({ default: m.ApiErrorsPage })));
const DocsMcpOverviewPage = lazyWithRetry(() => import('./pages/docs/mcp/McpPages').then(m => ({ default: m.McpOverviewPage })));
const DocsMcpConnectPage = lazyWithRetry(() => import('./pages/docs/mcp/McpPages').then(m => ({ default: m.McpConnectPage })));
const DocsMcpToolsPage = lazyWithRetry(() => import('./pages/docs/mcp/McpPages').then(m => ({ default: m.McpToolsPage })));
const DocsMcpResourcesPage = lazyWithRetry(() => import('./pages/docs/mcp/McpPages').then(m => ({ default: m.McpResourcesPage })));
const DocsMcpSecurityPage = lazyWithRetry(() => import('./pages/docs/mcp/McpPages').then(m => ({ default: m.McpSecurityPage })));
const DocsMcpExamplesPage = lazyWithRetry(() => import('./pages/docs/mcp/McpPages').then(m => ({ default: m.McpExamplesPage })));
const LegacyDocsRedirect = lazyWithRetry(() => import('./pages/docs/components/DocPage').then(m => ({ default: m.LegacyDocsRedirect })));

// ─── Registration ────────────────────────────────────────────────────────────
const Register = lazyWithRetry(() => import('./pages/Register').then(m => ({ default: m.Register })));
const Login = lazyWithRetry(() => import('./pages/Login').then(m => ({ default: m.Login })));
const VerifyEmail = lazyWithRetry(() => import('./pages/VerifyEmail').then(m => ({ default: m.VerifyEmail })));
const ResetPassword = lazyWithRetry(() => import('./pages/ResetPassword').then(m => ({ default: m.ResetPassword })));
const PartnerLanding = lazyWithRetry(() => import('./pages/PartnerLanding').then(m => ({ default: m.PartnerLanding })));
const LiquidGlassLab = lazyWithRetry(() => import('./pages/LiquidGlassLab').then(m => ({ default: m.LiquidGlassLab })));

// ─── Route definitions ───────────────────────────────────────────────────────

interface RouteConfig {
  path: string;
  element: React.ReactNode;
  children?: RouteConfig[];
}

const PAGE_ROUTES: RouteConfig[] = [
  { path: '/', element: <Home /> },
  { path: '/infrastructure', element: <InfrastructureOverview /> },
  { path: '/infrastructure/cloud', element: <InfrastructureCloud /> },
  { path: '/infrastructure/dedicated', element: <InfrastructureDedicated /> },
  { path: '/infrastructure/managed', element: <InfrastructureManaged /> },
  { path: '/infrastructure/storage', element: <InfrastructureStorage /> },
  { path: '/infrastructure/gameservers', element: <InfrastructureGameServers /> },
  { path: '/deploy', element: <Odp /> },
  { path: '/glass-lab', element: <LiquidGlassLab /> },
  { 
    path: '/dashboard', 
    element: (
      <DashboardLayout />
    ),
    children: [
      { path: '', element: <DashboardOverview /> },
      { path: 'orders', element: <DashboardOrders /> },
      { path: 'new', element: <NewService /> },
      { path: 'vps', element: <VpsList /> },
      { path: 'vps/:id', element: <VpsDetail /> },
      { path: 'ds', element: <DsList /> },
      { path: 'ds/:id', element: <DsDetail /> },
      { path: 'odp', element: <OdpList /> },
      { path: 'odp/:id', element: <OdpDetail /> },
      // Game servers run on the OCD engine; their page is the OCD detail page in game mode.
      { path: 'games', element: <GameServersList /> },
      { path: 'games/:id', element: <OdpDetail /> },
      { path: 'sftp', element: <SftpStorage /> },
      { path: 'support', element: <SupportList /> },
      { path: 'support/:id', element: <SupportDetail /> },
      { path: 'api', element: <ApiKeys /> },
      { path: 'checkout/:id', element: <DashboardCheckout /> },
      { path: 'discord/callback', element: <DiscordCallback /> },
      { path: 'ocd-login', element: <OcdLogin /> },
      { path: 'discord/link', element: <DiscordLinkStart /> },
      { 
        path: 'profile', 
        element: <ProfileLayout />,
        children: [
          { path: '', element: <ProfileAccount /> },
          { path: 'account', element: <ProfileAccount /> },
          { path: 'mfa', element: <ProfileSecurity /> },
          { path: 'security', element: <ProfileSecurity /> },
          { path: 'billing', element: <ProfileBillingPage /> },
          { path: 'preferences', element: <ProfilePreferences /> },
          { path: 'privacy', element: <ProfilePrivacy /> },
          { path: 'activity', element: <ProfileLogs /> },
          { path: 'logs', element: <ProfileLogs /> },
        ]
      },
    ]
  },
  { path: '/software', element: <Navigate to="/software/pegasus" replace /> },
  { path: '/software/pegasus', element: <Pegasus /> },
  { path: '/software/vamos', element: <Vamos /> },
  { path: '/software/camos', element: <Camos /> },
  { path: '/company', element: <Navigate to="/company/about" replace /> },
  { path: '/company/about', element: <About /> },
  { path: '/company/team', element: <Team /> },
  { path: '/company/open-source', element: <OpenSource /> },
  { path: '/company/contact', element: <Contact /> },
  { path: '/company/roadmap', element: <Roadmap /> },
  { path: '/roadmap', element: <Roadmap /> },
  { path: '/company/partners', element: <Partners /> },
  { path: '/company/partners/new', element: <PartnersNew /> },
  { path: '/company/press-kit', element: <PressKit /> },
  { path: '/company/partners/:partner', element: <PartnerLanding /> },
  { path: '/partners/:partner', element: <PartnerLanding /> },
  { path: '/resources', element: <Navigate to="/resources/blog" replace /> },
  { path: '/resources/blog', element: <BlogList /> },
  { path: '/resources/blog/:slug', element: <BlogDetail /> },
  { path: '/blog', element: <BlogList /> },
  { path: '/blog/:slug', element: <BlogDetail /> },
  { path: '/guides', element: <GuidesIndex /> },
  { path: '/guides/:slug', element: <GuideDetail /> },

  { path: '/resources/forum', element: <ForumList /> },
  { path: '/resources/forum/:category', element: <ForumCategory /> },
  { path: '/resources/forum/:category/:threadId', element: <ForumThread /> },
  { 
    path: '/report', 
    element: <ReportLayout />,
    children: [
      { path: '', element: <Navigate to="/report/abuse" replace /> },
      { path: 'abuse', element: <ReportAbuse /> },
      { path: 'dmca', element: <ReportDmca /> },
      { path: 'other', element: <ReportOther /> },
    ]
  },
  { 
    path: '/docs', 
    element: <DocsLayout />,
    children: [
      { path: '', element: <DocsOverview /> },
      { path: 'getting-started', element: <DocsGettingStartedPage /> },
      { path: 'getting-started/account', element: <DocsAccountPage /> },
      { path: 'getting-started/security', element: <DocsSecurityPage /> },
      { path: 'getting-started/choose-service', element: <DocsChooseServicePage /> },
      { path: 'getting-started/first-order', element: <DocsFirstOrderPage /> },
      { path: 'ocd', element: <DocsOcdOverviewPage /> },
      { path: 'ocd/deploy', element: <DocsOcdDeployPage /> },
      { path: 'ocd/manage', element: <DocsOcdManagePage /> },
      { path: 'ocd/domains', element: <DocsOcdDomainsPage /> },
      { path: 'ocd/databases', element: <DocsOcdDatabasesPage /> },
      { path: 'ocd/panel', element: <DocsOcdPanelPage /> },
      { path: 'game-servers', element: <DocsGameServersPage /> },
      { path: 'game-servers/manage', element: <DocsGameServersManagePage /> },
      { path: 'ocd/own-server', element: <DocsOcdOwnServerPage /> },
      { path: 'storage', element: <DocsStoragePage /> },
      { path: 'storage/backups', element: <DocsBackupsPage /> },
      { path: 'dedicated', element: <DocsDedicatedPage /> },
      { path: 'dedicated/maintenance', element: <DocsDedicatedMaintenancePage /> },
      { path: 'vps', element: <DocsVpsPage /> },
      { path: 'billing', element: <DocsBillingPage /> },
      { path: 'support', element: <DocsSupportPage /> },
      { path: 'troubleshooting', element: <DocsTroubleshootingPage /> },
      { path: 'api', element: <DocsApiOverviewPage /> },
      { path: 'api/keys', element: <DocsApiKeysPage /> },
      { path: 'api/permissions', element: <DocsApiPermissionsPage /> },
      { path: 'api/orders', element: <DocsApiOrdersPage /> },
      { path: 'api/reference', element: <DocsApiReferencePage /> },
      { path: 'api/errors', element: <DocsApiErrorsPage /> },
      { path: 'mcp', element: <DocsMcpOverviewPage /> },
      { path: 'mcp/connect', element: <DocsMcpConnectPage /> },
      { path: 'mcp/tools', element: <DocsMcpToolsPage /> },
      { path: 'mcp/resources-prompts', element: <DocsMcpResourcesPage /> },
      { path: 'mcp/security', element: <DocsMcpSecurityPage /> },
      { path: 'mcp/examples', element: <DocsMcpExamplesPage /> },
      // Removed or moved pages (old guides, former internal systems docs) redirect to their new home.
      ...LEGACY_DOCS_PATHS.map((p) => ({ path: p, element: <LegacyDocsRedirect /> })),
    ]
  },
  { path: '/register', element: <Register /> },
  { path: '/login', element: <Login /> },
  { path: '/verify-email', element: <VerifyEmail /> },
  { path: '/reset-password', element: <ResetPassword /> },
  { path: '/ps/:partner', element: <PartnerLanding /> },
  { path: '/profile', element: <Navigate to="/dashboard/profile" replace /> },
  { path: '/discord/link', element: <DiscordLinkRedirect /> },
  { path: '/legal', element: <Navigate to="/legal/privacy" replace /> },
  { path: '/legal/privacy', element: <Privacy /> },
  { path: '/legal/terms', element: <Terms /> },
  { path: '/legal/imprint', element: <Imprint /> },
  { path: '/legal/hosting-terms', element: <HostingTerms /> },
  { path: '/legal/cancellation', element: <Cancellation /> },
  { path: '/legal/aup', element: <Aup /> },
  { path: '/legal/dpa', element: <Dpa /> },
];

const REDIRECT_ROUTES: RouteConfig[] = [
  { path: '/hosting', element: <Navigate to="/infrastructure" replace /> },
  { path: '/de/hosting', element: <Navigate to="/de/infrastructure" replace /> },
  { path: '/storage', element: <Navigate to="/infrastructure/storage" replace /> },
  { path: '/de/storage', element: <Navigate to="/de/infrastructure/storage" replace /> },
  { path: '/sftp', element: <Navigate to="/infrastructure/storage" replace /> },
  { path: '/gameservers', element: <Navigate to="/infrastructure/gameservers" replace /> },
  { path: '/de/gameservers', element: <Navigate to="/de/infrastructure/gameservers" replace /> },
  { path: '/infrastructure/game-servers', element: <Navigate to="/infrastructure/gameservers" replace /> },
  { path: '/de/infrastructure/game-servers', element: <Navigate to="/de/infrastructure/gameservers" replace /> },
  { path: '/de/sftp', element: <Navigate to="/de/infrastructure/storage" replace /> },
  { path: '/cloud', element: <Navigate to="/infrastructure/cloud" replace /> },
  { path: '/de/cloud', element: <Navigate to="/de/infrastructure/cloud" replace /> },
  { path: '/dedicated', element: <Navigate to="/infrastructure/dedicated" replace /> },
  { path: '/de/dedicated', element: <Navigate to="/de/infrastructure/dedicated" replace /> },
  { path: '/managed', element: <Navigate to="/infrastructure/managed" replace /> },
  { path: '/de/managed', element: <Navigate to="/de/infrastructure/managed" replace /> },
  { path: '/odp', element: <Navigate to="/deploy" replace /> },
  { path: '/de/odp', element: <Navigate to="/de/deploy" replace /> },
  { path: '/infrastructure/odp', element: <Navigate to="/deploy" replace /> },
  { path: '/de/infrastructure/odp', element: <Navigate to="/de/deploy" replace /> },
  { path: '/pegasus', element: <Navigate to="/software/pegasus" replace /> },
  { path: '/about', element: <Navigate to="/company/about" replace /> },
  { path: '/team', element: <Navigate to="/company/team" replace /> },
  { path: '/open-source', element: <Navigate to="/company/open-source" replace /> },
  { path: '/contact', element: <Navigate to="/company/contact" replace /> },
  { path: '/partners', element: <Navigate to="/company/partners" replace /> },
  { path: '/press-kit', element: <Navigate to="/company/press-kit" replace /> },
  { path: '/de/press-kit', element: <Navigate to="/de/company/press-kit" replace /> },
  { path: '/press', element: <Navigate to="/company/press-kit" replace /> },
  { path: '/de/press', element: <Navigate to="/de/company/press-kit" replace /> },
  { path: '/brand', element: <Navigate to="/company/press-kit" replace /> },
  { path: '/de/brand', element: <Navigate to="/de/company/press-kit" replace /> },
  { path: '/principles', element: <Navigate to="/company/about" replace /> },
  { path: '/projects', element: <Navigate to="/company/open-source" replace /> },
  { path: '/privacy', element: <Navigate to="/legal/privacy" replace /> },
  { path: '/terms', element: <Navigate to="/legal/terms" replace /> },
  { path: '/imprint', element: <Navigate to="/legal/imprint" replace /> },
  { path: '/hosting-terms', element: <Navigate to="/legal/hosting-terms" replace /> },
  { path: '/blog', element: <Navigate to="/resources/blog" replace /> },
  { path: '/cancellation', element: <Navigate to="/legal/cancellation" replace /> },
  { path: '/aup', element: <Navigate to="/legal/aup" replace /> },
  { path: '/dpa', element: <Navigate to="/legal/dpa" replace /> },
];

function renderRoutes(prefix: string, routes: RouteConfig[] = PAGE_ROUTES) {
  return routes.map(({ path, element, children }) => (
    <Route
      key={`${prefix}${path}`}
      path={prefix + (path === '/' && prefix ? '' : path)}
      element={element}
    >
      {children && renderRoutes('', children)}
    </Route>
  ));
}


const SentryRoutes = Sentry.wrapReactRouterRouting(Routes);

function AppContent() {
  const location = useLocation();
  const { t } = useLanguage();
  const isDashboard = location.pathname.includes('/dashboard');

  useEffect(() => {
    initAnalyticsConsent();
    captureVisit();
  }, []);

  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location.pathname, location.search]);

  const isAuth = /^(\/de)?\/(login|register|verify-email|reset-password)(\/|$)/.test(location.pathname);

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col text-[var(--fg)] font-sans relative">
      {!isDashboard && !isAuth && <AtmosphericBackdrop variant="storefront" />}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[999] focus:px-4 focus:py-2 focus:bg-foreground focus:text-background focus:text-sm focus:font-medium"
      >
        {t.common.skipToContent}
      </a>
      {!isDashboard && <Navbar />}
      <main
        id="main-content"
        className="relative z-10 flex-1 flex flex-col w-full"
      >
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={
            <div className="flex-1 flex items-center justify-center min-h-[40vh] p-8">
              <div className="flex flex-col items-center gap-3 text-[var(--fg-secondary)]">
                <div className="w-5 h-5 border border-[var(--line-strong)] border-t-[var(--fg)] rounded-full animate-spin" />
                <span className="text-xs text-[var(--fg-secondary)]">{t.common.loading}</span>
              </div>
            </div>
          }>
            <SentryRoutes>
              {/* ─── German locale routes (/de/...) ─────────────────── */}
              {renderRoutes('/de')}

              {/* ─── Default (English) routes ───────────────────────── */}
              {renderRoutes('')}

              {/* ─── Redirects (old routes → new routes) ────────────── */}
              {REDIRECT_ROUTES.map(({ path, element }) => (
                <Route key={path} path={path} element={element} />
              ))}

              {/* ─── Auth ───────────────────────────────────────────── */}
              <Route path="/login" element={<Login />} />

              {/* ─── 404 ────────────────────────────────────────────── */}
              <Route path="*" element={<NotFound />} />
            </SentryRoutes>
          </Suspense>
        </ErrorBoundary>
      </main>
      {!isDashboard && !isAuth && <Footer />}
      <ConsentBanner />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <HelmetProvider>
        <ToastProvider>
          <LanguageProvider>
            <ExplainModeProvider>
              <AppContent />
            </ExplainModeProvider>
          </LanguageProvider>
        </ToastProvider>
      </HelmetProvider>
    </BrowserRouter>
  );
}
