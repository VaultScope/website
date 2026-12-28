import { useMemo, useRef, type TextareaHTMLAttributes } from 'react';
import { highlight, languageOf } from '../../lib/highlight';
import { cx } from './index';

/** Colouring more than this on every letter typed would be felt. */
const MOST = 150_000;

/**
 * A text field for a file. The colours of a config file lie behind it as a second, equal text, so
 * typing, undo, searching and screen readers stay those of an ordinary text field.
 */
export function Code({ name, value, ...rest }: { name: string; value: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const back = useRef<HTMLPreElement>(null);
  const language = value.length <= MOST ? languageOf(name) : null;
  const parts = useMemo(() => (language ? highlight(value, language) : null), [value, language]);
  return (
    <div className="d-edit">
      {parts && <pre ref={back} aria-hidden="true">{parts.map((p, i) => (p.kind ? <span key={i} data-kind={p.kind}>{p.text}</span> : p.text))}{'\n'}</pre>}
      <textarea
        {...rest}
        value={value}
        className={cx('vs-input d-editor', !!parts && 'over')}
        onScroll={(e) => {
          if (!back.current) return;
          back.current.scrollTop = e.currentTarget.scrollTop;
          back.current.scrollLeft = e.currentTarget.scrollLeft;
        }}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
      />
    </div>
  );
}
