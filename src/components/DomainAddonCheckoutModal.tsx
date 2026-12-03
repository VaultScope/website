import { useEffect, useState } from 'react';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { X, ShieldCheck, Lock } from 'lucide-react';
import { api } from '../lib/api';

interface AddonPaymentIntentResp {
  client_secret: string;
  payment_intent_id: string;
  publishable_key: string;
  subtotal: string;
  tax_rate: string;
  tax_amount: string;
  total: string;
  currency: string;
}

function AddonCheckoutForm({
  total,
  taxRate,
  paymentIntentId,
  onSuccess,
  onCancel,
}: {
  total: string;
  taxRate: string;
  paymentIntentId: string;
  onSuccess: (message?: string) => void;
  onCancel: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      });
      if (result.error) {
        setError(result.error.message || 'Payment failed');
        setSubmitting(false);
        return;
      }
      const confirmedId = result.paymentIntent?.id || paymentIntentId;
      const res: any = await api.post('/storefront/ocd/domains/addon', {
        payment_intent_id: confirmedId,
      });
      onSuccess(res?.message);
    } catch (err: any) {
      setError(err?.message || 'Failed to activate OCD Domain Add-On');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--line)] p-3.5 text-xs space-y-1">
        <div className="flex justify-between text-[var(--fg-muted)]">
          <span>Account-Level OCD Domain Add-On (Monthly)</span>
          <span className="font-mono text-[var(--fg)]">€1.99</span>
        </div>
        <div className="flex justify-between text-[var(--fg-muted)]">
          <span>Tax ({taxRate}%)</span>
          <span className="font-mono text-[var(--fg)]">Included / Calculated</span>
        </div>
        <div className="pt-1.5 border-t border-[var(--line)] flex justify-between font-semibold text-[var(--fg)]">
          <span>Total Due Today</span>
          <span className="font-mono">€{Number(total || 1.99).toFixed(2)}</span>
        </div>
      </div>

      <PaymentElement />

      {error && (
        <div className="p-3 rounded-lg bg-[var(--err-bg)] border border-[var(--err)]/30 text-xs text-[var(--err)]">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--line)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || submitting}
          className="vs-btn-primary px-4 py-2 text-xs font-medium cursor-pointer disabled:opacity-50"
        >
          <Lock className="w-3.5 h-3.5" />
          {submitting ? 'Processing Payment...' : `Pay €${Number(total || 1.99).toFixed(2)} & Activate`}
        </button>
      </div>
    </form>
  );
}

export function DomainAddonCheckoutModal({
  open,
  onClose,
  onActivated,
}: {
  open: boolean;
  onClose: () => void;
  onActivated: (message?: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [intentData, setIntentData] = useState<AddonPaymentIntentResp | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setInitError(null);
    setIntentData(null);
    api
      .post<AddonPaymentIntentResp>('/storefront/ocd/domains/addon/payment-intent', {})
      .then((res) => {
        if (!active) return;
        setIntentData(res);
        const pubKey = res.publishable_key || import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';
        if (!pubKey) {
          setInitError('Stripe publishable key is not configured.');
        } else {
          setStripePromise(loadStripe(pubKey));
        }
      })
      .catch((err: any) => {
        if (!active) return;
        setInitError(err?.message || 'Failed to initialize checkout');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  return (
    <div className="vs-modal-backdrop">
      <div className="vs-modal-panel max-w-md overflow-hidden p-6 space-y-4">
        <div className="relative z-10 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-bright)]" />
              Unlock OCD Account Domain Add-On
            </div>
            <p className="text-xs text-[var(--fg-muted)]">
              €1.99/mo per Account — Unlimited Custom Domains + 5 Additional VaultScope Subdomains.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            aria-label="Close checkout"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading && (
          <div className="py-8 text-center text-xs text-[var(--fg-muted)]">
            Initializing secure Stripe checkout...
          </div>
        )}

        {initError && (
          <div className="p-3 rounded-lg bg-[var(--err-bg)] border border-[var(--err)]/30 text-xs text-[var(--err)]">
            {initError}
          </div>
        )}

        {!loading && !initError && intentData && stripePromise && (
          <Elements
            stripe={stripePromise}
            options={{
              clientSecret: intentData.client_secret,
              appearance: {
                theme: isDark ? 'night' : 'stripe',
                variables: { colorPrimary: '#8152F5' },
              },
            }}
          >
            <AddonCheckoutForm
              total={intentData.total}
              taxRate={intentData.tax_rate}
              paymentIntentId={intentData.payment_intent_id}
              onSuccess={(msg) => {
                onActivated(msg);
                onClose();
              }}
              onCancel={onClose}
            />
          </Elements>
        )}
        </div>
      </div>
    </div>
  );
}
