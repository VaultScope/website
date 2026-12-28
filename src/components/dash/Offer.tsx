import { useState } from 'react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { euro, num, time } from '../../lib/format';
import { changed, put, refresh } from '../../lib/live';
import { problem } from '../../lib/problem';
import { ticketPath, TICKETS, type Conversation, type TicketOffer } from '../../lib/tickets';
import { Modal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Def, Defs, Status } from './index';
import { Consents, orderConsents } from './legal';

/** Under a message of our support: something to agree to. What costs something is ordered in a dialog, like everything else. */
export function Offer({ offer, ticket }: { offer: TicketOffer; ticket: string }) {
  const { success, error: failed } = useToast();
  const [asking, setAsking] = useState(false);
  const [given, setGiven] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const [now] = useState(Date.now);
  const costs = Number(offer.total) > 0;
  const taxed = Number(offer.tax) > 0;
  const open = offer.state === 'open' && Date.parse(offer.valid_until) > now;
  const texts = orderConsents();

  const say = async (accept: boolean) => {
    setBusy(true);
    try {
      const next = await api.post<TicketOffer>(`${ticketPath(ticket)}/offers/${offer.id}`, { accept, total: offer.total });
      put<Conversation>(ticketPath(ticket), (all) => ({ ...all, offers: all.offers?.map((o) => (o.id === next.id ? next : o)) }));
      refresh(TICKETS);
      if (next.invoice_id) ['/storefront/invoices', '/storefront/billing'].forEach(changed);
      success(!accept ? t('Declined. Our support can see it.', 'Abgelehnt. Unser Support sieht es.') : next.invoice_id ? t('Ordered. You’ll find the invoice under Billing.', 'Bestellt. Die Rechnung finden Sie unter „Abrechnung“.') : t('Accepted. Our support can see it.', 'Zugestimmt. Unser Support sieht es.'));
      setAsking(false);
    } catch (e) {
      failed(problem(e, t('Your answer could not be sent. Try again.', 'Ihre Antwort konnte nicht gesendet werden. Bitte versuchen Sie es noch einmal.')));
      refresh(ticketPath(ticket));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="d-offer" aria-label={offer.title}>
      <div className="d-sum"><span>{offer.title}</span>{costs && <b>{euro(offer.total)}</b>}</div>
      <p>
        {costs && (taxed ? t(`One-off, including ${num(Number(offer.tax_rate))}% VAT. `, `Einmalig, inklusive ${num(Number(offer.tax_rate))} % MwSt. `) : t('One-off. ', 'Einmalig. '))}
        {open && t(`Valid until ${time(offer.valid_until)}.`, `Gültig bis ${time(offer.valid_until)}.`)}
      </p>
      {open ? (
        <div className="d-acts">
          <Btn small onClick={() => (costs ? setAsking(true) : void say(true))} disabled={busy}>{costs ? t('Order', 'Bestellen') : t('Agree', 'Zustimmen')}</Btn>
          <Btn small soft onClick={() => void say(false)} disabled={busy}>{t('Decline', 'Ablehnen')}</Btn>
        </div>
      ) : (
        <div className="d-acts">
          {offer.state === 'accepted' ? <Status tone="ok">{costs ? t(`Ordered ${time(offer.decided_at)}`, `Bestellt: ${time(offer.decided_at)}`) : t(`Agreed ${time(offer.decided_at)}`, `Zugestimmt: ${time(offer.decided_at)}`)}</Status>
            : offer.state === 'declined' ? <Status tone="off">{t(`Declined ${time(offer.decided_at)}`, `Abgelehnt: ${time(offer.decided_at)}`)}</Status>
              : offer.state === 'withdrawn' ? <Status tone="off">{t('Withdrawn by our support', 'Von unserem Support zurückgezogen')}</Status>
                : <Status tone="off">{t('Expired. Reply here if you still want it.', 'Abgelaufen. Antworten Sie hier, wenn Sie es noch möchten.')}</Status>}
          {offer.invoice_id && <Btn small soft href="/dashboard/billing">{t('Go to the invoice', 'Zur Rechnung')}</Btn>}
        </div>
      )}
      <Modal open={asking} onClose={() => !busy && setAsking(false)} title={offer.title}>
        <Defs>
          {taxed && <Def label={t('Net', 'Netto')}>{euro(offer.net)}</Def>}
          {taxed && <Def label={t(`VAT ${num(Number(offer.tax_rate))}%`, `MwSt. ${num(Number(offer.tax_rate))} %`)}>{euro(offer.tax)}</Def>}
          <Def label={t('Total, one-off', 'Gesamt, einmalig')}>{euro(offer.total)}</Def>
          <Def label={t('Payment', 'Zahlung')}>{t('By invoice, within 14 days', 'Auf Rechnung, innerhalb von 14 Tagen')}</Def>
        </Defs>
        <div className="mt-4"><Consents texts={texts} given={given} onChange={setGiven} /></div>
        <div className="d-save"><Btn onClick={() => void say(true)} disabled={busy || !texts.every((_, i) => given[i])}>{busy ? t('Ordering…', 'Wird bestellt …') : `${t('Order with obligation to pay', 'Zahlungspflichtig bestellen')} (${euro(offer.total)})`}</Btn></div>
      </Modal>
    </section>
  );
}
