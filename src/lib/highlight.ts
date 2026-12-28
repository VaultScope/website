/**
 * Colours for config files behind a text field. It goes through the text once and never looks back,
 * so that a broken or a huge file can't make the page hang. What it gives back is always the whole
 * text, letter by letter.
 */

export type Kind = 'comment' | 'key' | 'string' | 'number' | 'word' | 'section';
export type Language = 'yaml' | 'json' | 'properties' | 'env' | 'toml' | 'ini' | 'xml';
export interface Part {
  text: string;
  kind?: Kind;
}

const ENDINGS: Record<string, Language> = {
  yml: 'yaml', yaml: 'yaml', json: 'json', json5: 'json', jsonc: 'json', mcmeta: 'json', properties: 'properties', env: 'env',
  toml: 'toml', ini: 'ini', cfg: 'ini', conf: 'ini', cnf: 'ini', xml: 'xml', html: 'xml', svg: 'xml',
};

export function languageOf(fileName: string): Language | null {
  const name = fileName.split(/[\\/]/).pop()!.toLowerCase();
  if (name.startsWith('.env.')) return 'env';
  const dot = name.lastIndexOf('.');
  return (dot >= 0 && Object.hasOwn(ENDINGS, name.slice(dot + 1)) && ENDINGS[name.slice(dot + 1)]) || null;
}

// Each of these stops at the first thing that ends it and is content without an end, so none tries twice.
const DOUBLE = /"(?:[^"\\\r\n]|\\.)*"?/y;
const SINGLE = /'[^'\r\n]*'?/y;
const WORD = /[A-Za-z_][\w-]*/y;
const NUMBER = /[+-]?\d[\w.:-]*/y;
const KNOWN = /^(?:true|false|null|yes|no|on|off)$/i;
const PLAIN_NUMBER = /^[+-]?(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)$/i;

export function highlight(text: string, language: Language): Part[] {
  const parts: Part[] = [];
  const put = (piece: string, kind?: Kind) => {
    const last = parts[parts.length - 1];
    if (!piece) return;
    if (last && last.kind === kind) last.text += piece;
    else parts.push(kind ? { text: piece, kind } : { text: piece });
  };
  const at = (pattern: RegExp, from: number) => {
    pattern.lastIndex = from;
    return pattern.exec(text)?.[0] ?? '';
  };
  /** Strings, numbers and words in `text` from `i` to `end`, with `#` or `;` as a comment after a space. */
  const values = (i: number, end: number, marks: string) => {
    while (i < end) {
      const c = text[i];
      if (marks.includes(c) && /\s/.test(text[i - 1])) return put(text.slice(i, end), 'comment');
      const quoted = c === '"' ? at(DOUBLE, i) : c === "'" ? at(SINGLE, i) : '';
      const other = quoted || at(WORD, i) || at(NUMBER, i);
      // The patterns don't know where the part ends that is looked at.
      const piece = (other || c).slice(0, end - i);
      put(piece, quoted ? 'string' : KNOWN.test(piece) ? 'word' : PLAIN_NUMBER.test(piece) ? 'number' : undefined);
      i += piece.length;
    }
  };

  if (language === 'json') {
    for (let i = 0; i < text.length; ) {
      const comment = text.startsWith('//', i) ? text.indexOf('\n', i) : text.startsWith('/*', i) ? text.indexOf('*/', i + 2) + 2 : NaN;
      if (!Number.isNaN(comment)) {
        const end = comment > i ? comment : text.length;
        put(text.slice(i, end), 'comment');
        i = end;
      } else if (text[i] === '"') {
        const string = at(DOUBLE, i);
        i += string.length;
        put(string, text[i + at(/\s*/y, i).length] === ':' ? 'key' : 'string');
      } else {
        const piece = at(/\s+/y, i) || at(WORD, i) || at(NUMBER, i) || text[i];
        put(piece, KNOWN.test(piece) ? 'word' : PLAIN_NUMBER.test(piece) ? 'number' : undefined);
        i += piece.length;
      }
    }
    return parts;
  }

  if (language === 'xml') {
    let tag = false;
    for (let i = 0; i < text.length; ) {
      let piece = '';
      let kind: Kind | undefined;
      if (text.startsWith('<!--', i)) {
        const end = text.indexOf('-->', i + 4);
        piece = text.slice(i, end < 0 ? text.length : end + 3);
        kind = 'comment';
      } else if (text[i] === '<' || (tag && at(/[/?]?>/y, i))) {
        const mark = at(/<[/?!]?|[/?]?>/y, i);
        put(mark);
        i += mark.length;
        tag = mark[0] === '<';
        piece = tag ? at(/[\w:.-]+/y, i) : '';
        kind = 'section';
        if (!piece) continue;
      } else if (tag) {
        piece = at(/"[^"]*"?|'[^']*'?/y, i);
        kind = piece ? 'string' : (piece = at(/[\w:.-]+/y, i)) ? 'key' : undefined;
      } else piece = at(/[^<]+/y, i);
      piece ||= text[i];
      put(piece, kind);
      i += piece.length;
    }
    return parts;
  }

  const marks = language === 'ini' ? '#;' : '#';
  const sections = language === 'toml' || language === 'ini';
  for (let i = 0; i < text.length; ) {
    const next = text.indexOf('\n', i);
    const end = next < 0 ? text.length : next;
    let from = i;
    while (from < end && (text[from] === ' ' || text[from] === '\t' || (language === 'yaml' && text[from] === '-' && /\s/.test(text[from + 1] ?? '')))) from++;
    if (language === 'env') from += at(/export[ \t]+/y, from).length;
    put(text.slice(i, from));
    if ((marks + (language === 'properties' ? '!' : '')).includes(text[from] ?? '\n')) put(text.slice(from, end), 'comment');
    else if (sections && text[from] === '[') {
      const close = text.lastIndexOf(']', end - 1);
      const to = close > from ? close + 1 : end;
      put(text.slice(from, to), 'section');
      values(to, end, marks);
    } else {
      const quoted = text[from] === '"' ? at(DOUBLE, from).length : text[from] === "'" ? at(SINGLE, from).length : 0;
      let to = from + quoted;
      const ends = (c: string, after: string | undefined) => (language === 'yaml' ? c === ':' && (after === undefined || /\s/.test(after)) : c === '=' || (c === ':' && language === 'properties'));
      while (to < end && !ends(text[to], text[to + 1]) && !(marks.includes(text[to]) && /\s/.test(text[to - 1] ?? ''))) to++;
      const isKey = to < end && ends(text[to], text[to + 1]);
      const rest = isKey ? to + 1 : from;
      if (isKey) {
        const key = text.slice(from, to).trimEnd();
        put(key, 'key');
        put(text.slice(from + key.length, rest));
      }
      // What stands behind a key in a .properties file is text to the end of the line.
      if (language === 'properties' && isKey) {
        const value = text.slice(rest, end).trimStart();
        put(text.slice(rest, end - value.length));
        put(value, KNOWN.test(value.trim()) ? 'word' : PLAIN_NUMBER.test(value.trim()) ? 'number' : undefined);
      } else values(rest, end, marks);
    }
    put(text.slice(end, next < 0 ? end : end + 1));
    i = end + 1;
  }
  return parts;
}
