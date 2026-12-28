import { useState, type FormEvent } from 'react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { euro } from '../../lib/format';
import { changed, useData } from '../../lib/live';
import { problem } from '../../lib/problem';
import { isNew, type Service } from '../../lib/services';
import { grossOf, parseTaxPolicy } from '../../lib/taxPolicy';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Panel } from './index';
import { costsOf, fromForm, problemsOf, Settings, startValues, toSend, type SettingField, type Values } from './Settings';

interface OrderForm {
  /** What is asked after the payment, with the prices from the day of the order. */
  open?: SettingField[];
  invoice_id?: string;
}
const formOf = (s: Service): OrderForm => (s.config?.order_form as OrderForm | undefined) ?? {};

/** The setup of this service has not begun, because something is still to be said or paid. */
export const waitsForDetails = (s: Service) => isNew(s) && !!formOf(s).open?.length;

/** What an order still needs after its payment. The setup starts with the answers, or once their invoice is paid. */
export function Details({ service: s }: { service: Service }) {
  const { open, invoice_id } = formOf(s);
  const { data: invoices } = useData<{ id: string; status: string }[]>(invoice_id ? '/storefront/invoices' : null);
  const { data: config } = useData<Record<string, unknown>>('/storefront/config');
  const toast = useToast();
  const [typed, setTyped] = useState<Values>({});
  const [wrong, setWrong] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // An invoice that support has cancelled makes room for another answer.
  const cancelled = Array.isArray(invoices) && invoices.find((i) => i.id === invoice_id)?.status === 'void';
  if (invoice_id && !cancelled) {
    return (
      <Panel title={t('One invoice is still open', 'Eine Rechnung ist noch offen')} text={t('It is for the options you chose. Setup starts as soon as it is paid.', 'Sie ist für die Optionen, die Sie gewählt haben. Sobald sie bezahlt ist, beginnt die Einrichtung.')}>
        <Btn href="/dashboard/billing">{t('Go to the invoice', 'Zur Rechnung')}</Btn>
      </Panel>
    );
  }

  // Setup waits for every one of them, so none is folded away.
  const fields = fromForm(open).map((f) => ({ ...f, advanced: false }));
  const values = { ...startValues(fields), ...typed };
  const costs = costsOf(fields, values);
  const recurring = costs.reduce((sum, one) => sum + one.recurring, 0);
  const tax = parseTaxPolicy(config as Parameters<typeof parseTaxPolicy>[0]);
  const due = grossOf(costs.reduce((sum, one) => sum + one.recurring + one.once, 0), tax);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const problems = problemsOf(fields, values);
    setWrong(problems);
    setError('');
    if (Object.keys(problems).length) return;
    setBusy(true);
    try {
      const { next } = await api.post<{ next: string }>(`/storefront/services/${s.id}/details`, { answers: toSend(fields, values) });
      toast.success(next === 'invoice' ? t('Saved. Setup starts once the invoice is paid.', 'Gespeichert. Sobald die Rechnung bezahlt ist, beginnt die Einrichtung.') : t('Setup has started.', 'Die Einrichtung hat begonnen.'));
      ['/storefront/services', '/storefront/invoices', '/storefront/billing'].forEach(changed);
    } catch (e) {
      setError(problem(e, t('Your answers could not be saved. Please try again.', 'Ihre Angaben konnten nicht gespeichert werden. Bitte versuchen Sie es noch einmal.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={t('We need a few details', 'Wir brauchen noch Angaben')} text={t('Your order is paid. Setup starts once you submit these details. The time until then is not charged.', 'Ihre Bestellung ist bezahlt. Sobald Sie diese Angaben gemacht haben, beginnt die Einrichtung. Die Zeit bis dahin wird nicht berechnet.')}>
      <form onSubmit={send} noValidate>
        <Settings
          fields={fields}
          values={values}
          wrong={wrong}
          onChange={(key, value) => {
            setTyped((known) => ({ ...known, [key]: value }));
            setWrong(({ [key]: _, ...rest }) => rest);
          }}
        />
        {costs.length > 0 && (
          <p className="mt-4">
            {t(`You will get an invoice for ${euro(due)}.`, `Sie erhalten eine Rechnung über ${euro(due)}.`)}
            {recurring > 0 && ` ${t(`The price of this service goes up by ${euro(grossOf(recurring, tax))} per billing period.`, `Der Preis dieses Dienstes steigt um ${euro(grossOf(recurring, tax))} pro Abrechnungszeitraum.`)}`}
          </p>
        )}
        {error && <p className="s-wrong !mx-0" role="alert">{error}</p>}
        <div className="d-save mt-5">
          <Btn type="submit" disabled={busy}>
            {busy ? t('One moment…', 'Einen Moment …') : costs.length ? `${t('Order with obligation to pay', 'Zahlungspflichtig bestellen')} (${euro(due)})` : t('Start setup', 'Einrichtung starten')}
          </Btn>
        </div>
      </form>
    </Panel>
  );
}
