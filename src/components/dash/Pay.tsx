import { useState, type FormEvent, type ReactNode } from 'react';
import { Elements, ExpressCheckoutElement, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { language, t } from '../../i18n/pair';
import { problem, Told } from '../../lib/problem';
import { complete, keep, type Purchase } from '../../lib/purchase';
import { Btn } from '../site';
import { Consents } from './legal';

export interface PayProps {
  /** Stripe's public key. */
  stripeKey: string;
  clientSecret: string;
  /** What to do with the payment. */
  purchase: Purchase;
  /** On the button. It has to say that this costs money, and how much. */
  label: string;
  /** What has to be agreed to first. */
  consents?: ReactNode[];
  /** It is paid, and the purchase is complete. */
  onDone: (answer: Record<string, any>) => void;
  /** Buttons beside the one that pays. */
  children?: ReactNode;
}

const loaded = new Map<string, Promise<Stripe | null>>();
function stripeFor(key: string) {
  if (!loaded.has(key)) loaded.set(key, loadStripe(key));
  return loaded.get(key)!;
}

/** Stripe's form. This file is the only one that brings Stripe along: load it when someone pays. */
export default function Pay(props: PayProps) {
  const dark = !document.documentElement.classList.contains('light');
  return (
    <Elements
      key={props.clientSecret}
      stripe={stripeFor(props.stripeKey)}
      options={{
        clientSecret: props.clientSecret,
        locale: language(),
        appearance: {
          theme: dark ? 'night' : 'stripe',
          variables: { colorPrimary: '#8152F5', colorBackground: dark ? '#0e0e11' : '#ffffff', colorText: dark ? '#f1f1f4' : '#0e0e12', borderRadius: '20px', fontSizeBase: '16px' },
        },
      }}
    >
      <Form {...props} />
    </Elements>
  );
}

function Form({ clientSecret, purchase, label, consents = [], onDone, children }: PayProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [given, setGiven] = useState<boolean[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wallets, setWallets] = useState(false);
  /** Set once Stripe has the money. Trying again then only completes the purchase. */
  const [paid, setPaid] = useState(false);
  const payment = clientSecret.split('_secret_')[0];
  const agreed = consents.every((_, i) => given[i]);

  const pay = async () => {
    if (!stripe || !elements || busy) return;
    if (!agreed) {
      setError(t('Please confirm the Terms, Cancellation Policy and your consent to immediate provisioning before completing your order.', 'Bitte bestätigen Sie zuerst die Geschäftsbedingungen, die Widerrufsbelehrung und Ihr Einverständnis mit dem sofortigen Beginn der Einrichtung.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (!paid) {
        keep(payment, purchase);
        const { error: refused } = await stripe.confirmPayment({
          elements,
          confirmParams: { return_url: `${window.location.origin}/dashboard/paid` },
          redirect: 'if_required',
        });
        if (refused) throw new Told(refused.message || t('The payment did not go through.', 'Die Zahlung ist fehlgeschlagen.'));
        setPaid(true);
      }
      onDone(await complete(payment, purchase));
    } catch (e) {
      setError(problem(e, t('The payment could not be checked. Try again.', 'Die Zahlung konnte nicht geprüft werden. Bitte versuchen Sie es noch einmal.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="grid gap-5"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void pay();
      }}
    >
      {!paid && (
        <>
          <div className={wallets ? 'grid gap-4' : undefined}>
            <ExpressCheckoutElement
              options={{
                paymentMethods: { applePay: 'always', googlePay: 'always', link: 'auto' },
                paymentMethodOrder: ['apple_pay', 'google_pay', 'link'],
                buttonType: { applePay: 'buy', googlePay: 'buy' },
                buttonTheme: { applePay: 'white-outline', googlePay: 'black' },
                layout: { maxColumns: 2, maxRows: 1 },
              }}
              onReady={({ availablePaymentMethods: a }) => setWallets(!!(a && (a.applePay || a.googlePay || a.link)))}
              onClick={(e) => {
                // Without the consents the wallet stays shut.
                if (agreed) return e.resolve();
                e.reject();
                void pay();
              }}
              onConfirm={pay}
            />
            {wallets && <p className="s-note text-center">{t('or with a card, PayPal, Klarna or SEPA', 'oder mit Karte, PayPal, Klarna oder SEPA')}</p>}
          </div>
          <PaymentElement
            options={{
              layout: 'tabs',
              wallets: { applePay: 'auto', googlePay: 'auto' },
              paymentMethodOrder: ['apple_pay', 'google_pay', 'card', 'paypal', 'klarna', 'sepa_debit'],
            }}
          />
          {consents.length > 0 && (
            <Consents
              texts={consents}
              given={given}
              onChange={(next) => {
                setGiven(next);
                setError('');
              }}
            />
          )}
        </>
      )}
      {error && (
        <p role="alert" className="s-wrong !mx-0">
          {error}
          {paid && t(` Your payment ${payment} has been received. If trying again doesn’t help, send this number to support.`, ` Ihre Zahlung ${payment} ist eingegangen. Falls ein neuer Versuch nicht hilft, schicken Sie diese Nummer bitte an den Support.`)}
        </p>
      )}
      <div className="d-pay-end flex flex-wrap items-center justify-end gap-2">
        {children}
        <Btn type="submit" disabled={!stripe || busy || !agreed}>{busy ? t('Processing…', 'Wird verarbeitet …') : paid ? t('Try again', 'Erneut versuchen') : label}</Btn>
      </div>
    </form>
  );
}
