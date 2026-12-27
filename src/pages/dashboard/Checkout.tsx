import { lazy, Suspense, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Def, Defs, Fold, None, Page, Panel, Wait } from '../../components/dash';
import { Consents, freeConsents, orderConsents } from '../../components/dash/legal';
import { notNow } from '../../components/dash/Order';
import { LoadError } from '../../components/LoadError';
import { Btn, To } from '../../components/site';
import { useToast } from '../../components/Toast';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { euro, time } from '../../lib/format';
import { changed, useData } from '../../lib/live';
import { eachPeriod, KIND_OF, monthsOf, orderType } from '../../lib/order';
import { problem, Told } from '../../lib/problem';
import { complete, stripeKeyOf, type Purchase } from '../../lib/purchase';
import { managePath } from '../../lib/serviceKind';

const Pay = lazy(() => import('../../components/dash/Pay'));

interface CheckoutData {
  id: string;
  status: 'pending' | 'completed' | 'expired' | 'cancelled';
  product_id: string;
  product_name: string;
  product_category: string;
  payload: Record<string, any> & {
    billing_cycle?: string;
    config_options?: Record<string, number>;
    config?: Record<string, any> & { app_slug?: string; env?: Record<string, string> };
    hostname?: string;
    promo_code?: string;
  };
  amount_net: string | number;
  amount_gross: string | number;
  currency: string;
  service_id: string | null;
  created_via_api_key: string | null;
  expires_at: string;
}

/**
 * Completes an order that was placed with an API key. A key can't pay, so the order waits here
 * for its customer.
 */
export function Checkout() {
  const { id = '' } = useParams<{ id: string }>();
  const path = `/storefront/orders/checkouts/${encodeURIComponent(id)}`;
  const { data, error, reload } = useData<CheckoutData>(path);
  const { data: config } = useData<{ stripe_public_key?: string | null }>('/storefront/config');
  const [secret, setSecret] = useState('');
  const [free, setFree] = useState(false);
  const [given, setGiven] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const navigate = useNavigate();
  const toast = useToast();
  const { localePath } = useLanguage();

  if (!data) {
    const gone = error && [403, 404].includes((error as { status?: number }).status ?? 404);
    return (
      <Page title={gone ? t('Order not found', 'Bestellung nicht gefunden') : t('Complete your order', 'Bestellung abschließen')} heading={gone ? <span /> : undefined}>
        {!error ? (
          <Wait rows={3} height={96} />
        ) : gone ? (
          <None title={t('Order not found', 'Bestellung nicht gefunden')} act={<Btn soft href="/dashboard">{t('Go to your services', 'Zu Ihren Diensten')}</Btn>}>{t('This link is invalid or belongs to another account. Sign in with the account that owns the API key.', 'Dieser Link ist ungültig oder gehört zu einem anderen Konto. Melden Sie sich mit dem Konto an, zu dem der API-Schlüssel gehört.')}</None>
        ) : (
          <LoadError one what={t('this order', 'diese Bestellung')} onRetry={reload} />
        )}
      </Page>
    );
  }

  const kind = KIND_OF[orderType(data.product_category)];
  const { config: settings = {}, promo_code, hostname, billing_cycle } = data.payload;
  const env = Object.keys(settings.env ?? {});
  const compose = typeof settings.custom_compose_yaml === 'string' ? settings.custom_compose_yaml.trim() : '';
  const vat = Number(data.amount_gross) - Number(data.amount_net);
  const purchase: Purchase = {
    path: '/storefront/orders',
    body: { ...data.payload, product_id: data.product_id, checkout_id: data.id },
    service: kind,
    back: '/dashboard',
    done: t(`${data.product_name.trim()} is being set up.`, `${data.product_name.trim()} wird eingerichtet.`),
  };

  const start = async () => {
    setBusy(true);
    setFailed('');
    try {
      const answer = await api.post<Record<string, any>>('/storefront/orders/create-payment-intent', {
        product_id: data.product_id,
        billing_cycle,
        config_options: data.payload.config_options,
        config: data.payload.config,
        ...(promo_code && { promo_code }),
      });
      if (!answer?.free && !answer?.client_secret) throw new Told(notNow());
      setFree(!!answer.free);
      setSecret(answer.client_secret ?? '');
    } catch (e) {
      setFailed(problem(e, notNow()));
    } finally {
      setBusy(false);
    }
  };
  const finish = (answer: Record<string, any>) => {
    ['/storefront/services', '/storefront/billing', '/storefront/invoices', '/storefront/ocd/', path].forEach(changed);
    toast.success(purchase.done);
    navigate(localePath(managePath(kind, answer?.service_id ?? answer?.id)), { replace: true });
  };
  const place = async () => {
    setBusy(true);
    setFailed('');
    try {
      finish(await complete(undefined, purchase));
    } catch (e) {
      setFailed(problem(e, t('The order could not be placed. Please try again.', 'Die Bestellung hat nicht geklappt. Bitte versuchen Sie es noch einmal.')));
      setBusy(false);
    }
  };

  const open = data.status === 'pending';
  return (
    <Page
      title={t('Complete your order', 'Bestellung abschließen')}
      text={open && (data.created_via_api_key ? t(`It was prepared with the API key “${data.created_via_api_key}”. Review it before paying.`, `Sie wurde mit dem API-Schlüssel „${data.created_via_api_key}“ vorbereitet. Prüfen Sie sie vor dem Bezahlen.`) : t('It was prepared with an API key. Review it before paying.', 'Sie wurde mit einem API-Schlüssel vorbereitet. Prüfen Sie sie vor dem Bezahlen.'))}
    >
      {data.status === 'completed' ? (
        <None title={t('Paid. The service is being set up.', 'Bezahlt. Der Dienst wird eingerichtet.')} act={data.service_id && <Btn href={managePath(kind, data.service_id)}>{t('Open service', 'Dienst öffnen')}</Btn>} />
      ) : !open ? (
        <None title={data.status === 'expired' ? t('This link has expired', 'Dieser Link ist abgelaufen') : t('This order was cancelled', 'Diese Bestellung wurde storniert')} act={<Btn href="/dashboard/new">{t('Order in the dashboard', 'Im Dashboard bestellen')}</Btn>}>{t('Nothing was charged. Place the order again with your API key, or order in the dashboard.', 'Es wurde nichts abgebucht. Bestellen Sie noch einmal mit Ihrem API-Schlüssel oder hier im Dashboard.')}</None>
      ) : (
        <div className="d-order">
          <div className="d-panels">
            <Panel title={t('What was ordered', 'Was bestellt wurde')}>
              <Defs>
                <Def label={t('Plan', 'Tarif')}>{data.product_name}</Def>
                {settings.app_slug && <Def label="App">{settings.app_slug}</Def>}
                {hostname && <Def label="Name">{hostname}</Def>}
                {env.length > 0 && <Def label={t(`Environment variables (${env.length})`, `Umgebungsvariablen (${env.length})`)}><span className="d-code">{env.join(', ')}</span></Def>}
                {typeof settings.ocd_target_node_id === 'string' && <Def label={t('Runs on your own server', 'Läuft auf Ihrem Server')}><span className="d-code">{settings.ocd_target_node_id}</span></Def>}
                {promo_code && <Def label={t('Discount code', 'Rabattcode')}>{promo_code}</Def>}
                <Def label={t('Link valid until', 'Link gültig bis')}>{time(data.expires_at)}</Def>
              </Defs>
              {compose && (
                <Fold label={t('Show the Docker Compose file that will be used', 'Docker-Compose-Datei anzeigen, die verwendet wird')}>
                  <div className="d-file"><pre tabIndex={0}>{compose}</pre></div>
                </Fold>
              )}
            </Panel>
            {(secret || free) && (
              <Panel title={free ? t('Confirm your order', 'Bestellung bestätigen') : t('Payment', 'Zahlung')}>
                {secret ? (
                  <Suspense fallback={<Wait rows={4} height={56} what={t('Loading the payment form', 'Das Zahlungsformular wird geladen')} />}>
                    <Pay stripeKey={stripeKeyOf(config)} clientSecret={secret} purchase={purchase} label={`${t('Order with obligation to pay', 'Zahlungspflichtig bestellen')} (${euro(data.amount_gross)})`} consents={orderConsents()} onDone={finish} />
                  </Suspense>
                ) : (
                  <div className="grid gap-5">
                    <Consents texts={freeConsents()} given={given} onChange={setGiven} />
                    <div className="flex justify-end"><Btn onClick={place} disabled={busy || !freeConsents().every((_, i) => given[i])}>{busy ? t('Ordering…', 'Wird bestellt …') : t('Order with obligation to pay', 'Zahlungspflichtig bestellen')}</Btn></div>
                  </div>
                )}
              </Panel>
            )}
          </div>
          <aside className="d-side" aria-label={t('Total', 'Summe')}>
            <div className="d-total">
              <p className="d-sum"><span>{t('Today', 'Heute')}</span><b>{euro(free ? 0 : data.amount_gross)}</b></p>
              <p className="s-note">
                {eachPeriod(monthsOf(billing_cycle)).replace(/^./, (c) => c.toUpperCase())}{t(' until you cancel.', ', bis Sie kündigen.')}{' '}
                {vat > 0.004 ? t(`${euro(vat)} of it is VAT.`, `Davon sind ${euro(vat)} MwSt.`) : t('No VAT is charged (§ 19 UStG).', 'Umsatzsteuer wird nicht berechnet (§ 19 UStG).')}
              </p>
              {failed && <p className="s-wrong !mx-0" role="alert">{failed}</p>}
              {!secret && !free && <Btn onClick={start} disabled={busy}>{busy ? t('One moment…', 'Einen Moment …') : t('Continue to payment', 'Weiter zur Zahlung')}</Btn>}
            </div>
            <p className="s-note px-[26px]">
              {t('Only pay if you or your assistant placed this order. If you don’t recognise it, don’t pay, and revoke the key under', 'Bezahlen Sie nur, wenn Sie oder Ihr Assistent diese Bestellung aufgegeben haben. Kennen Sie sie nicht, dann bezahlen Sie nicht und widerrufen Sie den Schlüssel unter')}{' '}
              <To href="/dashboard/api" className="s-link">{t('API keys', 'API-Schlüssel')}</To>. {t('The link expires on its own.', 'Der Link läuft von selbst ab.')}
            </p>
          </aside>
        </div>
      )}
    </Page>
  );
}
