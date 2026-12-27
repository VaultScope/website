import { api } from './api';
import type { ServiceKind } from './serviceKind';

/**
 * What is left to do once a payment went through. It is kept in this tab until it is done, because
 * PayPal, Klarna and some banks take the browser to a page of their own and back (/dashboard/paid).
 */
export interface Purchase {
  /** The request that completes it. `payment_intent_id` is added. */
  path: string;
  body: Record<string, unknown>;
  /** An order leads to its new service, everything else back to `back`. */
  service?: ServiceKind;
  /** What the customer calls the new service. */
  name?: string;
  back: string;
  /** What to say when it is done. */
  done: string;
}

const KEY = 'vs_purchase';

export function keep(payment: string, purchase: Purchase) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ payment, purchase }));
  } catch {
    // Without storage only payments that open their own page are affected.
  }
}

/** The purchase that belongs to a payment, if it was started in this tab and isn't done. */
export function kept(payment: string): Purchase | null {
  try {
    const known = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return known?.payment === payment ? known.purchase : null;
  } catch {
    return null;
  }
}

/** Completes a purchase. The API takes every payment only once, so asking again is safe. */
export async function complete<T = Record<string, any>>(payment: string | undefined, purchase: Purchase): Promise<T> {
  const answer = await api.post<T>(purchase.path, payment ? { ...purchase.body, payment_intent_id: payment } : purchase.body);
  sessionStorage.removeItem(KEY);
  const id = purchase.name && (answer as Record<string, any>)?.service_id;
  // It has a name already, so the order doesn't fail over this.
  if (id) await api.patch(`/storefront/services/${id}`, { name: purchase.name }).catch(() => {});
  return answer;
}

/** Stripe's public key: from the API, or built in. */
export const stripeKeyOf = (config: { stripe_public_key?: string | null; stripe_publishable_key?: string | null } | null | undefined): string =>
  config?.stripe_public_key || config?.stripe_publishable_key || import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || import.meta.env.VITE_STRIPE_PUBLIC_KEY || '';
