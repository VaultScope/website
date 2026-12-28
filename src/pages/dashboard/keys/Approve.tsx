import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Choice, Fold, Switch } from '../../../components/dash';
import { AskFirst, Ends, Reach, Single, toReach, type Only } from '../../../components/dash/Permissions';
import { Btn } from '../../../components/site';
import { AccountPage } from '../../../components/site/AccountPage';
import { AuthPanel, FormError } from '../../../components/site/AuthPage';
import { DiscordLogo, Prompt, Slabs } from '../../../components/site/marks';
import { PixelMark, type Picture } from '../../../components/site/PixelMark';
import { t } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { areas, canAsk, fitting, inWords, isRisky, KEYS, permissionsOf, PERMISSIONS, partPresets, presetOf, presets, REQUEST, type Permission, type Question } from '../../../lib/apiKeys';
import { errorStatus } from '../../../lib/httpError';
import { changed, useData } from '../../../lib/live';
import { PROFILE, type Profile } from '../../../lib/profile';
import { problem } from '../../../lib/problem';
import { useDocumentMeta } from '../../../lib/useDocumentMeta';

/** What the address may hold about the question. All of it goes to the API as it is, and nothing else does. */
const PARTS = ['request', 'client_id', 'response_type', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'scope', 'resource', 'state'];
/** Where the browser may be sent with the answer: a site, a program on this computer, or an editor. */
const MAY_OPEN = /^(https?|cursor|vscode|vscode-insiders|windsurf):/i;

type Step = 'checking' | 'asking' | 'allowed' | 'refused' | 'leaving' | 'gone' | 'wrong' | 'failed';
const PICTURE: Record<Step, Picture> = { checking: 'open', asking: 'open', allowed: 'linked', leaving: 'linked', refused: 'broken', gone: 'expired', wrong: 'broken', failed: 'offline' };

/**
 * /dashboard/api with `request` (Vi) or `client_id` (an MCP client): an app wants to use the account.
 * Nothing is made before the customer says yes here.
 */
export function Approve() {
  const [query] = useSearchParams();
  const [asked] = useState(() => Object.fromEntries(PARTS.flatMap((key) => (query.get(key) ? [[key, query.get(key)!]] : []))));
  const [step, setStep] = useState<Step>('checking');
  const [question, setQuestion] = useState<Question | null>(null);
  const [may, setMay] = useState<Permission[]>([]);
  const [only, setOnly] = useState<Only>(null);
  const [careful, setCareful] = useState(true);
  const [days, setDays] = useState(0);
  const [reason, setReason] = useState('');
  const [proof, setProof] = useState('');
  const { data: me } = useData<Profile>(PROFILE);
  const second = !!me?.two_factor_enabled;
  const risky = isRisky(may);
  const [busy, setBusy] = useState<'allow' | 'refuse' | null>(null);
  const [next, setNext] = useState('');
  const started = useRef(false);
  useDocumentMeta({ title: `${t('Connect an app', 'App verbinden')} — VaultScope` });

  /** How it ends when the API won't answer the question. */
  const stop = (e: unknown) => {
    const status = errorStatus(e);
    setReason(problem(e, t('That didn’t work.', 'Das hat nicht geklappt.')));
    setStep(status === 404 ? 'gone' : status === 400 ? 'wrong' : 'failed');
  };
  const ask = async () => {
    setStep('checking');
    try {
      const q = await api.get<Question>(`${REQUEST}?${new URLSearchParams(asked)}`);
      setQuestion(q);
      setMay(permissionsOf(q.permissions));
      setStep('asking');
    } catch (e) {
      stop(e);
    }
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void ask();
  });

  const answer = async (what: 'allow' | 'refuse') => {
    if (busy) return;
    setBusy(what);
    setReason('');
    try {
      const { go_to } = await api.post<{ go_to: string | null }>(`${REQUEST}/${what}`, { asked, ...(what === 'allow' && { permissions: may, ...(days && { expires_in_days: days }), ...(only && { only: toReach(only) }), ...(careful && canAsk(may) && { ask_first: true }), ...(risky && { confirm: second ? { code: proof.trim() } : { password: proof } }) }) });
      changed(KEYS);
      const open = go_to && MAY_OPEN.test(go_to) ? go_to : '';
      setNext(open);
      setStep(open ? 'leaving' : what === 'allow' ? 'allowed' : 'refused');
      if (open) window.location.assign(open);
    } catch (e) {
      // Without a permission chosen, or without a connection, the question still stands.
      if (errorStatus(e) === 404) stop(e);
      else setReason(problem(e, t('That didn’t work.', 'Das hat nicht geklappt.')));
    } finally {
      setBusy(null);
    }
  };

  const name = question?.name ?? '';
  const bot = asked.request !== undefined;
  const keys = <Btn soft href="/dashboard/api">{t('Go to your connected apps', 'Zu Ihren verbundenen Apps')}</Btn>;
  const text: Record<Step, [title: string, text?: string]> = {
    checking: [t('One moment…', 'Einen Moment …')],
    asking: [t(`Give ${name} access to your account?`, `${name} Zugriff auf Ihr Konto geben?`)],
    allowed: [
      t(`${name} is connected`, `${name} ist verbunden`),
      bot ? t(`Go back to Discord. ${name} will reply there in a few seconds.`, `Gehen Sie zurück zu Discord. ${name} meldet sich dort in wenigen Sekunden.`) : t('Go back to the app.', 'Gehen Sie zurück zur App.'),
    ],
    refused: [t(`${name} was not granted access`, `${name} hat keinen Zugriff bekommen`), t('Nothing was connected. You can close this page.', 'Es wurde nichts verbunden. Sie können diese Seite schließen.')],
    leaving: [t(`Back to ${name}`, `Zurück zu ${name}`), t('Your browser will open it now. You can then close this page.', 'Ihr Browser öffnet es jetzt. Danach können Sie diese Seite schließen.')],
    gone: [
      t('This link is no longer valid', 'Dieser Link gilt nicht mehr'),
      bot
        ? t('A link is valid for ten minutes and can only be used once. Type /connect in Discord again to get a new one.', 'Ein Link gilt zehn Minuten und nur einmal. Geben Sie in Discord noch einmal /connect ein, dann bekommen Sie einen neuen.')
        : reason,
    ],
    wrong: [t('This app can’t be connected', 'Diese App lässt sich nicht verbinden'), reason],
    failed: [t('That didn’t work', 'Das hat nicht geklappt'), reason],
  };
  const [title, detail] = text[step];

  return (
    <AccountPage>
      <AuthPanel
        step={step}
        wide={!bot}
        mark={<PixelMark picture={PICTURE[step]} busy={step === 'checking' || !!busy} before={<Slabs />} after={bot ? <DiscordLogo /> : <Prompt />} />}
        title={title}
        text={step === 'asking' && question ? <From question={question} /> : detail}
      >
        {step === 'checking' ? null : step === 'asking' && question ? (
          <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void answer('allow'); }}>
            {question.kind === 'bot' ? <Offered of={only ? fitting(permissionsOf(question.permissions)) : permissionsOf(question.permissions)} value={may} onChange={setMay} name={name} /> : <Free part={!!only} of={permissionsOf(question.permissions)} value={may} onChange={setMay} name={name} />}
            <Reach value={only} onChange={(next) => { setOnly(next); if (next && !only) setMay(fitting(may)); }} />
            {canAsk(may) && <AskFirst value={careful} onChange={setCareful} />}
            <Ends value={days} onChange={setDays} forever={t('Until I revoke access', 'Bis ich den Zugriff entziehe')} />
            {risky && (
              <div className="s-field">
                <label htmlFor="approve-proof">{second ? t('Code from your authenticator app', 'Code aus Ihrer Authenticator-App') : t('Your password', 'Ihr Passwort')}</label>
                <input
                  id="approve-proof"
                  className="vs-input w-full"
                  value={proof}
                  onChange={(e) => { setProof(e.target.value); setReason(''); }}
                  {...(second ? { inputMode: 'numeric', autoComplete: 'one-time-code' } : { type: 'password', autoComplete: 'current-password' })}
                  aria-describedby="approve-proof-text"
                />
                <p id="approve-proof-text" className="d-help">{t('Needed because the app could delete something or cost money.', 'Nötig, weil die App damit etwas löschen oder Kosten auslösen könnte.')}</p>
              </div>
            )}
            {reason && <FormError>{reason}</FormError>}
            <div className="grid grid-cols-2 gap-2.5">
              <Btn soft disabled={!!busy} onClick={() => void answer('refuse')}>{t('Don’t allow', 'Ablehnen')}</Btn>
              <Btn type="submit" disabled={!!busy || !may.length || only?.length === 0 || (risky && !proof.trim())}>{t('Allow', 'Zulassen')}</Btn>
            </div>
            <p className="s-note">{t('The app cannot access your account, server or storage passwords. You can revoke access at any time under “API keys”.', 'An die Passwörter von Konto, Servern und Speicher kommt die App nicht heran. Den Zugriff können Sie jederzeit unter „API-Schlüssel“ entziehen.')}</p>
          </form>
        ) : (
          <div className="grid gap-2.5">
            {step === 'leaving' && <button type="button" className="vs-btn-primary s-btn" onClick={() => window.location.assign(next)}><span className="s-px">{t(`Open ${name}`, `${name} öffnen`)}</span></button>}
            {step === 'failed' && <Btn onClick={() => void ask()}>{t('Try again', 'Erneut versuchen')}</Btn>}
            {keys}
          </div>
        )}
      </AuthPanel>
    </AccountPage>
  );
}

/** Who asks. An app can call itself anything, so this says what is known for sure, and what isn't. */
function From({ question: q }: { question: Question }) {
  if (q.kind === 'bot') {
    return (
      <>
        {t('In Discord, ', 'In Discord hat ')}<b>{q.user_name}</b>{t(' typed the command /connect. Only allow this if that was you.', ' den Befehl /connect eingegeben. Lassen Sie das nur zu, wenn Sie das waren.')}
        {q.linked_user_name && (
          <span role="note" className="block mt-3 rounded-[24px] bg-[var(--warn-bg)] px-5 py-3 text-[15px] text-[var(--fg)]">
            {t('Warning: your VaultScope account is linked to another Discord account, ', 'Achtung: Mit Ihrem VaultScope-Konto ist ein anderes Discord-Konto verknüpft, nämlich ')}<b>{q.linked_user_name}</b>.
          </span>
        )}
      </>
    );
  }
  const who = q.on_this_computer ? t('A program on this computer', 'Ein Programm auf diesem Computer') : null;
  return (
    <>
      {who ?? <>{t('The website ', 'Die Website ')}<b>{q.host}</b></>}
      {q.described_by
        ? q.described_by === q.host
          ? t(' is requesting access.', ' fordert Zugriff an.')
          : <>{t(' is requesting access. Its name comes from ', ' fordert Zugriff an. Der Name stammt von ')}<b>{q.described_by}</b>.</>
        : t(` is requesting access and calls itself “${q.name}”. The name isn’t verified.`, ` fordert Zugriff an und nennt sich „${q.name}“. Der Name ist nicht geprüft.`)}
      {t(' Only allow it if you just started this yourself.', ' Lassen Sie es nur zu, wenn Sie das gerade selbst gestartet haben.')}
    </>
  );
}

interface MayProps {
  /** What it asked for */
  of: Permission[];
  value: Permission[];
  onChange: (value: Permission[]) => void;
  name: string;
  /** For single services only. */
  part?: boolean;
}

/** Vi gets no more than it asked for. Each of it can be left out. */
function Offered({ of, value, onChange, name }: MayProps) {
  const all = areas().flatMap((a) => a.permissions);
  return (
    <fieldset className="s-field">
      <legend>{t(`What ${name} can do`, `Was ${name} darf`)}</legend>
      <div className="d-asked">
        {of.map((id) => {
          const p = all.find((it) => it.id === id)!;
          return <Switch key={id} checked={value.includes(id)} onChange={(on) => onChange(PERMISSIONS.filter((it) => (it === id ? on : value.includes(it))))} label={p.name} text={p.text} risky={isRisky([id])} />;
        })}
      </div>
    </fieldset>
  );
}

/** An MCP client can do whatever the customer wants it to. What it asked for is chosen already. */
function Free({ of, value, onChange, name, part }: MayProps) {
  const all = part ? partPresets() : [...(presetOf(of) ? [] : [{ id: 'asked', name: t('As requested', 'Wie angefragt'), text: inWords(of), may: of }]), ...presets()];
  const chosen = all.find((p) => p.may.length === value.length && p.may.every((id) => value.includes(id)));
  const title = t(`What ${name} can do`, `Was ${name} darf`);
  return (
    <div className="s-field">
      <span>{title}</span>
      <Choice label={title} value={chosen?.id ?? ''} onChange={(id) => onChange([...all.find((p) => p.id === id)!.may])} items={all.map((p) => [p.id, p.name] as const)} />
      {chosen && <p className="d-help">{chosen.text}</p>}
      <Fold label={t('Individual permissions', 'Einzelne Berechtigungen')}><Single value={value} onChange={onChange} part={part} /></Fold>
    </div>
  );
}
