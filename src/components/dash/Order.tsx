import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../i18n';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { getAttribution } from '../../lib/attribution';
import type { CouponPreview } from '../../lib/coupons';
import { day, euro, num, percent } from '../../lib/format';
import { MINECRAFT_EULA_URL } from '../../lib/gameServers';
import { changed, useData } from '../../lib/live';
import { addressName, eachPeriod, everyMonths, getDedicatedRateForCycle, isConfigurable, KIND_OF, monthsOf, slugName, type OrderType } from '../../lib/order';
import { problem, Told } from '../../lib/problem';
import { complete, stripeKeyOf, type Purchase } from '../../lib/purchase';
import { managePath } from '../../lib/serviceKind';
import { planName } from '../../lib/services';
import { isNone, isSystem, optionName, partName } from '../../lib/serverParts';
import { grossOf, parseTaxPolicy } from '../../lib/taxPolicy';
import { CouponField } from '../CouponField';
import { Btn, Field } from '../site';
import { useToast } from '../Toast';
import { Choice, cx, Fold, Page, Panel, Pick, Wait } from './index';
import { Consents, freeConsents, orderConsents } from './legal';
import { PickScript } from './Keys';
import { costsOf, extraPrice, fromForm, labelOf, problemsOf, Settings, startValues, toSend, type SettingField, type Values } from './Settings';
import type { Product } from './Start';

const Pay = lazy(() => import('./Pay'));

/** An app or a type of game server, as far as an order needs it. */
export interface Runnable {
  slug: string;
  name: string;
  env_schema?: SettingField[] | null;
  min_disk_gb?: number;
  game?: { eula?: string | null };
}

interface Props {
  type: OrderType;
  /** What is being ordered, and what it is. */
  title: string;
  /** `asks` tells whether the form lets the customer choose this, so that it isn't stated above as given. */
  text?: ReactNode | ((asks: (key: string) => boolean) => ReactNode);
  icon?: ReactNode;
  back: [href: string, name: string];
  /** The sizes to choose from, cheapest first. */
  plans: Product[];
  first?: string | null;
  /** Said below the sizes, such as why some are missing. */
  about?: ReactNode;
  app?: Runnable;
  /** Stands above everything else: the kind of game server. */
  children?: ReactNode;
}

interface Config {
  stripe_public_key?: string | null;
  [more: string]: any;
}
interface Options {
  osImages?: { id: string; name: string }[];
}
interface Group {
  id: string;
  name: string;
}

/** What Stripe needs, and what to do once it is paid. */
interface Payment {
  /** Empty when there is nothing to pay. */
  secret: string;
  total: number;
  purchase: Purchase;
}

/**
 * Setting up a service: everything on one page, with the price beside it. Paying is a step of its
 * own, and going back from it finds everything as it was.
 */
export function Order({ type, title, text, icon, back, plans, first, about, app, children }: Props) {
  const navigate = useNavigate();
  const { state, pathname, search } = useLocation();
  const { localePath } = useLanguage();
  const toast = useToast();
  const [picked, setPicked] = useState(first);
  const plan = plans.find((p) => p.id === picked) ?? plans[0];
  const configurable = type === 'ds' && isConfigurable(plan);

  const { data: config } = useData<Config>('/storefront/config');
  const { data: options } = useData<Options>(type === 'vps' ? '/storefront/options' : null);
  const { data: groups } = useData<Group[]>(type === 'odp' ? '/storefront/ocd/groups' : null);
  const server = useServer(configurable ? plan : null);
  // The prices of its choices are for one payment, so they depend on the billing period.
  const { data: asked, error: formError } = useData<{ fields: SettingField[] }>(plan.service_form_id ? `/storefront/orders/form/${plan.id}${configurable ? `?billing_cycle=${server.cycle}` : ''}` : null);
  // Every account gets one trial. After it, the same plan costs its price.
  const free = plans.find((p) => p.trial_days);
  const { data: offer, error: trialError } = useData<{ trial_days?: number }>(free ? `/storefront/orders/form/${free.id}` : null);
  const trialOf = (p: Product) => (offer?.trial_days === 0 ? 0 : Number(p.trial_days) || 0);
  const formKnown = !plan.service_form_id || !!asked;

  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [group, setGroup] = useState('');
  const [script, setScript] = useState('');
  const [eula, setEula] = useState(false);
  const [typed, setTyped] = useState<Values>({});
  const [wrong, setWrong] = useState<Record<string, string>>({});
  const [coupon, setCoupon] = useState<CouponPreview | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const form = useRef<HTMLFormElement>(null);

  /* ── What can be set, from the forms in CAMOS ── */

  const appFields = (Array.isArray(app?.env_schema) ? app.env_schema : []).filter((f) => f?.key);
  // The name of a game server is asked for once, and stands in the game's own list of servers too.
  const nameField = type === 'game' ? appFields.find((f) => /^SERVER_(NAME|HOSTNAME)$/.test(f.key)) : undefined;
  const planForm = fromForm(asked?.fields);
  const planFields = planForm.filter((f) => !f.after);
  // A server can always be opened with a key, whether or not its form in CAMOS asks for one.
  if (type === 'vps' && formKnown && !planForm.some((f) => f.type === 'ssh_key_selector')) planFields.push(sshField());
  const later = planForm.filter((f) => f.after);
  const images = type === 'vps' && !planFields.some((f) => /^(os_)?image$/.test(f.key)) ? (options?.osImages ?? []) : [];
  const fields = [...appFields.filter((f) => f !== nameField), ...planFields];
  const values: Values = { ...startValues(fields), image: String(plan.specs?.image ?? images[0]?.id ?? '') };
  for (const [key, value] of Object.entries(typed)) {
    const field = fields.find((f) => f.key === key);
    // Another type of game server can have the same setting with other choices.
    if (!field?.options?.length || field.options.includes(value)) values[key] = value;
  }
  const change = (key: string, value: string) => {
    setTyped((known) => ({ ...known, [key]: value }));
    if (wrong[key]) setWrong(({ [key]: _, ...rest }) => rest);
  };

  /* ── What it costs ── */

  const trialDays = configurable ? 0 : trialOf(plan);
  const months = configurable ? monthsOf(server.cycle) : monthsOf(plan.billing_cycle);
  const tax = parseTaxPolicy(config);
  const extras = costsOf(planFields, values);
  const base = configurable ? server.recurring : Number(plan.price) || 0;
  const recurring = extras.reduce((sum, one) => sum + one.recurring, base);
  const setup = extras.reduce((sum, one) => sum + one.once, configurable ? server.setup : Number(plan.setup_fee) || 0);
  const regular = grossOf(recurring, tax);
  const now = trialDays ? 0 : coupon ? Number(coupon.total_gross) : grossOf(recurring + setup, tax);
  const vat = trialDays || tax.exempt ? 0 : now - (coupon ? Number(coupon.total_net) : recurring + setup);
  const often = `${euro(regular)} ${everyMonths(months)}${t(' until you cancel.', ', bis Sie kündigen.')}`;
  const priceKnown = (!configurable || server.known) && formKnown && (!plan.trial_days || !!offer || !!trialError);

  const shortName = planName(plan.name) || plan.name;
  const wanted = name.trim();
  const host = addressName(wanted, type === 'vps' || type === 'ds');
  const addressStart = host || slugName(app?.slug ?? '');

  const facts: [string, ReactNode][] = [
    ...(wanted ? [['Name', wanted] as [string, ReactNode]] : []),
    ...(app && type === 'game' ? [[t('Server type', 'Servertyp'), app.name.replace(/^Minecraft:\s*/, '')] as [string, ReactNode]] : []),
    ...(images.length ? [[t('Operating system', 'Betriebssystem'), images.find((i) => i.id === values.image)?.name ?? values.image] as [string, ReactNode]] : []),
    ...(configurable ? server.picked : []),
  ];

  /* ── Towards the payment ── */

  const start = async () => {
    const problems = problemsOf(fields, values);
    if (app?.game?.eula === 'minecraft' && !eula) problems.eula = t('The server can’t start without it.', 'Ohne Ihre Zustimmung kann der Server nicht starten.');
    if (wanted.length > 64) problems.name = t('Use 64 characters at most.', 'Höchstens 64 Zeichen.');
    setWrong(problems);
    setError('');
    if (Object.keys(problems).length) {
      // The fold with the wrong setting opens first.
      window.setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 60);
      return;
    }

    const env = toSend(appFields.filter((f) => f !== nameField), values);
    if (nameField && (wanted || nameField.default)) env[nameField.key] = wanted || nameField.default!;
    const own = toSend(planFields, values);
    const settings = app
      ? { ...own, app_slug: app.slug, env, ...(group && { ocd_group_id: group }), ...(app.game?.eula === 'minecraft' && { accept_minecraft_eula: eula }) }
      : { ...own, ...(images.length && { image: values.image }) };
    const choice = {
      product_id: plan.id,
      ...(coupon && { promo_code: coupon.code }),
      ...(configurable && { billing_cycle: server.cycle, config_options: server.chosen }),
      config: settings,
    };

    setBusy(true);
    try {
      const answer = await api.post<Record<string, any>>('/storefront/orders/create-payment-intent', { ...choice, amount: Math.max(50, Math.round(now * 100)), currency: 'eur' });
      const secret = answer?.free ? '' : String(answer?.client_secret ?? '');
      if (!answer?.free && !secret) throw new Told(t('The payment could not be started. Nothing was charged. Please try again.', 'Die Zahlung konnte nicht gestartet werden. Es wurde nichts abgebucht. Bitte versuchen Sie es noch einmal.'));
      setPayment({
        secret,
        total: answer?.free ? 0 : answer.amount_cents ? Number(answer.amount_cents) / 100 : now,
        purchase: {
          path: '/storefront/orders',
          body: {
            ...choice,
            billing_cycle: configurable ? server.cycle : plan.billing_cycle || 'monthly',
            hostname: type === 'storage' ? undefined : app ? addressStart || undefined : host || undefined,
            order_notes: notes.trim() || undefined,
            script_id: script || undefined,
            attribution: getAttribution(),
          },
          service: KIND_OF[type],
          name: wanted || undefined,
          back: '/dashboard',
          done: later.length ? t('Ordered. We still need a few details from you.', 'Bestellt. Wir brauchen noch Angaben von Ihnen.') : t(`${wanted || title} is being set up.`, `${wanted || title} wird eingerichtet.`),
        },
      });
      navigate(`${pathname}${search}`, { state: { pay: true } });
    } catch (e) {
      setError(problem(e, notNow()));
    } finally {
      setBusy(false);
    }
  };

  const finish = (answer: Record<string, any>) => {
    ['/storefront/services', '/storefront/billing', '/storefront/invoices', '/storefront/ocd/'].forEach(changed);
    toast.success(payment!.purchase.done);
    navigate(localePath(managePath(KIND_OF[type], answer?.service_id ?? answer?.id)), { replace: true });
  };

  // Reloading the page keeps the browser's entry, but not the payment: it starts over.
  const paying = !!(state as { pay?: boolean } | null)?.pay && !!payment;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [paying]);

  const cost = (
    <ul className="d-lines d-costs">
      <li>
        <div>
          <b>{type === 'game' ? `${shortName} RAM` : type === 'ds' ? title : shortName}</b>
          <small>{[specLine(plan, app, type === 'game' || type === 'ds'), trialDays > 0 && t(`${plan.trial_quota_gb ?? 25} GB during the trial`, `${plan.trial_quota_gb ?? 25} GB während der Testphase`)].filter(Boolean).join('. ')}</small>
        </div>
        <span className="s-price">{euro(base)}</span>
      </li>
      {extras.filter((one) => one.recurring > 0).map((one) => (
        <li key={one.name}><small>{one.name}</small><span className="s-price">{euro(one.recurring)}</span></li>
      ))}
      {paying && facts.map(([label, value]) => (
        <li key={label}><small>{label}</small><span className="text-right">{value}</span></li>
      ))}
      {setup > 0 && <li><small>{t('One-time setup', 'Einrichtung, einmalig')}</small><span className="s-price">{euro(setup)}</span></li>}
      {trialDays > 0 && <li><small>{t(`${trialDays} days to try it`, `${trialDays} Tage zum Testen`)}</small><span className="s-price">−{euro(recurring)}</span></li>}
      {coupon && paying && <li><small>Code {coupon.code}</small><span className="s-price">−{euro(coupon.discount_net)}</span></li>}
      {vat > 0.004 && <li><small>{t('VAT', 'MwSt.')} {percent(tax.ratePercent)}</small><span className="s-price">{euro(vat)}</span></li>}
    </ul>
  );
  const trialEnd = day(Date.now() + trialDays * 86_400_000);
  const afterwards = trialDays
    ? t(`Free for ${trialDays} days, then ${often} If you cancel before ${trialEnd}, you pay nothing.`, `${trialDays} Tage kostenlos, danach ${often} Wenn Sie vor dem ${trialEnd} kündigen, zahlen Sie nichts.`)
    : now !== regular
      ? `${coupon && coupon.duration !== 'once' ? t('After the discount', 'Nach dem Rabatt') : t('Then', 'Danach')} ${often}`
      : capital(`${eachPeriod(months)}${t(' until you cancel.', ', bis Sie kündigen.')}`);
  const taxNote = tax.exempt ? t('No VAT is charged (§\u00a019 UStG).', 'Umsatzsteuer wird nicht berechnet (§\u00a019 UStG).') : t(`Includes ${percent(tax.ratePercent)} VAT.`, `Enthält ${percent(tax.ratePercent)} MwSt.`);

  if (paying) {
    return (
      <Page title={payment.secret ? t('Payment', 'Zahlung') : t('Confirm your order', 'Bestellung bestätigen')} back={[() => navigate(-1), t('Make changes', 'Bestellung ändern')]}>
        <div className="d-order">
          <Panel>
            {payment.secret ? (
              <Suspense fallback={<Wait rows={4} height={56} what={t('Loading the payment form', 'Das Zahlungsformular wird geladen')} />}>
                <Pay stripeKey={stripeKeyOf(config)} clientSecret={payment.secret} purchase={payment.purchase} label={`${t('Order with obligation to pay', 'Zahlungspflichtig bestellen')} (${euro(payment.total)})`} consents={orderConsents()} onDone={finish} />
              </Suspense>
            ) : (
              <Free purchase={payment.purchase} later={afterwards} onDone={finish} />
            )}
          </Panel>
          <aside className="d-side" aria-label={t('Your order', 'Ihre Bestellung')}>
            <Panel title={<span className="d-what">{icon}{title}</span>}>
              {cost}
              <p className="d-sum"><span>{t('Today', 'Heute')}</span><b>{euro(payment.total)}</b></p>
              <p className="s-note">{afterwards} {taxNote}</p>
              {type === 'ds' && <p className="s-note mt-2">{t('Dedicated server provisioning usually takes up to 7 business days after payment. You will receive an order confirmation and access details by email.', 'Die Einrichtung eines dedizierten Servers dauert nach Zahlungseingang in der Regel bis zu 7 Werktage. Bestellbestätigung und Zugangsdaten erhalten Sie per E-Mail.')}</p>}
            </Panel>
          </aside>
        </div>
      </Page>
    );
  }

  const missing = !formKnown && formError ? t('The options for this plan could not be loaded. Please reload the page.', 'Die Optionen für diesen Tarif konnten nicht geladen werden. Bitte laden Sie die Seite neu.') : '';
  const nameHelp = wrong.name ?? (
    app ? t(`Its address on vaultscope.dev starts with ${addressStart}. You can change it later.`, `Die Adresse auf vaultscope.dev beginnt mit ${addressStart}. Sie können sie später ändern.`)
    : type === 'storage' ? t('Only you see it.', 'Nur Sie sehen ihn.')
    : host && host !== wanted ? t(`Its hostname is ${host}.`, `Der Hostname lautet ${host}.`)
    : t('It is the server’s hostname, too.', 'Er ist auch der Hostname des Servers.')
  );

  return (
    <Page title={title} back={back} icon={icon} text={typeof text === 'function' ? text((key) => planFields.some((f) => f.key === key)) : text}>
      <div className="d-order">
        <form
          ref={form}
          id="order"
          noValidate
          className="d-panels"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void start();
          }}
        >
          {children}
          {plans.length > 1 && (
            <Panel title={t('Size', 'Größe')}>
              <div className="d-picks d-sizes" role="radiogroup" aria-label={t('Size', 'Größe')}>
                {plans.map((p) => (
                  <Pick key={p.id} name="plan" value={p.id} checked={p === plan} onChange={() => setPicked(p.id)} title={type === 'storage' ? `${p.quota_gb ?? p.specs?.storage_gb} GB` : `${planName(p.name)}${type === 'game' ? ' RAM' : ''}`} side={<span className="s-price">{euro(p.price)}</span>} text={type === 'storage' ? (trialOf(p) ? t(`${trialOf(p)} days free`, `${trialOf(p)} Tage kostenlos`) : planName(p.name)) : specLine(p, app, type === 'game')} />
                ))}
              </div>
              {about && <p className="s-note mt-3">{about}</p>}
            </Panel>
          )}
          {configurable && <Periods server={server} tax={(net) => grossOf(net, tax)} />}
          {images.length > 0 && (
            <Panel title={t('Operating system', 'Betriebssystem')}>
              <Choice label={t('Operating system', 'Betriebssystem')} value={values.image} onChange={(image) => change('image', image)} items={images.map((i) => [i.id, i.name] as const)} />
            </Panel>
          )}
          {configurable && <Parts server={server} />}
          <Panel title={fields.length ? t('Settings', 'Einstellungen') : 'Name'}>
            <Settings
              head={
                <div className="s-field">
                  <label htmlFor="order-name" className={fields.length ? undefined : 'sr-only'}>Name <small>(optional)</small></label>
                  <input id="order-name" className="vs-input w-full" value={name} maxLength={80} autoComplete="off" spellCheck={false} placeholder={app ? (nameField?.default ?? app.name) : type === 'storage' ? 'Backups' : 'web-1'} aria-describedby="order-name-help" aria-invalid={wrong.name ? true : undefined} onChange={(e) => setName(e.target.value)} />
                  <p id="order-name-help" className={wrong.name ? 's-wrong' : 'd-help'}>{nameHelp}</p>
                </div>
              }
              fields={fields}
              values={values}
              onChange={change}
              wrong={wrong}
              more={
                (Array.isArray(groups) && groups.length > 0 && (
                  <div className="s-field">
                    <label htmlFor="order-group">{t('Group', 'Gruppe')}</label>
                    <select id="order-group" className="vs-input w-full" value={group} onChange={(e) => setGroup(e.target.value)}>
                      <option value="">{t('None', 'Keine')}</option>
                      {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                    <p className="d-help">{t('Apps in a group are started, stopped and exported together.', 'Apps einer Gruppe starten, stoppen und exportieren Sie gemeinsam.')}</p>
                  </div>
                )) ||
                (type === 'vps' && <PickScript value={script} onChange={setScript} />) ||
                (configurable && (
                  <Field label={<>{t('Setup notes', 'Hinweise für die Einrichtung')} <small>(optional)</small></>} className="wide">
                    <textarea className="vs-input w-full" rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('How to partition the drives, for example', 'Zum Beispiel, wie die Laufwerke aufgeteilt werden sollen')} />
                  </Field>
                ))
              }
            />
            {later.length > 0 && (
              <p className="s-note mt-4">
                {t(`After payment, we’ll ask for: ${later.map(labelOf).join(', ')}.`, `Nach der Zahlung fragen wir noch nach: ${later.map(labelOf).join(', ')}.`)}{' '}
                {later.some(canCost) ? t('Some of these choices cost extra. Setup starts once you have answered.', 'Einige dieser Optionen kosten extra. Die Einrichtung beginnt, sobald Sie geantwortet haben.') : t('Setup starts once you have answered.', 'Die Einrichtung beginnt, sobald Sie geantwortet haben.')}
              </p>
            )}
            {app?.game?.eula === 'minecraft' && (
              <div className="mt-5">
                <label className="s-check">
                  <input type="checkbox" checked={eula} aria-invalid={wrong.eula ? true : undefined} onChange={(e) => { setEula(e.target.checked); setWrong(({ eula: _, ...rest }) => rest); }} />
                  <span>{t('I accept the', 'Ich akzeptiere den')} <a href={MINECRAFT_EULA_URL} target="_blank" rel="noreferrer" className="s-link">{t('Minecraft End User License Agreement', 'Endnutzer-Lizenzvertrag (EULA) von Minecraft')}</a>.</span>
                </label>
                {wrong.eula && <p className="s-wrong !ml-9" role="alert">{wrong.eula}</p>}
              </div>
            )}
          </Panel>
        </form>

        <aside className="d-side" aria-label={t('Your order', 'Ihre Bestellung')}>
          <Panel className={cx(server.asking && 'd-asking')}>
            {cost}
            {!trialDays && (
              <div className="d-code-line">
                {coupon ? couponField() : <Fold label={t('I have a discount code', 'Ich habe einen Rabattcode')}>{couponField()}</Fold>}
              </div>
            )}
          </Panel>
          <div className="d-total">
            <p className="d-sum" aria-live="polite"><span>{t('Today', 'Heute')}</span><b>{priceKnown ? euro(now) : '…'}</b></p>
            <p className="s-note">{afterwards} {taxNote}</p>
            {(error || server.error || missing) && <p className="s-wrong !mx-0" role="alert">{error || server.error || missing}</p>}
            <button type="submit" form="order" className="vs-btn-primary s-btn" disabled={busy || !priceKnown || server.asking}><span className="s-px">{busy ? t('One moment…', 'Einen Moment …') : now > 0 ? t('Continue to payment', 'Weiter zur Zahlung') : t('Continue', 'Weiter')}</span></button>
          </div>
        </aside>
      </div>
    </Page>
  );

  function couponField() {
    return <CouponField productId={plan.id} billingCycle={configurable ? server.cycle : plan.billing_cycle} configOptions={configurable ? server.chosen : undefined} config={plan.service_form_id ? toSend(planFields, values) : undefined} applied={coupon} onChange={setCoupon} />;
  }
}

const sshField = (): SettingField => ({
  key: 'ssh_keys',
  label: t('SSH keys', 'SSH-Schlüssel'),
  type: 'ssh_key_selector',
  help: t('If you select a key, no root password is created.', 'Wenn Sie einen Schlüssel wählen, wird kein Root-Passwort erstellt.'),
});

const canCost = (f: SettingField) => [f, ...(f.choices ?? [])].some((one) => Number(one.recurring) > 0 || Number(one.once) > 0);

const capital = (text: string) => text.replace(/^./, (c) => c.toUpperCase());

/** The payment could not begin, and why is not known. */
export const notNow = () =>
  t('The payment can’t be started right now. Nothing was charged. Please try again in a few minutes, or contact support.', 'Die Zahlung lässt sich gerade nicht starten. Es wurde nichts abgebucht. Bitte versuchen Sie es in ein paar Minuten noch einmal, oder schreiben Sie dem Support.');

/** Nothing is due now. The button still says what the order means. */
function Free({ purchase, later, onDone }: { purchase: Purchase; later: ReactNode; onDone: (answer: Record<string, any>) => void }) {
  const [given, setGiven] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const place = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await complete(undefined, purchase));
    } catch (e) {
      setError(problem(e, t('The order could not be placed. Please try again.', 'Die Bestellung konnte nicht aufgegeben werden. Bitte versuchen Sie es noch einmal.')));
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-5">
      <p>{t('Nothing is due today.', 'Heute ist nichts zu zahlen.')} {later}</p>
      <Consents texts={freeConsents()} given={given} onChange={setGiven} />
      {error && <p className="s-wrong !mx-0" role="alert">{error}</p>}
      <div className="flex justify-end">
        <Btn onClick={place} disabled={busy || !freeConsents().every((_, i) => given[i])}>{busy ? t('Ordering…', 'Wird bestellt …') : t('Order with obligation to pay', 'Zahlungspflichtig bestellen')}</Btn>
      </div>
    </div>
  );
}

/** "2 vCPU, 4 GB RAM, 40 GB disk". `short` leaves out what the title says. A game server gets the disk its game needs on every plan. */
export function specLine(plan: Product, app?: Runnable, short = false): string {
  const s = plan.specs ?? {};
  const cores = Number(s.cpu_cores ?? s.vcpu ?? s.cores);
  const ram = Number(s.ram_mb);
  const disk = Number(s.disk_gb);
  if (cores && ram) {
    return [`${cores} vCPU`, !short && `${num(ram / 1024, 1)} GB RAM`, disk && `${app?.game ? Math.max(disk, Number(app.min_disk_gb) || 0) : disk} GB ${t('disk', 'Speicher')}`].filter(Boolean).join(', ');
  }
  const storage = plan.quota_gb ?? s.storage_gb;
  if (storage && !s.cpu) return `${storage} GB`;
  const cpu = typeof s.cpu === 'number' ? `${s.cpu} vCPU` : s.cpu;
  const memory = /ram/i.test(String(s.ram)) ? s.ram : s.ram && `${s.ram} RAM`;
  return [!short && cpu, memory, s.disk].filter((part) => typeof part === 'string' && part).join(', ').replace(/(\d)\s*(GB|TB)/g, '$1\u00a0$2').replace(/(\d)\s*x\s*(\d)/g, '$1\u00a0×\u00a0$2');
}

/* ── Dedicated servers ─────────────────────────────────────────────────────── */

interface Cycle {
  billing_cycle: string;
  label?: string;
  recurring: string | number;
  setup_fee?: string | number;
}
interface Part {
  group_id: number;
  description: string;
  description_de?: string;
  help?: string;
  help_de?: string;
  /** Said by a form from CAMOS, which then also names the part and its options. */
  advanced?: boolean;
  options: Record<string, any>[];
}
interface ServerOptions {
  available_cycles?: Cycle[];
  groups?: Part[];
  default_config_options?: Record<string, number>;
}
interface Quote {
  recurring_net: string | number;
  setup_fee_net?: string | number;
}

/** What can be chosen for a dedicated server, what is chosen, and what that costs. */
function useServer(plan: Product | null) {
  const { data, error, loading } = useData<ServerOptions>(plan ? `/storefront/dedicated/products/${plan.id}/options` : null);
  const cycles = data?.available_cycles ?? [];
  const parts = data?.groups ?? [];
  const [cycle, setCycle] = useState('');
  const [typed, setTyped] = useState<Record<string, number>>({});
  const [quote, setQuote] = useState<{ for: string; it: Quote } | null>(null);
  const [failed, setFailed] = useState('');

  const inUse = cycles.some((c) => c.billing_cycle === cycle) ? cycle : (cycles.find((c) => c.billing_cycle === 'monthly') ?? cycles[0])?.billing_cycle ?? 'monthly';
  const chosen: Record<string, number> = {};
  for (const part of parts) {
    const id = typed[part.group_id] ?? data?.default_config_options?.[part.group_id] ?? part.options[0]?.addon_id;
    if (id !== undefined) chosen[part.group_id] = Number(id);
  }
  const optionOf = (part: Part) => part.options.find((o) => o.addon_id === chosen[part.group_id]);

  // Until the API has said it, the price is what the parts add up to.
  const base = cycles.find((c) => c.billing_cycle === inUse);
  const sum = parts.reduce(
    (total, part) => {
      const rate = getDedicatedRateForCycle(optionOf(part), inUse);
      return { recurring: total.recurring + rate.recurring, setup: total.setup + rate.setupFee };
    },
    { recurring: Number(base?.recurring ?? plan?.price) || 0, setup: Number(base?.setup_fee ?? plan?.setup_fee) || 0 },
  );

  const wanted = data && plan ? JSON.stringify([plan.id, inUse, chosen]) : '';
  useEffect(() => {
    if (!wanted) return;
    const [id, billing_cycle, config_options] = JSON.parse(wanted);
    let gone = false;
    const timer = window.setTimeout(() => {
      api
        .post<Quote>(`/storefront/dedicated/products/${id}/quote`, { billing_cycle, config_options })
        .then((it) => {
          if (gone) return;
          setQuote({ for: wanted, it });
          setFailed('');
        })
        .catch((e: Error) => !gone && setFailed(problem(e, t('The price could not be checked. Please try again.', 'Der Preis konnte nicht geprüft werden. Bitte versuchen Sie es noch einmal.'))));
    }, 250);
    return () => {
      gone = true;
      window.clearTimeout(timer);
    };
  }, [wanted]);

  const exact = quote?.for === wanted ? quote.it : null;
  return {
    cycles,
    parts,
    loading,
    cycle: inUse,
    setCycle,
    chosen,
    choose: (part: Part, id: number) => setTyped((known) => ({ ...known, [part.group_id]: id })),
    recurring: exact ? Number(exact.recurring_net) : sum.recurring,
    setup: exact ? Number(exact.setup_fee_net ?? 0) : sum.setup,
    /** There is a price to show. */
    known: !plan || !!data,
    /** The price is being checked. */
    asking: !!wanted && !exact && !failed,
    error: failed || (error && !data ? t('The options for this server could not be loaded. Please reload the page.', 'Die Optionen für diesen Server konnten nicht geladen werden. Bitte laden Sie die Seite neu.') : ''),
    /** What differs from the server as it is listed. */
    picked: parts
      .filter((part) => part.options.length > 1 && (isSystem(part.description, part.options[0].addon_description) || chosen[part.group_id] !== data?.default_config_options?.[part.group_id]))
      .map((part) => [partTitle(part), optionTitle(optionOf(part))] as [string, ReactNode]),
  };
}
type Server = ReturnType<typeof useServer>;

const partTitle = (part: Part) => (part.advanced === undefined ? partName(part.description) : t(part.description, part.description_de || part.description));
const optionTitle = (option?: Record<string, any>) => t(optionName(option?.addon_description), optionName(option?.addon_description_de || option?.addon_description));

/** How long one payment lasts. Longer ones cost less a month. */
function Periods({ server, tax }: { server: Server; tax: (net: number) => number }) {
  const title = t('Billing period', 'Abrechnungszeitraum');
  if (server.loading) return <Panel title={title}><Wait rows={2} /></Panel>;
  if (server.cycles.length < 2) return null;
  const monthly = Number(server.cycles.find((c) => c.billing_cycle === 'monthly')?.recurring) || 0;
  return (
    <Panel title={title}>
      <div className="d-picks" style={{ '--col': '300px' } as CSSProperties} role="radiogroup" aria-label={title}>
        {server.cycles.map((c) => {
          const months = monthsOf(c.billing_cycle);
          const each = Number(c.recurring) / months;
          const less = monthly && months > 1 ? Math.round((1 - each / monthly) * 100) : 0;
          return (
            <Pick
              key={c.billing_cycle}
              name="cycle"
              value={c.billing_cycle}
              checked={c.billing_cycle === server.cycle}
              onChange={() => server.setCycle(c.billing_cycle)}
              title={capital(eachPeriod(months))}
              side={<span className="s-price">{euro(tax(Number(c.recurring)))}</span>}
              text={months > 1 ? `${euro(tax(each))} ${everyMonths(1)}${less > 0 ? t(`, ${percent(less)} off`, `, ${percent(less)} günstiger`) : ''}` : t('Can be cancelled monthly', 'Monatlich kündbar')}
            />
          );
        })}
      </div>
    </Panel>
  );
}

/** The parts of a dedicated server. What most people decide comes first, the rest is folded in. */
function Parts({ server }: { server: Server }) {
  const title = t('Configuration', 'Konfiguration');
  if (server.loading) return <Panel title={title}><Wait rows={2} /></Panel>;
  const open = server.parts.filter((p) => p.options.length > 1);
  if (!open.length) return null;
  const main = [
    ...open.filter((p) => p.advanced === false),
    ...['operating system', 'memory', 'bandwidth', 'graphics'].flatMap((name) => open.filter((p) => p.advanced === undefined && p.description.toLowerCase().includes(name))),
  ];
  const rest = open.filter((p) => !main.includes(p));
  const included = server.parts.filter((p) => p.options.length === 1 && !isNone(p.options[0].addon_description)).map((p) => optionTitle(p.options[0]));
  const one = (part: Part) => (
    <div key={part.group_id} className="s-field">
      <label htmlFor={`part-${part.group_id}`}>{partTitle(part)}</label>
      <select id={`part-${part.group_id}`} className="vs-input w-full" value={server.chosen[part.group_id]} onChange={(e) => server.choose(part, Number(e.target.value))}>
        {part.options.map((o) => {
          const rate = getDedicatedRateForCycle(o, server.cycle);
          const extra = extraPrice(rate.recurring, rate.setupFee);
          return (
            <option key={o.addon_id} value={o.addon_id} disabled={!rate.available}>
              {optionTitle(o)}{rate.available ? extra && ` (${extra})` : t(' (not in this period)', ' (nicht in diesem Zeitraum)')}
            </option>
          );
        })}
      </select>
      {part.help && <p className="d-help">{t(part.help, part.help_de || part.help)}</p>}
    </div>
  );
  return (
    <Panel title={title}>
      <div className="d-form">{main.map(one)}</div>
      {rest.length > 0 && (
        <Fold label={main.length ? t('More options', 'Weitere Optionen') : t('All options', 'Alle Optionen')} start={!main.length}>
          <div className="d-form">{rest.map(one)}</div>
        </Fold>
      )}
      {included.length > 0 && <p className="s-note mt-3">{t('Always included', 'Immer enthalten')}: {included.join(', ')}.</p>}
    </Panel>
  );
}
