import type RFB from '@novnc/novnc';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Keyboard, Maximize, RotateCw } from 'lucide-react';
import { t } from '../../i18n/pair';
import { api } from '../../lib/api';
import { HELD, keysOf, type Layout } from '../../lib/keys';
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

/** Types one character, whatever is held down meanwhile. */
function press(to: RFB, char: string, layout: Layout) {
  for (const key of keysOf(char, layout) ?? []) {
    const held = key.held && HELD[key.held];
    if (held) to.sendKey(held.sym, held.code, true);
    to.sendKey(key.sym, key.code);
    if (held) to.sendKey(held.sym, held.code, false);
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
  // Every server has its own layout, which only the customer knows.
  const kept = `vs-keys-${id}`;
  const [layout, setLayout] = useState<Layout>(() => (localStorage.getItem(kept) === 'de' ? 'de' : 'us'));
  const choose = (next: Layout) => {
    setLayout(next);
    localStorage.setItem(kept, next);
    link.current?.focus({ preventScroll: true });
  };

  // The server is told which key would type this character there. So “z” stays “z”, whatever keyboard is in front of the browser.
  useEffect(() => {
    const at = screen.current;
    if (!at) return;
    const down = (e: KeyboardEvent) => {
      const to = link.current;
      const third = e.getModifierState('AltGraph');
      if (!to || e.key.length !== 1 || e.key === ' ' || e.isComposing || (!third && (e.ctrlKey || e.altKey)) || e.metaKey || !keysOf(e.key, layout)) return;
      e.preventDefault();
      e.stopPropagation();
      // What is held for this keyboard may not be needed for the other one.
      if (third) {
        to.sendKey(HELD.altgr.sym, 'AltRight', false);
        to.sendKey(0xffe3, 'ControlLeft', false);
      }
      if (e.shiftKey) for (const code of ['ShiftLeft', 'ShiftRight']) to.sendKey(HELD.shift.sym, code, false);
      press(to, e.key, layout);
      if (e.shiftKey) to.sendKey(HELD.shift.sym, HELD.shift.code, true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'Shift') link.current?.sendKey(HELD.shift.sym, HELD.shift.code, false);
    };
    at.addEventListener('keydown', down, true);
    at.addEventListener('keyup', up, true);
    return () => {
      at.removeEventListener('keydown', down, true);
      at.removeEventListener('keyup', up, true);
    };
  }, [layout]);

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
        setWhy(reason || t('The connection was closed.', 'Die Verbindung wurde beendet.'));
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
    const strange = [...text].find((char) => !keysOf(char, layout));
    if (strange) return failed(problem(new Told(t(`“${strange}” is not on this keyboard layout, so it can’t be typed here.`, `„${strange}“ kommt auf diesem Tastaturlayout nicht vor und lässt sich hier nicht eingeben.`))));
    setBusy(true);
    for (const char of text) {
      if (link.current !== to) break;
      press(to, char, layout);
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
            <div className="d-switcher" role="group" aria-label={t('Keyboard layout of the server', 'Tastaturlayout des Servers')} title={t('Keyboard layout of the server', 'Tastaturlayout des Servers')}>
              {(['us', 'de'] as const).map((one) => <button key={one} type="button" aria-pressed={one === layout} onClick={() => choose(one)}>{one.toUpperCase()}</button>)}
            </div>
            <Btn small soft onClick={() => setTyping((now) => (now === null ? '' : null))}><Keyboard aria-hidden="true" />{t('Type text', 'Text eingeben')}</Btn>
            <Btn small soft onClick={() => link.current?.sendCtrlAltDel()}>{t('Ctrl+Alt+Del', 'Strg+Alt+Entf')}</Btn>
            <button type="button" className="s-icon" onClick={() => setRound((n) => n + 1)} aria-label={t('Reconnect', 'Erneut verbinden')} title={t('Reconnect', 'Erneut verbinden')}><RotateCw aria-hidden="true" /></button>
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
            aria-label={t('Text to type into the console', 'Text, der in die Konsole eingegeben wird')}
            placeholder={t('Command or password. A new line presses Enter.', 'Befehl oder Passwort. Ein Zeilenumbruch drückt Enter.')}
          />
          <Btn type="submit" disabled={!typing || busy}>{busy ? t('Typing…', 'Wird eingegeben …') : t('Type', 'Eingeben')}</Btn>
        </form>
      )}
      <div ref={box} className="d-screen" data-phase={phase}>
        <div ref={screen} role="application" aria-label={t(`Screen of ${name}`, `Bildschirm von ${name}`)} />
        {phase !== 'on' && (
          <div className="d-screen-note" role="status">
            {phase === 'connecting' ? (
              <p>{t('Connecting…', 'Verbindung wird aufgebaut …')}</p>
            ) : (
              <>
                <p>{why}</p>
                <Btn soft onClick={() => setRound((n) => n + 1)}>{t('Reconnect', 'Erneut verbinden')}</Btn>
              </>
            )}
          </div>
        )}
      </div>
      <p className="s-note mt-2">
        {t('New servers use a US keyboard layout. If you changed it there, for example with ', 'Neue Server verwenden ein US-Tastaturlayout. Wenn Sie es dort geändert haben, zum Beispiel mit ')}
        <span className="d-code">loadkeys de</span>
        {t(', choose DE above. Then every key types what is printed on it.', ', wählen Sie oben DE. Dann gibt jede Taste ein, was auf ihr steht.')}
      </p>
    </Panel>
  );
}
