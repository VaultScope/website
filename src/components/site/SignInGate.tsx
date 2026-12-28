import { useLocation } from 'react-router-dom';
import { useLanguage } from '../../i18n';
import { wayBack } from '../../lib/auth';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { AccountPage } from './AccountPage';
import { AuthPanel, FormError } from './AuthPage';
import { fill, money, serverSpec, useLive } from './catalog';
import { Btn, To } from './index';
import { PixelMark } from './PixelMark';
import { TaxNote } from './products';

const TEXT = {
  en: {
    order: { title: 'Sign in to order', text: 'Your selection is kept. Once you are signed in, you continue here.' },
    discord: { title: 'Sign in to link Discord', text: 'First sign in to your VaultScope account. Then the link with Discord continues.' },
    app: { title: 'Sign in to connect the app', text: 'First sign in to your VaultScope account. Then you decide what the app may do.' },
    panel: { title: 'Sign in to open the OCD panel', text: 'Use your VaultScope account. The panel opens right after that.' },
    other: { title: 'Sign in to continue', text: 'This page is part of your account. It opens as soon as you are signed in.' },
    signIn: 'Sign in',
    register: 'Create an account',
    example: 'Look around an example account',
    selection: 'Your selection',
  },
  de: {
    order: { title: 'Zum Bestellen anmelden', text: 'Ihre Auswahl bleibt erhalten. Nach der Anmeldung geht es hier weiter.' },
    discord: { title: 'Zum Verknüpfen anmelden', text: 'Melden Sie sich zuerst bei VaultScope an. Danach geht es mit Discord weiter.' },
    app: { title: 'Zum Verbinden der App anmelden', text: 'Melden Sie sich zuerst bei VaultScope an. Danach entscheiden Sie, was die App darf.' },
    panel: { title: 'Zum OCD-Panel anmelden', text: 'Nutzen Sie dafür Ihr VaultScope-Konto. Danach öffnet sich das Panel sofort.' },
    other: { title: 'Bitte melden Sie sich an', text: 'Diese Seite gehört zu Ihrem Konto. Nach der Anmeldung öffnet sie sich sofort.' },
    signIn: 'Anmelden',
    register: 'Konto erstellen',
    example: 'Beispielkonto ansehen',
    selection: 'Ihre Auswahl',
  },
};

/** Stands in for a page of the account while nobody is signed in. */
export function SignInGate({ error }: { error?: string | null }) {
  return <AccountPage><Gate error={error} /></AccountPage>;
}

function Gate({ error }: { error?: string | null }) {
  const location = useLocation();
  const { pathname, search } = location;
  const { locale } = useLanguage();
  const text = TEXT[locale];
  const page = pathname.replace(/^\/de(?=\/)/, '');
  const query = new URLSearchParams(search);
  const app = /^\/dashboard\/api\/?$/.test(page) && (query.has('request') || query.has('client_id'));
  const kind = /^\/dashboard\/(new|checkout)\b/.test(page) ? 'order' : /^\/dashboard\/discord\b/.test(page) ? 'discord' : /^\/dashboard\/ocd-login\b/.test(page) ? 'panel' : app ? 'app' : 'other';
  const back = wayBack(location);
  const [plan, item] = [query.get('product') ?? query.get('plan'), query.get('app') ?? query.get('game')];
  useDocumentMeta({ title: `${text.signIn} — VaultScope` });

  return (
    <AuthPanel mark={<PixelMark picture="lock" />} title={text[kind].title} text={text[kind].text}>
      {kind === 'order' && (plan || item) && <Selection plan={plan} item={item} label={text.selection} />}
      <div className="grid gap-2.5">
        {error && <FormError>{error}</FormError>}
        <Btn href={`/login${back}`}>{text.signIn}</Btn>
        <Btn soft href={`/register${back}`}>{text.register}</Btn>
        {kind === 'other' && !error && <p className="s-note text-center"><To href="/dashboard?demo">{text.example}</To></p>}
      </div>
    </AuthPanel>
  );
}

/** What is about to be ordered. Names and prices come from the catalogue, never from the address. */
function Selection({ plan: planId, item: slug, label }: { plan: string | null; item: string | null; label: string }) {
  const { t, locale } = useLanguage();
  const live = useLive();
  const plan = Object.values(live.plans).flat().find((p) => p.id === planId);
  const item = [...live.apps, ...live.games].find((it) => it.slug === slug);
  if (!live.loading && !plan && !item) return null;
  // A server is named as in the list it was chosen from: by its hardware.
  const server = plan && live.plans.dedicated.includes(plan) && plan.cpu !== '—' ? serverSpec(plan) : null;
  const name = item?.name ?? server?.cpu ?? plan?.name;
  const detail = server
    ? [server.memory !== '—' && fill(t.home.dedicated.memory, { size: server.memory }), server.disks !== '—' && server.disks].filter(Boolean).join(', ')
    : item && plan?.name;
  return (
    <section className="s-picked" aria-label={label} aria-busy={live.loading || undefined}>
      <p>
        <span><b>{name}</b>{detail && <small>{detail.replace(/(\d) (GB|TB|×)/g, '$1\u00a0$2')}</small>}</span>
        {plan && <b className="s-price">{money(plan.grossMonthly, locale === 'de')} <small>{t.home.buy.perMonth}</small></b>}
      </p>
      {plan ? <TaxNote tax={live.tax} /> : <p className="s-note">{'\u00a0'}</p>}
    </section>
  );
}
