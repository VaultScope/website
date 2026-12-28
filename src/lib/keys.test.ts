import { describe, expect, it } from 'vitest';
import { keysOf } from './keys';

const said = (text: string, layout: 'us' | 'de') => [...text].map((c) => keysOf(c, layout)?.map((k) => `${k.held ? `${k.held}+` : ''}${k.code}`).join(' ') ?? '?');

describe('keysOf', () => {
  it('presses what a US keyboard needs', () => {
    expect(said('aZ/?@|\n', 'us')).toEqual(['KeyA', 'shift+KeyZ', 'Slash', 'shift+Slash', 'shift+Digit2', 'shift+Backslash', 'Enter']);
    expect(keysOf('ü', 'us')).toBeNull();
  });

  it('presses what a German keyboard needs', () => {
    expect(said('zY/?@|-_ß', 'de')).toEqual(['KeyY', 'shift+KeyZ', 'shift+Digit7', 'shift+Minus', 'altgr+KeyQ', 'altgr+IntlBackslash', 'Slash', 'shift+Slash', 'Minus']);
    // Dead keys show nothing until a space follows.
    expect(said('^`', 'de')).toEqual(['Backquote Space', 'shift+Equal Space']);
  });

  it('has every printable ASCII character on both', () => {
    for (let i = 32; i < 127; i++) for (const layout of ['us', 'de'] as const) expect(keysOf(String.fromCharCode(i), layout), `${String.fromCharCode(i)} ${layout}`).not.toBeNull();
  });
});
