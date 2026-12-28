import { useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CopyIcon, Page, Panel } from '../../../components/dash';
import { AskFirst, Ends, Permissions, Reach, toReach, type Only } from '../../../components/dash/Permissions';
import { Modal } from '../../../components/Modal';
import { Btn, useCopy } from '../../../components/site';
import { useLanguage } from '../../../i18n';
import { t } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { canAsk, clientName, fromNumber, fitting, isRisky, KEYS, MCP_URL, presets, toScopes, type ApiKey, type Channel } from '../../../lib/apiKeys';
import { changed } from '../../../lib/live';
import { problem } from '../../../lib/problem';

type Made = ApiKey & { token: string };
const HERE = '/dashboard/api';

/**
 * /dashboard/api?action=new_key. A link may fill the form in (`permissions` as a number, `key_name`),
 * but the key is only made by whoever presses the button.
 */
export function NewKey({ query }: { query: URLSearchParams }) {
  const navigate = useNavigate();
  const { localePath } = useLanguage();
  const id = useId();
  const [asked] = useState(() => fromNumber(query.get('permissions')));
  const [name, setName] = useState(() => clientName((query.get('key_name') ?? '').trim()).slice(0, 80));
  const [may, setMay] = useState(() => (asked.length ? asked : [...presets()[0].may]));
  const [where, setWhere] = useState<Channel | 'both'>('both');
  const [only, setOnly] = useState<Only>(null);
  const [ask, setAsk] = useState(false);
  const [days, setDays] = useState(90);
  const [wrong, setWrong] = useState<{ name?: string; may?: string; all?: string }>({});
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Made | null>(null);
  // Nothing proves who wrote a link, so the page only says that it was one.
  const filled = asked.length > 0 || query.has('key_name');

  const make = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found = {
      ...(!name.trim() && { name: t('Give the key a name.', 'Bitte geben Sie dem Schlüssel einen Namen.') }),
      ...(!may.length && { may: t('Choose at least one permission.', 'Bitte wählen Sie mindestens eine Berechtigung.') }),
      ...(only && !only.length && { may: t('Choose at least one service or group.', 'Bitte wählen Sie mindestens einen Dienst oder eine Gruppe.') }),
    };
    setWrong(found);
    if (found.name) return document.getElementById(id)?.focus();
    if (found.may) return;
    setBusy(true);
    try {
      setMade(await api.post<Made>(KEYS, { name: name.trim(), scopes: toScopes(may), channels: where === 'both' ? ['api', 'mcp'] : [where], ...(days && { expires_in_days: days }), ...(only && { only: toReach(only) }), ...(ask && canAsk(may) && { ask_first: true }) }));
      changed(KEYS);
    } catch (err) {
      setWrong({ all: problem(err, t('The key could not be created.', 'Der Schlüssel konnte nicht erstellt werden.')) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title={t('New API key', 'Neuer API-Schlüssel')} back={[HERE, t('API keys', 'API-Schlüssel')]} text={t('Whoever has the key can do what you choose here. So give it no more than it needs.', 'Wer den Schlüssel hat, kann alles tun, was Sie hier auswählen. Erlauben Sie deshalb nur, was nötig ist.')}>
      {filled && (
        <div className="s-band mb-2" role="note">
          <div>
            <h2>{t('A link filled in this form', 'Ein Link hat dieses Formular ausgefüllt')}</h2>
            <p>{t('Check the permissions. If you don’t know where the link comes from, don’t create the key.', 'Prüfen Sie die Berechtigungen. Wenn Sie nicht wissen, woher der Link kommt, erstellen Sie den Schlüssel nicht.')}</p>
          </div>
        </div>
      )}
      <form className="d-order" onSubmit={make} noValidate>
        <Panel title={t('Permissions', 'Berechtigungen')}>
          <Reach value={only} onChange={(next) => { setOnly(next); if (next && !only) setMay(fitting(may)); setWrong({}); }} />
          <Permissions part={!!only} value={may} onChange={(next) => { setMay(next); setWrong(({ may: _, ...rest }) => rest); }} />
          {canAsk(may) && <AskFirst value={ask} onChange={setAsk} />}
          {wrong.may && <p role="alert" className="s-wrong">{wrong.may}</p>}
        </Panel>
        <Panel title={t('Key details', 'Schlüsseldetails')} className="d-side">
          <div className="d-form">
            <div className="s-field wide">
              <label htmlFor={id}>Name</label>
              <input id={id} className="vs-input w-full" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setWrong(({ name: _, ...rest }) => rest); }} placeholder={t('For example: CI pipeline', 'Zum Beispiel: CI-Pipeline')} aria-invalid={!!wrong.name || undefined} aria-describedby={wrong.name ? `${id}-wrong` : undefined} autoComplete="off" />
              {wrong.name && <p id={`${id}-wrong`} role="alert" className="s-wrong">{wrong.name}</p>}
            </div>
            <Ends value={days} onChange={setDays} forever={t('Until I delete it', 'Bis ich ihn lösche')} />
            <div className="s-field">
              <span>{t('Works with', 'Gilt für')}</span>
              <div className="d-switcher whole" role="group" aria-label={t('Works with', 'Gilt für')}>
                {([['both', t('Both', 'Beides')], ['api', t('REST API', 'REST-API')], ['mcp', 'MCP']] as const).map(([to, name]) => <button key={to} type="button" aria-pressed={to === where} onClick={() => setWhere(to)}>{name}</button>)}
              </div>
            </div>
            {isRisky(may) && <p className="d-help wide">{t('With these permissions, the key can delete something or cost money. Set an expiry date, and never put it in a repository.', 'Mit diesen Berechtigungen kann der Schlüssel etwas löschen oder Kosten auslösen. Legen Sie ein Ablaufdatum fest, und speichern Sie ihn nie in einem Repository.')}</p>}
            {wrong.all && <p role="alert" className="s-wrong wide">{wrong.all}</p>}
            <div className="s-btns wide"><Btn type="submit" disabled={busy}>{busy ? t('One moment…', 'Einen Moment …') : t('Create key', 'Schlüssel erstellen')}</Btn></div>
          </div>
        </Panel>
      </form>
      {made && <Shown made={made} mcp={where !== 'api'} onClose={() => navigate(localePath(HERE))} />}
    </Page>
  );
}

/** The key itself is only ever shown here. So this doesn't close by accident. */
function Shown({ made, mcp, onClose }: { made: Made; mcp: boolean; onClose: () => void }) {
  const { done, copy } = useCopy(made.token);
  const command = `curl https://api.vaultscope.de/api${KEYS}/self -H "Authorization: Bearer ${made.token}"`;
  return (
    <Modal
      open
      stays
      onClose={onClose}
      title={t(`Your key “${made.name}”`, `Ihr Schlüssel „${made.name}“`)}
      description={t('Copy it now. It is only shown this once.', 'Kopieren Sie ihn jetzt. Er wird nur dieses eine Mal angezeigt.')}
      footer={
        <>
          <Btn soft onClick={onClose}>{t('I’ve saved it', 'Ich habe ihn gespeichert')}</Btn>
          <Btn onClick={copy}>{done ? t('Copied', 'Kopiert') : t('Copy key', 'Schlüssel kopieren')}</Btn>
        </>
      }
    >
      <div className="d-file line"><pre tabIndex={0}>{made.token}</pre></div>
      <div className="s-field mt-4">
        <span>{t('Try it out', 'Ausprobieren')}</span>
        <div className="d-file line">
          <CopyIcon text={command} what={t('the command', 'Befehl')} />
          <pre tabIndex={0}>{command}</pre>
        </div>
      </div>
      {mcp && (
        <p className="s-note mt-3">
          {t('For an MCP client, enter the address ', 'In einem MCP-Client tragen Sie die Adresse ')}
          <span className="d-code">{MCP_URL}</span>
          {t(' and send the key as the header “Authorization: Bearer …”.', ' ein und schicken den Schlüssel als Header „Authorization: Bearer …“ mit.')}
        </p>
      )}
    </Modal>
  );
}
