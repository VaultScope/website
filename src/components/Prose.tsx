import type { ReactNode } from 'react';

/** What people wrote: line breaks, links, `code`, ```blocks of it```, **bold** and > quotes. HTML stays text. */
export function Prose({ text }: { text: string }) {
  return <div className="s-said">{blocks(text.replace(/\r\n?/g, '\n'))}</div>;
}

const FENCE = /^```[^\n`]*\n([\s\S]*?)(?:\n```[ \t]*(?=\n|$)|$(?![\s\S]))/gm;
const INLINE = /(`[^`\n]+`)|(\*\*(?=\S)[^\n]*?\S\*\*)|(https?:\/\/[^\s<>"`]*[^\s<>"`.,;:!?'*)\]])/g;

function blocks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  const prose = (part: string) => {
    // Lines that begin with ">" belong together.
    for (const lines of part.split(/((?:^>.*(?:\n|$))+)/m)) {
      const quoted = /^>/.test(lines);
      const said = (quoted ? lines.replace(/^> ?/gm, '') : lines).replace(/^\n+|\s+$/g, '');
      if (!said) continue;
      const key = out.length;
      out.push(quoted ? <blockquote key={key}>{inline(said)}</blockquote> : <p key={key}>{inline(said)}</p>);
    }
  };
  for (const match of text.matchAll(FENCE)) {
    prose(text.slice(at, match.index));
    out.push(<pre key={out.length} tabIndex={0}><code>{match[1]}</code></pre>);
    at = match.index + match[0].length;
  }
  prose(text.slice(at));
  return out;
}

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  for (const match of text.matchAll(INLINE)) {
    const [all, code, bold, link] = match;
    out.push(text.slice(at, match.index));
    const key = out.length;
    if (code) out.push(<code key={key}>{code.slice(1, -1)}</code>);
    else if (bold) out.push(<b key={key}>{inline(bold.slice(2, -2))}</b>);
    else if (link) out.push(<a key={key} href={link} target="_blank" rel="noopener noreferrer nofollow ugc" className="s-link">{link}</a>);
    at = match.index + all.length;
  }
  out.push(text.slice(at));
  return out;
}
