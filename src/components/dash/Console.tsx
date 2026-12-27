import type RFB from '@novnc/novnc';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Keyboard, Maximize } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { keyOf, SHIFT } from '../../lib/keys';
import { problem, Told } from '../../lib/problem';
import { Btn } from '../site';
import { useToast } from '../Toast';
import { Panel, Status } from './index';

/** Only encrypted connections. While developing, the stand-in on this computer may do without. */
function safeAddress(url?: string): string | null {
  try {
    const { protocol, hostname, href } = new URL(url ?? '');
    return protocol === 'wss:' || (import.meta.env.DEV && protocol === 'ws:' && hostname === 'localhost') ? href : null;
  } catch {
    return null;
  }
}

/** As much text as can be typed at once. */
const MOST = 2000;

/**
 * The server's own screen and keyboard, over VNC. It works without a network inside the server:
 * while it starts, in the rescue system, and when SSH is shut off.
 *
 * `live` says that the server runs. When it comes back, so does the connection.
 */
export function Console({ id, name, live }: { id: string; name: string; live: boolean }) {
  const { error: failed } = useToast();
  const box = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const link = useRef<RFB | null>(null);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<'connecting' | 'on' | 'off'>('connecting');
  const [why, setWhy] = useState('');
  const [typing, setTyping] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let gone = false;
    let mine: RFB | undefined;
    let ended = false;
    let reason = '';
    setPhase('connecting');
    const open = async () => {
      const [{ default: Client }, answer] = await Promise.all([import('@novnc/novnc'), api.post<{ wss_url?: string; password?: string }>(`/storefront/services/${encodeURIComponent(id)}/console`, {})]);
      if (gone || !screen.current) return;
      const address = safeAddress(answer?.wss_url);
      if (!address) throw new Error();
      mine = new Client(screen.current, address, { credentials: { password: answer.password ?? '' } });
      mine.scaleViewport = true;
      mine.background = 'transparent';
      mine.addEventListener('connect', () => {
        if (gone) return;
        setPhase('on');
        mine!.focus({ preventScroll: true });
      });
      mine.addEventListener('securityfailure', () => (reason = t('The server refused the connection.', 'Der Server hat die Verbindung abgelehnt.')));
      mine.addEventListener('disconnect', () => {
        ended = true;
        if (gone) return;
        link.current = null;
        setWhy(reason || t('The connection has ended.', 'Die Verbindung wurde beendet.'));
        setPhase('off');
      });
      link.current = mine;
    };
    open().catch((e) => {
      if (gone) return;
      setWhy(problem(e, t('The console could not be opened.', 'Die Konsole konnte nicht geöffnet werden.')));
      setPhase('off');
    });
    return () => {
      gone = true;
      link.current = null;
      if (!ended) mine?.disconnect();
    };
  }, [id, round]);

  const was = useRef(live);
  useEffect(() => {
    if (live && !was.current && phase === 'off') setRound((n) => n + 1);
    was.current = live;
  }, [live, phase]);

  const type = async (e: FormEvent) => {
    e.preventDefault();
    const to = link.current;
    if (!to || !typing || busy) return;
    const text = typing.replace(/\r\n?/g, '\n');
    const strange = [...text].find((char) => !keyOf(char));
    if (strange) return failed(problem(new Told(t(`“${strange}” is not on a US keyboard, so it can’t be typed here.`, `„${strange}“ gibt es auf einer US-Tastatur nicht und lässt sich hier nicht eingeben.`))));
    setBusy(true);
    for (const char of text) {
      const key = keyOf(char)!;
      if (link.current !== to) break;
      if (key.shift) to.sendKey(SHIFT.sym, SHIFT.code, true);
      to.sendKey(key.sym, key.code);
      if (key.shift) to.sendKey(SHIFT.sym, SHIFT.code, false);
      // A text screen loses keys that come faster than a machine would press them.
      await new Promise((next) => setTimeout(next, 12));
    }
    setBusy(false);
    setTyping(null);
    to.focus({ preventScroll: true });
  };

  return (
    <Panel
      className="d-log full d-console"
      title={t('Console', 'Konsole')}
      text={
        <Status tone={phase === 'on' ? 'ok' : phase === 'off' ? 'off' : 'busy'}>
          {phase === 'on' ? t('Connected', 'Verbunden') : phase === 'off' ? t('Not connected', 'Nicht verbunden') : t('Connecting…', 'Verbindung wird aufgebaut …')}
        </Status>
      }
      side={
        phase === 'on' && (
          <>
            <Btn small soft onClick={() => setTyping((now) => (now === null ? '' : null))}><Keyboard aria-hidden="true" />{t('Type text', 'Text eingeben')}</Btn>
            <Btn small soft onClick={() => link.current?.sendCtrlAltDel()}>{t('Ctrl+Alt+Del', 'Strg+Alt+Entf')}</Btn>
            {!!document.documentElement.requestFullscreen && (
              <button type="button" className="s-icon" onClick={() => void box.current?.requestFullscreen().then(() => link.current?.focus(), () => {})} aria-label={t('Full screen', 'Vollbild')} title={t('Full screen', 'Vollbild')}><Maximize aria-hidden="true" /></button>
            )}
          </>
        )
      }
    >
      {typing !== null && phase === 'on' && (
        <form className="d-type" onSubmit={type}>
          <textarea
            className="vs-input"
            autoFocus
            rows={Math.min(6, typing.split('\n').length)}
            maxLength={MOST}
            value={typing}
            disabled={busy}
            spellCheck={false}
            autoCapitalize="off"
            onChange={(e) => setTyping(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setTyping(null);
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void type(e);
            }}
            aria-label={t('Text that is typed into the console', 'Text, der in die Konsole eingegeben wird')}
            placeholder={t('Command or password. A new line presses Enter.', 'Befehl oder Passwort. Eine neue Zeile drückt Enter.')}
          />
          <Btn type="submit" disabled={!typing || busy}>{busy ? t('Typing…', 'Wird eingegeben …') : t('Type it', 'Eingeben')}</Btn>
        </form>
      )}
      <div ref={box} className="d-screen" data-phase={phase}>
        <div ref={screen} aria-label={t(`Screen of ${name}`, `Bildschirm von ${name}`)} />
        {phase !== 'on' && (
          <div className="d-screen-note" role="status">
            {phase === 'connecting' ? (
              <p>{t('Connecting…', 'Verbindung wird aufgebaut …')}</p>
            ) : (
              <>
                <p>{why}</p>
                <Btn soft onClick={() => setRound((n) => n + 1)}>{t('Connect again', 'Erneut verbinden')}</Btn>
              </>
            )}
          </div>
        )}
      </div>
      <p className="s-note mt-2">
        {t('The server reads your keyboard as a US one until you set another layout in its system, such as with ', 'Der Server liest Ihre Tastatur als US-Tastatur, bis Sie in seinem System ein anderes Layout einstellen, zum Beispiel mit ')}
        <span className="d-code">loadkeys de</span>.
      </p>
    </Panel>
  );
}
