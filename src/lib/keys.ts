/** One key press: its symbol as X11 and VNC number them, its place on the keyboard, and whether Shift is held. */
export interface Key {
  sym: number;
  code: string;
  shift: boolean;
}

export const SHIFT = { sym: 0xffe1, code: 'ShiftLeft' };

const PLAIN = "`1234567890-=[]\\;',./";
const WITH_SHIFT = '~!@#$%^&*()_+{}|:"<>?';
const CODES = ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon', 'Quote', 'Comma', 'Period', 'Slash'];

/** The key of a US keyboard that types a character, or null if it has none. New servers expect such a keyboard. */
export function keyOf(char: string): Key | null {
  if (char === '\n') return { sym: 0xff0d, code: 'Enter', shift: false };
  if (char === '\t') return { sym: 0xff09, code: 'Tab', shift: false };
  const sym = char.charCodeAt(0);
  if (char === ' ') return { sym, code: 'Space', shift: false };
  if (/^[a-z]$/i.test(char)) return { sym, code: `Key${char.toUpperCase()}`, shift: char !== char.toLowerCase() };
  const plain = PLAIN.indexOf(char);
  if (plain >= 0) return { sym, code: CODES[plain], shift: false };
  const shifted = WITH_SHIFT.indexOf(char);
  return shifted >= 0 ? { sym, code: CODES[shifted], shift: true } : null;
}
