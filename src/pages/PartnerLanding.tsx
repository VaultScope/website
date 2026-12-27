import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageHero } from '../components/Shared';
import { Btn, Field, Missing } from '../components/site';
import { FormError } from '../components/site/AuthPage';
import { useLanguage } from '../i18n';
import { api } from '../lib/api';
import { isAuthenticated } from '../lib/auth';
import { SeoHead } from '../components/SeoHead';

const API_BASE =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'vaultscope.de' ||
    window.location.hostname.endsWith('.vaultscope.de'))
    ? '/api'
    : import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface PartnerInfo {
  id: string;
  slug: string;
  name: string;
  headline?: string | null;
  description?: string | null;
  badge_text?: string | null;
  trial_days?: number | null;
  trial_quota_gb?: number | null;
  quota_gb?: number | null;
  limit_one_per_user?: boolean | null;
  ocd_egg_uuid?: string | null;
  ocd_template_slug?: string | null;
  addon_grant_type?: string | null;
  addon_grant_months?: number | null;
}

interface ProductInfo {
  id: string;
  name: string;
  slug: string;
  category: string;
  provider: string;
  target: string;
  specs: Record<string, any>;
  price: string | number;
  billing_cycle: string;
  trial_days?: number | null;
  trial_quota_gb?: number | null;
  quota_gb?: number | null;
  service_form_id?: string | null;
}

interface PartnerPayload {
  partner: PartnerInfo;
  product: ProductInfo;
}

function getBillingPeriodLabel(cycle: string | undefined, isDe: boolean): string {
  switch ((cycle || 'monthly').toLowerCase()) {
    case 'quarterly':
      return isDe ? '/ Quartal' : '/ quarter';
    case 'semi_annually':
    case 'semiannually':
      return isDe ? '/ 6 Monate' : '/ 6 mos';
    case 'yearly':
    case 'annually':
      return isDe ? '/ Jahr' : '/ year';
    case 'one_time':
    case 'onetime':
      return isDe ? 'einmalig' : 'one-time';
    default:
      return isDe ? '/ Monat' : '/ mo';
  }
}

function formatPostTrialTaxNote(
  exempt: boolean,
  taxRatePercent: number,
  netPrice: number,
  isDe: boolean,
): string {
  if (exempt || taxRatePercent <= 0) {
    return isDe ? 'gem. § 19 UStG (keine USt.)' : 'VAT-exempt per § 19 UStG';
  }
  return isDe
    ? `inkl. ${taxRatePercent}% MwSt. (€${netPrice.toFixed(2)} netto)`
    : `incl. ${taxRatePercent}% VAT (€${netPrice.toFixed(2)} net)`;
}

/** Net monthly price of the account-wide Domain Add-On (matches the API's `resolve_addon_pricing`). */
const DOMAIN_ADDON_NET_EUR = 1.99;

const IGNORED_SPEC_KEYS = new Set([
  'detail',
  'cpu_cores',
  'ram_mb',
  'disk_gb',
  'storage_gb',
  'tier_key',
  'egg_id',
  'description',
  'desc',
  'trial_days',
  'trial_quota_gb',
  'quota_gb',
]);

const SPEC_PRIORITY_ORDER = [
  'cpu',
  'vcpu',
  'ram',
  'memory',
  'disk',
  'storage',
  'traffic',
  'bandwidth',
  'uplink',
  'location',
  'runtime',
  'subdomains',
  'backups',
];

function stripHtmlTags(raw: unknown): string {
  return String(raw ?? '')
    .replace(/<br\s*\/?>/gi, ' · ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSpecLabel(key: string, isDe: boolean): string {
  switch (key) {
    case 'cpu':
    case 'vcpu':
      return isDe ? 'Rechenleistung' : 'Compute';
    case 'ram':
    case 'memory':
      return isDe ? 'Arbeitsspeicher' : 'Memory';
    case 'disk':
    case 'storage':
      return isDe ? 'Speicherplatz' : 'Storage';
    case 'traffic':
    case 'bandwidth':
      return isDe ? 'Datenvolumen' : 'Traffic';
    case 'uplink':
      return isDe ? 'Netzanbindung' : 'Network Uplink';
    case 'location':
      return isDe ? 'Standort' : 'Location';
    case 'runtime':
      return isDe ? 'Plattform' : 'Runtime';
    case 'subdomains':
      return isDe ? 'Inkludierte Domains' : 'Included Domains';
    case 'backups':
      return isDe ? 'Datensicherung' : 'Backups';
    case 'connections':
      return isDe ? 'Verbindungen' : 'Connections';
    case 'protocols':
      return isDe ? 'Protokolle' : 'Protocols';
    case 'snapshots':
      return 'Snapshots';
    default:
      return key.replace(/_/g, ' ');
  }
}

function buildCleanDisplaySpecs(
  rawSpecs: Record<string, any>,
  partner: PartnerInfo,
  isDe: boolean,
): Array<{ key: string; label: string; value: string }> {
  const entries: Array<{ key: string; label: string; value: string }> = [];

  if (partner.ocd_template_slug) {
    entries.push({
      key: 'ocd_template',
      label: isDe ? 'Vorkonfigurierte App' : 'Pre-configured App',
      value: partner.ocd_template_slug,
    });
  }

  if (partner.addon_grant_type === 'ocd_domain' && partner.addon_grant_months) {
    const m = partner.addon_grant_months;
    entries.push({
      key: 'addon_grant',
      label: isDe ? 'Gratis Add-On' : 'Free Add-On',
      value: isDe
        ? `Domain-Add-On (+5 Subdomains, eigene Domains) für bis zu ${m} ${m === 1 ? 'Monat' : 'Monate'}, endet spätestens mit dem Löschen der Instanz`
        : `Domain Add-On (+5 subdomains, custom domains) for up to ${m} ${m === 1 ? 'month' : 'months'}, ends when the instance is deleted`,
    });
  }

  const seenKeys = new Set<string>();
  const addKey = (k: string) => {
    const lower = k.toLowerCase();
    if (IGNORED_SPEC_KEYS.has(lower) || seenKeys.has(lower)) return;
    const rawVal = rawSpecs[k];
    if (rawVal === null || rawVal === undefined || typeof rawVal === 'object') return;
    const cleanVal = stripHtmlTags(rawVal);
    if (!cleanVal || cleanVal === '—') return;
    seenKeys.add(lower);
    entries.push({ key: k, label: getSpecLabel(lower, isDe), value: cleanVal });
  };

  for (const preferred of SPEC_PRIORITY_ORDER) {
    const matched = Object.keys(rawSpecs).find((k) => k.toLowerCase() === preferred);
    if (matched) addKey(matched);
  }
  for (const remaining of Object.keys(rawSpecs).sort()) {
    addKey(remaining);
  }

  return entries;
}

export function PartnerLanding({ defaultPartnerSlug }: { defaultPartnerSlug?: string } = {}) {
  const { partner: routeSlug } = useParams<{ partner: string }>();
  const slug = routeSlug || defaultPartnerSlug;
  const { locale } = useLanguage();
  const isDe = locale === 'de';

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PartnerPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [hostname, setHostname] = useState('');
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [alreadyClaimedTrial, setAlreadyClaimedTrial] = useState(false);
  const [taxRatePercent, setTaxRatePercent] = useState<number>(0);
  const [smallBusinessExempt, setSmallBusinessExempt] = useState<boolean>(true);

  const isAuth = isAuthenticated();

  useEffect(() => {
    if (isAuth) {
      api.get<any[]>('/storefront/services')
        .then(services => {
          if (Array.isArray(services) && services.some(s => s.is_trial)) {
            setAlreadyClaimedTrial(true);
          }
        })
        .catch(() => {});
    }
  }, [isAuth]);

  useEffect(() => {
    if (!slug) {
      setError('No partner specified.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    Promise.all([
      fetch(`${API_BASE}/storefront/ps/${encodeURIComponent(slug)}`).then(async res => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'Partner promotion not found or expired.');
        }
        return res.json();
      }),
      fetch(`${API_BASE}/storefront/config`)
        .then(async res => (res.ok ? res.json() : null))
        .catch(() => null),
    ])
      .then(([res, cfg]: [PartnerPayload, any]) => {
        if (cfg && typeof cfg === 'object' && ('tax_rate_percent' in cfg || 'small_business_exempt' in cfg)) {
          const parsedRate = Number(cfg.tax_rate_percent ?? 0);
          const safeRate = Number.isFinite(parsedRate) && parsedRate >= 0 ? parsedRate : 0;
          const exempt =
            typeof cfg.small_business_exempt === 'boolean'
              ? cfg.small_business_exempt
              : cfg.tax_mode === 'small_business' || safeRate <= 0;
          setSmallBusinessExempt(exempt);
          setTaxRatePercent(exempt ? 0 : safeRate);
        } else {
          setSmallBusinessExempt(true);
          setTaxRatePercent(0);
        }
        setData(res);
        setHostname(`${res.partner.slug}-node`);
        document.title = `${res.partner.name} × VaultScope | Exclusive Trial`;
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  }, [slug]);

  const handleOrderTrial = async () => {
    if (!data) return;
    setOrdering(true);
    setOrderError(null);

    try {
      const lockedConfig =
        data.partner.ocd_template_slug || data.partner.ocd_egg_uuid
          ? {
              ...(data.partner.ocd_template_slug ? { app_slug: data.partner.ocd_template_slug } : {}),
              ...(data.partner.ocd_egg_uuid ? { pelican_egg_uuid: data.partner.ocd_egg_uuid } : {}),
            }
          : undefined;
      await api.post('/storefront/orders', {
        product_id: data.product.id,
        hostname: data.product.service_form_id && hostname.trim() ? hostname.trim() : undefined,
        partner_slug: data.partner.slug,
        ...(lockedConfig ? { config: lockedConfig } : {}),
      });

      setOrderSuccess(true);
    } catch (err: any) {
      setOrderError(err?.message || 'Failed to activate trial service. Please try again.');
    } finally {
      setOrdering(false);
    }
  };

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : `/ps/${slug}`;

  if (loading) {
    return <Missing title={isDe ? 'Partner-Aktion wird geladen …' : 'Loading partner offer…'} />;
  }

  if (error || !data) {
    return (
      <Missing
        title={isDe ? 'Partner-Angebot nicht gefunden' : 'Partner offer not found'}
        text={error || (isDe ? 'Diese Partner-Aktion existiert nicht oder ist abgelaufen.' : 'This partner promotion does not exist or has expired.')}
      >
        <Btn href="/company/partners/">{isDe ? 'Partner ansehen' : 'View partners'}</Btn>
        <Btn soft href="/infrastructure/overview/">{isDe ? 'Alle Produkte' : 'All products'}</Btn>
      </Missing>
    );
  }

  const { partner, product } = data;
  const trialDays = partner.trial_days || product.trial_days || 14;
  const parsedPrice = typeof product.price === 'string' ? parseFloat(product.price) : Number(product.price);
  const priceNum = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0;
  const monthlyPriceVat = (priceNum * (1 + (smallBusinessExempt ? 0 : taxRatePercent) / 100)).toFixed(2);
  const billingLabel = getBillingPeriodLabel(product.billing_cycle, isDe);
  const taxNote = formatPostTrialTaxNote(smallBusinessExempt, taxRatePercent, priceNum, isDe);
  const specs = (product.specs || {}) as Record<string, any>;
  const displaySpecs = buildCleanDisplaySpecs(specs, partner, isDe);
  const formattedPostTrialPrice = `€${monthlyPriceVat} ${billingLabel}`;
  // A bundled add-on is free only for its granted months; show what the whole package is worth.
  const grantMonths =
    partner.addon_grant_type === 'ocd_domain' && partner.addon_grant_months ? partner.addon_grant_months : 0;
  const hasAddonGrant = grantMonths > 0;
  const effectiveTaxRate = smallBusinessExempt ? 0 : taxRatePercent;
  const addonPriceVat = (DOMAIN_ADDON_NET_EUR * (1 + effectiveTaxRate / 100)).toFixed(2);
  const fullPriceVat = (Number(monthlyPriceVat) + Number(addonPriceVat)).toFixed(2);
  const grantMonthsLabel = isDe
    ? `${grantMonths} ${grantMonths === 1 ? 'Monat' : 'Monate'}`
    : `${grantMonths} ${grantMonths === 1 ? 'month' : 'months'}`;
  const isStorageProduct =
    (product.category || '').toLowerCase().includes('storage') ||
    (product.category || '').toLowerCase().includes('sftp') ||
    product.provider === 'sftpgo';
  const hasCustomConfig = Boolean(product.service_form_id);
  const fallbackOfferSummary =
    priceNum > 0
      ? isDe
        ? `€0.00 für ${trialDays} Tage testen, danach regulär €${monthlyPriceVat} ${billingLabel} (${taxNote}). Jederzeit vor Ablauf mit 1 Klick kündbar.`
        : `€0.00 during the ${trialDays}-day trial, then regular €${monthlyPriceVat} ${billingLabel} (${taxNote}). Cancel anytime in 1 click before renewal.`
      : isDe
        ? `Kostenloser ${trialDays}-Tage-Test über ${partner.name}.`
        : `Claim your free ${trialDays}-day trial sponsored by ${partner.name}.`;

  const seo = (
    <SeoHead
      title={`${partner.name} × VaultScope — Exclusive Partner Offer`}
      description={partner.description || partner.headline || fallbackOfferSummary}
      path={`/ps/${partner.slug}`}
    />
  );

  if (orderSuccess) {
    return (
      <>
        {seo}
        <Missing
          title={isDe ? 'Testversion aktiviert' : 'Trial activated'}
          text={
            isDe
              ? `${product.name} wird jetzt automatisch bereitgestellt. Status und Zugangsdaten finden Sie im Dashboard.`
              : `${product.name} is being provisioned automatically. You find its status and access details in your dashboard.`
          }
        >
          <Btn href={isStorageProduct ? '/dashboard/sftp' : '/dashboard/vps'}>{isDe ? 'Zum Dashboard' : 'Open dashboard'}</Btn>
          <Btn soft href="/dashboard">{isDe ? 'Übersicht' : 'Overview'}</Btn>
        </Missing>
      </>
    );
  }

  const specRows = displaySpecs.length
    ? displaySpecs
    : [
        { key: 'category', label: isDe ? 'Kategorie' : 'Category', value: product.category },
        { key: 'billing', label: isDe ? 'Abrechnung' : 'Billing cycle', value: product.billing_cycle || 'monthly' },
      ];

  return (
    <>
      {seo}
      <PageHero
        title={
          partner.headline ||
          (isDe ? `Kostenloser ${trialDays}-Tage-Test für ${partner.name}-Kunden` : `${trialDays}-Day Free Cloud Trial for ${partner.name} Community`)
        }
        description={
          partner.description ||
          (isDe
            ? `Testen Sie Cloud-Infrastruktur ${trialDays} Tage kostenlos. Keine Vorauszahlung, vor Ablauf jederzeit kündbar.`
            : `Try cloud infrastructure free for ${trialDays} days. Nothing to pay upfront, cancel any time before renewal.`)
        }
      >
        <p className="s-tag w-fit">
          VaultScope × {partner.name}
          {partner.badge_text ? `, ${partner.badge_text}` : ''}
        </p>
        {priceNum > 0 && (
          <p className="s-dim mt-4">
            <strong className="block text-[var(--fg)] font-semibold">{isDe ? `€0.00 für ${trialDays} Tage` : `€0.00 for ${trialDays} days`}</strong>
            <span className="block">{isDe ? `Danach regulär €${monthlyPriceVat} ${billingLabel}` : `After trial: €${monthlyPriceVat} ${billingLabel}`}</span>
            <span className="block">{taxNote}</span>
            {hasAddonGrant && (
              <span className="block">
                {isDe
                  ? `Dazu Domain-Add-On (€${addonPriceVat} / Monat) ${grantMonthsLabel} gratis`
                  : `Plus Domain Add-On (€${addonPriceVat} / mo) free for ${grantMonthsLabel}`}
              </span>
            )}
          </p>
        )}
      </PageHero>

      <section className="s-sec">
        <div className="vs-container grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-x-14 gap-y-8 items-start">
          <div className="grid gap-8">
            <div>
              <h2 className="s-h2">{product.name}</h2>
              <p className="s-dim mt-1">{isDe ? `${trialDays}-Tage-Testphase` : `${trialDays}-Day Free Trial`}</p>
              <dl className="s-defs mt-6">
                {specRows.map((item) => (
                  <div key={item.key}>
                    <dt>{item.label}</dt>
                    <dd className="break-words">{item.value}</dd>
                  </div>
                ))}
                {isStorageProduct && (
                  <>
                    <div>
                      <dt>{isDe ? `Speicherplatz in den ${trialDays} Testtagen` : `Storage during the ${trialDays}-day trial`}</dt>
                      <dd>{partner.trial_quota_gb || 25} GB</dd>
                    </div>
                    <div>
                      <dt>{isDe ? 'Danach automatisch erweitert auf' : 'Upgraded automatically afterwards to'}</dt>
                      <dd>{product.quota_gb || 150} GB</dd>
                    </div>
                  </>
                )}
              </dl>
            </div>

            {priceNum > 0 ? (
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div className="s-panel">
                  <h3 className="s-dim">{isDe ? `Während ${trialDays}-Tage-Test` : `During ${trialDays}-day trial period`}</h3>
                  <p className="flex items-baseline gap-2.5 mt-1">
                    <span className="text-[28px] font-semibold tabular-nums">€0.00</span>
                    <s className="s-dim tabular-nums">€{hasAddonGrant ? fullPriceVat : monthlyPriceVat}</s>
                  </p>
                  <p className="s-note mt-1">
                    {isDe ? 'Heute keine Zahlung' : 'Nothing to pay today'}
                    {hasAddonGrant && (isDe ? `, Domain-Add-On für ${grantMonthsLabel} enthalten` : `, Domain Add-On included for ${grantMonthsLabel}`)}
                  </p>
                </div>
                <div className="s-panel">
                  <h3 className="s-dim">{isDe ? `Regulärer Preis nach ${trialDays}-Tage-Test` : `Regular price after ${trialDays}-day trial`}</h3>
                  <p className="text-[28px] font-semibold tabular-nums mt-1">{formattedPostTrialPrice}</p>
                  <p className="s-note mt-1">{taxNote}. {isDe ? 'Vor der Verlängerung jederzeit kündbar.' : 'Cancel any time before renewal.'}</p>
                </div>
              </div>
            ) : (
              <p className="s-panel flex items-baseline justify-between gap-4">
                <span>{isDe ? 'Tarif-Gebühr' : 'Plan price'}</span>
                <span className="text-[28px] font-semibold">{isDe ? 'Kostenlos' : 'Free'}</span>
              </p>
            )}

            {priceNum > 0 && hasAddonGrant && (
              <div data-testid="partner-full-price">
                <h3 className="s-h3 mb-3">{isDe ? 'Voller Preis des Pakets' : 'Full price of this package'}</h3>
                <dl className="s-defs">
                  <div>
                    <dt>{product.name}</dt>
                    <dd className="tabular-nums">€{monthlyPriceVat} {billingLabel}</dd>
                  </div>
                  <div>
                    <dt>{isDe ? `Domain-Add-On (${grantMonthsLabel} gratis)` : `Domain Add-On (free for ${grantMonthsLabel})`}</dt>
                    <dd className="tabular-nums">€{addonPriceVat} / {isDe ? 'Monat' : 'mo'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold !text-[var(--fg)]">{isDe ? 'Voller Preis' : 'Full price'}</dt>
                    <dd className="tabular-nums">€{fullPriceVat} / {isDe ? 'Monat' : 'mo'}</dd>
                  </div>
                </dl>
                <p className="s-note mt-4">
                  {isDe
                    ? `Das Domain-Add-On endet nach ${grantMonthsLabel} von selbst und wird nicht automatisch berechnet. Wer es behalten will, bucht es für €${addonPriceVat} / Monat und kann es jederzeit getrennt vom Tarif unter Abrechnung kündigen.`
                    : `The Domain Add-On ends on its own after ${grantMonthsLabel} and is never charged automatically. To keep it, book it for €${addonPriceVat} / mo; you can cancel it at any time under Billing, separately from your plan.`}
                </p>
              </div>
            )}
          </div>

          <aside className="s-panel grid gap-5 lg:sticky lg:top-[92px]">
            <div>
              <h2 className="s-h2">{isDe ? 'Test starten' : 'Start your trial'}</h2>
              <p className="s-dim mt-1">
                {isDe
                  ? `Wird automatisch eingerichtet, in Kooperation mit ${partner.name}.`
                  : `Set up automatically, in cooperation with ${partner.name}.`}
              </p>
            </div>

            <dl data-testid="partner-cta-pricing-summary" className="s-defs">
              <div>
                <dt>{isDe ? 'Fällig heute:' : 'Due today:'}</dt>
                <dd className="tabular-nums">€0.00</dd>
              </div>
              <div>
                <dt>{isDe ? 'Testdauer:' : 'Trial duration:'}</dt>
                <dd>{trialDays} {isDe ? 'Tage' : 'days'}</dd>
              </div>
              {priceNum > 0 && (
                <>
                  <div>
                    <dt>{isDe ? `Nach ${trialDays}-Tage-Test:` : `After ${trialDays}-day trial:`}</dt>
                    <dd className="tabular-nums">
                      <span className="block">{formattedPostTrialPrice}</span>
                      <span className="s-note block font-normal">{taxNote}</span>
                    </dd>
                  </div>
                  {hasAddonGrant && (
                    <>
                      <div>
                        <dt>{isDe ? 'Domain-Add-On:' : 'Domain Add-On:'}</dt>
                        <dd className="tabular-nums">{isDe ? `€0.00 für ${grantMonthsLabel}` : `€0.00 for ${grantMonthsLabel}`}</dd>
                      </div>
                      <div>
                        <dt>{isDe ? 'Voller Preis inkl. Add-On:' : 'Full price incl. add-on:'}</dt>
                        <dd className="tabular-nums">€{fullPriceVat} / {isDe ? 'Monat' : 'mo'}</dd>
                      </div>
                    </>
                  )}
                </>
              )}
            </dl>

            {orderError && <FormError>{orderError}</FormError>}

            {!isAuth ? (
              <div className="grid gap-2.5">
                <Btn href={`/register?redirect=${encodeURIComponent(currentPath)}`}>{isDe ? 'Konto erstellen und Test starten' : 'Create account and start trial'}</Btn>
                <Btn soft href={`/login?redirect=${encodeURIComponent(currentPath)}`}>{isDe ? 'Bereits registriert? Anmelden' : 'Already registered? Sign in'}</Btn>
              </div>
            ) : alreadyClaimedTrial && partner.limit_one_per_user !== false ? (
              <div className="grid gap-4">
                <p>
                  <strong className="block font-semibold">{isDe ? 'Testphase bereits genutzt' : 'Trial already used'}</strong>
                  <span className="s-dim">
                    {isDe
                      ? 'Für dieses Konto wurde bereits eine kostenlose Testphase gestartet. Pro Person ist eine möglich.'
                      : 'This account has already started a free trial. Each person can have one.'}
                  </span>
                </p>
                <Btn href="/dashboard">{isDe ? 'Dashboard öffnen' : 'Open dashboard'}</Btn>
              </div>
            ) : (
              <div className="grid gap-4">
                {hasCustomConfig && (
                  <Field label={isDe ? 'Hostname (optional)' : 'Server hostname (optional)'}>
                    <input type="text" value={hostname} onChange={(e) => setHostname(e.target.value)} placeholder="cloud-node-01" className="vs-input" />
                  </Field>
                )}
                <Btn onClick={handleOrderTrial} disabled={ordering}>
                  {ordering
                    ? isDe ? 'Wird aktiviert …' : 'Activating trial…'
                    : isDe ? `Testphase starten (${trialDays} Tage)` : `Start ${trialDays}-day trial`}
                </Btn>
              </div>
            )}

            <p className="s-note">
              {partner.limit_one_per_user !== false && (isDe ? 'Für Neukunden, einmal pro Person. ' : 'For new customers, once per person. ')}
              {isDe ? 'Sie kündigen selbst im Dashboard.' : 'You cancel yourself in the dashboard.'}
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}
