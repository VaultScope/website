import { describe, expect, it } from 'vitest';
import { readEnv, writeEnv } from './dotenv';

describe('dotenv', () => {
  it('reads comments, exports, spaces, and unquoted values with inline comments', () => {
    const input = [
      '\uFEFF# leading comment',
      '  ',
      '  A = hello world  # trailing comment',
      'export B=value#not-a-comment',
      'export   C =   # empty after comment',
      'D=#starts-with-hash',
      'a.b-c_1=ok',
      'A=later wins',
    ].join('\r\n');

    const { values, bad } = readEnv(input);
    expect(bad).toEqual([]);
    expect(values).toEqual({
      A: 'later wins',
      B: 'value#not-a-comment',
      C: '',
      D: '#starts-with-hash',
      'a.b-c_1': 'ok',
    });
  });

  it('handles single, double, and backtick quotes including multiline and escapes', () => {
    const input = [
      "SINGLE='line1\nline2\\n$RAW' # ok",
      'DOUBLE="a\\nb\\rc\\td\\"\\\\\\$\\x\nsecond"',
      'BACKTICK=`hello "world" \'ok\'\nline2`',
      'NO_EXPAND=$SINGLE/${DOUBLE}',
    ].join('\n');

    const { values, bad } = readEnv(input);
    expect(bad).toEqual([]);
    expect(values).toEqual({
      SINGLE: 'line1\nline2\\n$RAW',
      DOUBLE: 'a\nb\rc\td"\\$\\x\nsecond',
      BACKTICK: 'hello "world" \'ok\'\nline2',
      NO_EXPAND: '$SINGLE/${DOUBLE}',
    });
  });

  it('reports bad lines without breaking subsequent valid lines or prototype', () => {
    const input = [
      'GOOD=1',
      'no equals here',
      '1BAD=key',
      '__proto__=polluted',
      'TRAILING="ok" junk',
      'UNCLOSED="starts here',
      'AFTER_UNCLOSED=still works',
    ].join('\n');

    const { values, bad } = readEnv(input);
    expect(bad).toEqual([2, 3, 4, 5, 6]);
    expect(values).toEqual({
      GOOD: '1',
      AFTER_UNCLOSED: 'still works',
    });
    expect(Object.getPrototypeOf(values)).toBeNull();
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });

  it('writes minimal output and round-trips nasty values losslessly', () => {
    expect(writeEnv({})).toBe('');
    expect(writeEnv({ EMPTY: '', PLAIN: 'hello world', NUM: '42' })).toBe(
      'EMPTY=\nPLAIN=hello world\nNUM=42\n',
    );

    const nasty: Record<string, string> = {
      EMPTY: '',
      SPACES: '  padded  ',
      TABS: '\tmid\t',
      LONE_CR: 'before\rafter',
      CRLF: 'line1\r\nline2',
      LF: 'line1\nline2',
      LITERAL_SLASH_N: 'a\\nb',
      LITERAL_SLASH_R: 'a\\rb',
      BACKSLASHES: '\\\\\\',
      QUOTES: '"double" and \'single\'',
      BACKTICK: '`code`',
      HASH: 'a # b',
      DOLLAR: '$HOME ${PATH}',
      UNICODE: 'héllo 🌍 日本語',
      EXPORT_WORD: 'export',
    };

    const written = writeEnv(nasty);
    const { values, bad } = readEnv(written);
    expect(bad).toEqual([]);
    expect(values).toEqual(nasty);
  });
});
