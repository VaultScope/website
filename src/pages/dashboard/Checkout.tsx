import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { KeyRound, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api';
import { CheckoutForm } from './NewService';

interface CheckoutData {
  id: string;
  status: 'pending' | 'completed' | 'expired' | 'cancelled';
  product_id: string;
  product_name: string;
  product_category: string;
  payload: Record<string, unknown> & {
    billing_cycle?: string;
    config_options?: Record<string, number>;
    config?: Record<string, unknown> & { app_slug?: string; env?: Record<string, string> };
    hostname?: string;
  };
  amount_net: string | number;
  amount_gross: string | number;
  currency: string;
  service_id: string | null;
  created_via_api_key: string | null;
  expires_at: string;
  created_at: string;
}

const CATEGORY_PATH: Record<string, string> = { odp: 'odp', dedicated: 'ds', vps: 'vps', storage: 'sftp' };

function money(v: string | number, currency: string) {
  const n = Number(v);
  return Number.isFinite(n)
    ? n.toLocaleString(undefined, { style: 'currency', currency: currency || 'EUR' })
    : String(v);
}

function servicePath(category: string, id: string | null) {
  const key = category.toLowerCase();
  const seg = CATEGORY_PATH[key] ?? (key.includes('storage') ? 'sftp' : 'odp');
  return seg === 'sftp' || !id ? `/dashboard/${seg}` : `/dashboard/${seg}/${id}`;
}

/**
 * Completes an order placed with an API key (REST or MCP). The key could not pay,
 * so the order was parked as a checkout; the customer pays here in the browser.
 */
export function Checkout() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<CheckoutData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [clientSecret, setClientSecret] = useState('');
  const [step, setStep] = useState<'review' | 'pay' | 'placing' | 'done'>('review');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get<CheckoutData>(`/storefront/orders/checkouts/${encodeURIComponent(id ?? '')}`)
      .then((d) => active && setData(d))
      .catch((e: unknown) => active && setLoadError(e instanceof Error ? e.message : 'Checkout not found'));
    api
      .get<{ stripe_public_key?: string; stripe_publishable_key?: string }>('/storefront/config')
      .then((cfg) => {
        const key = cfg?.stripe_public_key || cfg?.stripe_publishable_key || import.meta.env.VITE_STRIPE_PUBLIC_KEY || '';
        if (active && key) setStripePromise(loadStripe(key));
      })
      .catch(() => {
        const key = import.meta.env.VITE_STRIPE_PUBLIC_KEY || '';
        if (active && key) setStripePromise(loadStripe(key));
      });
    return () => {
      active = false;
    };
  }, [id]);

  const startPayment = async () => {
    if (!data) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.post<{ client_secret?: string | null; free?: boolean }>('/storefront/orders/create-payment-intent', {
        product_id: data.product_id,
        billing_cycle: data.payload.billing_cycle,
        config_options: data.payload.config_options,
        config: data.payload.config,
        ...(typeof data.payload.promo_code === 'string' ? { promo_code: data.payload.promo_code } : {}),
      });
      if (res?.free) {
        // Nothing to pay after the discount.
        setBusy(false);
        await placeOrder();
        return;
      }
      if (!res?.client_secret) throw new Error('Payment could not be started');
      setClientSecret(res.client_secret);
      setStep('pay');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Payment could not be started');
    } finally {
      setBusy(false);
    }
  };

  const placeOrder = async (paymentIntentId?: string) => {
    if (!data) return;
    setStep('placing');
    setError('');
    const pi = paymentIntentId || (clientSecret.includes('_secret_') ? clientSecret.split('_secret_')[0] : undefined);
    try {
      const res = await api.post<{ service_id?: string }>('/storefront/orders', {
        ...data.payload,
        product_id: data.product_id,
        payment_intent_id: pi,
        checkout_id: data.id,
      });
      setStep('done');
      window.setTimeout(() => navigate(servicePath(data.product_category, res?.service_id ?? null)), 1200);
    } catch (e: unknown) {
      setError(
        `${e instanceof Error ? e.message : 'The order could not be placed'}. Your payment was received; contact support with checkout ${data.id} if the service does not appear.`,
      );
      setStep('pay');
    }
  };

  if (loadError) {
    return (
      <div className="vs-card p-6 space-y-2 max-w-2xl">
        <h1 className="text-lg font-semibold text-[var(--fg)]">Checkout not found</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          This link is invalid or belongs to another account. Sign in with the account that owns the API key.
        </p>
        <Link to="/dashboard/orders" className="vs-link text-sm">
          Go to orders
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className="p-6 text-xs text-[var(--fg-muted)]">Loading checkout...</div>;
  }

  const cfg = data.payload.config ?? {};
  const appSlug = cfg.app_slug;
  const envNames = Object.keys(cfg.env ?? {});
  const hasCompose = typeof cfg.custom_compose_yaml === 'string' && cfg.custom_compose_yaml.trim() !== '';
  const targetNode = typeof cfg.ocd_target_node_id === 'string' ? cfg.ocd_target_node_id : null;
  const promo = typeof data.payload.promo_code === 'string' ? data.payload.promo_code : null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-5 border-b border-[var(--line)] space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)]">Complete your order</h1>
        <p className="text-xs text-[var(--fg-muted)]">
          This order was prepared with an API key. Review it and pay to start provisioning.
        </p>
      </div>

      <section className="vs-card p-5 space-y-4" aria-labelledby="checkout-summary">
        <h2 id="checkout-summary" className="text-sm font-semibold text-[var(--fg)]">
          Order summary
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
          <div>
            <dt className="text-[var(--fg-muted)]">Product</dt>
            <dd className="text-[var(--fg)] font-medium">{data.product_name}</dd>
          </div>
          {appSlug && (
            <div>
              <dt className="text-[var(--fg-muted)]">App</dt>
              <dd className="text-[var(--fg)] font-mono">{appSlug}</dd>
            </div>
          )}
          {data.payload.hostname && (
            <div>
              <dt className="text-[var(--fg-muted)]">Name</dt>
              <dd className="text-[var(--fg)] font-mono">{data.payload.hostname}</dd>
            </div>
          )}
          {envNames.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="text-[var(--fg-muted)]">Environment variables ({envNames.length})</dt>
              <dd className="text-[var(--fg)] font-mono break-all">{envNames.join(', ')}</dd>
            </div>
          )}
          {hasCompose && (
            <div className="sm:col-span-2">
              <dt className="text-[var(--fg-muted)]">Custom Docker Compose file</dt>
              <dd>
                <details>
                  <summary className="cursor-pointer text-[var(--fg)]">Show the file that will run</summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded border border-[var(--line)] p-2 text-[11px] whitespace-pre">
                    {String(cfg.custom_compose_yaml)}
                  </pre>
                </details>
              </dd>
            </div>
          )}
          {targetNode && (
            <div>
              <dt className="text-[var(--fg-muted)]">Runs on your node</dt>
              <dd className="text-[var(--fg)] font-mono break-all">{targetNode}</dd>
            </div>
          )}
          {promo && (
            <div>
              <dt className="text-[var(--fg-muted)]">Promo code</dt>
              <dd className="text-[var(--fg)] font-mono">{promo}</dd>
            </div>
          )}
          <div>
            <dt className="text-[var(--fg-muted)]">Billing</dt>
            <dd className="text-[var(--fg)]">{data.payload.billing_cycle ?? 'monthly'}</dd>
          </div>
          <div>
            <dt className="text-[var(--fg-muted)]">Total due now</dt>
            <dd className="text-[var(--fg)] font-semibold">
              {money(data.amount_gross, data.currency)}{' '}
              <span className="font-normal text-[var(--fg-muted)]">({money(data.amount_net, data.currency)} net)</span>
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-4 text-[11px] text-[var(--fg-muted)]">
          {data.created_via_api_key && (
            <span className="inline-flex items-center gap-1">
              <KeyRound className="w-3 h-3" /> Created by key &ldquo;{data.created_via_api_key}&rdquo;
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> Link valid until {new Date(data.expires_at).toLocaleString()}
          </span>
        </div>
        <p className="text-[11px] text-[var(--fg-muted)] border-t border-[var(--line)] pt-3">
          Only pay if you or your assistant asked for this order. If you don&rsquo;t recognise it, don&rsquo;t pay: revoke the key
          under <Link to="/dashboard/api" className="vs-link">API keys</Link>; the link expires on its own.
        </p>
      </section>

      {error && (
        <div role="alert" className="rounded-md border border-[var(--err-border)] bg-[var(--err-bg)] px-4 py-3 text-xs text-[var(--err)]">
          {error}
        </div>
      )}

      {data.status === 'completed' || step === 'done' ? (
        <div className="vs-card p-5 flex items-start gap-3" role="status">
          <CheckCircle2 className="w-5 h-5 text-[var(--ok)] shrink-0" />
          <div className="space-y-1 text-sm">
            <p className="font-medium text-[var(--fg)]">Paid. Provisioning has started.</p>
            <Link to={servicePath(data.product_category, data.service_id)} className="vs-link">
              Open the service
            </Link>
          </div>
        </div>
      ) : data.status !== 'pending' ? (
        <div className="vs-card p-5 flex items-start gap-3" role="status">
          <AlertTriangle className="w-5 h-5 text-[var(--warn)] shrink-0" />
          <div className="space-y-1 text-sm">
            <p className="font-medium text-[var(--fg)]">This checkout link has {data.status}.</p>
            <p className="text-[var(--fg-muted)]">
              Nothing was charged. Place the order again with your API key, or order in the dashboard.
            </p>
            <Link to="/dashboard/new" className="vs-link">
              Order in the dashboard
            </Link>
          </div>
        </div>
      ) : step === 'review' ? (
        <button
          type="button"
          onClick={() => void startPayment()}
          disabled={busy || !stripePromise}
          className="vs-btn-primary h-10 px-5 text-sm rounded-md disabled:opacity-50"
        >
          {busy ? 'Preparing payment...' : !stripePromise ? 'Payments unavailable' : 'Continue to payment'}
        </button>
      ) : step === 'placing' ? (
        <div className="vs-card p-5 text-sm text-[var(--fg-muted)]" role="status">
          Placing your order...
        </div>
      ) : (
        clientSecret &&
        stripePromise && (
          <div className="vs-card p-5">
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <CheckoutForm onSuccess={(pi) => void placeOrder(pi)} totalGross={Number(data.amount_gross)} />
            </Elements>
          </div>
        )
      )}
    </div>
  );
}
