/**
 * Minimal `.env` parser and serializer with lossless round-tripping.
 * Keeps prototype-polluting keys out of the result and reports malformed lines by number.
 */

const KEY_RE = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const NEEDS_QUOTES_RE = /^\s|\s$|['"`#\\$\r\n]/;

function isHorizSpace(ch: string): boolean {
  return ch === ' ' || ch === '\t';
}

function skipHorizSpace(src: string, pos: number, end: number): number {
  while (pos < end && isHorizSpace(src[pos])) {
    pos++;
  }
  return pos;
}

function findLineEnd(src: string, pos: number): number {
  const idx = src.indexOf('\n', pos);
  return idx === -1 ? src.length : idx;
}

/**
 * Parses `.env` text into a null-prototype key/value map and a list of 1-based bad line numbers.
 * Unclosed quotes mark only their opening line bad so a single typo never swallows the rest of the file.
 */
export function readEnv(text: string): { values: Record<string, string>; bad: number[] } {
  const values = Object.create(null) as Record<string, string>;
  const bad: number[] = [];

  // Strip optional UTF-8 BOM and normalize CRLF so line numbers and multiline values stay consistent.
  const withoutBom = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const src = withoutBom.replace(/\r\n/g, '\n');
  const len = src.length;

  let pos = 0;
  let line = 1;

  while (pos < len) {
    const startLine = line;
    const lineEnd = findLineEnd(src, pos);
    const nextLinePos = lineEnd < len ? lineEnd + 1 : len;

    let i = skipHorizSpace(src, pos, lineEnd);

    // Empty line or comment line.
    if (i >= lineEnd || src[i] === '#') {
      pos = nextLinePos;
      line = startLine + 1;
      continue;
    }

    // Strip optional `export ` prefix unless `export` itself is being assigned (e.g. `export = 1`).
    if (src.startsWith('export', i) && i + 6 < lineEnd && isHorizSpace(src[i + 6])) {
      const afterExport = skipHorizSpace(src, i + 6, lineEnd);
      if (afterExport < lineEnd && src[afterExport] !== '=') {
        i = afterExport;
      }
    }

    // Locate `=` on the current line to split key and value.
    const eqPos = src.indexOf('=', i);
    if (eqPos === -1 || eqPos >= lineEnd) {
      bad.push(startLine);
      pos = nextLinePos;
      line = startLine + 1;
      continue;
    }

    let keyEnd = eqPos;
    while (keyEnd > i && isHorizSpace(src[keyEnd - 1])) {
      keyEnd--;
    }
    const key = src.slice(i, keyEnd);

    // Reject invalid keys and `__proto__` so malformed entries cannot corrupt the output object.
    if (key === '__proto__' || !KEY_RE.test(key)) {
      bad.push(startLine);
      pos = nextLinePos;
      line = startLine + 1;
      continue;
    }

    const afterEq = eqPos + 1;
    const valStart = skipHorizSpace(src, afterEq, lineEnd);
    const hadSpaceBeforeVal = valStart > afterEq;

    if (valStart >= lineEnd) {
      values[key] = '';
      pos = nextLinePos;
      line = startLine + 1;
      continue;
    }

    const quote = src[valStart];
    if (quote === "'" || quote === '"' || quote === '`') {
      let cur = valStart + 1;
      let curLine = startLine;
      let out = '';
      let closed = false;

      while (cur < len) {
        const ch = src[cur];
        if (ch === quote) {
          cur++;
          closed = true;
          break;
        }
        if (quote === '"' && ch === '\\' && cur + 1 < len) {
          const next = src[cur + 1];
          if (next === 'n') {
            out += '\n';
            cur += 2;
            continue;
          }
          if (next === 'r') {
            out += '\r';
            cur += 2;
            continue;
          }
          if (next === 't') {
            out += '\t';
            cur += 2;
            continue;
          }
          if (next === '"' || next === '\\' || next === '$') {
            out += next;
            cur += 2;
            continue;
          }
          // Unknown escape: preserve the backslash literally.
          out += '\\';
          cur++;
          continue;
        }
        if (ch === '\n') {
          curLine++;
        }
        out += ch;
        cur++;
      }

      if (!closed) {
        // Unclosed quote: mark only the opening line bad and resume on the very next line.
        bad.push(startLine);
        pos = nextLinePos;
        line = startLine + 1;
        continue;
      }

      const closeLineEnd = findLineEnd(src, cur);
      const trailing = skipHorizSpace(src, cur, closeLineEnd);
      if (trailing < closeLineEnd && src[trailing] !== '#') {
        bad.push(startLine);
      } else {
        values[key] = out;
      }

      pos = closeLineEnd < len ? closeLineEnd + 1 : len;
      line = curLine + 1;
      continue;
    }

    // Unquoted value: an inline comment begins at `#` preceded by horizontal whitespace.
    let valEnd = lineEnd;
    if (src[valStart] === '#' && hadSpaceBeforeVal) {
      valEnd = valStart;
    } else {
      for (let k = valStart + 1; k < lineEnd; k++) {
        if (src[k] === '#' && isHorizSpace(src[k - 1])) {
          valEnd = k;
          break;
        }
      }
    }

    while (valEnd > valStart && isHorizSpace(src[valEnd - 1])) {
      valEnd--;
    }
    values[key] = src.slice(valStart, valEnd);
    pos = nextLinePos;
    line = startLine + 1;
  }

  return { values, bad };
}

function escapeDoubleQuoted(value: string): string {
  let out = '"';
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\') out += '\\\\';
    else if (ch === '"') out += '\\"';
    else if (ch === '$') out += '\\$';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else out += ch;
  }
  return out + '"';
}

/**
 * Serializes key/value pairs to `.env` format, quoting only values that would change on re-read.
 */
export function writeEnv(values: Record<string, string>): string {
  const entries = Object.entries(values);
  if (entries.length === 0) {
    return '';
  }
  let out = '';
  for (const [key, value] of entries) {
    const formatted = value !== '' && NEEDS_QUOTES_RE.test(value) ? escapeDoubleQuoted(value) : value;
    out += `${key}=${formatted}\n`;
  }
  return out;
}
