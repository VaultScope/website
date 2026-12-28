import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { RefreshCw, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { day, euro } from '../../lib/format';
import { joinAddress } from '../../lib/gameServers';
import { changed, load, useData } from '../../lib/live';
import { problem, Told } from '../../lib/problem';
import type { Purchase } from '../../lib/purchase';
import { LoadError } from '../LoadError';
import { ConfirmModal, Modal } from '../Modal';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Address, checkPath, Found, OldIpv6, WebLogin, type AddressCheck } from './Address';
import { Choice, CopyIcon, Def, Defs, Menu, Panel, Status, Table, Wait } from './index';
import { orderConsents } from './legal';

const Pay = lazy(() => import('./Pay'));

interface Domain {
  id: string;
  domain: string;
  domain_type: 'vaultscope_subdomain' | 'custom_domain' | string;
  target_port: number;
  routing_target: string;
  srv_service?: string | null;
  dns_verified: boolean;
  /** `issuing` until the address answers with its certificate. Browsers show an error before that. */
  tls_status?: string;
  verification_record_name: string;
  verification_record_value: string;
}

interface Answer {
  domains?: Domain[];
  quota?: { subdomain_base?: string; free_subdomains_included?: number; total_subdomain_limit?: number; used_subdomains?: number; remaining_subdomains?: number } | null;
  addon?: {
    active?: boolean;
    price_eur?: string | number;
    subscription?: { cancel_at_period_end?: boolean; next_due?: string; price_eur?: string | number } | null;
    partner_grant?: { active?: boolean; expires_at?: string } | null;
  } | null;
}

interface Props {
  service: { id: string; name?: string | null; hostname?: string | null; ip?: string | null };
  game: boolean;
  /** Of a game server: its main port, and the DNS service that lets players leave it out. */
  port?: number | null;
  srv?: string | null;
  /** The app is switched off, so none of its addresses answers. */
  off?: boolean;
}

const works = (d: Domain) => d.dns_verified && d.tls_status !== 'issuing';

const ADDON = '/storefront/ocd/domains/addon';

/** Where an app or a game server is reached, and its own domains. */
export function Domains({ service, game, port, srv, off }: Props) {
  const { success, error: failed } = useToast();
  const path = `/storefront/ocd/domains?service_id=${service.id}`;
  const [issuing, setIssuing] = useState(false);
  const { data, error, reload } = useData<Answer>(path, { every: issuing ? 4_000 : 60_000 });
  const waits = !!data?.domains?.some((d) => d.dns_verified && !works(d));
  if (issuing !== waits) setIssuing(waits);
  const [busy, setBusy] = useState('');
  const [looking, setLooking] = useState<Domain | null>(null);
  const [removing, setRemoving] = useState<Domain | null>(null);
  const [own, setOwn] = useState(false);
  const [name, setName] = useState('');
  const [to, setTo] = useState('');
  const [paying, setPaying] = useState(false);

  /** Runs a request, then shows what is new here and in the lists. */
  const run = async (what: string, work: () => Promise<string>) => {
    setBusy(what);
    try {
      const done = await work();
      await Promise.all([load(path), load(`/storefront/services/${service.id}`)]).catch(() => {});
      changed('/storefront/ocd/domains');
      changed('/storefront/services');
      success(done);
      setRemoving(null);
      return true;
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
      return false;
    } finally {
      setBusy('');
    }
  };

  if (!data) return error ? <LoadError what={t('the addresses', 'die Adressen')} onRetry={reload} /> : <Wait rows={4} what={t('Loading addresses', 'Die Adressen werden geladen')} />;

  const quota = data.quota ?? {};
  const base = quota.subdomain_base || 'vaultscope.dev';
  const addon = data.addon;
  const left = quota.remaining_subdomains ?? 0;
  const price = euro(addon?.price_eur ?? 1.99);
  const locked = own ? !addon?.active : left <= 0;
  const list = [...(data.domains ?? [])].sort((a, b) => Number(b.domain === service.hostname) - Number(a.domain === service.hostname));
  const addressOf = (d: Domain) => (game ? joinAddress(d.domain, d.target_port || port, d.srv_service ?? srv) : d.domain);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const domain = name.trim();
    if (!domain || locked) return;
    const wanted = !game && to.trim() ? Number(to) : undefined;
    void run('add', async () => {
      const made = await api.post<{ domain?: string }>('/storefront/ocd/domains', { service_id: service.id, domain_type: own ? 'custom_domain' : 'vaultscope_subdomain', domain, target_port: wanted });
      setName('');
      setTo('');
      const what = made?.domain || domain;
      return own ? t(`${what} has been added. Now create the DNS records shown below.`, `${what} ist hinzugefügt. Legen Sie jetzt die DNS-Einträge an, die unten stehen.`) : t(`${what} has been added.`, `${what} ist hinzugefügt.`);
    });
  };
  const check = (d: Domain) =>
    run(d.id, async () => {
      const res = await api.post<{ verified?: boolean; domain?: Domain }>(`/storefront/ocd/domains/${d.id}/verify`, { set_as_primary_hostname: false });
      if (!res?.verified) throw new Told(t(`The DNS records for ${d.domain} are not visible yet. After a change, this can take up to an hour.`, `Die DNS-Einträge von ${d.domain} sind noch nicht sichtbar. Nach einer Änderung kann das bis zu einer Stunde dauern.`));
      if (res.domain && !works(res.domain)) return t(`The DNS records for ${d.domain} are right. The certificate is being issued now.`, `Die DNS-Einträge von ${d.domain} stimmen. Das Zertifikat wird jetzt ausgestellt.`);
      return t(`${d.domain} is active.`, `${d.domain} ist aktiv.`);
    });

  return (
    <div className="d-two">
      <div className="d-panels">
        <Panel
          title={t('Addresses', 'Adressen')}
          text={
            game
              ? srv
                ? t('Players join with the name alone. DNS tells the game the port.', 'Zum Beitreten genügt der Name. Den Port erfährt das Spiel über DNS.')
                : t('Players join with the name and the port.', 'Zum Beitreten braucht man den Namen und den Port.')
              : t('With HTTPS. The certificate is issued and renewed automatically.', 'Mit HTTPS. Das Zertifikat wird automatisch ausgestellt und erneuert.')
          }
        >
          {off && list.length > 0 && <p className="mb-2">{game ? t('The game server is off. Players can join once you start it.', 'Der Gameserver ist aus. Beitreten ist möglich, sobald Sie ihn starten.') : t('The app is off. Its addresses show an error until you start it.', 'Die App ist aus. Ihre Adressen zeigen einen Fehler, bis Sie die App starten.')}</p>}
          {list.length ? (
            <Table
              label={t('Addresses', 'Adressen')}
              rows={list}
              id={(d) => d.id}
              columns={[
                {
                  name: t('Address', 'Adresse'),
                  width: 'minmax(180px, 2fr)',
                  cell: (d) => (
                    <span className="d-where">
                      {!game && works(d) ? (
                        <a href={`https://${d.domain}`} target="_blank" rel="noopener noreferrer" className="d-link"><span>{addressOf(d)}</span></a>
                      ) : (
                        <span className="d-link"><span>{addressOf(d)}</span></span>
                      )}
                      <CopyIcon text={addressOf(d)} what={d.domain} />
                    </span>
                  ),
                },
                {
                  name: 'Status',
                  width: 'minmax(max-content, 1fr)',
                  cell: (d) => (
                    <Status tone={works(d) ? 'ok' : d.dns_verified ? 'busy' : 'wait'}>
                      {d.dns_verified && !works(d) ? t('Certificate is being issued', 'Zertifikat wird ausgestellt') : d.dns_verified ? (d.domain === service.hostname ? t('Main address', 'Hauptadresse') : t('Active', 'Aktiv')) : d.domain_type === 'custom_domain' ? t('DNS records missing', 'DNS-Einträge fehlen') : t('DNS is not set up yet', 'DNS noch nicht eingerichtet')}
                    </Status>
                  ),
                },
                { name: 'Port', width: '64px', from: 'm', end: true, cell: (d) => d.target_port || port || '–' },
                {
                  name: t('Actions', 'Aktionen'),
                  width: '36px',
                  quiet: true,
                  end: true,
                  cell: (d) => (
                    <Menu
                      label={t(`Actions for ${d.domain}`, `Aktionen für ${d.domain}`)}
                      items={[
                        d.dns_verified ? { label: game ? 'DNS' : t('DNS and certificate', 'DNS und Zertifikat'), icon: ShieldCheck, onClick: () => setLooking(d) } : { label: t('Check DNS', 'DNS prüfen'), icon: RefreshCw, onClick: () => void check(d), disabled: !!busy },
                        d.dns_verified && d.domain !== service.hostname && {
                          label: t('Set as main address', 'Zur Hauptadresse machen'),
                          icon: Star,
                          disabled: !!busy,
                          onClick: () =>
                            void run(d.id, async () => {
                              await api.post(`/storefront/ocd/domains/${d.id}/primary`, {});
                              return t(`${d.domain} is now the main address.`, `${d.domain} ist jetzt die Hauptadresse.`);
                            }),
                        },
                        'line',
                        { label: t('Remove', 'Entfernen'), icon: Trash2, danger: true, disabled: !!busy, onClick: () => setRemoving(d) },
                      ]}
                    />
                  ),
                },
              ]}
            />
          ) : (
            <p className="s-dim">{t('No addresses yet. Add a subdomain.', 'Es gibt noch keine Adresse. Legen Sie eine Subdomain an.')}</p>
          )}
        </Panel>

        {list.filter((d) => d.domain_type === 'custom_domain' && !d.dns_verified).map((d) => (
          <Records key={d.id} domain={d} game={game} base={base} port={d.target_port || port} srv={d.srv_service ?? srv} ip={(service.ip || d.routing_target).split(':')[0]} busy={busy === d.id} onCheck={() => void check(d).then(() => load(checkPath(d.id)).catch(() => {}))} />
        ))}
      </div>

      <div className="d-panels">
        <Panel title={t('Add an address', 'Adresse hinzufügen')}>
          <form className="grid gap-4" onSubmit={add}>
            <Choice
              label={t('Address type', 'Art der Adresse')}
              value={own ? 'own' : 'sub'}
              onChange={(kind) => setOwn(kind === 'own')}
              items={[['sub', t(`Under ${base}`, `Unter ${base}`)], ['own', t('Your own domain', 'Eigene Domain')]]}
            />
            <div className="s-field">
              <label htmlFor="new-domain">{own ? 'Domain' : 'Subdomain'}</label>
              <div className={own ? undefined : 'd-ending'}>
                <input id="new-domain" className="vs-input w-full" value={name} onChange={(e) => setName(e.target.value)} placeholder={own ? (game ? 'play.example.com' : 'app.example.com') : game ? 'my-server' : 'my-app'} autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={253} disabled={locked} />
                {!own && <span aria-hidden="true">.{base}</span>}
              </div>
              <p className="d-help">
                {locked
                  ? own
                    ? t('Your own domains come with the Domain Add-On.', 'Eigene Domains gibt es mit dem Domain-Add-on.')
                    : addon?.active
                      ? t('All subdomains in your account are used. Remove one, or use your own domain.', 'Alle Subdomains Ihres Kontos sind vergeben. Entfernen Sie eine oder nutzen Sie eine eigene Domain.')
                      : t('All subdomains in your account are used. Remove one, or subscribe to the Domain Add-On for 5 more.', 'Alle Subdomains Ihres Kontos sind vergeben. Entfernen Sie eine oder buchen Sie das Domain-Add-on für 5 weitere.')
                  : own
                    ? t('You then create two or three DNS records where you manage the domain.', 'Danach legen Sie dort, wo Sie die Domain verwalten, zwei bis drei DNS-Einträge an.')
                    : t(`${left} of ${quota.total_subdomain_limit ?? left} left in your account. Every app and game server includes one.`, `Noch ${left} von ${quota.total_subdomain_limit ?? left} in Ihrem Konto frei. Jede App und jeder Gameserver bringt eine mit.`)}
              </p>
            </div>
            {!game && (
              <div className="s-field">
                <label htmlFor="new-port">Port<small> (optional)</small></label>
                <input id="new-port" type="number" className="vs-input d-short" min={1} max={65535} value={to} onChange={(e) => setTo(e.target.value)} placeholder={t('automatic', 'automatisch')} disabled={locked} />
              </div>
            )}
            <div><Btn type="submit" disabled={locked || !name.trim() || !!busy}>{busy === 'add' ? t('Adding…', 'Wird hinzugefügt …') : t('Add', 'Hinzufügen')}</Btn></div>
          </form>
        </Panel>

        {!game && <WebLogin service={service.id} name={service.name || t('the app', 'die App')} />}

        <Panel
          title={t('Domain Add-On', 'Domain-Add-on')}
          text={t('Your own domains and 5 more subdomains for all apps and game servers in your account.', 'Eigene Domains und 5 weitere Subdomains für alle Apps und Gameserver Ihres Kontos.')}
        >
          {addon?.active ? (
            <Defs>
              {addon.subscription ? (
                <>
                  <Def label={t('Price', 'Preis')}>{t(`${euro(addon.subscription.price_eur ?? addon.price_eur ?? 1.99)} a month`, `${euro(addon.subscription.price_eur ?? addon.price_eur ?? 1.99)} pro Monat`)}</Def>
                  <Def
                    label={addon.subscription.cancel_at_period_end ? t('Ends', 'Endet') : t('Next payment', 'Nächste Zahlung')}
                    acts={
                      <Btn
                        small
                        soft
                        disabled={busy === 'addon'}
                        onClick={() =>
                          void run('addon', async () => {
                            if (addon.subscription?.cancel_at_period_end) {
                              await api.post(ADDON, {});
                              return t('The Domain Add-On will continue.', 'Das Domain-Add-on läuft weiter.');
                            }
                            await api.delete(ADDON);
                            return t('The Domain Add-On ends with the current period.', 'Das Domain-Add-on endet zum Laufzeitende.');
                          })
                        }
                      >
                        {addon.subscription.cancel_at_period_end ? t('Keep', 'Behalten') : t('Cancel', 'Kündigen')}
                      </Btn>
                    }
                  >
                    {day(addon.subscription.next_due)}
                  </Def>
                </>
              ) : (
                <Def label={t('Free until', 'Kostenlos bis')}>{day(addon.partner_grant?.expires_at)}</Def>
              )}
            </Defs>
          ) : (
            <div className="d-inset-box">
              <div><b>{t(`${price} a month`, `${price} pro Monat`)}</b><small>{t('Can be cancelled at the end of any month.', 'Zum Ende jedes Monats kündbar.')}</small></div>
              <Btn small soft onClick={() => setPaying(true)}>{t('Subscribe', 'Buchen')}</Btn>
            </div>
          )}
        </Panel>
      </div>

      {looking && <Address id={looking.id} domain={looking.domain} game={game} ours={looking.domain_type !== 'custom_domain'} busy={busy === looking.id} onRepair={() => check(looking)} onClose={() => setLooking(null)} />}
      {removing && (
        <ConfirmModal
          open
          danger
          onClose={() => setRemoving(null)}
          onConfirm={() =>
            void run(removing.id, async () => {
              await api.delete(`/storefront/ocd/domains/${removing.id}`);
              return t(`${removing.domain} has been removed.`, `${removing.domain} ist entfernt.`);
            })
          }
          title={t(`Remove ${removing.domain}?`, `${removing.domain} entfernen?`)}
          confirmLabel={t('Remove', 'Entfernen')}
          busyLabel={t('Removing…', 'Wird entfernt …')}
          busy={busy === removing.id}
        >
          {list.length === 1
            ? t('This is the only address. Until you add another one, the service won’t be reachable by name.', 'Es ist die einzige Adresse. Bis Sie eine neue anlegen, ist der Dienst unter keinem Namen erreichbar.')
            : t('It will stop pointing here immediately. The other addresses will remain.', 'Sie führt ab sofort nicht mehr hierher. Die anderen Adressen bleiben.')}
        </ConfirmModal>
      )}
      {paying && <BookAddon back={`/dashboard/${game ? 'games' : 'odp'}/${service.id}?tab=domains`} onClose={() => setPaying(false)} onDone={() => { setPaying(false); changed('/storefront/ocd/domains'); changed('/storefront/billing'); success(t('The Domain Add-On is active.', 'Das Domain-Add-on ist aktiv.')); }} />}
    </div>
  );
}

/** What the customer has to enter where the domain is managed. */
function Records({ domain: d, game, base, port, srv, ip, busy, onCheck }: { domain: Domain; game: boolean; base: string; port?: number | null; srv?: string | null; ip: string; busy: boolean; onCheck: () => void }) {
  const { data } = useData<AddressCheck>(checkPath(d.id), { every: 60_000 });
  const found = (type: string) => data?.records?.find((r) => r.type === type) ?? (type === 'CNAME' ? data?.records?.find((r) => r.type === 'A') : undefined);
  const records = [
    { type: 'TXT', name: d.verification_record_name, value: d.verification_record_value },
    ...(game
      ? [{ type: 'A', name: d.domain, value: ip }, ...(srv && port ? [{ type: 'SRV', name: `${srv}.${d.domain}`, value: `0 5 ${port} ${d.domain}` }] : [])]
      : [{ type: 'CNAME', name: d.domain, value: `fsn1.${base}` }]),
  ];
  const cell = (text: string, what: string) => (
    <span className="d-where d-keep"><span className="d-cut d-code" title={text}>{text}</span><CopyIcon text={text} what={what} /></span>
  );
  return (
    <Panel
      title={t(`DNS records for ${d.domain}`, `DNS-Einträge für ${d.domain}`)}
      text={t('Create them where you manage the domain, then check them here.', 'Legen Sie sie dort an, wo Sie die Domain verwalten, und prüfen Sie sie dann hier.')}
      side={<Btn small onClick={onCheck} disabled={busy}>{busy ? t('Checking…', 'Wird geprüft …') : t('Check now', 'Jetzt prüfen')}</Btn>}
    >
      <Table
        label={t(`DNS records for ${d.domain}`, `DNS-Einträge für ${d.domain}`)}
        rows={records}
        id={(r) => r.type}
        columns={[
          { name: t('Type', 'Typ'), width: '64px', cell: (r) => r.type },
          { name: 'Name', width: 'minmax(120px, 1fr)', cell: (r) => cell(r.name, t(`the name of the ${r.type} record`, `Name des ${r.type}-Eintrags`)) },
          { name: t('Value', 'Wert'), width: 'minmax(120px, 1fr)', cell: (r) => cell(r.value, t(`the value of the ${r.type} record`, `Wert des ${r.type}-Eintrags`)) },
          { name: 'Status', width: '124px', cell: (r) => <Found record={found(r.type)} /> },
        ]}
      />
      <OldIpv6 records={data?.records} />
    </Panel>
  );
}

interface Intent {
  client_secret: string;
  payment_intent_id: string;
  publishable_key?: string | null;
  total: string;
  tax_rate?: string;
}

/** Booking the add-on: it is paid at once, for a month at a time. */
export function BookAddon({ back, onClose, onDone }: { back: string; onClose: () => void; onDone: () => void }) {
  const [intent, setIntent] = useState<Intent | null>(null);
  const [error, setError] = useState('');
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    api.post<Intent>(`${ADDON}/payment-intent`, {}).then(
      (made) => (made?.client_secret && made.publishable_key ? setIntent(made) : setError(t('Payments are not available right now. Please try again later.', 'Zahlungen sind gerade nicht möglich. Bitte versuchen Sie es später noch einmal.'))),
      (e) => setError(problem(e, t('The payment could not be prepared. Try again.', 'Die Zahlung konnte nicht vorbereitet werden. Bitte versuchen Sie es noch einmal.'))),
    );
  }, []);
  const purchase: Purchase = { path: ADDON, body: {}, back, done: t('The Domain Add-On is active.', 'Das Domain-Add-on ist aktiv.') };
  return (
    <Modal open onClose={onClose} title={t('Domain Add-On', 'Domain-Add-on')} description={t('For all apps and game servers in your account', 'Für alle Apps und Gameserver Ihres Kontos')}>
      <div className="grid gap-4">
        <ul className="d-points">
          <li>{t('Your own domains, as many as you like', 'Beliebig viele eigene Domains')}</li>
          <li>{t('5 more subdomains', '5 weitere Subdomains')}</li>
          <li>{t('Billed monthly, can be cancelled at the end of any month', 'Monatliche Zahlung, zum Ende jedes Monats kündbar')}</li>
        </ul>
        {error ? (
          <p role="alert" className="s-wrong !mx-0">{error}</p>
        ) : !intent ? (
          <Wait rows={3} what={t('Preparing the payment', 'Die Zahlung wird vorbereitet')} />
        ) : (
          <Suspense fallback={<Wait rows={3} what={t('Loading the payment form', 'Das Zahlungsformular wird geladen')} />}>
            <p className="d-sum">{t('Due now', 'Jetzt zu zahlen')}<b>{euro(intent.total)}</b></p>
            <Pay stripeKey={intent.publishable_key!} clientSecret={intent.client_secret} purchase={purchase} label={`${t('Order with obligation to pay', 'Zahlungspflichtig bestellen')} (${euro(intent.total)})`} consents={orderConsents()} onDone={onDone} />
          </Suspense>
        )}
      </div>
    </Modal>
  );
}
