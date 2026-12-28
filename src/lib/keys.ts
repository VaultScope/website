/** One key press: its symbol as X11 and VNC number them, its place on the keyboard, and what is held with it. */
export interface Key {
  sym: number;
  code: string;
  held?: 'shift' | 'altgr';
}
export type Layout = 'us' | 'de';

export const HELD = { shift: { sym: 0xffe1, code: 'ShiftLeft' }, altgr: { sym: 0xfe03, code: 'AltRight' } } as const;

const CODES = ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon', 'Quote', 'Comma', 'Period', 'Slash', 'IntlBackslash'];
/** What these keys type: alone, and with Shift. */
const TYPED: Record<Layout, [plain: string, shift: string]> = {
  us: ["`1234567890-=[]\\;',./", '~!@#$%^&*()_+{}|:"<>?'],
  de: ['^1234567890ß´ü+#öä,.-<', '°!"§$%&/()=?`Ü*\'ÖÄ;:_>'],
};
const ALTGR: Record<string, string> = { '{': 'Digit7', '[': 'Digit8', ']': 'Digit9', '}': 'Digit0', '\\': 'Minus', '@': 'KeyQ', '€': 'KeyE', '~': 'BracketRight', '|': 'IntlBackslash', '²': 'Digit2', '³': 'Digit3', µ: 'KeyM' };
/** Nothing appears for these until the next key. With a space, it is the character itself. */
const DEAD = '^´`';

/**
 * The keys that type a character on a server with this keyboard layout, or null if it has none for it.
 * A server only learns which key was pressed. What that types is up to its own layout, which is a US one at first.
 */
export function keysOf(char: string, layout: Layout = 'us'): Key[] | null {
  if (char === '\n') return [{ sym: 0xff0d, code: 'Enter' }];
  if (char === '\t') return [{ sym: 0xff09, code: 'Tab' }];
  const space = { sym: 0x20, code: 'Space' };
  if (char === ' ') return [space];
  const sym = char === '€' ? 0x20ac : char.charCodeAt(0);
  if (/^[a-z]$/i.test(char)) {
    const at = char.toUpperCase();
    const place = layout === 'de' && (at === 'Y' || at === 'Z') ? (at === 'Y' ? 'Z' : 'Y') : at;
    return [{ sym, code: `Key${place}`, ...(char === at && { held: 'shift' as const }) }];
  }
  const [plain, shift] = TYPED[layout].map((row) => row.indexOf(char));
  const key: Key | null = plain >= 0 ? { sym, code: CODES[plain] } : shift >= 0 ? { sym, code: CODES[shift], held: 'shift' } : layout === 'de' && ALTGR[char] ? { sym, code: ALTGR[char], held: 'altgr' } : null;
  if (!key) return null;
  return layout === 'de' && DEAD.includes(char) ? [key, space] : [key];
}
