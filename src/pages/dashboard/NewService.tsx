import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Server, Cpu, HardDrive, FolderLock, Lock, AlertTriangle, Gamepad2 } from 'lucide-react';
import { GamePicker, GameOrderFields } from '../../components/GameOrder';
import { checkGameOnPlan, gameOrderProblem, type GameType } from '../../lib/gameServers';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import {
  Elements,
  ExpressCheckoutElement,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { api } from '../../lib/api';
import { parseTaxPolicy } from '../../lib/taxPolicy';
import { sanitizeSafeUrl } from '../../lib/auth';
import { checkAppOnPlan, getAppTierCompatibility, OCD_TIER_SPECS } from '../../lib/ocdTiers';
import { OcdGlassPanel } from '../../components/OcdLiquidGlass';
import { CouponField, type CouponPreview } from '../../components/CouponField';
import { getAttribution } from '../../lib/attribution';

export function CheckoutForm({
  onSuccess,
  totalGross,
}: {
  onSuccess: (paymentIntentId?: string) => void;
  totalGross: number;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [hasExpressMethods, setHasExpressMethods] = useState(false);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [immediateProvisionConsent, setImmediateProvisionConsent] = useState(false);

  const confirmStripePayment = async () => {
    if (!stripe || !elements) return;
    if (!legalAccepted || !immediateProvisionConsent) {
      setError('Please confirm the Terms, Cancellation Policy, and immediate provisioning consent before completing your order.');
      return;
    }
    setProcessing(true);
    setError('');

    const { error: submitError, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/dashboard`,
      },
      redirect: 'if_required',
    });

    if (submitError) {
      setError(submitError.message || 'Payment failed');
      setProcessing(false);
    } else {
      onSuccess(paymentIntent?.id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await confirmStripePayment();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
        <span className="text-xs font-medium text-[var(--fg-muted)]">
          Select a payment method
        </span>
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--fg-faint)]">
          <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--fg)]">
            Apple Pay
          </span>
          <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--fg)]">
            Google Pay
          </span>
          <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--line)]">
            Card / SEPA
          </span>
        </div>
      </div>

      {/* Express Wallet Checkout (Apple Pay & Google Pay) */}
      <div className={hasExpressMethods ? 'space-y-4' : ''}>
        <ExpressCheckoutElement
          options={{
            paymentMethods: {
              applePay: 'always',
              googlePay: 'always',
              link: 'auto',
            },
            paymentMethodOrder: ['apple_pay', 'google_pay', 'link'],
            buttonType: {
              applePay: 'buy',
              googlePay: 'buy',
            },
            buttonTheme: {
              applePay: 'white-outline',
              googlePay: 'black',
            },
            layout: {
              maxColumns: 2,
              maxRows: 1,
            },
          }}
          onReady={({ availablePaymentMethods }) => {
            if (availablePaymentMethods) {
              setHasExpressMethods(
                Boolean(
                  availablePaymentMethods.applePay ||
                    availablePaymentMethods.googlePay ||
                    availablePaymentMethods.link
                )
              );
            }
          }}
          onConfirm={confirmStripePayment}
        />

        {hasExpressMethods && (
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[var(--line)]" />
            <span className="flex-shrink mx-3 text-[11px] font-mono uppercase tracking-wider text-[var(--fg-faint)]">
              Or pay with card / wallet
            </span>
            <div className="flex-grow border-t border-[var(--line)]" />
          </div>
        )}
      </div>

      <div className="p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--line)]">
        <PaymentElement
          options={{
            layout: 'tabs',
            wallets: {
              applePay: 'auto',
              googlePay: 'auto',
            },
            paymentMethodOrder: [
              'apple_pay',
              'google_pay',
              'card',
              'paypal',
              'klarna',
              'sepa_debit',
            ],
          }}
        />
      </div>
      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[var(--err)] text-xs">{error}</div>
      )}
      <div className="flex flex-col gap-3 pt-1">
        <label className="flex items-start gap-2.5 cursor-pointer select-none text-[11px] text-[var(--fg-muted)] leading-relaxed">
          <input
            type="checkbox"
            checked={legalAccepted}
            onChange={(e) => {
              setLegalAccepted(e.target.checked);
              if (error) setError('');
            }}
            className="mt-0.5 w-3.5 h-3.5 rounded border-[var(--line)] accent-[var(--accent)] shrink-0"
          />
          <span>
            I have read and agree to the{' '}
            <a href="/legal/terms" target="_blank" rel="noreferrer" className="underline hover:text-[var(--fg)]">
              Terms of Service
            </a>
            ,{' '}
            <a href="/legal/hosting-terms" target="_blank" rel="noreferrer" className="underline hover:text-[var(--fg)]">
              Hosting Terms
            </a>
            ,{' '}
            <a href="/legal/aup" target="_blank" rel="noreferrer" className="underline hover:text-[var(--fg)]">
              Acceptable Use Policy
            </a>
            , and{' '}
            <a href="/legal/cancellation" target="_blank" rel="noreferrer" className="underline hover:text-[var(--fg)]">
              Cancellation Policy
            </a>
            .
          </span>
        </label>
        <label className="flex items-start gap-2.5 cursor-pointer select-none text-[11px] text-[var(--fg-muted)] leading-relaxed">
          <input
            type="checkbox"
            checked={immediateProvisionConsent}
            onChange={(e) => {
              setImmediateProvisionConsent(e.target.checked);
              if (error) setError('');
            }}
            className="mt-0.5 w-3.5 h-3.5 rounded border-[var(--line)] accent-[var(--accent)] shrink-0"
          />
          <span>
            I expressly request immediate commencement of service provisioning before expiry of the 14-day statutory withdrawal period and acknowledge that I must pay proportionate compensation (pro-rata daily) for services rendered up to any withdrawal, and lose my right of withdrawal upon full performance of one-time services (§ 356(4), § 357a(2) BGB).
          </span>
        </label>
        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={!stripe || processing || !legalAccepted || !immediateProvisionConsent}
            className="vs-btn-primary disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            {processing ? 'Processing...' : `Order with obligation to pay (€${totalGross.toFixed(2)})`}
          </button>
        </div>
      </div>
    </form>
  );
}

function resolveCategoryTab(rawCat?: string, rawProvider?: string): 'vps' | 'ds' | 'odp' | 'game' | 'storage' {
  const c = (rawCat || '').toLowerCase();
  const p = (rawProvider || '').toLowerCase();
  if (
    c === 'ds' ||
    c === 'dedicated' ||
    c === 'dedicated servers' ||
    c === 'bare-metal' ||
    p === 'vaultscope_dedicated' ||
    p === 'reliablesite'
  ) {
    return 'ds';
  }
  if (c === 'gameserver' || c === 'game' || c === 'games') return 'game';
  if (c === 'odp' || c === 'ocd' || c.includes('one click')) return 'odp';
  if (c === 'storage' || c === 'sftp' || p === 'sftpgo') return 'storage';
  return 'vps';
}

export function getDedicatedRateForCycle(
  item: Record<string, any> | null | undefined,
  cycle: string,
): { recurring: number; setupFee: number; available: boolean } {
  if (!item) return { recurring: 0, setupFee: 0, available: true };
  const map: Record<string, [string, string]> = {
    monthly: ['recurring_1_month', 'setup_1_month'],
    quarterly: ['recurring_3_month', 'setup_3_month'],
    semiannually: ['recurring_6_month', 'setup_6_month'],
    annually: ['recurring_12_month', 'setup_12_month'],
    biennially: ['recurring_24_month', 'setup_24_month'],
    triennially: ['recurring_36_month', 'setup_36_month'],
  };
  const [recKey, setupKey] = map[cycle] || map.monthly;
  const rec = Number.parseFloat(String(item[recKey] ?? '0'));
  const setup = Number.parseFloat(String(item[setupKey] ?? '0'));
  if (!Number.isFinite(rec) || rec < 0) {
    return { recurring: 0, setupFee: 0, available: false };
  }
  return {
    recurring: rec,
    setupFee: Number.isFinite(setup) && setup > 0 ? setup : 0,
    available: true,
  };
}

const DEFAULT_CUSTOM_COMPOSE_YAML = `services:
  app:
    image: nginx:\${APP_TAG:-alpine}
    restart: unless-stopped
    ports:
      - "\${HOST_PORT:-8080}:80"
    environment:
      APP_ENV: \${APP_ENV:-production}
      API_SECRET_TOKEN: \${API_SECRET_TOKEN}
      DATABASE_URL: postgres://app:\${DB_PASSWORD:-changeme}@db:5432/appdb
    volumes:
      - app_data:/usr/share/nginx/html
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      - POSTGRES_USER=app
      - POSTGRES_PASSWORD=\${DB_PASSWORD:-changeme}
      - POSTGRES_DB=appdb
    volumes:
      - db_data:/var/lib/postgresql/data

volumes:
  app_data:
  db_data:
`;

export function NewService() {
  const [searchParams] = useSearchParams();
  const rawCatParam = searchParams.get('category');
  const productParam = searchParams.get('product') || searchParams.get('plan');
  const appParam = searchParams.get('app');
  const gameParam = searchParams.get('game');
  const initialCat = rawCatParam ? resolveCategoryTab(rawCatParam) : appParam ? 'odp' : 'vps';

  const [currentStep, setCurrentStep] = useState(0);
  const [category, setCategory] = useState<'vps' | 'ds' | 'odp' | 'game' | 'storage'>(initialCat);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [coupon, setCoupon] = useState<CouponPreview | null>(null);
  const [ocdApps, setOcdApps] = useState<any[]>([]);
  const [gameTypes, setGameTypes] = useState<GameType[]>([]);
  const [selectedGameSlug, setSelectedGameSlug] = useState<string>(gameParam || '');
  const [gameEnv, setGameEnv] = useState<Record<string, string>>({});
  const [gameEulaAccepted, setGameEulaAccepted] = useState(false);
  const [ocdGroups, setOcdGroups] = useState<any[]>([]);
  const [ocdNodes, setOcdNodes] = useState<any[]>([]);
  // Custom multi-container stacks need the customer's own server, which can't be connected yet,
  // so the order page only offers catalog apps.
  const [ocdMode] = useState<'catalog' | 'custom_compose'>('catalog');
  const [selectedOcdAppSlug, setSelectedOcdAppSlug] = useState<string>(
    appParam && appParam !== 'custom-compose' ? appParam : 'nodvard-deck'
  );
  const [selectedOcdGroupId, setSelectedOcdGroupId] = useState<string>('');
  const [selectedOcdNodeId, setSelectedOcdNodeId] = useState<string>('');
  const [ocdEnvConfig, setOcdEnvConfig] = useState<Record<string, string>>({});
  const [customComposeYaml, setCustomComposeYaml] = useState<string>(DEFAULT_CUSTOM_COMPOSE_YAML);
  const [parsedCustomCompose, setParsedCustomCompose] = useState<{
    valid: boolean;
    services: string[];
    images: string[];
    ports: string[];
    volumes: string[];
    detected_variables: Array<{
      key: string;
      default_value: string;
      required: boolean;
      secret: boolean;
      source: string;
      service_name?: string;
    }>;
    warnings: string[];
  } | null>(null);
  const [parsingCompose, setParsingCompose] = useState(false);
  const [serviceForms, setServiceForms] = useState<any[]>([]);
  const [sshKeys, setSshKeys] = useState<any[]>([]);
  const [customConfig, setCustomConfig] = useState<Record<string, any>>({});
  const [rsOptions, setRsOptions] = useState<any | null>(null);
  const [rsLoading, setRsLoading] = useState(false);
  const [rsBillingCycle, setRsBillingCycle] = useState('monthly');
  const [rsConfigOptions, setRsConfigOptions] = useState<Record<string, number>>({});
  const [rsHostname, setRsHostname] = useState('');
  const [rsOrderNotes, setRsOrderNotes] = useState('');
  const [rsQuote, setRsQuote] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [taxRatePercent, setTaxRatePercent] = useState<number>(0);
  const [smallBusinessExempt, setSmallBusinessExempt] = useState<boolean>(true);
  const [freeOrderLegalAccepted, setFreeOrderLegalAccepted] = useState<boolean>(false);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get<{
        stripe_public_key?: string;
        stripe_publishable_key?: string;
        tax_mode?: string;
        tax_rate_percent?: number;
        small_business_exempt?: boolean;
      }>('/storefront/config')
      .then((cfg) => {
        const key =
          cfg?.stripe_public_key ||
          cfg?.stripe_publishable_key ||
          import.meta.env.VITE_STRIPE_PUBLIC_KEY ||
          '';
        if (key) setStripePromise(loadStripe(key));
        const policy = parseTaxPolicy(cfg);
        setSmallBusinessExempt(policy.exempt);
        setTaxRatePercent(policy.ratePercent);
      })
      .catch(() => {
        const fallback = import.meta.env.VITE_STRIPE_PUBLIC_KEY || '';
        if (fallback) setStripePromise(loadStripe(fallback));
      });

    Promise.all([
      api.get('/storefront/catalog').catch(() => []),
      api.get('/storefront/options').catch(() => ({})),
      api.get('/storefront/ocd/apps').catch(() => []),
      api.get('/storefront/ocd/groups').catch(() => []),
      api.get('/storefront/ocd/nodes').catch(() => ({ connected_nodes: [] })),
      api.get('/storefront/ocd/games').catch(() => []),
    ]).then(([catData, optsData, appsData, grpData, nodesData, gamesData]: [any, any, any, any, any, any]) => {
      setGameTypes(Array.isArray(gamesData) ? gamesData : []);
      const list = (Array.isArray(catData) ? catData : []).filter(
        (p: any) => !p.hidden && (p.stock === null || p.stock === undefined || Number(p.stock) !== 0)
      );
      setCatalog(list);
      setOcdApps(Array.isArray(appsData) ? appsData : []);
      setOcdGroups(Array.isArray(grpData) ? grpData : []);
      setOcdNodes(Array.isArray(nodesData?.connected_nodes) ? nodesData.connected_nodes : []);

      if (productParam) {
        const matched = list.find((p: any) => String(p.id) === productParam);
        if (matched) {
          setCategory(resolveCategoryTab(matched.category, matched.provider));
          setSelectedProduct(matched);
        }
      } else if (!rawCatParam && list.length > 0) {
        const hasInitialCat = list.some(
          (p: any) => resolveCategoryTab(p.category, p.provider) === initialCat
        );
        if (!hasInitialCat) {
          const firstCat = resolveCategoryTab(list[0].category, list[0].provider);
          setCategory(firstCat);
          setSelectedProduct(list[0]);
        }
      }

      const rawForms = optsData?.service_forms || optsData?.serviceForms || [];
      setServiceForms(Array.isArray(rawForms) ? rawForms : []);
      const rawSshKeys = optsData?.ssh_keys || optsData?.sshKeys || [];
      setSshKeys(Array.isArray(rawSshKeys) ? rawSshKeys : []);
      setLoading(false);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredProducts = catalog.filter(
    (p) => resolveCategoryTab(p.category, p.provider) === category
  );

  useEffect(() => {
    if (
      filteredProducts.length > 0 &&
      (!selectedProduct ||
        resolveCategoryTab(selectedProduct.category, selectedProduct.provider) !== category)
    ) {
      setSelectedProduct(filteredProducts[0]);
    }
  }, [category, catalog]); // eslint-disable-line react-hooks/exhaustive-deps

  // Determine if the selected product has a custom CAMOS Service Form attached
  const activeServiceForm = selectedProduct?.service_form_id
    ? serviceForms.find((f: any) => String(f.id) === String(selectedProduct.service_form_id)) ||
      selectedProduct?.service_form ||
      null
    : selectedProduct?.service_form || null;

  const isDedicatedConfigurable = Boolean(
    selectedProduct?.specs?.configurable_options === true ||
      selectedProduct?.provider === 'vaultscope_dedicated' ||
      selectedProduct?.provider === 'reliablesite',
  );

  const customFields: any[] = Array.isArray(activeServiceForm?.fields)
    ? activeServiceForm.fields
    : Array.isArray(selectedProduct?.custom_fields)
      ? selectedProduct.custom_fields
      : [];

  const isOcdCategory = category === 'odp';
  const isGameCategory = category === 'game';
  const activeGame: GameType | null =
    gameTypes.find((g) => g.slug === selectedGameSlug) || gameTypes.find((g) => g.deployable) || null;
  const activeGameFits = isGameCategory && activeGame && selectedProduct ? checkGameOnPlan(activeGame, selectedProduct) : null;

  useEffect(() => {
    // A new game type starts from its own defaults; the EULA is confirmed per order.
    const defaults: Record<string, string> = {};
    for (const f of Array.isArray(activeGame?.env_schema) ? activeGame!.env_schema : []) {
      if (f?.key && f.default) defaults[f.key] = f.default;
    }
    setGameEnv(defaults);
    setGameEulaAccepted(false);
  }, [activeGame?.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  const activeOcdTemplate = ocdApps.find((a) => a.slug === selectedOcdAppSlug) || ocdApps[0] || null;
  const activeOcdPlanCheck =
    isOcdCategory && ocdMode === 'catalog' && activeOcdTemplate && selectedProduct
      ? checkAppOnPlan(activeOcdTemplate, selectedProduct)
      : null;

  useEffect(() => {
    if (ocdMode !== 'catalog' || !activeOcdTemplate) return;
    const defaults: Record<string, string> = {};
    if (Array.isArray(activeOcdTemplate.env_schema)) {
      for (const item of activeOcdTemplate.env_schema) {
        if (item.key) defaults[item.key] = item.default || '';
      }
    }
    setOcdEnvConfig(defaults);
  }, [activeOcdTemplate?.slug, ocdMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-detect variables, services, images, ports, and volumes when custom docker-compose.yml changes
  useEffect(() => {
    if (!isOcdCategory || ocdMode !== 'custom_compose') return;
    let cancelled = false;
    setParsingCompose(true);
    const timer = setTimeout(() => {
      api
        .post<any>('/storefront/ocd/parse-compose', { yaml: customComposeYaml })
        .then((res) => {
          if (cancelled || !res) return;
          setParsedCustomCompose(res);
          if (Array.isArray(res.detected_variables)) {
            setOcdEnvConfig((prev) => {
              const next: Record<string, string> = {};
              for (const v of res.detected_variables) {
                next[v.key] = prev[v.key] !== undefined ? prev[v.key] : v.default_value || '';
              }
              return next;
            });
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setParsingCompose(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [customComposeYaml, isOcdCategory, ocdMode]);

  const hasCustomConfig = Boolean(customFields.length > 0 || isDedicatedConfigurable || isOcdCategory || isGameCategory);

  // Load white-label dedicated server groups/options when a configurable server is selected
  useEffect(() => {
    if (!selectedProduct || !isDedicatedConfigurable) {
      setRsOptions(null);
      setRsQuote(null);
      setRsConfigOptions({});
      setRsBillingCycle('monthly');
      return;
    }

    let cancelled = false;
    setRsLoading(true);
    setRsQuote(null);
    api
      .get<any>(`/storefront/dedicated/products/${selectedProduct.id}/options`)
      .then((data) => {
        if (cancelled) return;
        setRsOptions(data);
        const cycles = Array.isArray(data?.available_cycles) ? data.available_cycles : [];
        const initialCycle =
          cycles.find((c: any) => c.billing_cycle === 'monthly')?.billing_cycle ||
          cycles[0]?.billing_cycle ||
          'monthly';
        setRsBillingCycle(initialCycle);
        const defaults: Record<string, number> = {};
        if (data?.default_config_options && typeof data.default_config_options === 'object') {
          for (const [k, v] of Object.entries(data.default_config_options)) {
            defaults[String(k)] = Number(v);
          }
        }
        setRsConfigOptions(defaults);
      })
      .catch(() => {
        if (!cancelled) setRsOptions(null);
      })
      .finally(() => {
        if (!cancelled) setRsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProduct?.id, isDedicatedConfigurable]);

  // Fetch authoritative server-side quote whenever billing cycle or addon selections change
  useEffect(() => {
    if (
      !selectedProduct ||
      !isDedicatedConfigurable ||
      !rsOptions ||
      Object.keys(rsConfigOptions).length === 0
    ) {
      return;
    }
    let cancelled = false;
    api
      .post<any>(`/storefront/dedicated/products/${selectedProduct.id}/quote`, {
        billing_cycle: rsBillingCycle,
        config_options: rsConfigOptions,
      })
      .then((q) => {
        if (!cancelled) setRsQuote(q);
      })
      .catch(() => {
        if (!cancelled) setRsQuote(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedProduct?.id, isDedicatedConfigurable, rsOptions, rsBillingCycle, rsConfigOptions]);

  // Initialize default values when the active service form changes
  useEffect(() => {
    if (!customFields.length) {
      setCustomConfig({});
      if (currentStep === 1 && !isDedicatedConfigurable) {
        setCurrentStep(0);
      }
      return;
    }
    const defaults: Record<string, any> = {};
    for (const field of customFields) {
      const key = field.variable || field.id;
      if (!key) continue;
      if (field.type === 'checkbox') {
        defaults[key] = false;
      } else if (field.type === 'select' && field.options) {
        const opts = String(field.options)
          .split(',')
          .map((o: string) => o.trim())
          .filter(Boolean);
        defaults[key] = opts[0] || '';
      } else {
        defaults[key] = '';
      }
    }
    setCustomConfig(defaults);
  }, [selectedProduct?.id, activeServiceForm?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeSteps = hasCustomConfig
    ? [
        { id: 0, label: 'Product' },
        { id: 1, label: 'Configuration' },
        { id: 2, label: 'Review' },
        { id: 3, label: 'Payment' },
        { id: 4, label: 'Provisioning' },
      ]
    : [
        { id: 0, label: 'Product' },
        { id: 2, label: 'Review' },
        { id: 3, label: 'Payment' },
        { id: 4, label: 'Provisioning' },
      ];

  const nextStep = () => {
    setError('');
    if (currentStep === 0) {
      if (isGameCategory) {
        if (!activeGame) {
          setError('Choose a game.');
          return;
        }
        if (activeGameFits && !activeGameFits.ok) {
          setError(`${activeGame.name} needs a bigger plan (at least ${activeGameFits.missing.join(', ')}).`);
          return;
        }
      }
      setCurrentStep(hasCustomConfig ? 1 : 2);
      return;
    }
    if (currentStep === 1) {
      if (isDedicatedConfigurable && Array.isArray(rsOptions?.groups)) {
        for (const grp of rsOptions.groups) {
          if (grp.required && !rsConfigOptions[String(grp.group_id)]) {
            setError(`Please select an option for: ${grp.description}`);
            return;
          }
        }
      }
      for (const field of customFields) {
        const key = field.variable || field.id;
        if (field.required && field.type !== 'checkbox') {
          const val = customConfig[key];
          if (val === undefined || val === null || String(val).trim() === '') {
            setError(`Please fill in required field: ${field.label || key}`);
            return;
          }
        }
      }
      if (isGameCategory) {
        const problem = gameOrderProblem(activeGame, gameEnv, gameEulaAccepted);
        if (problem) {
          setError(problem);
          return;
        }
      }
      if (isOcdCategory) {
        if (ocdMode === 'custom_compose' && !selectedOcdNodeId) {
          setError(
            'Multi-container Custom docker-compose.yml requires your own BYO VPS node. Connect a VPS Node in Dashboard → OCD first or switch to Docker App Store.',
          );
          return;
        }
      }
      setCurrentStep(2);
      return;
    }
    setCurrentStep((prev) => Math.min(prev + 1, 4));
  };

  const prevStep = () => {
    setError('');
    if (currentStep === 2) {
      setCurrentStep(hasCustomConfig ? 1 : 0);
      return;
    }
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const fallbackDedicatedPricing = (() => {
    if (!isDedicatedConfigurable) return null;
    if (rsQuote) {
      return {
        recurring: parseFloat(rsQuote.recurring_net || '0'),
        setupFee: parseFloat(rsQuote.setup_fee_net || '0'),
        subtotal: parseFloat(rsQuote.subtotal_net || '0'),
        vat: parseFloat(rsQuote.vat_amount || '0'),
        total: parseFloat(rsQuote.total_gross || '0'),
      };
    }
    if (rsOptions) {
      const cycleEntry = (rsOptions.available_cycles || []).find(
        (c: any) => c.billing_cycle === rsBillingCycle,
      );
      let recurring = cycleEntry
        ? parseFloat(cycleEntry.recurring || '0')
        : parseFloat(selectedProduct?.price || '0');
      let setupFee = cycleEntry
        ? parseFloat(cycleEntry.setup_fee || '0')
        : parseFloat(selectedProduct?.setup_fee || '0');
      for (const grp of rsOptions.groups || []) {
        const selectedId = rsConfigOptions[String(grp.group_id)];
        const opt = (grp.options || []).find((o: any) => Number(o.addon_id) === Number(selectedId));
        if (opt) {
          const r = getDedicatedRateForCycle(opt, rsBillingCycle);
          recurring += r.recurring;
          setupFee += r.setupFee;
        }
      }
      const subtotal = recurring + setupFee;
      const vatVal = subtotal * (taxRatePercent / 100);
      return { recurring, setupFee, subtotal, vat: vatVal, total: subtotal + vatVal };
    }
    return null;
  })();

  const recurringNet = fallbackDedicatedPricing
    ? fallbackDedicatedPricing.recurring
    : selectedProduct
      ? parseFloat(selectedProduct.price || '0')
      : 0;
  const setupFeeNet = fallbackDedicatedPricing ? fallbackDedicatedPricing.setupFee : 0;
  const price = fallbackDedicatedPricing ? fallbackDedicatedPricing.subtotal : recurringNet;
  const baseVat = fallbackDedicatedPricing ? fallbackDedicatedPricing.vat : price * (taxRatePercent / 100);
  const baseTotal = fallbackDedicatedPricing ? fallbackDedicatedPricing.total : price + baseVat;
  // With a code, the API's numbers are shown (it also computes what is charged).
  const couponDiscount = coupon ? Number(coupon.discount_net) : 0;
  const vat = coupon ? Number(coupon.tax_amount) : baseVat;
  const total = coupon ? Number(coupon.total_gross) : baseTotal;
  const rsConfigKey = JSON.stringify(rsConfigOptions ?? null);

  // A code was checked for one product and configuration; drop it when either changes.
  useEffect(() => {
    setCoupon(null);
  }, [selectedProduct?.id, rsBillingCycle, rsConfigKey]);

  const handleProceedToPayment = async () => {
    if (!selectedProduct) return;
    // When Stripe isn't configured or the plan is free/trial (or free with a code), provision directly
    if (!stripePromise || total <= 0) {
      await handleCreateOrder();
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const amountCents = Math.max(Math.round(total * 100), 50);
      const res: any = await api.post('/storefront/orders/create-payment-intent', {
        product_id: selectedProduct.id,
        amount: amountCents,
        currency: 'eur',
        ...(coupon ? { promo_code: coupon.code } : {}),
        ...(isDedicatedConfigurable
          ? {
              billing_cycle: rsBillingCycle,
              config_options: rsConfigOptions,
            }
          : {}),
      });
      if (res?.free) {
        // Nothing to pay after the discount.
        setSubmitting(false);
        await handleCreateOrder();
        return;
      }
      const secret = res?.client_secret || res?.clientSecret || '';
      const piId =
        res?.payment_intent_id ||
        res?.paymentIntentId ||
        (secret.includes('_secret_') ? secret.split('_secret_')[0] : '');
      setClientSecret(secret);
      setPaymentIntentId(piId);
      setCurrentStep(3);
    } catch (e: any) {
      setError(e.message || 'Failed to initialize payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateOrder = async (confirmedPaymentIntentId?: string) => {
    if (!selectedProduct) return;
    setCurrentStep(4);
    setError('');
    try {
      const configuredHostname =
        (isDedicatedConfigurable && rsHostname.trim() ? rsHostname.trim() : undefined) ||
        (typeof customConfig.hostname === 'string' && customConfig.hostname.trim()
          ? customConfig.hostname.trim()
          : undefined);
      const effectivePaymentIntentId =
        confirmedPaymentIntentId ||
        paymentIntentId ||
        (clientSecret.includes('_secret_') ? clientSecret.split('_secret_')[0] : undefined);

      const res: any = await api.post('/storefront/orders', {
        product_id: selectedProduct.id,
        hostname: configuredHostname,
        payment_intent_id: effectivePaymentIntentId || undefined,
        promo_code: coupon?.code || undefined,
        attribution: getAttribution(),
        billing_cycle: isDedicatedConfigurable
          ? rsBillingCycle
          : selectedProduct.billing_cycle || 'monthly',
        ...(isDedicatedConfigurable
          ? {
              config_options: rsConfigOptions,
              order_notes: rsOrderNotes.trim() || undefined,
            }
          : {}),
        config: isGameCategory
          ? {
              app_slug: activeGame?.slug,
              env: gameEnv,
              accept_minecraft_eula: activeGame?.game?.eula === 'minecraft' ? gameEulaAccepted : undefined,
            }
          : isOcdCategory
          ? {
              ...customConfig,
              app_slug:
                ocdMode === 'custom_compose'
                  ? 'custom-compose'
                  : activeOcdTemplate?.slug || selectedOcdAppSlug,
              ocd_group_id: selectedOcdGroupId || undefined,
              ocd_target_node_id: selectedOcdNodeId || undefined,
              env: ocdEnvConfig,
              ...(ocdMode === 'custom_compose'
                ? { custom_compose_yaml: customComposeYaml }
                : {}),
            }
          : customFields.length > 0
            ? customConfig
            : undefined,
      });
      setTimeout(() => {
        if (category === 'storage') {
          navigate('/dashboard/sftp');
        } else if (category === 'game') {
          // Game servers are managed like OCD apps (console, logs, power, settings).
          navigate(`/dashboard/odp/${res?.service_id || res?.id || ''}`);
        } else {
          navigate(`/dashboard/${category}/${res?.service_id || res?.id || ''}`);
        }
      }, 1000);
    } catch (e: any) {
      setError(e.message || 'Provisioning failed');
      setCurrentStep(2);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
            Deploy Infrastructure
          </h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Configure and launch new compute or storage resources on the VaultScope network.
          </p>
        </div>

        {/* Step Pill Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {activeSteps.map((step, index) => {
            const done = step.id < currentStep;
            const active = step.id === currentStep;
            return (
              <div
                key={step.label}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] text-xs font-medium shrink-0 border transition-colors ${
                  active
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-bright)] text-[var(--fg)]'
                    : done
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-[var(--ok)]'
                      : 'bg-[var(--bg-card)] border-[var(--line)] text-[var(--fg-faint)]'
                }`}
              >
                <span className="font-mono text-[10px]">
                  {done ? <Check className="w-3 h-3" /> : `0${index + 1}`}
                </span>
                <span>{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-[6px] bg-rose-500/10 border border-rose-500/20 px-5 py-3.5 text-xs text-[var(--err)]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 rounded-2xl bg-[var(--bg-card)] backdrop-blur-md border border-[var(--line)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] p-6 sm:p-8">
          {currentStep === 0 && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Infrastructure categories">
                {[
                  { id: 'vps', label: 'Cloud VPS', icon: Server, beta: false },
                  { id: 'ds', label: 'Dedicated Server', icon: HardDrive, beta: true },
                  { id: 'odp', label: 'One-Click Deploy', icon: Cpu, beta: true },
                  { id: 'game', label: 'Game Servers', icon: Gamepad2, beta: true },
                  { id: 'storage', label: 'SFTP Vault', icon: FolderLock, beta: false },
                ].map((cat) => {
                  const Icon = cat.icon;
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategory(cat.id as any)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-[5px] text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                          : 'bg-[var(--bg-subtle)] border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--line-strong)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{cat.label}</span>
                      {cat.beta && (
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase tracking-wider leading-none ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-[var(--accent-subtle)] text-[var(--accent-bright)] border border-[var(--accent)]/30'
                          }`}
                        >
                          Beta
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {isGameCategory && !loading && (
                <div className="space-y-3 border-b border-[var(--line)] pb-5">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--fg)]">Game</h2>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Every plan runs every game; pick one with at least the RAM shown.
                    </p>
                  </div>
                  <GamePicker
                    types={gameTypes}
                    value={activeGame?.slug ?? ''}
                    onChange={setSelectedGameSlug}
                    plan={selectedProduct}
                  />
                </div>
              )}

              {loading ? (
                <div className="py-8 text-center text-xs font-mono text-[var(--fg-muted)]">
                  Loading catalog...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--fg-muted)]">
                  No plans currently available in this category.
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]" role="radiogroup" aria-label="Select infrastructure plan">
                  {filteredProducts.map((plan) => {
                    const selected = selectedProduct?.id === plan.id;
                    const specs = plan.specs || {};
                    const tierCheck =
                      isOcdCategory && activeOcdTemplate && ocdMode === 'catalog'
                        ? checkAppOnPlan(activeOcdTemplate, plan)
                        : null;
                    return (
                      <div
                        key={plan.id}
                        role="radio"
                        aria-checked={selected}
                        tabIndex={0}
                        onClick={() => setSelectedProduct(plan)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedProduct(plan);
                          }
                        }}
                        className={`cursor-pointer px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                          selected
                            ? 'bg-[var(--accent-subtle)]'
                            : 'hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                selected
                                  ? 'border-[var(--accent-bright)] bg-[var(--accent)]'
                                  : 'border-[var(--line-strong)]'
                              }`}
                            >
                              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span className="text-sm font-semibold text-[var(--fg)]">{plan.name}</span>
                            {isGameCategory && activeGame && !checkGameOnPlan(activeGame, plan).ok && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
                                <AlertTriangle className="w-3 h-3" />
                                Too small for {activeGame.name}
                              </span>
                            )}
                            {tierCheck && !tierCheck.compatible && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
                                <AlertTriangle className="w-3 h-3" />
                                Min: {tierCheck.requiredTier.label.replace('OCD Container ', '')}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--fg-muted)] pl-6">
                            {plan.description ||
                              [
                                specs.cpu,
                                specs.ram,
                                specs.disk || specs.storage || (plan.quota_gb ? `${plan.quota_gb} GB Storage` : undefined),
                                specs.protocols,
                                specs.location,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                          </div>
                        </div>
                        <div className="text-right shrink-0 pl-6 sm:pl-0">
                          <div className="text-base font-semibold font-mono text-[var(--fg)]">
                            €{parseFloat(plan.price || '0').toFixed(2)}
                            <span className="text-xs text-[var(--fg-faint)] font-normal"> / mo</span>
                          </div>
                          <div className="text-[11px] font-mono text-[var(--fg-faint)]">
                            {smallBusinessExempt || taxRatePercent <= 0
                              ? 'incl. €0.00 VAT (§ 19 UStG)'
                              : `excl. ${taxRatePercent}% VAT`}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {activeOcdPlanCheck && !activeOcdPlanCheck.compatible && activeOcdPlanCheck.warning && (
                <div
                  role="alert"
                  className="mt-4 rounded-[5px] border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{activeOcdPlanCheck.warning}</span>
                </div>
              )}
            </div>
          )}

          {currentStep === 1 && hasCustomConfig && (
            <div className="space-y-6">
              {isGameCategory && activeGame && (
                <GameOrderFields
                  type={activeGame}
                  env={gameEnv}
                  onEnv={(k, v) => setGameEnv((prev) => ({ ...prev, [k]: v }))}
                  eulaAccepted={gameEulaAccepted}
                  onEula={setGameEulaAccepted}
                />
              )}
              {isOcdCategory && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
                    <div>
                      <h2 className="text-base font-semibold text-[var(--fg)]">
                        App
                      </h2>
                      <p className="text-xs text-[var(--fg-muted)]">
                        Pick one of {ocdApps.length} apps. New deployments always get the app's latest version.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {ocdMode === 'catalog' ? (
                      <div>
                        <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                          App *
                        </label>
                        <select
                          value={activeOcdTemplate?.slug || selectedOcdAppSlug}
                          onChange={(e) => setSelectedOcdAppSlug(e.target.value)}
                          className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-3.5 py-2.5 text-xs font-mono text-[var(--fg)]"
                        >
                          {ocdApps.map((app) => {
                            const compat = getAppTierCompatibility(app);
                            const tierTag =
                              compat.verifiedMinTier !== 'starter'
                                ? ` · ⚠ Min: ${OCD_TIER_SPECS[compat.verifiedMinTier].label.replace('OCD Container ', '')}`
                                : '';
                            return (
                              <option key={app.slug} value={app.slug}>
                                [{app.category}] {app.name}
                                {app.latest_version && !/^(latest|stable)$/i.test(app.latest_version) ? ` ${/^\d/.test(app.latest_version) ? 'v' : ''}${app.latest_version}` : ''} — {app.spdx_license}{tierTag}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                          Upload or Paste Custom YAML File
                        </label>
                        <input
                          type="file"
                          accept=".yml,.yaml"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                setCustomComposeYaml(reader.result);
                              }
                            };
                            reader.readAsText(file);
                          }}
                          className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-3 py-2 text-xs text-[var(--fg-muted)] file:mr-3 file:rounded file:border-0 file:bg-[var(--accent-subtle)] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[var(--accent-bright)] cursor-pointer"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                        OCD Group / Shared Network (Optional)
                      </label>
                      <select
                        value={selectedOcdGroupId}
                        onChange={(e) => setSelectedOcdGroupId(e.target.value)}
                        className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-3.5 py-2.5 text-xs font-mono text-[var(--fg)]"
                      >
                        <option value="">Standalone (Default Isolated Bridge Network)</option>
                        {ocdGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            Group: {g.name} ({g.network_name})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                        Execution Target (Managed Cloud or Your VPS)
                      </label>
                      <select
                        value={selectedOcdNodeId}
                        onChange={(e) => setSelectedOcdNodeId(e.target.value)}
                        className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-3.5 py-2.5 text-xs font-mono text-[var(--fg)]"
                      >
                        {ocdMode !== 'custom_compose' && true && (
                          <option value="">VaultScope Managed OCD Cloud (Frankfurt DE-FRA1)</option>
                        )}
                        {ocdMode === 'custom_compose' &&
                          ocdNodes.length === 0 && (
                            <option value="">
                              BYO VPS Only — Connect a VPS Node in Dashboard → OCD first
                            </option>
                          )}
                        {ocdNodes.map((n) => (
                          <option key={n.id} value={n.id}>
                            Customer VPS: {n.name} ({n.host_ip})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5">
                        Custom Subdomain / Hostname (Optional)
                      </label>
                      <input
                        type="text"
                        value={customConfig.hostname || ''}
                        onChange={(e) =>
                          setCustomConfig((prev) => ({ ...prev, hostname: e.target.value }))
                        }
                        placeholder={`${ocdMode === 'custom_compose' ? 'stack' : activeOcdTemplate?.slug || 'app'}.vaultscope.dev`}
                        className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-3.5 py-2.5 text-xs font-mono text-[var(--fg)]"
                      />
                    </div>
                  </div>

                  {ocdMode === 'custom_compose' && (
                    <div
                      role="alert"
                      className="rounded-[5px] border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        Custom multi-container <code>docker-compose.yml</code> stacks require your own BYO VPS target. VaultScope Managed Cloud runs single-container OCD app templates only.
                      </span>
                    </div>
                  )}

                  {activeOcdPlanCheck && !activeOcdPlanCheck.compatible && activeOcdPlanCheck.warning && (
                    <div
                      role="alert"
                      className="rounded-[5px] border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{activeOcdPlanCheck.warning}</span>
                    </div>
                  )}

                  {ocdMode === 'custom_compose' ? (
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-medium text-[var(--fg-muted)]">
                            Custom <code>docker-compose.yml</code> Definition *
                          </label>
                          <span className="text-[11px] font-mono text-[var(--accent-bright)]">
                            {parsingCompose
                              ? 'Scanning YAML...'
                              : parsedCustomCompose
                                ? `${parsedCustomCompose.services.length} service(s) · ${parsedCustomCompose.images.length} image(s) · ${parsedCustomCompose.detected_variables.length} auto-detected variable(s)`
                                : ''}
                          </span>
                        </div>
                        <textarea
                          rows={12}
                          value={customComposeYaml}
                          onChange={(e) => setCustomComposeYaml(e.target.value)}
                          spellCheck={false}
                          className="w-full rounded-lg bg-[var(--bg)] border border-[var(--line)] p-3.5 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] leading-relaxed"
                          placeholder="Paste your docker-compose.yml here..."
                        />
                      </div>

                      {parsedCustomCompose && (
                        <div className="p-3.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--line)] space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-mono uppercase text-[var(--fg-faint)]">
                              Detected Services & Images:
                            </span>
                            {parsedCustomCompose.images.map((img) => (
                              <span
                                key={img}
                                className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--line)] font-mono text-[11px] text-[var(--fg)]"
                              >
                                {img}
                              </span>
                            ))}
                            {parsedCustomCompose.ports.map((p) => (
                              <span
                                key={p}
                                className="px-2 py-0.5 rounded bg-[var(--accent-subtle)] font-mono text-[11px] text-[var(--accent-bright)]"
                              >
                                Port {p}
                              </span>
                            ))}
                          </div>
                          {parsedCustomCompose.warnings.length > 0 && (
                            <div className="space-y-1 text-amber-800 dark:text-amber-300 text-[11px]">
                              {parsedCustomCompose.warnings.map((w, wi) => (
                                <div key={wi}>⚠ {w}</div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {parsedCustomCompose &&
                        parsedCustomCompose.detected_variables.length > 0 && (
                          <div className="space-y-3 pt-2 border-t border-[var(--line)]">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[var(--fg)]">
                                Auto-Detected Environment Variables ({parsedCustomCompose.detected_variables.length})
                              </span>
                              <span className="text-[11px] text-[var(--fg-faint)]">
                                Extracted automatically from <code>{'${VAR}'}</code> and <code>environment:</code> blocks
                              </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {parsedCustomCompose.detected_variables.map((v) => (
                                <div key={v.key}>
                                  <label className="flex items-center justify-between text-[11px] font-mono text-[var(--fg-muted)] mb-1">
                                    <span>
                                      {v.key}
                                      {v.required && <span className="text-[var(--err)] ml-1">*</span>}
                                    </span>
                                    <span className="text-[10px] text-[var(--fg-faint)]">
                                      {v.service_name ? `${v.service_name} · ` : ''}
                                      {v.source}
                                    </span>
                                  </label>
                                  <input
                                    type={v.secret ? 'password' : 'text'}
                                    value={ocdEnvConfig[v.key] ?? ''}
                                    onChange={(e) =>
                                      setOcdEnvConfig((prev) => ({
                                        ...prev,
                                        [v.key]: e.target.value,
                                      }))
                                    }
                                    placeholder={v.default_value || (v.required ? 'Required value...' : '')}
                                    className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)]"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  ) : (
                    <>
                      {activeOcdTemplate && (
                        <div className="p-3.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--line)] text-xs text-[var(--fg-muted)] flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-[var(--fg)]">{activeOcdTemplate.name}</span> · SPDX License:{' '}
                            <code className="vs-tag-spdx">{activeOcdTemplate.spdx_license}</code>
                          </div>
                          {(() => {
                            const safeSourceUrl = sanitizeSafeUrl(activeOcdTemplate.source_code_url, false, ['https:', 'http:']);
                            return safeSourceUrl ? (
                              <a
                                href={safeSourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[var(--accent-bright)] underline"
                              >
                                Upstream Source Repository
                              </a>
                            ) : null;
                          })()}
                        </div>
                      )}

                      {Array.isArray(activeOcdTemplate?.env_schema) &&
                        activeOcdTemplate.env_schema.length > 0 && (
                          <div className="space-y-3 pt-2 border-t border-[var(--line)]">
                            <div className="text-xs font-semibold text-[var(--fg)]">
                              Container Environment Variables (<code>.env</code>)
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {activeOcdTemplate.env_schema.map((envItem: any) => (
                                <div key={envItem.key}>
                                  <label className="block text-[11px] font-mono text-[var(--fg-muted)] mb-1">
                                    {envItem.label || envItem.key} ({envItem.key})
                                  </label>
                                  <input
                                    type={envItem.secret ? 'password' : 'text'}
                                    value={ocdEnvConfig[envItem.key] ?? ''}
                                    onChange={(e) =>
                                      setOcdEnvConfig((prev) => ({
                                        ...prev,
                                        [envItem.key]: e.target.value,
                                      }))
                                    }
                                    placeholder={envItem.default || ''}
                                    className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--fg)]"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </>
                  )}
                </div>
              )}

              {isDedicatedConfigurable && (
                <div className="space-y-6">
                  <div className="space-y-1 border-b border-[var(--line)] pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-semibold text-[var(--fg)]">
                        Dedicated Server Configuration ({rsOptions?.server?.data_center || 'NL'})
                      </h2>
                      {rsOptions?.server?.stock !== undefined && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--fg-muted)]">
                          Stock: {rsOptions.server.stock} available
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Select your billing cycle and hardware/software options for {selectedProduct?.name}.
                    </p>
                  </div>

                  {rsLoading ? (
                    <div className="py-6 text-xs font-mono text-[var(--fg-muted)]">
                      Loading server configuration options...
                    </div>
                  ) : rsOptions ? (
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor="dedi-billing-cycle"
                          className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5"
                        >
                          Billing Cycle <span className="text-[var(--err)]">*</span>
                        </label>
                        <select
                          id="dedi-billing-cycle"
                          value={rsBillingCycle}
                          onChange={(e) => setRsBillingCycle(e.target.value)}
                          className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-4 py-2.5 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] transition-colors"
                        >
                          {(rsOptions.available_cycles || []).map((c: any) => (
                            <option key={c.billing_cycle} value={c.billing_cycle}>
                              {c.label} — €{parseFloat(c.recurring || '0').toFixed(2)}
                              {parseFloat(c.setup_fee || '0') > 0
                                ? ` (+ €${parseFloat(c.setup_fee).toFixed(2)} setup)`
                                : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="dedi-hostname"
                          className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5"
                        >
                          Server Hostname (optional)
                        </label>
                        <input
                          id="dedi-hostname"
                          type="text"
                          value={rsHostname}
                          onChange={(e) => setRsHostname(e.target.value)}
                          placeholder="ams-node-01.vaultscope.de"
                          className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-4 py-2.5 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] transition-colors"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(rsOptions.groups || []).map((grp: any) => {
                          const gidKey = String(grp.group_id);
                          const selectedAddon = rsConfigOptions[gidKey] ?? '';
                          const selectId = `dedi-group-${gidKey}`;
                          return (
                            <div key={grp.group_id}>
                              <label
                                htmlFor={selectId}
                                className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5"
                              >
                                {grp.description}
                                {grp.required && <span className="text-[var(--err)] ml-1">*</span>}
                              </label>
                              <select
                                id={selectId}
                                value={selectedAddon}
                                onChange={(e) =>
                                  setRsConfigOptions((prev) => ({
                                    ...prev,
                                    [gidKey]: Number(e.target.value),
                                  }))
                                }
                                className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-3 py-2.5 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] transition-colors"
                              >
                                {(grp.options || []).map((opt: any) => {
                                  const rate = getDedicatedRateForCycle(opt, rsBillingCycle);
                                  if (!rate.available) return null;
                                  const parts: string[] = [];
                                  if (rate.recurring > 0) parts.push(`+€${rate.recurring.toFixed(2)}`);
                                  if (rate.setupFee > 0) parts.push(`+€${rate.setupFee.toFixed(2)} setup`);
                                  const suffix = parts.length > 0 ? ` (${parts.join(', ')})` : ' (Included)';
                                  return (
                                    <option key={opt.addon_id} value={opt.addon_id}>
                                      {opt.addon_description}
                                      {suffix}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          );
                        })}
                      </div>

                      <div>
                        <label
                          htmlFor="dedi-order-notes"
                          className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5"
                        >
                          Order / Provisioning Notes (optional)
                        </label>
                        <textarea
                          id="dedi-order-notes"
                          rows={2}
                          maxLength={2000}
                          value={rsOrderNotes}
                          onChange={(e) => setRsOrderNotes(e.target.value)}
                          placeholder="Optional partitioning or provisioning instructions..."
                          className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-4 py-2 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] transition-colors"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="py-4 text-xs text-[var(--err)]">
                      Unable to load configuration options for this server.
                    </div>
                  )}
                </div>
              )}

              {activeServiceForm && (
                <div className="space-y-1 border-b border-[var(--line)] pb-4">
                  <h2 className="text-base font-semibold text-[var(--fg)]">
                    {activeServiceForm.name || 'Service Configuration'}
                  </h2>
                  {activeServiceForm.description && (
                    <p className="text-xs text-[var(--fg-muted)]">
                      {activeServiceForm.description}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-4">
                {customFields.map((field: any) => {
                  const key = field.variable || field.id;
                  const fieldId = `service-form-field-${key}`;
                  const value = customConfig[key] ?? '';
                  const selectOptions =
                    field.type === 'select' && field.options
                      ? String(field.options)
                          .split(',')
                          .map((o: string) => o.trim())
                          .filter(Boolean)
                      : [];

                  return (
                    <div key={field.id || key}>
                      {field.type === 'checkbox' ? (
                        <label
                          htmlFor={fieldId}
                          className="flex items-center gap-2.5 cursor-pointer py-1"
                        >
                          <input
                            id={fieldId}
                            type="checkbox"
                            checked={Boolean(value)}
                            onChange={(e) =>
                              setCustomConfig((prev) => ({ ...prev, [key]: e.target.checked }))
                            }
                            className="w-4 h-4 rounded border-[var(--line)] accent-[var(--accent)]"
                          />
                          <span className="text-xs font-medium text-[var(--fg)]">
                            {field.label || key}
                          </span>
                        </label>
                      ) : (
                        <>
                          <label
                            htmlFor={fieldId}
                            className="block text-xs font-medium text-[var(--fg-muted)] mb-1.5"
                          >
                            {field.label || key}
                            {field.required && (
                              <span className="text-[var(--err)] ml-1">*</span>
                            )}
                          </label>

                          {field.type === 'select' ? (
                            <select
                              id={fieldId}
                              value={value}
                              onChange={(e) =>
                                setCustomConfig((prev) => ({ ...prev, [key]: e.target.value }))
                              }
                              className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-4 py-2.5 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] transition-colors"
                            >
                              {selectOptions.map((opt: string) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : field.type === 'ssh_key_selector' ? (
                            <div className="space-y-2">
                              {sshKeys.length > 0 && (
                                <select
                                  value={value}
                                  onChange={(e) =>
                                    setCustomConfig((prev) => ({ ...prev, [key]: e.target.value }))
                                  }
                                  className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-4 py-2 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] transition-colors"
                                >
                                  <option value="">-- Select saved SSH key or paste below --</option>
                                  {sshKeys.map((k: any) => (
                                    <option key={k.id} value={k.public_key || k.name || k.id}>
                                      {k.name}
                                    </option>
                                  ))}
                                </select>
                              )}
                              <textarea
                                id={fieldId}
                                rows={2}
                                value={value}
                                onChange={(e) =>
                                  setCustomConfig((prev) => ({ ...prev, [key]: e.target.value }))
                                }
                                placeholder="ssh-ed25519 AAAAC3NzaC..."
                                className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-4 py-2.5 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] transition-colors"
                              />
                            </div>
                          ) : (
                            <input
                              id={fieldId}
                              type={
                                field.type === 'password'
                                  ? 'password'
                                  : field.type === 'number'
                                    ? 'number'
                                    : 'text'
                              }
                              value={value}
                              onChange={(e) =>
                                setCustomConfig((prev) => ({ ...prev, [key]: e.target.value }))
                              }
                              placeholder={field.placeholder || ''}
                              className="w-full rounded-[5px] bg-[var(--bg-subtle)] border border-[var(--line)] px-4 py-2.5 text-xs font-mono text-[var(--fg)] focus:outline-none focus:border-[var(--accent-bright)] transition-colors"
                            />
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {currentStep === 2 && selectedProduct && (
            <div className="space-y-6">
              <h2 className="text-base font-semibold text-[var(--fg)]">Order Summary</h2>
              <div className="divide-y divide-[var(--line)] border-t border-[var(--line)] text-xs">
                <div className="flex justify-between py-3">
                  <span className="text-[var(--fg-muted)]">Plan</span>
                  <span className="font-mono text-[var(--fg)]">{selectedProduct.name}</span>
                </div>
                {isGameCategory && activeGame ? (
                  <div className="flex justify-between py-3">
                    <span className="text-[var(--fg-muted)]">Game</span>
                    <span className="font-mono text-[var(--fg)]">{activeGame.name}</span>
                  </div>
                ) : null}
                {selectedProduct.quota_gb ? (
                  <div className="flex justify-between py-3">
                    <span className="text-[var(--fg-muted)]">Storage Quota</span>
                    <span className="font-mono text-[var(--fg)]">{selectedProduct.quota_gb} GB</span>
                  </div>
                ) : null}
                {isDedicatedConfigurable && rsOptions?.groups && (
                  <>
                    <div className="flex justify-between py-3 gap-4">
                      <span className="text-[var(--fg-muted)]">Billing Cycle</span>
                      <span className="font-mono text-[var(--fg)] capitalize">{rsBillingCycle}</span>
                    </div>
                    {rsHostname.trim() && (
                      <div className="flex justify-between py-3 gap-4">
                        <span className="text-[var(--fg-muted)]">Hostname</span>
                        <span className="font-mono text-[var(--fg)]">{rsHostname.trim()}</span>
                      </div>
                    )}
                    {rsOptions.groups.map((grp: any) => {
                      const addonId = rsConfigOptions[String(grp.group_id)];
                      const opt = (grp.options || []).find(
                        (o: any) => Number(o.addon_id) === Number(addonId),
                      );
                      if (!opt) return null;
                      return (
                        <div key={grp.group_id} className="flex justify-between py-2.5 gap-4">
                          <span className="text-[var(--fg-muted)]">{grp.description}</span>
                          <span className="font-mono text-[var(--fg)] truncate max-w-[260px]">
                            {opt.addon_description}
                          </span>
                        </div>
                      );
                    })}
                  </>
                )}
                {customFields.length > 0 &&
                  customFields.map((field: any) => {
                    const key = field.variable || field.id;
                    const val = customConfig[key];
                    if (val === undefined || val === null || val === '') return null;
                    return (
                      <div key={field.id || key} className="flex justify-between py-3 gap-4">
                        <span className="text-[var(--fg-muted)]">{field.label || key}</span>
                        <span className="font-mono text-[var(--fg)] truncate max-w-[260px]">
                          {field.type === 'password'
                            ? '••••••••'
                            : typeof val === 'boolean'
                              ? val
                                ? 'Yes'
                                : 'No'
                              : String(val)}
                        </span>
                      </div>
                    );
                  })}
                <div className="flex justify-between py-3">
                  <span className="text-[var(--fg-muted)]">
                    {isDedicatedConfigurable ? `Net Term (${rsBillingCycle})` : 'Net Monthly'}
                  </span>
                  <span className="font-mono text-[var(--fg)]">€{recurringNet.toFixed(2)}</span>
                </div>
                {setupFeeNet > 0 && (
                  <div className="flex justify-between py-3">
                    <span className="text-[var(--fg-muted)]">One-Time Setup Fee (Net)</span>
                    <span className="font-mono text-[var(--fg)]">€{setupFeeNet.toFixed(2)}</span>
                  </div>
                )}
                {coupon && (
                  <div className="flex justify-between py-3">
                    <span className="text-[var(--fg-muted)]">Discount ({coupon.code})</span>
                    <span className="font-mono text-[var(--fg)]">−€{couponDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between py-3">
                  <span className="text-[var(--fg-muted)]">
                    {smallBusinessExempt || taxRatePercent <= 0
                      ? 'VAT (Kleinunternehmer § 19 UStG)'
                      : `${taxRatePercent}% VAT`}
                  </span>
                  <span className="font-mono text-[var(--fg)]">€{vat.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-3 text-sm font-semibold">
                  <span className="text-[var(--fg)]">
                    {smallBusinessExempt || taxRatePercent <= 0
                      ? isDedicatedConfigurable
                        ? 'Total Due Today'
                        : 'Total Monthly'
                      : isDedicatedConfigurable
                        ? 'Total Due Today (Gross)'
                        : 'Total Monthly (Gross)'}
                  </span>
                  <span className="font-mono text-[var(--accent-bright)]">€{total.toFixed(2)}</span>
                </div>
              </div>
              {selectedProduct && baseTotal > 0 && (
                <div className="mt-4">
                  <CouponField
                    productId={selectedProduct.id}
                    billingCycle={isDedicatedConfigurable ? rsBillingCycle : undefined}
                    configOptions={isDedicatedConfigurable ? rsConfigOptions : undefined}
                    applied={coupon}
                    onChange={setCoupon}
                  />
                </div>
              )}
              {activeOcdPlanCheck && !activeOcdPlanCheck.compatible && activeOcdPlanCheck.warning && (
                <div
                  role="alert"
                  className="mt-4 rounded-[5px] border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{activeOcdPlanCheck.warning}</span>
                </div>
              )}
              {isDedicatedConfigurable && (
                <div className="mt-4 rounded-[5px] border border-[var(--accent-bright)]/30 bg-[var(--accent-subtle)] px-4 py-3 text-xs text-[var(--fg-muted)]">
                  <strong className="text-[var(--fg)]">Provisioning Lead Time:</strong>{' '}
                  Dedicated server provisioning regularly takes <strong>up to 7 business days</strong>{' '}
                  after payment succeeds. You will receive an order confirmation and access details by email.
                </div>
              )}
              {(!stripePromise || total <= 0) && (
                <label className="mt-4 flex items-start gap-2.5 cursor-pointer select-none text-[11px] text-[var(--fg-muted)] leading-relaxed">
                  <input
                    type="checkbox"
                    checked={freeOrderLegalAccepted}
                    onChange={(e) => setFreeOrderLegalAccepted(e.target.checked)}
                    className="mt-0.5 w-3.5 h-3.5 rounded border-[var(--line)] accent-[var(--accent)] shrink-0"
                  />
                  <span>
                    I agree to the{' '}
                    <a href="/legal/terms" target="_blank" rel="noreferrer" className="underline hover:text-[var(--fg)]">
                      Terms of Service
                    </a>
                    ,{' '}
                    <a href="/legal/hosting-terms" target="_blank" rel="noreferrer" className="underline hover:text-[var(--fg)]">
                      Hosting Terms
                    </a>
                    ,{' '}
                    <a href="/legal/aup" target="_blank" rel="noreferrer" className="underline hover:text-[var(--fg)]">
                      Acceptable Use Policy
                    </a>
                    , and{' '}
                    <a href="/legal/cancellation" target="_blank" rel="noreferrer" className="underline hover:text-[var(--fg)]">
                      Cancellation Policy
                    </a>
                    , and request immediate provisioning.
                  </span>
                </label>
              )}
            </div>
          )}

          {currentStep === 3 && clientSecret && stripePromise && (
            <Elements
              stripe={stripePromise}
              options={{
                clientSecret,
                appearance: {
                  theme:
                    typeof document !== 'undefined' &&
                    document.documentElement.classList.contains('light')
                      ? 'stripe'
                      : 'night',
                  variables: {
                    colorPrimary: '#8152F5',
                    colorBackground:
                      typeof document !== 'undefined' &&
                      document.documentElement.classList.contains('light')
                        ? '#FFFFFF'
                        : '#101014',
                    colorText:
                      typeof document !== 'undefined' &&
                      document.documentElement.classList.contains('light')
                        ? '#09090D'
                        : '#F4F4F6',
                  },
                },
              }}
            >
              <CheckoutForm onSuccess={handleCreateOrder} totalGross={total} />
            </Elements>
          )}

          {currentStep === 4 && (
            <div className="py-12 text-center space-y-3">
              <div className="w-8 h-8 rounded-full border-2 border-[var(--accent-bright)] border-t-transparent animate-spin mx-auto" />
              <div className="text-sm font-medium text-[var(--fg)]">
                {isDedicatedConfigurable
                  ? 'Submitting dedicated server order...'
                  : 'Provisioning resource...'}
              </div>
              <p className="text-xs text-[var(--fg-muted)]">
                {isDedicatedConfigurable
                  ? 'Payment succeeded. Dedicated server provisioning regularly takes up to 7 business days after payment — we will send updates and credentials by email.'
                  : 'Allocating resource and configuring access credentials.'}
              </p>
            </div>
          )}

          {currentStep < 3 && (
            <div className="mt-8 flex items-center justify-between">
              {currentStep > 0 ? (
                <button
                  type="button"
                  onClick={prevStep}
                  className="vs-btn-secondary px-4 py-2 text-xs font-medium"
                >
                  Back
                </button>
              ) : (
                <div />
              )}

              {currentStep < 2 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={!selectedProduct}
                  className="vs-btn-primary px-5 py-2 text-xs font-medium disabled:opacity-50"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleProceedToPayment}
                  disabled={submitting || ((!stripePromise || total <= 0) && !freeOrderLegalAccepted)}
                  className="vs-btn-primary px-5 py-2 text-xs font-medium disabled:opacity-50"
                >
                  {submitting
                    ? 'Initializing...'
                    : stripePromise && total > 0
                      ? 'Proceed to Payment'
                      : 'Deploy Now'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Live Deployment Summary Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <OcdGlassPanel
            material="clear"
            radius={18}
            refraction={44}
            filaments="subtle"
            className="p-6"
            contentClassName="space-y-5"
          >
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <span className="text-xs font-mono uppercase tracking-[0.06em] text-[var(--fg-faint)]">
              Deployment Spec
            </span>
            <span className="text-[11px] font-mono text-[var(--accent-bright)] uppercase">
              {category}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--fg-muted)]">Selected Plan</span>
              <span className="font-mono text-[var(--fg)] font-medium">
                {selectedProduct?.name || 'None'}
              </span>
            </div>
            {selectedProduct?.quota_gb ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Storage Quota</span>
                <span className="font-mono text-[var(--fg)]">
                  {selectedProduct.quota_gb} GB
                </span>
              </div>
            ) : null}
            {selectedProduct?.specs &&
              Object.entries(selectedProduct.specs)
                .slice(0, 4)
                .map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-2">
                    <span className="text-[var(--fg-muted)] capitalize">
                      {k.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono text-[var(--fg)] truncate max-w-[180px]">
                      {String(v)}
                    </span>
                  </div>
                ))}
            {isDedicatedConfigurable && rsOptions?.groups && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--fg-muted)]">Billing Cycle</span>
                  <span className="font-mono text-[var(--fg)] capitalize">{rsBillingCycle}</span>
                </div>
                {rsOptions.groups.slice(0, 6).map((grp: any) => {
                  const addonId = rsConfigOptions[String(grp.group_id)];
                  const opt = (grp.options || []).find(
                    (o: any) => Number(o.addon_id) === Number(addonId),
                  );
                  if (!opt) return null;
                  return (
                    <div key={grp.group_id} className="flex items-center justify-between gap-2">
                      <span className="text-[var(--fg-muted)] truncate max-w-[120px]">
                        {grp.description}
                      </span>
                      <span className="font-mono text-[var(--fg)] truncate max-w-[160px]">
                        {opt.addon_description}
                      </span>
                    </div>
                  );
                })}
              </>
            )}
            {customFields.length > 0 &&
              customFields.map((field: any) => {
                const key = field.variable || field.id;
                const val = customConfig[key];
                if (val === undefined || val === null || val === '') return null;
                return (
                  <div key={field.id || key} className="flex items-center justify-between gap-2">
                    <span className="text-[var(--fg-muted)]">{field.label || key}</span>
                    <span className="font-mono text-[var(--fg)] truncate max-w-[180px]">
                      {field.type === 'password'
                        ? '••••••••'
                        : typeof val === 'boolean'
                          ? val
                            ? 'Yes'
                            : 'No'
                          : String(val)}
                    </span>
                  </div>
                );
              })}
          </div>

          <div className="border-t border-[var(--line)] pt-4 space-y-2 text-xs">
            <div className="flex justify-between text-[var(--fg-muted)]">
              <span>{isDedicatedConfigurable ? `Net (${rsBillingCycle})` : 'Net Monthly'}</span>
              <span className="font-mono text-[var(--fg)]">€{recurringNet.toFixed(2)}</span>
            </div>
            {setupFeeNet > 0 && (
              <div className="flex justify-between text-[var(--fg-muted)]">
                <span>Setup Fee (Net)</span>
                <span className="font-mono text-[var(--fg)]">€{setupFeeNet.toFixed(2)}</span>
              </div>
            )}
            {coupon && (
              <div className="flex justify-between text-[var(--fg-muted)]">
                <span>Discount ({coupon.code})</span>
                <span className="font-mono text-[var(--fg)]">−€{couponDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[var(--fg-muted)]">
              <span>
                {smallBusinessExempt || taxRatePercent <= 0
                  ? 'VAT (Kleinunternehmer § 19 UStG)'
                  : `${taxRatePercent}% VAT`}
              </span>
              <span className="font-mono text-[var(--fg)]">€{vat.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[var(--line)] text-sm font-semibold">
              <span className="text-[var(--fg)]">
                {setupFeeNet > 0
                  ? 'Total Due'
                  : isDedicatedConfigurable
                    ? `Total / ${rsBillingCycle}`
                    : 'Total / mo'}
              </span>
              <span className="font-mono text-[var(--accent-bright)]">€{total.toFixed(2)}</span>
            </div>
          </div>
          </OcdGlassPanel>
        </aside>
      </div>
    </div>
  );
}
