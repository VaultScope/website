import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Page, Wait } from '../../components/dash';
import { Btn } from '../../components/site';
import { useToast } from '../../components/Toast';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { changed } from '../../lib/live';
import { problem } from '../../lib/problem';
import { complete, kept } from '../../lib/purchase';
import { managePath } from '../../lib/serviceKind';

/** PayPal, Klarna or a bank sends the customer back to here. What was paid for is completed now. */
export function Paid() {
  const [query] = useSearchParams();
  const payment = query.get('payment_intent') ?? '';
  const result = query.get('redirect_status');
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const { success } = useToast();
  const [purchase] = useState(() => kept(payment));
  const [error, setError] = useState('');
  const asked = useRef(false);

  const finish = async () => {
    if (!purchase) return;
    setError('');
    try {
      const answer = await complete(payment, purchase);
      changed('/storefront');
      success(purchase.done);
      const id = answer?.service_id ?? answer?.id;
      navigate(localePath(purchase.service && id ? managePath(purchase.service, id) : purchase.back), { replace: true });
    } catch (e) {
      setError(problem(e, t('The order could not be placed.', 'Die Bestellung konnte nicht abgeschlossen werden.')));
    }
  };

  useEffect(() => {
    if (asked.current || !purchase || result === 'failed') return;
    asked.current = true;
    void finish();
  });

  const services = <Btn href="/dashboard">{t('Go to your services', 'Zu Ihren Diensten')}</Btn>;
  const support = <Btn soft href="/dashboard/support">{t('Contact support', 'Support kontaktieren')}</Btn>;
  const again = t('Try again', 'Erneut versuchen');
  if (!payment || result === 'failed') {
    return (
      <Page title={t('The payment did not go through', 'Die Zahlung ist nicht durchgegangen')} text={t('Nothing was charged. You can try again or choose another way to pay.', 'Es wurde nichts abgebucht. Versuchen Sie es noch einmal, oder wählen Sie eine andere Zahlungsart.')}>
        <div className="s-btns"><Btn href={purchase?.back ?? '/dashboard/new'}>{again}</Btn></div>
      </Page>
    );
  }
  if (!purchase) {
    return (
      <Page title={t('Payment received', 'Zahlung eingegangen')} text={t(`What you paid for will appear in a few minutes. If it doesn’t, send the number ${payment} to support.`, `Was Sie bezahlt haben, erscheint in wenigen Minuten. Falls nicht, schicken Sie die Nummer ${payment} an den Support.`)}>
        <div className="s-btns">{services}{support}</div>
      </Page>
    );
  }
  if (error) {
    return (
      <Page title={t('Paid, but not completed yet', 'Bezahlt, aber noch nicht abgeschlossen')} text={<>{error} {t(`Your payment ${payment} has been received. If retrying doesn’t help, send this number to support.`, `Ihre Zahlung ${payment} ist eingegangen. Falls ein neuer Versuch nicht hilft, schicken Sie diese Nummer bitte an den Support.`)}</>}>
        <div className="s-btns"><Btn onClick={() => void finish()}>{again}</Btn>{support}</div>
      </Page>
    );
  }
  return (
    <Page title={t('Payment received', 'Zahlung eingegangen')} text={t('One moment, this is being completed.', 'Einen Moment, das wird gerade abgeschlossen.')}>
      <Wait rows={2} />
    </Page>
  );
}
