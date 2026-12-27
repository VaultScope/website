import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Btn } from '../components/site';
import { AccountPage } from '../components/site/AccountPage';
import { AuthPanel } from '../components/site/AuthPage';
import { fill } from '../components/site/catalog';
import { DiscordLogo, Slabs } from '../components/site/marks';
import { PixelMark } from '../components/site/PixelMark';
import { SignInGate } from '../components/site/SignInGate';
import { useLanguage } from '../i18n';
import { api } from '../lib/api';
import { isAuthenticated } from '../lib/auth';
import { DISCORD_INVITE, roleNames, startDiscordLink, type DiscordStatus } from '../lib/discord';
import { useDocumentMeta } from '../lib/useDocumentMeta';

const TEXT = {
  en: {
    opening: ['Opening Discord…', 'There you confirm that your Discord account belongs to you.'],
    working: ['Linking Discord…', 'This only takes a moment.'],
    checking: ['Checking your Discord link…', 'This only takes a moment.'],
    done: ['Discord is linked', '{name} now belongs to your VaultScope account.'],
    denied: ['Linking cancelled', 'You cancelled on Discord. Nothing was linked.'],
    expired: ['Discord is not linked', 'A request to Discord is valid for ten minutes, and this one has expired. Start again.'],
    taken: ['Discord is not linked', 'This Discord account is already linked to another VaultScope account. Unlink it there first, or choose another Discord account.'],
    permission: ['Discord is not linked', 'VaultScope needs your permission to update your linked roles. Try again and allow it on Discord.'],
    unavailable: ['Discord is not linked', 'Linking is not available at the moment. Try again later.'],
    failed: ['Discord is not linked', 'That didn’t work. Try again in a moment.'],
    roles: 'Your roles',
    noRoles: 'You get roles as soon as your email address is confirmed or a service is running.',
    linkedRoles: 'Missing one on Discord? Open the server menu there and choose Linked Roles.',
    notJoined: 'You are not on our Discord server yet. Join it, and your roles follow within about ten minutes.',
    later: 'Your roles couldn’t be set yet. We try again every ten minutes.',
    join: 'Join our Discord server',
    open: 'Open our Discord server',
    retry: 'Try again',
    back: 'Back to your account',
  },
  de: {
    opening: ['Discord wird geöffnet …', 'Dort bestätigen Sie, dass das Discord-Konto Ihnen gehört.'],
    working: ['Discord wird verknüpft …', 'Das dauert nur einen Moment.'],
    checking: ['Verknüpfung mit Discord wird geprüft …', 'Das dauert nur einen Moment.'],
    done: ['Discord ist verknüpft', '{name} gehört jetzt zu Ihrem VaultScope-Konto.'],
    denied: ['Verknüpfung abgebrochen', 'Sie haben auf Discord abgebrochen. Es wurde nichts verknüpft.'],
    expired: ['Discord ist nicht verknüpft', 'Eine Anfrage an Discord gilt zehn Minuten, und diese ist abgelaufen. Starten Sie noch einmal.'],
    taken: ['Discord ist nicht verknüpft', 'Dieses Discord-Konto ist schon mit einem anderen VaultScope-Konto verknüpft. Trennen Sie es zuerst dort oder wählen Sie ein anderes Discord-Konto.'],
    permission: ['Discord ist nicht verknüpft', 'VaultScope braucht Ihre Erlaubnis, um Ihre verknüpften Rollen zu aktualisieren. Versuchen Sie es noch einmal und erlauben Sie es auf Discord.'],
    unavailable: ['Discord ist nicht verknüpft', 'Das Verknüpfen ist gerade nicht möglich. Versuchen Sie es später noch einmal.'],
    failed: ['Discord ist nicht verknüpft', 'Das hat nicht geklappt. Versuchen Sie es gleich noch einmal.'],
    roles: 'Ihre Rollen',
    noRoles: 'Rollen erhalten Sie, sobald Ihre E\u2011Mail\u2011Adresse bestätigt ist oder ein Dienst läuft.',
    linkedRoles: 'Fehlt eine auf Discord? Öffnen Sie dort das Servermenü und wählen Sie „Linked Roles“ (verknüpfte Rollen).',
    notJoined: 'Sie sind noch nicht auf unserem Discord-Server. Treten Sie bei, dann folgen Ihre Rollen innerhalb von etwa zehn Minuten.',
    later: 'Ihre Rollen konnten noch nicht gesetzt werden. Wir versuchen es alle zehn Minuten noch einmal.',
    join: 'Discord-Server beitreten',
    open: 'Discord-Server öffnen',
    retry: 'Noch einmal versuchen',
    back: 'Zurück zum Konto',
  },
};

type Failure = 'denied' | 'expired' | 'taken' | 'permission' | 'unavailable' | 'failed';
type Step = 'opening' | 'working' | 'checking' | 'done' | Failure;

/** The API answers in English sentences. */
function failure(error: unknown): Failure {
  const message = error instanceof Error ? error.message : '';
  if (/expired/i.test(message)) return 'expired';
  if (/another VaultScope account/i.test(message)) return 'taken';
  if (/allow VaultScope/i.test(message)) return 'permission';
  if (/isn.t available/i.test(message)) return 'unavailable';
  return 'failed';
}

/** To Discord, back again, and how it went. */
function Linking({ callback }: { callback?: boolean }) {
  const text = TEXT[useLanguage().locale];
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [code, state, refused] = ['code', 'state', 'error'].map((key) => params.get(key));
  const [step, setStep] = useState<Step>(!callback ? 'opening' : code || state || refused ? 'working' : 'checking');
  const [link, setLink] = useState<DiscordStatus['link']>(null);
  const ran = useRef(false);
  const here = useRef(false);

  const open = () => {
    setStep('opening');
    startDiscordLink(() => here.current).catch((error) => setStep(failure(error)));
  };
  const show = (status: DiscordStatus) => {
    setLink(status.link);
    setStep('done');
  };

  useEffect(() => {
    here.current = true;
    // Back from Discord without an answer: some browsers then show this page just as it was left.
    const back = (e: PageTransitionEvent) => {
      if (e.persisted) setStep((now) => (now === 'opening' ? 'denied' : now));
    };
    window.addEventListener('pageshow', back);
    return () => {
      here.current = false;
      window.removeEventListener('pageshow', back);
    };
  }, []);

  useEffect(() => {
    if (ran.current) return; // code and state work only once
    ran.current = true;
    if (!callback) return open();
    if (step === 'checking') {
      // Opened again after linking: both are gone from the address then.
      const account = () => { if (here.current) navigate('/dashboard/profile', { replace: true }); };
      api.get<DiscordStatus>('/storefront/discord').then((status) => (status.link ? show(status) : account()), account);
      return;
    }
    if (refused || !code || !state) return setStep(refused === 'access_denied' ? 'denied' : 'failed');
    // Drop both from the address bar and the history.
    window.history.replaceState(null, '', window.location.pathname);
    api.post<DiscordStatus>('/storefront/discord/link/complete', { code, state }).then(show, (error) => setStep(failure(error)));
    // Runs once, with what the address held when the page opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [title, detail] = text[step];
  // The same for every step: the dashboard keeps the title of the page before.
  useDocumentMeta({ title: 'Discord — VaultScope' });
  const busy = step === 'opening' || step === 'working' || step === 'checking';
  const notJoined = /not a member/i.test(link?.last_error ?? '');
  const roles = roleNames(link?.synced);

  return (
    <AuthPanel
      step={step}
      mark={<PixelMark picture={busy ? 'open' : step === 'done' ? 'linked' : 'broken'} busy={busy} before={<Slabs />} after={<DiscordLogo />} />}
      title={title}
      text={fill(detail, { name: link?.discord_username ?? 'Discord' })}
    >
      {busy ? null : (
        <>
          {step === 'done' && (link?.synced && !link.last_error ? (
            roles.length ? (
              <div className="mb-6">
                <h2 className="s-dim">{text.roles}</h2>
                <ul className="s-roles">{roles.map((role) => <li key={role}>{role}</li>)}</ul>
                <p className="s-note mt-3">{text.linkedRoles}</p>
              </div>
            ) : <p className="mb-6">{text.noRoles}</p>
          ) : <p className="mb-6">{notJoined ? text.notJoined : text.later}</p>)}
          <div className="grid gap-2.5">
            {step === 'done' ? <Btn href={DISCORD_INVITE}>{notJoined ? text.join : text.open}</Btn> : <Btn onClick={open}>{text.retry}</Btn>}
            <Btn soft href="/dashboard/profile">{text.back}</Btn>
          </div>
        </>
      )}
    </AuthPanel>
  );
}

const page = (callback?: boolean) => (isAuthenticated() ? <AccountPage><Linking callback={callback} /></AccountPage> : <SignInGate />);

/** /dashboard/discord/callback: Discord sends the customer back here. */
export function DiscordCallback() {
  return page(true);
}

/** /dashboard/discord/link: opened from Discord ("Linked Roles"), goes straight on to Discord. */
export function DiscordLinkStart() {
  return page();
}

/** /discord/link: the address for verification that is entered in Discord's developer portal. */
export function DiscordLinkRedirect() {
  return <Navigate to={useLanguage().localePath('/dashboard/discord/link')} replace />;
}
