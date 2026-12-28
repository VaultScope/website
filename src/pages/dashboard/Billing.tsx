import { lazy, Suspense, useState, type CSSProperties } from 'react';
import { Archive, Download } from 'lucide-react';
import { Page, Panel, Status, Table, Wait } from '../../components/dash';
import { Recipients } from '../../components/dash/Recipients';
import { DomainAddonBillingRow } from '../../components/DomainAddonBillingRow';
import { LoadError } from '../../components/LoadError';
import { Modal } from '../../components/Modal';
import { Btn, To } from '../../components/site';
import { useToast } from '../../components/Toast';
import { t } from '../../i18n/pair';
import { countryName } from '../../lib/address';
import { api, API_BASE } from '../../lib/api';
import { demo, noFiles } from '../../lib/demo';
import { count, day, daysUntil, euro, percent } from '../../lib/format';
import { changed, load, useData } from '../../lib/live';
import { problem, Told } from '../../lib/problem';
import { PROFILE, type Profile } from '../../lib/profile';
import { stripeKeyOf } from '../../lib/purchase';
import { managePath } from '../../lib/serviceKind';
import { describe, isOver, kindOf, period, type Service, type Tone } from '../../lib/services';
import { grossOf, parseTaxPolicy } from '../../lib/taxPolicy';
import { buildUncompressedZip } from '../../lib/zipBundle';
import { save as keep } from '../../lib/save';
import type { Bill } from './Services';

const Pay = lazy(() => import('../../components/dash/Pay'));

interface Invoice {
  id: string;
  invoice_number?: string;
  status: string;
  total?: string | number;
  issue_date?: string;
  due_date?: string;
}

const STATE: Record<string, [Tone, en: string, de: string]> = {
  paid: ['ok', 'Paid', 'Bezahlt'],
  pending: ['wait', 'Open', 'Offen'],
  overdue: ['warn', 'Overdue', 'Überfällig'],
  void: ['off', 'Cancelled', 'Storniert'],
  draft: ['off', 'Draft', 'Entwurf'],
};
const State = ({ of }: { of: string }) => {
  const [tone, ...words] = STATE[of] ?? ['off', of, of];
  return <Status tone={tone}>{t(...words)}</Status>;
};
const FIRST = 12;
/** From so many invoices on, they can be filtered. */
const MANY = 6;

const number = (i: Invoice) => i.invoice_number || `INV-${i.id.slice(0, 8).toUpperCase()}`;
const isOpen = (i: Invoice) => i.status === 'pending' || i.status === 'overdue';
/** The start of a sentence about an invoice. */
const invoiceNo = (i: Invoice) => `${t('Invoice', 'Rechnung')} ${number(i)}`;
const notSaved = () => t('The invoice could not be downloaded. Try again.', 'Die Rechnung konnte nicht heruntergeladen werden. Bitte versuchen Sie es noch einmal.');
const thanks = () => t('Invoice paid. Thank you.', 'Rechnung bezahlt. Vielen Dank.');

async function pdfOf(invoice: Invoice): Promise<Blob> {
  if (demo()) throw new Told(noFiles());
  const res = await fetch(`${API_BASE}/storefront/invoices/${encodeURIComponent(invoice.id)}/pdf`, { credentials: 'include' });
  if (!res.ok) throw new Told(notSaved());
  return res.blob();
}
const yearOf = (i: Invoice) => String(i.issue_date ?? '').slice(0, 4);

export function Billing() {
  const { success, error: failed } = useToast();
  const { data: bill } = useData<Bill>('/storefront/billing');
  const { data: me } = useData<Profile>(PROFILE);
  const { data, error, loading, reload } = useData<Invoice[]>('/storefront/invoices');
  const { data: all } = useData<Service[]>('/storefront/services');
  const { data: config } = useData('/storefront/config');
  const [everything, setEverything] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [packed, setPacked] = useState(0);
  const [state, setState] = useState('');
  const [year, setYear] = useState('');
  const [paying, setPaying] = useState<{ invoice: Invoice; stripeKey?: string; clientSecret?: string; error?: string } | null>(null);

  const invoices = Array.isArray(data) ? data : [];
  const open = invoices.filter(isOpen).sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
  const years = [...new Set(invoices.map(yearOf))].filter(Boolean).sort().reverse();
  // What still has to be paid stands first.
  const shown = [...open, ...invoices.filter((i) => !isOpen(i))].filter((i) => (!year || yearOf(i) === year) && (!state || (state === 'open' ? isOpen(i) : i.status === 'paid')));
  const services = (Array.isArray(all) ? all : []).filter((s) => !isOver(s)).sort((a, b) => String(a.next_due ?? '9').localeCompare(String(b.next_due ?? '9')));
  const tax = parseTaxPolicy(config);
  const monthly = grossOf(services.filter((s) => !s.is_trial).reduce((sum, s) => sum + Number(s.price || 0) / period(s).months, 0), tax);
  const uneven = services.some((s) => period(s).months > 1);

  const pay = async (invoice: Invoice) => {
    setPaying({ invoice });
    /** Unless the dialog was closed meanwhile, or opened for another invoice. */
    const answer = (more: object) => setPaying((now) => (now?.invoice === invoice ? { ...now, ...more } : now));
    try {
      const [cfg, intent] = await Promise.all([
        load<object>('/storefront/config'),
        api.post<{ client_secret?: string }>(`/storefront/invoices/${invoice.id}/create-payment-intent`),
      ]);
      const stripeKey = stripeKeyOf(cfg);
      if (!stripeKey || !intent?.client_secret) throw new Told(t('Online payment is not set up yet. Contact support, and we will help you pay this invoice.', 'Die Online-Zahlung ist noch nicht eingerichtet. Schreiben Sie dem Support, dann helfen wir Ihnen, diese Rechnung zu bezahlen.'));
      answer({ stripeKey, clientSecret: intent.client_secret });
    } catch (e) {
      answer({ error: problem(e, t('The payment could not be started. Try again.', 'Die Zahlung konnte nicht gestartet werden. Bitte versuchen Sie es noch einmal.')) });
    }
  };

  const save = async (invoice: Invoice) => {
    setSaving(invoice.id);
    try {
      keep(`${number(invoice)}.pdf`, await pdfOf(invoice));
    } catch (e) {
      failed(problem(e, notSaved()));
    } finally {
      setSaving(null);
    }
  };

  /** One after the other: many at once would run into the limit of the API. */
  const saveAll = async () => {
    setSaving('all');
    try {
      const files = [];
      for (const i of shown) {
        setPacked(files.length);
        files.push({ name: `${number(i)}.pdf`, data: new Uint8Array(await (await pdfOf(i)).arrayBuffer()) });
      }
      keep(`${t('invoices', 'rechnungen')}${year && `-${year}`}.zip`, buildUncompressedZip(files));
    } catch (e) {
      failed(problem(e, notSaved()));
    } finally {
      setSaving(null);
    }
  };

  const vat = tax.exempt ? '' : t(`, with ${percent(tax.ratePercent)} VAT`, `, mit ${percent(tax.ratePercent)} MwSt.`);
  const many = count(services.length, t('service', 'Dienst'), t('services', 'Dienste'));
  const sum =
    services.length > 0 && monthly > 0
      ? [
          t(`${many} for ${euro(monthly)} a month${uneven ? ' on average' : ''}${vat}.`, `${many} für ${uneven ? 'durchschnittlich ' : ''}${euro(monthly)} pro Monat${vat}`.replace(/\.?$/, '.')),
          bill?.next_charge && t(`Next payment on ${day(bill.next_charge)}.`, `Nächste Zahlung am ${day(bill.next_charge)}.`),
        ].filter(Boolean).join(' ')
      : ' ';

  return (
    <Page title={t('Billing', 'Abrechnung')} text={sum}>
      {loading && bill?.has_unpaid_invoices && <div className="s-band mb-2" aria-hidden="true"><div><h2>{'\u00a0'}</h2><p>{'\u00a0'}</p></div></div>}
      {open.slice(0, 3).map((i) => {
        const late = i.status === 'overdue';
        const left = daysUntil(i.due_date);
        return (
          <div key={i.id} className="s-band mb-2" data-tone={late ? 'warn' : undefined} role={late ? 'alert' : undefined}>
            <div>
              <h2>{euro(i.total)} {late ? t('overdue', 'überfällig') : t('to pay', 'zu zahlen')}</h2>
              <p>
                {late
                  ? t(`${invoiceNo(i)} was due on ${day(i.due_date)}. Please pay it soon, so that your services are not paused.`, `${invoiceNo(i)} war am ${day(i.due_date)} fällig. Bitte zahlen Sie bald, damit Ihre Dienste nicht pausiert werden.`)
                  : left === 0
                    ? t(`${invoiceNo(i)} is due today.`, `${invoiceNo(i)} ist heute fällig.`)
                    : t(`${invoiceNo(i)} is due on ${day(i.due_date)}.`, `${invoiceNo(i)} ist am ${day(i.due_date)} fällig.`)}
              </p>
            </div>
            <div className="s-btns"><Btn onClick={() => pay(i)}>{t('Pay now', 'Jetzt bezahlen')}</Btn></div>
          </div>
        );
      })}

      <div className="d-two">
        <Panel title={t('Invoices', 'Rechnungen')} text={t('You can pay each invoice here by card, Apple Pay, Google Pay, PayPal, Klarna or SEPA.', 'Hier bezahlen Sie jede Rechnung mit Karte, Apple Pay, Google Pay, PayPal, Klarna oder SEPA.')}>
          {loading ? (
            <Wait rows={4} height={54} what={t('Loading your invoices', 'Ihre Rechnungen werden geladen')} />
          ) : error && !data ? (
            <LoadError what={t('your invoices', 'Ihre Rechnungen')} onRetry={reload} />
          ) : !invoices.length ? (
            <p className="s-dim">{t('No invoices yet. The first one comes with your first order.', 'Noch keine Rechnungen. Die erste kommt mit Ihrer ersten Bestellung.')}</p>
          ) : (
            <>
              {invoices.length >= MANY && (
                <div className="d-filters mb-2">
                  <select className="vs-input" aria-label="Status" value={state} onChange={(e) => setState(e.target.value)}>
                    <option value="">{t('All invoices', 'Alle Rechnungen')}</option>
                    <option value="open">{t('Open', 'Offen')}</option>
                    <option value="paid">{t('Paid', 'Bezahlt')}</option>
                  </select>
                  {years.length > 1 && (
                    <select className="vs-input" aria-label={t('Year', 'Jahr')} value={year} onChange={(e) => setYear(e.target.value)}>
                      <option value="">{t('All years', 'Alle Jahre')}</option>
                      {years.map((y) => <option key={y}>{y}</option>)}
                    </select>
                  )}
                  <Btn small soft onClick={() => void saveAll()} disabled={!!saving || !shown.length}>
                    <Archive aria-hidden="true" />
                    {saving === 'all' ? t(`${packed + 1} of ${shown.length}…`, `${packed + 1} von ${shown.length} …`) : t(`Download ${shown.length} as ZIP`, `${shown.length} als ZIP herunterladen`)}
                  </Btn>
                </div>
              )}
              {!shown.length && <p className="s-dim">{t('No invoice matches.', 'Dazu gibt es keine Rechnung.')}</p>}
              {shown.length > 0 && <Table
                label={t('Invoices', 'Rechnungen')}
                rows={everything ? shown : shown.slice(0, FIRST)}
                id={(i) => i.id}
                columns={[
                  { name: t('Invoice', 'Rechnung'), width: 'minmax(max-content, 1.2fr)', cell: (i) => number(i) },
                  { name: t('Date', 'Datum'), width: 'minmax(max-content, 1fr)', cell: (i) => day(i.issue_date) },
                  { name: 'Status', width: 'minmax(max-content, 0.8fr)', cell: (i) => <State of={i.status} /> },
                  { name: t('Amount', 'Betrag'), width: 'max-content', end: true, cell: (i) => <b>{euro(i.total)}</b> },
                  {
                    name: t('Actions', 'Aktionen'),
                    width: open.length ? t('100px', '132px') : '36px',
                    quiet: true,
                    end: true,
                    cell: (i) => (
                      <span className="d-acts">
                        {isOpen(i) && <Btn small soft onClick={() => pay(i)}>{t('Pay', 'Bezahlen')}</Btn>}
                        <button type="button" className="s-icon" onClick={() => save(i)} disabled={saving === i.id} aria-label={t(`Download invoice ${number(i)}`, `Rechnung ${number(i)} herunterladen`)} title={t('Download PDF', 'PDF herunterladen')}>
                          <Download aria-hidden="true" />
                        </button>
                      </span>
                    ),
                  },
                ]}
              />}
              {!everything && shown.length > FIRST && (
                <div className="d-more"><Btn soft onClick={() => setEverything(true)}>{t(`Show all ${shown.length} invoices`, `Alle ${shown.length} Rechnungen anzeigen`)}</Btn></div>
              )}
            </>
          )}
        </Panel>

        <Panel className="long" title={t('Current costs', 'Laufende Kosten')}>
          {!all ? (
            <Wait rows={3} height={54} what={t('Loading your services', 'Ihre Dienste werden geladen')} />
          ) : !services.length ? (
            <p className="s-dim">{t('Nothing at the moment.', 'Zurzeit nichts.')}</p>
          ) : (
            <ul className="d-lines">
              {services.map((s) => {
                const { name, what } = describe(s);
                return (
                  <li key={s.id}>
                    <div>
                      <b><To href={managePath(kindOf(s), s.id)} className="s-quiet">{name}</To></b>
                      <small>{what}</small>
                    </div>
                    <span className="d-cost">
                      <b>{s.is_trial ? t('Free', 'Kostenlos') : <>{euro(s.price)} <span>{period(s).text}</span></>}</b>
                      <small>{s.is_trial ? `${t('until', 'bis')} ${day(s.trial_ends_at)}` : s.next_due ? `${s.cancel_at_period_end ? t('ends', 'endet') : t('next', 'nächste')} ${day(s.next_due)}` : ''}</small>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <DomainAddonBillingRow />
        </Panel>

        <div className="d-grid even" style={{ '--col': '260px' } as CSSProperties}>
          <Panel title={t('Billing address', 'Rechnungsadresse')} side={<Btn small soft href="/dashboard/profile">{me?.address ? t('Change', 'Ändern') : t('Enter', 'Eintragen')}</Btn>}>
            {!me ? (
              <p>{' '}</p>
            ) : me.address ? (
              <address className="not-italic">
                {[me.company, me.name, me.address, `${me.postal_code ?? ''} ${me.city ?? ''}`.trim(), countryName(me.country)].filter(Boolean).map((line, i) => <div key={i}>{line}</div>)}
                {me.vat_id && <div className="s-dim">{t('VAT ID', 'USt-IdNr.')} {me.vat_id}</div>}
              </address>
            ) : (
              <p className="s-dim">{t('No address yet. It is printed on your invoices.', 'Noch keine Adresse. Sie steht auf Ihren Rechnungen.')}</p>
            )}
          </Panel>
          <Recipients />
        </div>
      </div>

      {paying && (
        <Modal
          open
          onClose={() => setPaying(null)}
          title={t(`Pay ${euro(paying.invoice.total)}`, `${euro(paying.invoice.total)} bezahlen`)}
          description={`${invoiceNo(paying.invoice)}, ${t('due on', 'fällig am')} ${day(paying.invoice.due_date)}`}
          footer={paying.error && <Btn soft href="/dashboard/support">{t('Contact support', 'Support kontaktieren')}</Btn>}
        >
          {paying.error ? (
            <p role="alert">{paying.error}</p>
          ) : paying.stripeKey && paying.clientSecret ? (
            <Suspense fallback={<Wait rows={3} height={48} what={t('Loading the payment form', 'Das Zahlungsformular wird geladen')} />}>
              <Pay
                stripeKey={paying.stripeKey}
                clientSecret={paying.clientSecret}
                purchase={{ path: `/storefront/invoices/${paying.invoice.id}/pay`, body: {}, back: '/dashboard/billing', done: thanks() }}
                label={t(`Pay ${euro(paying.invoice.total)}`, `${euro(paying.invoice.total)} bezahlen`)}
                onDone={() => {
                  setPaying(null);
                  success(thanks());
                  changed('/storefront/');
                }}
              />
            </Suspense>
          ) : (
            <Wait rows={3} height={48} what={t('Preparing the payment', 'Die Zahlung wird vorbereitet')} />
          )}
        </Modal>
      )}
    </Page>
  );
}
